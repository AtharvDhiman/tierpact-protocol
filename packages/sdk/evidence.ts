import {
  Contract,
  Interface,
  isAddress,
  isHexString,
  keccak256,
  type JsonRpcProvider,
  type TransactionReceipt,
} from 'ethers'
import { RoundFactory, RoundVault, TierPactUSD, runtime } from './abi'
import { checkNetwork, endpoints, insist, latest, normalizedHash, openRpc, same } from './safety'

export type PublicRecord = { action: string; address: string; hash: string; block: number; timestamp: number }
export type Round = {
  id: number
  address: string
  seller: string
  token: string
  product: string
  symbol: string
  decimals: number
  deadline: number
  recoveryAt: number
  slots: number
  cursor: number
  refundCursor: number
  buyers: string[]
  phase: 'Open' | 'Allocating' | 'Ready' | 'Recovery'
  tier: number | null
  block: number
  timestamp: number
  records: PublicRecord[]
}
export type Deployment = { address: string; codeHash: string; block: number; hash: string; url: string }
export type ReceiptArchive = Deployment & {
  id: number
  deadline: number
  product: string
  txs: string[]
}
export type Campaign = ReceiptArchive & {
  seller: string
  scenario?: 99 | 100
}
export type Manifest = {
  version: 1
  chainId: 97
  abi: 'tierpact-v1'
  build: string
  token: Deployment
  factory: Deployment
  provenance: string
  rounds: Campaign[]
  // Independent wallet runs are separate from the two scripted campaigns and their accounting.
  receiptArchives?: ReceiptArchive[]
}

export function parseManifest(input: unknown): Manifest {
  insist(input && typeof input === 'object', 'Not deployed. No BSC testnet manifest is available yet.')
  const m = input as Manifest
  checkNetwork(m.chainId)
  insist(
    m.version === 1 && m.abi === 'tierpact-v1' && Array.isArray(m.rounds) &&
      (m.receiptArchives === undefined || Array.isArray(m.receiptArchives)) &&
      m.rounds.length + (m.receiptArchives?.length ?? 0) <= 1000,
    'Unsupported deployment manifest.',
  )
  const listed = [...m.rounds, ...(m.receiptArchives ?? [])]
  for (const d of [m.token, m.factory, ...listed]) {
    insist(
      d &&
        isAddress(d.address) &&
        isHexString(d.hash, 32) &&
        isHexString(d.codeHash, 32) &&
        Number.isSafeInteger(d.block) &&
        d.block > 0,
      'Invalid contract provenance.',
    )
  }
  for (const r of listed) {
    insist(
      Number.isSafeInteger(r.id) && r.id >= 0 &&
      Number.isSafeInteger(r.deadline) && r.deadline > 0 &&
      typeof r.product === 'string' &&
      Array.isArray(r.txs) &&
        r.txs.length <= 100 &&
        r.txs.every((h) => isHexString(h, 32)) &&
      new Set([r.hash, ...r.txs].map((hash) => hash.toLowerCase())).size === r.txs.length + 1,
      'Invalid public receipt list.',
    )
  }
  insist(new Set(listed.map((r) => r.id)).size === listed.length, 'Duplicate round ID.')
  insist(m.rounds.every((r) => isAddress(r.seller)), 'Invalid campaign seller.')
  return m
}

export async function checkCode(
  rpc: JsonRpcProvider,
  address: string,
  name: keyof typeof runtime,
  expected?: string,
) {
  const code = await rpc.getCode(address)
  const ref = runtime[name]
  insist(normalizedHash(code, ref.refs) === ref.hash, 'Contract code differs from this build. Do not sign.')
  const hash = keccak256(code)
  insist(!expected || hash === expected, 'Manifest code hash mismatch.')
  return hash
}

async function checkDeployment(rpc: JsonRpcProvider, d: Deployment, name: 'RoundFactory' | 'TierPactUSD') {
  const [, receipt] = await Promise.all([
    checkCode(rpc, d.address, name, d.codeHash),
    rpc.getTransactionReceipt(d.hash),
  ])
  insist(
    receipt?.status === 1 &&
      receipt.blockNumber === d.block &&
      receipt.contractAddress &&
      same(receipt.contractAddress, d.address),
    'Unconfirmed deployment.',
  )
}

export async function validateDeployment(rpc: JsonRpcProvider, m: Manifest) {
  await latest(rpc)
  const token = new Contract(m.token.address, TierPactUSD, rpc)
  const factory = new Contract(m.factory.address, RoundFactory, rpc)
  const [, , asset, protocol, decimals, symbol, supported] = await Promise.all([
    checkDeployment(rpc, m.token, 'TierPactUSD'),
    checkDeployment(rpc, m.factory, 'RoundFactory'),
    factory.token(),
    token.confidentialProtocolId(),
    token.decimals(),
    token.symbol(),
    token.supportsInterface('0x4958f2a4'),
  ])
  insist(
    same(asset, m.token.address) && protocol === 10001n && decimals === 6n && symbol === 'tpUSD' && supported,
    'Untrusted token, decimals or Zama protocol.',
  )
  return { factory, token }
}

