// A one-time allocation of free test gas to the three dedicated showcase buyers.
// No custom recipient, transaction data, signer or amount is accepted by the CLI.
import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { ZeroAddress, formatEther, getAddress, parseEther, type JsonRpcProvider } from 'ethers'
import {
  explainError,
  explorer,
  insist,
  latest,
  openRpc,
  same,
  validateSession,
  type Session,
} from '../packages/sdk/safety'
import { addresses, confirmed, loadJournal, once, roles, session, type Journal } from './bsc-common'

const buyers = ['A', 'B', 'C'] as const
type Buyer = (typeof buyers)[number]
const target = parseEther('0.005')
const reserve = parseEther('0.01')
const feeLimit = parseEther('0.0001')
const gasLimit = 21000n
const checkpoint = (role: Buyer) => 'gas-97-v1-' + role

export function gasWrite(args: string[]) {
  insist(args.length === 0 || (args.length === 1 && args[0] === '--write'), 'Only --write is supported.')
  return args.length === 1
}

async function checkedTransfer(rpc: JsonRpcProvider, hash: string, from: string, to: string, value?: bigint) {
  const [receipt, tx] = await Promise.all([confirmed(rpc, hash), rpc.getTransaction(hash)])
  insist(
    tx &&
      tx.chainId === 97n &&
      tx.hash === hash &&
      tx.blockHash === receipt.blockHash &&
      same(receipt.from, from) &&
      receipt.to &&
      same(receipt.to, to) &&
      same(tx.from, from) &&
      tx.to &&
      same(tx.to, to) &&
      tx.data === '0x' &&
      (value === undefined || tx.value === value) &&
      tx.value > 0n &&
      tx.value <= target &&
      tx.gasLimit === gasLimit &&
      tx.gasPrice * gasLimit <= feeLimit,
    'Unexpected test gas checkpoint. Inspect the original public transaction before continuing.',
  )
}

export async function gasPlan(rpc: JsonRpcProvider, journal: Journal, cap = feeLimit) {
  const head = await latest(rpc)
  const { accounts, sent } = journal
  const wallets = roles.map((role) => getAddress(accounts[role]))
  insist(
    !wallets.includes(ZeroAddress) && new Set(wallets).size === 4,
    'Four distinct project test identities required.',
  )
  const [gasPrice, seller, rows] = await Promise.all([
    rpc.send('eth_gasPrice', []).then((price: string) => BigInt(price)),
    rpc.getBalance(accounts.seller, head.block),
    Promise.all(
      buyers.map(async (role) => {
        const address = accounts[role]
        const hash = sent[checkpoint(role)]
        if (hash) await checkedTransfer(rpc, hash, accounts.seller, address)
        const balance = await rpc.getBalance(address, head.block)
        const value = !hash && balance < target ? target - balance : 0n
        return { role, address, balance, value, hash }
      }),
    ),
  ])
  const fee = gasPrice * gasLimit
  const orders = rows.filter((row) => row.value > 0n)
  const total = orders.reduce((sum, o) => sum + o.value + fee, 0n)
  const required = orders.length ? reserve + total : 0n
  const shortfall = seller < required ? required - seller : 0n
  if (orders.length) {
    insist(
      fee > 0n && fee <= feeLimit && fee <= cap,
      'Gas fee exceeds the test transfer cap. Retry when fees are lower.',
    )
    // A zero-balance sender cannot estimate a positive value. The zero-value
    // estimate is for the unfunded preview only. Every write uses the actual value.
    await Promise.all(
      orders.map(async (row) => {
        const [code, estimate] = await Promise.all([
          rpc.getCode(row.address, head.block),
          rpc.estimateGas({
            from: accounts.seller,
            to: row.address,
            value: shortfall ? 0n : row.value,
            chainId: 97,
            type: 0,
            data: '0x',
          }),
        ])
        insist(
          code === '0x' && estimate === gasLimit,
          'Expected plain 21,000 gas transfers to dedicated test accounts.',
        )
      }),
    )
  }
  await latest(rpc)
  return { block: head.block, seller, gasPrice, fee, rows, total, required, shortfall }
}

// Called inside once(), which checks the pending nonce, rechecks signer and
// chain, journals the public hash before broadcast and refuses ambiguous replays.
export async function sendGas(s: Session, journal: Journal, role: Buyer) {
  insist(s.broadcast && same(s.account, journal.accounts.seller), 'Missing journal or dedicated test seller.')
  await validateSession(s)
  const plan = await gasPlan(s.rpc, journal, s.cap)
  const row = plan.rows.find((r) => r.role === role)
  insist(row && !row.hash && row.value > 0n && plan.shortfall === 0n, 'Gas plan changed. Repeat the dry run.')
  await validateSession(s)
  const hash = await s.broadcast(
    {
      to: row.address,
      from: s.account,
      value: row.value,
      gasPrice: plan.gasPrice,
      gasLimit,
      chainId: 97,
      type: 0,
      data: '0x',
    },
    checkpoint(role),
  )
  const receipt = await s.rpc.waitForTransaction(hash, 1, 90000)
  insist(
    receipt?.status === 1,
    'Test gas confirmation pending or failed. Inspect the checkpoint before retrying.',
  )
  await validateSession(s)
  await checkedTransfer(s.rpc, hash, s.account, row.address, row.value)
  return hash
}

async function main() {
  const write = gasWrite(process.argv.slice(2))
  if (existsSync('.env.bsc')) loadEnvFile('.env.bsc')
  const accounts = addresses()
  insist(accounts, 'Initialize the four dedicated testnet keystores first.')
  const journal = loadJournal(accounts)
  const cap = parseEther(process.env.TP_MAX_TX_TBNB || '0.02')
  insist(cap > 0n && cap <= parseEther('0.05'), 'Invalid transaction fee cap.')
  const rpc = await openRpc(process.env.TP_RPC)
  try {
    const plan = await gasPlan(rpc, journal, cap)
    console.log(
      write ? 'TESTNET WRITE' : 'DRY RUN • no signatures or transactions',
      '• chain 97 • block',
      plan.block,
    )
    console.log('Seller', accounts.seller, '• balance', formatEther(plan.seller), 'tBNB')
    for (const row of plan.rows) {
      console.log(
        row.role,
        row.address,
        '• balance',
        formatEther(row.balance),
        'tBNB • send',
        formatEther(row.value),
        'tBNB',
        row.hash ? explorer + '/tx/' + row.hash : '',
      )
    }
    console.log(
      'Per transfer fee',
      formatEther(plan.fee),
      'tBNB • seller reserve',
      formatEther(reserve),
      'tBNB',
    )
    console.log(
      'Seller needs',
      formatEther(plan.required),
      'tBNB • shortfall',
      formatEther(plan.shortfall),
      'tBNB',
    )
    if (plan.shortfall) {
      console.log('Request free tBNB only for the seller on BSC testnet. No transaction sent.')
      if (write) process.exitCode = 2
      return
    }
    if (!write || !plan.total) return
    // Authenticate all keystore metadata against the original encrypted
    // project identities before the seller signs anything.
    for (const role of buyers) await session(rpc, role, journal, cap)
    const seller = await session(rpc, 'seller', journal, cap)
    for (const row of plan.rows) {
      if (!row.value) continue
      const receipt = await once(seller, journal, checkpoint(row.role), () =>
        sendGas(seller, journal, row.role),
      )
      console.log('Confirmed', row.role, explorer + '/tx/' + receipt.hash)
    }
  } finally {
    rpc.destroy()
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Blocked.', explainError(error))
    process.exitCode = 1
  })
}
