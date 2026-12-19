import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Interface, JsonRpcProvider, keccak256, type TransactionReceipt } from 'ethers'
import { RoundVault, runtime } from '../packages/sdk/abi'
import { TierPact } from '../packages/sdk/client'
import { parseManifest, events, checkCode, replay, type Manifest, type Round } from '../packages/sdk/evidence'
import {
  checkFresh,
  checkNetwork,
  checkWallet,
  endpoints,
  estimateMaximum,
  explainError,
  guardedWrite,
  normalizedHash,
  openRpc,
  type Session,
} from '../packages/sdk/safety'

const a = '0x' + '1'.repeat(40)
const b = '0x' + '2'.repeat(40)

test('base-unit estimate rejects invalid caps and bounds', () => {
  assert.equal(estimateMaximum(100n, 12n), 1200000000n)
  assert.equal(estimateMaximum(25n, 8n, 0), 200n)
  for (const [q, m, d] of [
    [0n, 8n, 6],
    [101n, 8n, 6],
    [1n, 9n, 6],
    [1n, 8n, 16],
  ] as const) {
    assert.throws(() => estimateMaximum(q, m, d))
  }
})

test('wrong chain, stale or future RPC blocks, unknown endpoints fail closed', async () => {
  checkNetwork('0x61')
  for (const id of [56, '0x38', 31337, '0x7a69', undefined]) assert.throws(() => checkNetwork(id), /Switch/)
  checkFresh(880, 1000)
  for (const t of [879, 1031, Number.NaN]) assert.throws(() => checkFresh(t, 1000), /Stale/)
  await assert.rejects(openRpc('https://invalid.example'), /documented/)
})

