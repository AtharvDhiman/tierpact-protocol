const assert = require('node:assert/strict')
const { ethers, fhevm } = require('hardhat')
const { reference } = require('tsx/cjs/api').require('../../packages/core/index.ts', __filename)
const { tx, scale, setup, at, submit, settle, decrypt, balance, proof, fail } = require('./helpers.cjs')
const { demand, localOnly } = require('./harness.cjs')

const rows = (pairs) => pairs.map(([q, m, actual]) => ({ q: BigInt(q), m: BigInt(m), actual }))

async function seed(env, orders) {
  for (const [i, row] of orders.entries()) await submit(env.vault, env.buyers[i], row.q, row.m)
}

async function compare(env, orders) {
  const { vault, seller, buyers } = env
  const model = reference(orders, scale)
  assert.deepEqual(await demand(env), model.d)
  await settle(env)
  assert.equal((await proof(vault))[0], model.price)
  const sellerDue = await decrypt(vault, seller, await vault.sellerDue())
  assert.equal(sellerDue, model.seller)
  let admitted = 0n
  let refunds = 0n
  for (const [i, buyer] of buyers.entries()) {
    const receipt = await vault.receipt(buyer.address)
    const expected = model.receipts[i]
    const refund = await decrypt(vault, buyer, receipt.refund)
    const charged = await decrypt(vault, buyer, receipt.charge)
    const paid = await decrypt(vault, buyer, receipt.deposited)
    assert.equal(await decrypt(vault, buyer, receipt.allocated, 'euint16'), expected.qty)
    assert.equal(refund, expected.refund)
    assert.equal(charged, expected.charge)
    assert.equal(paid, charged + refund)
    admitted += paid
    refunds += refund
  }
  assert.equal(admitted, model.deposits)
  assert.equal(admitted, sellerDue + refunds)
  return model
}

describe('Eligibility, caps and integer bounds', () => {
  for (const [name, pairs, price] of [
    ['59 at 10', [[59, 10]], 0n],
    [
      '60 requested but only 59 willing at 10',
      [
        [59, 10],
        [1, 8],
      ],
      0n,
    ],
    [
      '99 at 8',
      [
        [44, 8],
        [55, 8],
      ],
      0n,
    ],
    ['60 at 10', [[60, 10]], 10n],
    [
      '1 at 12 plus 99 at 8',
      [
        [1, 12],
        [99, 8],
      ],
      8n,
    ],
    ['100 at 8', [[100, 8]], 8n],
    [
      'Invalid inputs contribute zero while preserving one valid order',
      [
        [0, 12],
        [101, 10],
        [65535, 65535],
        [75, 9],
        [100, 0],
        [65535, 12],
        [1, 12],
      ],
      12n,
    ],
    ['Unpaid 100 at 12 exceeds the fixed allotment', [[100, 12, 0n]], 0n],
  ]) {
    it(name, async () => {
      const orders = rows(pairs)
      const env = await setup(orders.length)
      const { token, vault, buyers, seller } = env
      await seed(env, orders)
      const model = await compare(env, orders)
      assert.equal(model.price, price)
      for (const [i, buyer] of buyers.entries()) {
        const entry = await vault.receipt(buyer.address)
        const full = model.receipts[i].charge + model.receipts[i].refund > 0n
        assert.equal(await decrypt(vault, buyer, entry.funded, 'ebool'), full)
        if (price === 0n) {
          await tx(vault.connect(buyer).withdrawRefund())
          assert.equal(await balance(token, buyer), 1000n * scale)
          await tx(vault.connect(buyer).redeemOne())
          const r = await vault.redemptions(buyer.address, 1)
          assert.equal(await decrypt(vault, seller, r.success, 'ebool'), false)
        }
      }
    })
  }

  it('guards eight slots with 9,600,000,000 units of escrow and no 32-bit truncation', async () => {
    const env = await setup(8)
    const { buyers, token, vault, observer } = env
    const donors = (await ethers.getSigners()).slice(10, 18)
    for (const [i, donor] of donors.entries()) {
      await tx(token.connect(donor).claim())
      const input = await fhevm
        .createEncryptedInput(token.target, donor.address)
        .add64(200n * scale)
        .encrypt()
      await tx(
        token
          .connect(donor)
          ['confidentialTransfer(address,bytes32,bytes)'](
            buyers[i].address,
            input.handles[0],
            input.inputProof,
          ),
      )
    }
    const orders = Array.from({ length: 8 }, () => ({ q: 100n, m: 12n }))
    await seed(env, orders)
    assert.equal(await vault.slotCount(), 8n)
    await fail(submit(vault, observer, 1, 12), vault, 'Ineligible')
    const result = await compare(env, orders)
    assert.equal(result.deposits, 9_600_000_000n)
    assert.equal(result.seller, 6_400_000_000n)
    assert.deepEqual(result.d, [800n, 800n, 800n])
    await tx(vault.withdrawProceeds())
    for (const buyer of buyers) {
      await tx(vault.distributeNextRefund())
      assert.equal(await balance(token, buyer), 400n * scale)
    }
    assert.equal(await balance(token, env.seller), result.seller)
  })

  it('compares four reproducible mixes against the bigint oracle (seed 0x71e2)', async () => {
    let seedValue = 0x71e2
    const next = (max) => {
      seedValue = (Math.imul(seedValue, 1664525) + 1013904223) >>> 0
      return seedValue % max
    }
    for (let n = 1; n <= 4; n++) {
      const orders = Array.from({ length: n }, () => ({
        q: 1n + BigInt(next(64)),
        m: [8n, 10n, 12n][next(3)],
      }))
      const env = await setup(n)
      await seed(env, orders)
      await compare(env, orders)
    }
  })
})

