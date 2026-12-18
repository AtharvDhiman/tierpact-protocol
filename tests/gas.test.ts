import test from 'node:test'
import assert from 'node:assert/strict'
import { parseEther, type TransactionRequest } from 'ethers'
import { gasWrite, gasPlan, sendGas } from '../scripts/bsc-gas'
import type { Journal } from '../scripts/bsc-common'
import type { Session } from '../packages/sdk/safety'

function fixture() {
  const journal: Journal = {
    accounts: {
      seller: '0x' + '1'.repeat(40),
      A: '0x' + '2'.repeat(40),
      B: '0x' + '3'.repeat(40),
      C: '0x' + '4'.repeat(40),
    },
    sent: {},
  }
  const { seller, A } = journal.accounts
  const hash = '0x' + 'a'.repeat(64)
  const balances: Record<string, bigint> = { [seller]: parseEther('0.05') }
  const state = { chain: 97, signerChain: 97, code: '0x', estimate: 21000n, change: false, price: 100000000n }
  const sent: TransactionRequest[] = []
  const estimates: TransactionRequest[] = []
  const tx = {
    hash,
    from: seller,
    to: A,
    chainId: 97n,
    blockHash: 'block',
    value: parseEther('0.005'),
    gasLimit: 21000n,
    gasPrice: state.price,
    data: '0x',
  }
  const receipt = { status: 1, from: seller, to: A, blockHash: 'block' }
  const rpc = {
    send: async (method: string) => {
      if (method === 'eth_chainId') return state.chain
      if (method === 'eth_gasPrice') return state.price
      if (method === 'eth_getBlockByNumber') return { number: 1000, timestamp: Math.floor(Date.now() / 1000) }
      throw Error('Unexpected method')
    },
    getBalance: async (w: string) => balances[w] ?? 0n,
    getCode: async () => state.code,
    getTransaction: async () => tx,
    getTransactionReceipt: async () => receipt,
    waitForTransaction: async () => receipt,
    estimateGas: async (r: TransactionRequest) => {
      if (state.change) state.chain = 56
      estimates.push(r)
      return state.estimate
    },
  }
  const session = {
    account: seller,
    rpc,
    signer: {
      provider: { getNetwork: async () => ({ chainId: state.signerChain }) },
      getAddress: async () => seller,
    },
    broadcast: async (r: TransactionRequest) => {
      sent.push(r)
      return hash
    },
  } as unknown as Session
  return { session, journal, balances, state, sent, estimates, tx, receipt }
}

test('gas allocation defaults to read-only and admits no recipient or amount argument', () => {
  assert.equal(gasWrite([]), false)
  assert.equal(gasWrite(['--write']), true)
  for (const args of [['--write', '--write'], ['--amount=1'], ['--to', 'A'], ['--write', '--chain=56']]) {
    assert.throws(() => gasWrite(args), /Only --write/)
  }
})

test('empty project accounts receive an exact free test gas quote with seller reserve', async () => {
  const { session, journal, balances, estimates, sent } = fixture()
  balances[journal.accounts.seller] = 0n
  const plan = await gasPlan(session.rpc, journal)
  assert.equal(plan.required, parseEther('0.0250063'))
  assert.equal(plan.shortfall, plan.required)
  assert.equal(plan.fee, parseEther('0.0000021'))
  assert.equal(estimates.length, 3)
  assert(estimates.every((t) => t.value === 0n))
  balances[journal.accounts.seller] = plan.required - 1n
  await assert.rejects(sendGas(session, journal, 'A'), /plan changed/)
  assert.equal(sent.length, 0)
})

test('only the remaining buyer deficit can be sent and funded buyers are skipped', async () => {
  const { session, journal, balances, estimates, sent, tx } = fixture()
  balances[journal.accounts.A] = parseEther('0.003')
  balances[journal.accounts.B] = parseEther('0.005')
  balances[journal.accounts.C] = parseEther('0.1')
  tx.value = parseEther('0.002')
  await sendGas(session, journal, 'A')
  assert.equal(estimates.length, 1)
  assert.equal(estimates[0].value, tx.value)
  assert.deepEqual(sent, [
    {
      to: journal.accounts.A,
      from: journal.accounts.seller,
      value: tx.value,
      gasPrice: 100000000n,
      gasLimit: 21000n,
      chainId: 97,
      type: 0,
      data: '0x',
    },
  ])
  await assert.rejects(sendGas(session, journal, 'B'), /plan changed/)
  assert.equal(sent.length, 1)
})

test('wrong signer or RPC, chain changes, contracts, fee caps and duplicate buyers block gas distribution', async () => {
  const { session, journal, state, sent } = fixture()
  state.signerChain = 56
  await assert.rejects(sendGas(session, journal, 'A'), /Switch/)
  state.signerChain = 97
  state.change = true
  await assert.rejects(sendGas(session, journal, 'A'), /Switch/)
  state.change = false
  state.chain = 97
  state.code = '0x01'
  await assert.rejects(sendGas(session, journal, 'A'), /plain/)
  state.code = '0x'
  state.price = 5000000000n
  await assert.rejects(sendGas(session, journal, 'A'), /fee exceeds/)
  state.price = 100000000n
  session.cap = 1n
  await assert.rejects(sendGas(session, journal, 'A'), /fee exceeds/)
  journal.accounts.C = journal.accounts.B
  await assert.rejects(sendGas(session, journal, 'A'), /distinct/)
  assert.equal(sent.length, 0)
})

test('a checkpoint survives later gas spending and mismatched or failed transfers are never replayed', async () => {
  const { session, journal, tx, receipt, sent } = fixture()
  journal.sent['gas-97-v1-A'] = tx.hash
  const plan = await gasPlan(session.rpc, journal)
  assert.equal(plan.rows[0].value, 0n)
  await assert.rejects(sendGas(session, journal, 'A'), /plan changed/)
  tx.to = journal.accounts.B
  await assert.rejects(gasPlan(session.rpc, journal), /checkpoint/)
  receipt.status = 0
  await assert.rejects(gasPlan(session.rpc, journal), /pending, missing or reverted/)
  assert.equal(sent.length, 0)
})