test('missing manifest and local or incomplete deployments never initialize live mode', async () => {
  assert.throws(() => parseManifest(null), /Not deployed/)
  assert.throws(() => parseManifest({ chainId: 31337 }), /Switch/)
  assert.throws(() => parseManifest(JSON.parse(readFileSync('deployments/97.example.json', 'utf8'))), /provenance/)
  const rpc = {} as JsonRpcProvider
  await assert.rejects(
    TierPact.connect({ chainId: 56 }, rpc, async () => {
      throw Error('unexpected')
    }),
    /Switch/,
  )
  for (const file of ['client', 'evidence', 'browser', 'crypto', 'node']) {
    const src = readFileSync('packages/sdk/' + file + '.ts', 'utf8')
    assert.doesNotMatch(src, /cleartext|showcase\(|rehearsal|\.\.\/core|localStorage|sessionStorage/)
  }
})

test('wallet identity is rechecked and failures are distinct and sanitized', async () => {
  const wallet = { request: async ({ method }: { method: string }) => (method === 'eth_accounts' ? [b] : '0x61') }
  await checkWallet(wallet, b)
  await assert.rejects(checkWallet(wallet, a), /Wallet changed/)
  assert.match(explainError({ code: 4001 }), /rejected/)
  assert.match(explainError({ name: 'NotEntitledError' }), /Permission denied/)
  assert.match(explainError({ code: 429 }), /rate limit/)
  assert.doesNotMatch(explainError(Error('external data')), /external data|Permission denied/)
})

test('post-estimate chain changes, zero balance and cap all prevent signing', async () => {
  let chain = 97,
    gas = 10n,
    balance = 100n,
    called = 0
  const s = {
    account: a,
    signer: {
      provider: { getNetwork: async () => ({ chainId: 97n }) },
      getAddress: async () => a,
      sendTransaction: async () => {
        called++
        throw Error('unexpected')
      },
    },
    rpc: {
      send: async (method: string) =>
        method === 'eth_chainId'
          ? chain
          : method === 'eth_gasPrice'
            ? 1n
            : { number: 1, timestamp: Math.floor(Date.now() / 1000) },
      estimateGas: async () => {
        chain = 56
        return gas
      },
      getBalance: async () => balance,
    },
    cap: 50n,
  } as unknown as Session
  await assert.rejects(guardedWrite(s, 'test', { to: b }), /Switch/)
  chain = 97
  gas = 100n
  await assert.rejects(guardedWrite(s, 'test', { to: b }), /safety cap/)
  chain = 97
  gas = 10n
  balance = 0n
  await assert.rejects(guardedWrite(s, 'test', { to: b }), /Insufficient/)
  assert.equal(called, 0)
})

test('runtime verification masks only compiler-listed immutable references', async () => {
  const code = '0x12345678'
  assert.equal(normalizedHash(code, [{ start: 1, length: 2 }]), keccak256('0x12000078'))
  assert.throws(() => normalizedHash(code, [{ start: 4, length: 1 }]))
  for (const name of ['TierPactUSD', 'RoundFactory', 'RoundVault'] as const) {
    const file = 'artifacts/contracts/' + name + '.sol/' + name + '.json'
    const source = JSON.parse(readFileSync(file, 'utf8')).deployedBytecode as string
    const rpc = { getCode: async () => source } as unknown as JsonRpcProvider
    assert.equal(await checkCode(rpc, a, name), runtime[name].hash)
    await assert.rejects(checkCode(rpc, a, name, '0x00'), /hash mismatch/)
    const tampered = { getCode: async () => '0xff' + source.slice(4) } as unknown as JsonRpcProvider
    await assert.rejects(checkCode(tampered, a, name), /differs/)
  }
})

test('receipt verification binds events to the correct emitter', () => {
  const abi = new Interface(RoundVault)
  const log = abi.encodeEventLog(abi.getEvent('TierVerified')!, [8])
  const receipt = { logs: [{ ...log, address: a }] } as unknown as TransactionReceipt
  assert.equal(events(receipt, a, abi)[0].args.price, 8n)
  assert.deepEqual(events(receipt, b, abi), [])
})

test('a log limit retries only discovery, then verifies the vault receipt on the original RPC', async (t) => {
  const rpc = new JsonRpcProvider(endpoints[0], 97, { staticNetwork: true })
  t.after(() => rpc.destroy())
  const round = { id: 2, block: 1000, address: a, phase: 'Ready', tier: 10 } as Round
  const m = { rounds: [] } as unknown as Manifest
  const abi = new Interface(RoundVault)
  const event = abi.encodeEventLog(abi.getEvent('TierVerified')!, [10])
  const hash = '0x' + '3'.repeat(64)
  const receipt = { status: 1, blockNumber: 990, blockHash: 'canonical', hash, logs: [{ ...event, address: a }] }
  t.mock.method(rpc, 'getTransactionReceipt', async (tx: string) => {
    assert.equal(tx, hash)
    return receipt
  })
  t.mock.method(rpc, 'getBlock', async () => ({ hash: 'canonical', number: 990, timestamp: 1234 }))
  let chain = 97
  let fail = false
  let attempts = 0
  t.mock.method(JsonRpcProvider.prototype, 'send', async function (this: JsonRpcProvider, method: string) {
    if (method === 'eth_chainId') return this === rpc ? 97 : chain
    assert.equal(method, 'eth_getBlockByNumber')
    return { number: 1000, timestamp: Math.floor(Date.now() / 1000) }
  })
  t.mock.method(JsonRpcProvider.prototype, 'getLogs', async function (this: JsonRpcProvider, filter: unknown) {
    assert.deepEqual(filter, { address: a, fromBlock: 10, toBlock: 1000 })
    if (this === rpc) throw { error: { code: -32005 } }
    attempts++
    assert.equal(this._getConnection().url, endpoints[2])
    if (fail) throw Error('log reader unavailable')
    return [{ transactionHash: hash }, { transactionHash: hash }]
  })
  assert.deepEqual(await replay(rpc, m, round), [
    { action: 'TierVerified', address: a, hash, block: 990, timestamp: 1234 },
  ])
  receipt.blockHash = 'orphan'
  await assert.rejects(replay(rpc, m, round), /canonical/)
  fail = true
  await assert.rejects(replay(rpc, m, round), /log reader unavailable/)
  chain = 56
  await assert.rejects(replay(rpc, m, round), /Switch/)
  assert.equal(attempts, 3)
})