describe('Controlled short transfers on the local fixture', () => {
  it('excludes one base unit short and retries buyer and seller pulls without overpayment', async () => {
    const env = await setup(3, 'ShortToken')
    const {
      token,
      vault,
      seller,
      observer,
      buyers: [, , c],
    } = env
    const short = 200n * scale - 1n
    const orders = rows([
      [40, 10],
      [35, 10],
      [25, 8, short],
    ])
    await seed(env, orders.slice(0, 2))
    await tx(token.setLimit(short))
    await submit(vault, c, 25, 8)
    const receipt = await vault.receipt(c.address)
    assert.equal(await decrypt(vault, c, receipt.funded, 'ebool'), false)
    assert.equal(await decrypt(vault, c, receipt.deposited), short)
    await fail(submit(vault, c, 25, 8), vault, 'Ineligible')
    const model = await compare(env, orders)
    assert.equal(model.price, 10n)
    assert.equal(model.receipts[2].refund, short)

    await tx(token.setLimit(0))
    await tx(vault.connect(c).withdrawRefund())
    await tx(vault.withdrawProceeds())
    assert.equal(await balance(token, seller), 0n)
    assert.equal(await decrypt(vault, c, (await vault.receipt(c.address)).remainingRefund), short)
    await tx(token.setLimit(75n * scale))
    await tx(vault.connect(c).withdrawRefund())
    await tx(vault.withdrawProceeds())
    const buyerRemaining = await decrypt(vault, c, (await vault.receipt(c.address)).remainingRefund)
    const sellerRemaining = await decrypt(vault, seller, await vault.sellerRemaining())
    assert.equal(buyerRemaining, short - 75n * scale)
    assert.equal(sellerRemaining, 675n * scale)
    const sellerPaid = await balance(token, seller)
    const buyerPaid = (await balance(token, c)) - (1000n * scale - short)
    assert.equal(sellerPaid + buyerPaid + buyerRemaining + sellerRemaining, model.deposits)
    await tx(token.setLimit(1000n * scale))
    for (let i = 0; i < 3; ++i) await tx(vault.connect(observer).distributeNextRefund())
    await tx(vault.connect(c).withdrawRefund())
    await tx(vault.withdrawProceeds())
    await tx(vault.withdrawProceeds())
    assert.equal(await balance(token, c), 1000n * scale)
    assert.equal(await balance(token, seller), 750n * scale)
    assert.equal(await decrypt(vault, c, (await vault.receipt(c.address)).remainingRefund), 0n)
    assert.equal(await decrypt(vault, c, (await vault.receipt(c.address)).refund), short)
    assert.equal(await decrypt(vault, seller, await vault.sellerRemaining()), 0n)
  })

  it('recovers only actual receipts on an unadvanced expiry, excluding unsolicited donations', async () => {
    const {
      token,
      vault,
      observer,
      buyers: [a],
    } = await setup(1, 'ShortToken')
    await tx(token.connect(observer).claim())
    const input = await fhevm
      .createEncryptedInput(token.target, observer.address)
      .add64(10n * scale)
      .encrypt()
    await tx(
      token
        .connect(observer)
        ['confidentialTransfer(address,bytes32,bytes)'](vault.target, input.handles[0], input.inputProof),
    )
    await tx(token.setLimit(65n * scale))
    await submit(vault, a, 90, 10)
    await at(await vault.recoveryAt())
    await tx(vault.connect(observer).advance())
    await tx(token.setLimit(40n * scale))
    await tx(vault.connect(a).withdrawRefund())
    const partial = await vault.receipt(a.address)
    assert.equal(await decrypt(vault, a, partial.refund), 65n * scale)
    assert.equal(await decrypt(vault, a, partial.remainingRefund), 25n * scale)
    const { db } = await localOnly()
    assert.equal(await db.get(await token.confidentialBalanceOf(vault.target)), 35n * scale)
    await tx(vault.connect(a).withdrawRefund())
    await tx(vault.connect(a).withdrawRefund())
    assert.equal(await balance(token, a), 1000n * scale)
    assert.equal(await db.get(await token.confidentialBalanceOf(vault.target)), 10n * scale)
    await fail(vault.connect(observer).withdrawRefund(), vault, 'Ineligible')
  })
})
