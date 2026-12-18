import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { ContractFactory, Wallet, getAddress, type JsonRpcProvider, type Signer } from 'ethers'
import { parseManifest, type Manifest } from '../packages/sdk/evidence'
import { insist, same, validateSession, type Session } from '../packages/sdk/safety'

export const roles = ['seller', 'A', 'B', 'C'] as const
export type Role = (typeof roles)[number]
export const folder = '.local/bsc97'
export const manifestPath = 'deployments/97.json'
export const journalPath = folder + '/progress.json'
export type Journal = { accounts: Record<Role, string>; sent: Record<string, string> }
export const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
export function save(path: string, data: unknown) {
  const tmp = path + '.new'
  writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 })
  renameSync(tmp, path)
}
export function manifest(): Manifest {
  return parseManifest(existsSync(manifestPath) ? read(manifestPath) : null)
}
export function deployment(name: 'TierPactUSD' | 'RoundFactory', ...args: string[]) {
  const { abi, bytecode } = read('artifacts/contracts/' + name + '.sol/' + name + '.json')
  return new ContractFactory(abi, bytecode).getDeployTransaction(...args)
}
export function keyfile(role: Role) {
  return folder + '/' + role + '.keystore'
}
function password() {
  const value = process.env.TP_KEYSTORE_PASSWORD
  insist(
    value && value.length >= 16,
    'Set a unique local test keystore passphrase of at least 16 characters. Never paste keys into chat.',
  )
  return value
}
export async function initWallets() {
  const pass = password()
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  for (const role of roles) {
    // Never replace a signer or reassign a funded address.
    if (!existsSync(keyfile(role))) {
      const encrypted = await Wallet.createRandom().encrypt(pass)
      writeFileSync(keyfile(role), encrypted, { flag: 'wx', mode: 0o600 })
    }
    await Wallet.fromEncryptedJson(readFileSync(keyfile(role), 'utf8'), pass)
  }
  console.log('Dedicated testnet addresses. Use free test gas only.', addresses())
}
export function addresses() {
  if (!roles.every((role) => existsSync(keyfile(role)))) return null
  const result = Object.fromEntries(
    roles.map((role) => [role, getAddress('0x' + read(keyfile(role)).address)]),
  ) as Record<Role, string>
  insist(new Set(Object.values(result)).size === 4, 'Use separate buyer and seller accounts.')
  return result
}
export function loadJournal(accounts: Record<Role, string>): Journal {
  const state: Journal = existsSync(journalPath) ? read(journalPath) : { accounts, sent: {} }
  for (const role of roles)
    insist(
      same(accounts[role], state.accounts[role]),
      'Checkpoint accounts changed. Restore the original test keystores.',
    )
  return state
}

export async function session(rpc: JsonRpcProvider, role: Role, journal: Journal, cap: bigint) {
  const wallet = await Wallet.fromEncryptedJson(readFileSync(keyfile(role), 'utf8'), password())
  insist(same(wallet.address, journal.accounts[role]), 'Keystore address mismatch.')
  const signer: Signer = wallet.connect(rpc)
  const s: Session = { rpc, signer, account: wallet.address, cap }
  return s
}
export async function confirmed(rpc: JsonRpcProvider, hash: string) {
  const receipt = await rpc.getTransactionReceipt(hash)
  insist(
    receipt && receipt.status === 1,
    'A checkpoint is pending, missing or reverted. Inspect it on BscScan before resuming.',
  )
  return receipt
}

// Journal the public hash *before* network I/O. An interrupted broadcast is
// ambiguous, so automatic replay is deliberately disabled for unknown outcomes.
export async function once(s: Session, journal: Journal, key: string, run: () => Promise<string>) {
  if (!journal.sent[key]) {
    s.broadcast = async (tx) => {
      const { keccak256 } = await import('ethers')
      const [nonce, pending] = await Promise.all([
        s.rpc.getTransactionCount(s.account),
        s.rpc.getTransactionCount(s.account, 'pending'),
      ])
      insist(nonce === pending, 'Pending transaction on this test signer. Wait for confirmation.')
      await validateSession(s)
      const signed = await s.signer.signTransaction({ ...tx, nonce })
      const hash = keccak256(signed)
      journal.sent[key] = hash
      save(journalPath, journal)
      console.log(key, hash)
      await validateSession(s)
      const response = await s.rpc.broadcastTransaction(signed)
      insist(response.hash === hash, 'Unexpected transaction hash.')
      return hash
    }
    try {
      const tx = await run()
      insist(journal.sent[key] === tx, 'Missing checkpoint.')
    } finally {
      delete s.broadcast
    }
  }
  const receipt = await confirmed(s.rpc, journal.sent[key])
  insist(same(receipt.from, s.account), 'Wrong sender at checkpoint.')
  return receipt
}
