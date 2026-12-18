import {
  FetchRequest,
  JsonRpcProvider,
  getAddress,
  getBytes,
  keccak256,
  parseEther,
  type Signer,
  type TransactionRequest,
} from 'ethers'

export const endpoints = [
  'https://bsc-testnet-dataseed.bnbchain.org',
  'https://bsc-testnet.bnbchain.org',
  'https://bsc-prebsc-dataseed.bnbchain.org',
] as const
export const explorer = 'https://testnet.bscscan.com'
export class Problem extends Error {}
export function insist(test: unknown, message: string): asserts test {
  if (!test) throw new Problem(message)
}

export function explainError(error: unknown) {
  if (error instanceof Problem) return error.message
  const chain: string[] = []
  let e = error as { code?: unknown; name?: string; message?: string; cause?: unknown }
  for (let i = 0; e && i < 4; i++, e = e.cause as typeof e) chain.push([e.code, e.name, e.message].join(' '))
  const s = chain.join(' ')
  if (/4001|ACTION_REJECTED|user rejected|signing_rejected|SigningRejected/i.test(s))
    return 'Wallet request rejected. Review the request before trying again.'
  if (/insufficient.funds/i.test(s))
    return 'Insufficient tBNB for gas. Fund this test-only account using a free testnet faucet.'
  if (/429|rate.limit/i.test(s)) return 'RPC rate limit reached. Wait a minute and refresh before retrying.'
  if (/not.entitled|notentitled|not.allowed.to.decrypt/i.test(s))
    return 'Permission denied. Select the account entitled to this receipt.'
  if (/paused/i.test(s)) return 'The external protocol is paused. Refresh after service resumes.'
  if (/relayer|decryption|encryption|wasm|worker|ciphertext/i.test(s))
    return 'Zama request unavailable. Check browser support and relayer access, then retry.'
  if (/timeout|timed.out/i.test(s))
    return 'Confirmation delayed. Check the hash on BscScan and refresh before retrying.'
  if (/CALL_EXCEPTION|revert/i.test(s))
    return 'Contract rejected this step. Check phase, wallet, operator expiry and slot availability.'
  return 'BSC testnet unavailable. Check the connection and refresh before retrying.'
}

export type Provider = { request(args: { method: string; params?: unknown[] }): Promise<unknown> }
export function same(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase()
}
export function checkNetwork(chainId: unknown) {
  insist(Number(chainId) === 97, 'Switch to BSC testnet (chain 97) and reconnect.')
}
export function checkFresh(timestamp: number, now = Math.floor(Date.now() / 1000)) {
  insist(
    Number.isSafeInteger(timestamp) && timestamp <= now + 30 && now - timestamp <= 120,
    'Stale RPC block. Check your clock, then reconnect.',
  )
}
export async function checkWallet(wallet: Provider, account: string) {
  const [id, accounts] = await Promise.all([
    wallet.request({ method: 'eth_chainId' }),
    wallet.request({ method: 'eth_accounts' }),
  ])
  checkNetwork(id)
  insist(
    Array.isArray(accounts) && typeof accounts[0] === 'string' && same(accounts[0], account),
    'Wallet changed. Reconnect and unlock the receipt again.',
  )
}
export async function latest(rpc: JsonRpcProvider) {
  const [id, head] = await Promise.all([
    rpc.send('eth_chainId', []),
    rpc.send('eth_getBlockByNumber', ['latest', false]),
  ])
  checkNetwork(id)
  checkFresh(Number(head?.timestamp))
  return { block: Number(head.number), timestamp: Number(head.timestamp) }
}

export async function openRpc(preferred?: string) {
  if (preferred)
    insist(
      endpoints.some((url) => url === preferred),
      'Use one of the documented free BSC testnet RPCs.',
    )
  for (const url of preferred ? [preferred] : endpoints) {
    const request = new FetchRequest(url)
    request.timeout = 14000
    request.setThrottleParams({ maxAttempts: 2, slotInterval: 500 })
    const rpc = new JsonRpcProvider(request, 97, {
      batchMaxCount: 15,
      cacheTimeout: -1,
      staticNetwork: true,
      pollingInterval: 1500,
    })
    try {
      await latest(rpc)
      return rpc
    } catch (e) {
      rpc.destroy()
      if (e instanceof Problem && e.message.startsWith('Switch')) throw e
      if (preferred || url === endpoints.at(-1)) throw e
      await new Promise((resolve) => setTimeout(resolve, 750))
    }
  }
  throw new Problem('BSC testnet RPC unavailable.')
}

export function estimateMaximum(q: bigint, m: bigint, decimals = 6) {
  insist(q >= 1n && q <= 100n && [8n, 10n, 12n].includes(m), 'Use 1–100 whole credits and a cap of 8, 10 or 12.')
  insist(Number.isInteger(decimals) && decimals >= 0 && decimals <= 15, 'Unsupported precision.')
  return q * m * 10n ** BigInt(decimals)
}

export function normalizedHash(code: string, refs: readonly { start: number; length: number }[]) {
  const bytes = getBytes(code)
  insist(bytes.length, 'No contract at the configured address.')
  for (const { start, length } of refs) {
    insist(start >= 0 && start + length <= bytes.length, 'Runtime length mismatch.')
    bytes.fill(0, start, start + length)
  }
  return keccak256(bytes)
}

export type Sent = (hash: string, action: string) => void
export type Session = {
  rpc: JsonRpcProvider
  signer: Signer
  account: string
  wallet?: Provider
  onHash?: Sent
  cap?: bigint
  // CLI can durably record the public transaction hash immediately before broadcast.
  broadcast?: (tx: TransactionRequest, action: string) => Promise<string>
}
export async function validateSession(s: Session) {
  insist(s.signer.provider && same(await s.signer.getAddress(), s.account), 'Reconnect the same testnet account.')
  checkNetwork((await s.signer.provider.getNetwork()).chainId)
  if (s.wallet) await checkWallet(s.wallet, s.account)
  return latest(s.rpc)
}

export async function guardedWrite(s: Session, action: string, tx: Pick<TransactionRequest, 'data' | 'to'>) {
  await validateSession(s)
  const from = getAddress(s.account)
  const [gas, gasPrice, balance] = await Promise.all([
    s.rpc.estimateGas({ ...tx, from }),
    s.rpc.send('eth_gasPrice', []).then(BigInt),
    s.rpc.getBalance(from),
  ])
  const gasLimit = (gas * 12n) / 10n
  const maxFee = gasLimit * gasPrice
  insist(
    maxFee > 0n && maxFee <= (s.cap ?? parseEther('0.02')),
    'Estimated gas exceeds the tBNB safety cap. Wait for lower fees.',
  )
  insist(balance >= maxFee, 'Insufficient tBNB for gas. Fund the dedicated wallet using a free testnet faucet.')
  const request = { ...tx, from, gasPrice, gasLimit, chainId: 97, value: 0n, type: 0 }
  await validateSession(s)
  const hash = s.broadcast ? await s.broadcast(request, action) : (await s.signer.sendTransaction(request)).hash
  s.onHash?.(hash, action)
  const receipt = await s.rpc.waitForTransaction(hash, 1, 90000)
  insist(
    receipt?.status === 1 && same(receipt.from, from),
    'Transaction failed or pending. Check the hash before retrying.',
  )
  await validateSession(s)
  return receipt
}
