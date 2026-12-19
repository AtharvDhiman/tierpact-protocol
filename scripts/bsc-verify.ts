import { Contract, Interface, type JsonRpcProvider } from 'ethers'
import { reference, showcase } from '../packages/core'
import { TierPactUSD, RoundVault } from '../packages/sdk/abi'
import { TierPact } from '../packages/sdk/client'
import { events, type Manifest, type Round } from '../packages/sdk/evidence'
import { loadNode } from '../packages/sdk/node'
import { insist, same } from '../packages/sdk/safety'

export function checkShowcase(round: Round, scenario: 99 | 100) {
  const expected = reference(showcase(scenario))
  const count = (name: string) => round.records.filter((r) => r.action === name).length
  insist(
    round.phase === 'Ready' &&
      round.slots === 3 &&
      round.cursor === 3 &&
      round.tier === Number(expected.price),
    'Showcase tier, slots or finalization mismatch.',
  )
  insist(
    count('RoundCreated') === 1 &&
      count('PriceFrozen') === 1 &&
      count('OrderRecorded') === 3 &&
      count('Allocated') === 3 &&
      count('Ready') === 1 &&
      count('TierVerified') === 1,
    'Incomplete settlement history.',
  )
  insist(
    count('RefundSent') >= 3 &&
      count('ProceedsSent') >= 1 &&
      count('Redeemed') >= 1 &&
      count('CheckedIn') >= 1,
    'Missing payout or redemption attempts.',
  )
}
export async function verify(rpc: JsonRpcProvider, m: Manifest) {
  const client = await TierPact.connect(m, rpc, loadNode)
  const token = new Interface(TierPactUSD)
  const vault = new Interface(RoundVault)
  const rounds: Round[] = []
  for (const n of [99, 100] as const) {
    const entry = m.rounds.find((r) => r.scenario === n)
    insist(entry, 'Both BSC showcase rounds are required.')
    const r = await client.verify(entry.id)
    checkShowcase(r, n)
    const deposits = new Set<string>()
    const refunds = new Set<string>()
    const slots = new Set<number>()
    const attempts = new Set<string>()
    const live = new Contract(r.address, RoundVault, rpc)
    for (const hash of entry.txs) {
      const receipt = await rpc.getTransactionReceipt(hash)
      insist(receipt?.status === 1, 'Transaction unconfirmed.')
      const transfers = events(receipt, m.token.address, token).filter(
        (e) => e.name === 'ConfidentialTransfer',
      )
      const paid = (from: string, to: string) =>
        transfers.some((t) => same(t.args.from, from) && same(t.args.to, to))
      for (const { name, args } of events(receipt, r.address, vault)) {
        if (name === 'OrderRecorded') {
          insist(
            same(receipt.from, args.buyer) && paid(args.buyer, r.address),
            'Missing deposit transfer attempt.',
          )
          deposits.add(args.buyer)
        }
        if (name === 'Allocated') slots.add(Number(args.slot))
        if (name === 'RefundSent') {
          insist(paid(r.address, args.buyer), 'Missing refund transfer attempt.')
          refunds.add(args.buyer)
        }
        if (name === 'ProceedsSent') insist(paid(r.address, r.seller), 'Missing proceeds transfer attempt.')
        if (name === 'Redeemed') {
          insist(same(receipt.from, args.buyer), 'Unexpected redemption caller.')
          attempts.add(args.buyer + '-' + args.attempt)
        }
        if (name === 'CheckedIn') {
          const state = await live.redemptions(args.buyer, args.attempt)
          insist(
            same(receipt.from, r.seller) && state.checkedIn && attempts.has(args.buyer + '-' + args.attempt),
            'Unmatched check-in.',
          )
        }
      }
    }
    insist(slots.size === 3 && deposits.size === 3 && refunds.size === 3, 'Incomplete public activity.')
    if (rounds.length)
      insist(
        !same(r.address, rounds[0].address) &&
          same(r.seller, rounds[0].seller) &&
          r.buyers.every((b) => rounds[0].buyers.some((a) => same(a, b))),
        'Showcase isolation or membership mismatch.',
      )
    rounds.push(r)
  }
  // Wallet runs have different participants and are outside the scripted gas ledger.
  // Keep the on-chain checks, but only export public vault events and the published tier.
  const receiptArchives = []
  for (const entry of m.receiptArchives ?? []) {
    const { id, address, phase, tier, slots, records } = await client.verify(entry.id)
    insist(phase === 'Ready' && tier !== null, 'Archived round has no verified tier.')
    for (const action of ['RoundCreated', 'OrderRecorded', 'PriceFrozen', 'Allocated', 'Ready',
      'TierVerified', 'RefundSent', 'ProceedsSent', 'Redeemed', 'CheckedIn']) {
      insist(records.some((record) => record.action === action), 'Missing archived event ' + action)
    }
    receiptArchives.push({ id, address, phase, tier, slots, records })
  }
  return {
    checkedAt: new Date().toISOString(),
    chainId: 97,
    verified: true,
    rounds,
    receiptArchives,
    scope:
      'Public code, fixed terms, membership, event and transfer attempts, on-chain tier proofs. Synthetic inputs are declared independently. No private amounts or redemption outcomes are verified here.',
  }
}
