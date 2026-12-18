import assert from 'node:assert/strict'
import { test } from 'node:test'
import { type Order, reference, showcase } from '../packages/core/index'

const order = (q: bigint, m: bigint): Order => ({ q, m })

test('99 requested, only the 75 willing to pay 10 fill', () => {
  assert.deepEqual(showcase(99), [order(40n, 10n), order(35n, 10n), order(24n, 8n)])
  const out = reference(showcase(99))
  assert.deepEqual(out, {
    d: [99n, 75n, 0n], deposits: 942n, price: 10n, seller: 750n,
    receipts: [
      { qty: 40n, charge: 400n, refund: 0n },
      { qty: 35n, charge: 350n, refund: 0n },
      { qty: 0n, charge: 0n, refund: 192n },
    ],
  })
  assert.deepEqual(out.receipts.map(r => 1_000n - r.charge), [600n, 650n, 1_000n])
})

test('100 requested, all three buyers fill at 8', () => {
  assert.deepEqual(showcase(100), [order(40n, 10n), order(35n, 10n), order(25n, 8n)])
  const out = reference(showcase(100))
  assert.deepEqual(out, {
    d: [100n, 75n, 0n], deposits: 950n, price: 8n, seller: 800n,
    receipts: [
      { qty: 40n, charge: 320n, refund: 80n },
      { qty: 35n, charge: 280n, refund: 70n },
      { qty: 25n, charge: 200n, refund: 0n },
    ],
  })
  assert.deepEqual(out.receipts.map(r => 1_000n - r.charge), [680n, 720n, 800n])
  assert.equal(100n * 12n - out.seller, 400n)
  assert.equal(out.deposits - out.seller, 150n)
})

test('empty and exact quantity boundaries, independent ceilings, no sale', () => {
  assert.deepEqual(reference([]), { price: 0n, d: [0n, 0n, 0n], deposits: 0n, seller: 0n, receipts: [] })
  for (const [q, expected] of [[1n, 12n], [59n, 12n], [60n, 10n], [99n, 10n], [100n, 8n]] as const) {
    assert.equal(reference([order(q, 12n)]).price, expected)
  }
  assert.equal(reference([order(1n, 12n), order(99n, 8n)]).price, 8n)
  for (const rows of [[order(50n, 8n), order(49n, 8n)], [order(59n, 10n), order(1n, 8n)]]) {
    const out = reference(rows)
    assert.equal(out.price, 0n)
    assert.deepEqual(out.receipts, rows.map(r => ({ qty: 0n, charge: 0n, refund: r.q * r.m })))
  }
  assert.equal(reference([order(59n, 12n), order(1n, 8n)]).price, 12n)
})

test('short by one base unit is ineligible and gets exactly the actual amount back', () => {
  const scale = 1_000_000n
  const orders = showcase(100)
  orders[2] = { q: 25n, m: 8n, actual: 199_999_999n }
  const out = reference(orders, scale)
  assert.deepEqual(out.d, [75n, 75n, 0n])
  assert.equal(out.price, 10n)
  assert.equal(out.seller, 750_000_000n)
  assert.equal(out.deposits, 949_999_999n)
  assert.deepEqual(out.receipts[2], { qty: 0n, charge: 0n, refund: 199_999_999n })
})

test('bad inputs and unpaid slots contribute zero alongside a valid order', () => {
  const max = (1n << 64n) - 1n
  const bad = [
    order(0n, 12n), order(101n, 10n), order(max, max), order(1n, 9n),
    order(max, 8n), order(100n, max), { q: 100n, m: 12n, actual: 0n },
  ]
  const out = reference([...bad, order(1n, 12n)])
  assert.deepEqual(out.d, [1n, 1n, 1n])
  assert.equal(out.price, 12n)
  assert.equal(out.deposits, 12n)
  assert.deepEqual(out.receipts.slice(0, 7), bad.map(() => ({ qty: 0n, charge: 0n, refund: 0n })))
})

