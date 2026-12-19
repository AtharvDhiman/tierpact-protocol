/** Synthetic scenarios only. The vault has its own encrypted implementation. */
export type Order = Readonly<{
  q: bigint
  m: bigint
  /** Amount actually received in token base units. Defaults to full funding. */
  actual?: bigint
}>

export type Example = 99 | 100 | 'no-sale'

export function showcase(requested: Example): Order[] {
  return [
    { q: 40n, m: 10n },
    { q: requested === 'no-sale' ? 19n : 35n, m: 10n },
    { q: requested === 100 ? 25n : 24n, m: 8n },
  ]
}

const sum = (values: bigint[]) => values.reduce((a, b) => a + b, 0n)

/** Prices are in whole test units. Deposits, charges and refunds use base units. */
export function reference(orders: readonly Order[], scale = 1n) {
  if (scale <= 0n || orders.length > 8) throw new RangeError('bad config')
  const rows = orders.map(({ q, m, actual }) => {
    const ok = q >= 1n && q <= 100n && [8n, 10n, 12n].includes(m)
    const request = ok ? q * m * scale : 0n
    const paid = actual ?? request
    if (paid < 0n || paid > request) throw new RangeError('unexpected token behavior')
    return { q, m, paid, full: ok && paid === request }
  })
  const eligible = (r: (typeof rows)[number], p: bigint) => r.full && r.m >= p
  // Each tier starts from all buyers, including those excluded at higher prices.
  const demand = (p: bigint) => sum(rows.map(r => eligible(r, p) ? r.q : 0n))
  const d = [demand(8n), demand(10n), demand(12n)] as const
  const price = d[0] >= 100n ? 8n : d[1] >= 60n ? 10n : d[2] >= 1n ? 12n : 0n
  const receipts = rows.map(r => {
    const qty = price > 0n && eligible(r, price) ? r.q : 0n
    const charge = qty * price * scale
    return { qty, charge, refund: r.paid - charge }
  })
  return {
    price, d, receipts,
    deposits: sum(rows.map(r => r.paid)),
    seller: sum(receipts.map(r => r.charge)),
  }
}