export const factoryInterface = new Interface(RoundFactory)
export const vaultInterface = new Interface(RoundVault)
export function events(receipt: TransactionReceipt, issuer: string, abi: Interface) {
  return receipt.logs.flatMap((log) => {
    if (!same(log.address, issuer)) return []
    const decoded = abi.parseLog(log)
    return decoded ? [decoded] : []
  })
}

async function recentLogs(rpc: JsonRpcProvider, filter: { address: string; fromBlock: number; toBlock: number }) {
  try {
    return await rpc.getLogs(filter)
  } catch (error) {
    // The first two BSC public endpoints can reject even single-block eth_getLogs.
    // Retry discovery once. All receipt and canonical block checks stay on the original RPC.
    const e = error as { code?: number; error?: { code?: number } }
    const fallback = endpoints[2]
    if ((e?.error?.code ?? e?.code) !== -32005 || rpc._getConnection().url === fallback) throw error
    await latest(rpc)
    const reader = await openRpc(fallback)
    try {
      return await reader.getLogs(filter)
    } finally {
      reader.destroy()
    }
  }
}

export function listedRound(m: Manifest, id: number) {
  return m.rounds.find((r) => r.id === id) ?? m.receiptArchives?.find((r) => r.id === id)
}

export async function replay(rpc: JsonRpcProvider, m: Manifest, round: Round) {
  const known = listedRound(m, round.id)
  if (!known) {
    // Newly launched wallet rounds need no registry file. Query a bounded recent
    // interval to avoid an expensive chain-wide log scan on a public endpoint.
    const fromBlock = Math.max(0, round.block - 990)
    const logs = await recentLogs(rpc, { address: round.address, fromBlock, toBlock: round.block })
    return verifyEvents(rpc, round, [...new Set(logs.map((log) => log.transactionHash))].slice(-50), fromBlock)
  }
  insist(
    same(known.address, round.address) &&
      (!('seller' in known) || (typeof known.seller === 'string' && same(known.seller, round.seller))) &&
      known.product === round.product &&
      known.deadline === round.deadline,
    'Round differs from the recorded terms.',
  )
  const [receipt, block] = await Promise.all([rpc.getTransactionReceipt(known.hash), rpc.getBlock(known.block)])
  insist(
    receipt?.status === 1 && block && receipt.blockNumber === known.block && receipt.blockHash === block.hash &&
      known.block <= round.block && receipt.hash.toLowerCase() === known.hash.toLowerCase(),
    'Round creation unconfirmed.',
  )
  const event = events(receipt, m.factory.address, factoryInterface).find(
    (e) => e.name === 'RoundCreated' && Number(e.args.id) === round.id,
  )
  insist(
    event &&
      same(event.args.vault, round.address) &&
      same(event.args.seller, round.seller) &&
      Number(event.args.deadline) === round.deadline,
    'Factory creation event mismatch.',
  )
  const records = await verifyEvents(rpc, round, known.txs, known.block)
  return [
    {
      action: 'RoundCreated',
      address: m.factory.address,
      hash: known.hash,
      block: known.block,
      timestamp: block.timestamp,
    },
    ...records,
  ]
}

async function verifyEvents(rpc: JsonRpcProvider, round: Round, hashes: string[], fromBlock = 0) {
  const records: PublicRecord[] = []
  // Public reads are batched by ethers. Every log must come from the exact vault.
  const rows = await Promise.all(
    hashes.map(async (hash) => {
      const receipt = await rpc.getTransactionReceipt(hash)
      insist(
        receipt?.status === 1 && receipt.hash.toLowerCase() === hash.toLowerCase() &&
          receipt.blockNumber >= fromBlock && receipt.blockNumber <= round.block,
        'Unconfirmed round transaction.',
      )
      const block = await rpc.getBlock(receipt.blockNumber)
      insist(block && block.hash === receipt.blockHash, 'Transaction missing from canonical block.')
      return { receipt, block }
    }),
  )
  rows.sort((a, b) => a.block.number - b.block.number || a.receipt.index - b.receipt.index)
  for (const { receipt, block } of rows) {
    const logs = events(receipt, round.address, vaultInterface)
    insist(logs.length, 'Transaction does not include a round event.')
    for (const { name, args } of logs) {
      if (name === 'OrderRecorded')
        insist(
          round.buyers[Number(args.slot)] &&
            same(round.buyers[Number(args.slot)], args.buyer) &&
            block.timestamp < round.deadline,
          'Order or deadline mismatch.',
        )
      if (name === 'TierVerified')
        insist(round.phase === 'Ready' && round.tier === Number(args.price), 'Public tier proof mismatch.')
      if (name === 'Allocated')
        insist(
          Number(args.slot) < round.cursor &&
            block.timestamp >= round.deadline &&
            block.timestamp < round.recoveryAt,
          'Invalid allocation cursor.',
        )
      if (name === 'Recovery')
        insist(round.phase === 'Recovery' && block.timestamp >= round.recoveryAt, 'Invalid recovery window.')
      if (name === 'Redeemed' || name === 'CheckedIn' || name === 'RefundSent')
        insist(
          round.buyers.some((b) => same(b, args.buyer)),
          'Unrecognized beneficiary.',
        )
      records.push({
        action: name,
        address: round.address,
        hash: receipt.hash,
        block: block.number,
        timestamp: block.timestamp,
      })
    }
  }
  return records
}