test('full eight-slot liability fits uint64, rejects overflow of round size or deposit', () => {
  const orders = Array.from({ length: 8 }, () => order(100n, 12n))
  const out = reference(orders, 1_000_000n)
  assert.equal(out.deposits, 9_600_000_000n)
  assert.equal(out.seller, 6_400_000_000n)
  assert.deepEqual(out.d, [800n, 800n, 800n])
  assert.throws(() => reference([...orders, order(1n, 8n)]), /bad config/)
  for (const scale of [0n, -1n]) assert.throws(() => reference(orders, scale), /bad config/)
  for (const actual of [9n, -1n]) {
    assert.throws(() => reference([{ q: 1n, m: 8n, actual }]), /unexpected token/)
  }
})

// Alternate implementation. Construct all fully backed bids, then enumerate complete
// feasible allocations from high price to low. The last feasible allocation wins.
function enumerate(orders: Order[], scale: bigint) {
  const valid = new Set<number>()
  let deposits = 0n
  const paid = orders.map(({ q, m, actual }, i) => {
    if (q <= 0n || q > 100n || (m !== 8n && m !== 10n && m !== 12n)) return 0n
    const amount = actual ?? m * q * scale
    deposits += amount
    if (amount === m * q * scale) valid.add(i)
    return amount
  })
  const d = []
  let price = 0n
  let units = 0n
  let winners = new Set<number>()
  for (const [p, threshold] of [[12n, 1n], [10n, 60n], [8n, 100n]] as const) {
    let volume = 0n
    const group = new Set<number>()
    for (const i of valid) {
      const row = orders[i]!
      if (row.m < p) continue
      group.add(i)
      volume += row.q
    }
    d.unshift(volume)
    if (volume < threshold) continue
    winners = group
    units = volume
    price = p
  }
  const receipts = orders.map(({ q }, i) => {
    const qty = winners.has(i) ? q : 0n
    const charge = price * scale * qty
    return { qty, charge, refund: paid[i]! - charge }
  })
  return { d, price, deposits, seller: units * price * scale, receipts }
}

for (const scale of [1n, 1_000_000n]) {
  test(`1,250 seeded comparisons at scale ${scale}, including permutations and conservation`, () => {
    const seed = 0x1570aacc
    let state = seed
    const random = (bound: number) => {
      state ^= state << 13
      state ^= state >>> 17
      state ^= state << 5
      return (state >>> 0) % bound
    }
    for (let n = 0; n < 1_250; n++) {
      const rows = Array.from({ length: random(9) }, (): Order => {
        const q = BigInt(random(104))
        const m = [8n, 10n, 12n, 8n, 10n, 12n, 11n][random(7)]!
        if (q < 1n || q > 100n || m === 11n) return { q, m }
        const request = q * m * scale
        const actual = [undefined, undefined, undefined, 0n, request - 1n, request / 2n][random(6)]
        return actual === undefined ? { q, m } : { q, m, actual }
      })
      try {
        const out = reference(rows, scale)
        assert.deepEqual(out, enumerate(rows, scale))
        let total = 0n
        let refunds = 0n
        rows.forEach(({ q, m, actual }, i) => {
          const { qty, charge, refund } = out.receipts[i]!
          assert.ok(charge >= 0n && refund >= 0n && charge <= q * m * scale)
          if (qty > 0n) {
            assert.equal(qty, q)
            assert.ok(m >= out.price && out.price > 0n)
            assert.equal(actual ?? charge + refund, q * m * scale)
          }
          total += charge
          refunds += refund
        })
        assert.equal(total, out.seller)
        assert.equal(out.seller + refunds, out.deposits)
        const indices = rows.map((_, i) => i)
        for (let i = rows.length - 1; i > 0; i--) {
          const j = random(i + 1)
          const last = indices[i]!
          indices[i] = indices[j]!
          indices[j] = last
        }
        assert.deepEqual(reference(indices.map(i => rows[i]!), scale), {
          ...out, receipts: indices.map(i => out.receipts[i]),
        })
      } catch (cause) {
        throw new Error(`seed ${seed}, case ${n}, scale ${scale}. Reproduce with node --import tsx --test tests/core.test.ts`, { cause })
      }
    }
  })
}
