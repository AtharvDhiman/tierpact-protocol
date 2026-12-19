import test from 'node:test'
import assert from 'node:assert/strict'
import { guideProofs } from '../scripts/guide-proofs'

test('the guide only publishes a matching pair of public testnet tier events in scenario order', () => {
  const token = '0x' + 'a'.repeat(40)
  const rounds = [100, 99].map((scenario, id) => ({
    id,
    scenario,
    address: '0x' + String(id + 1).repeat(40),
    txs: ['0x' + String(id + 1).repeat(64)],
  }))
  const manifest = { chainId: 97, token: { address: token }, rounds }
  const report = {
    chainId: 97,
    verified: true,
    rounds: rounds.map(({ id, scenario, address, txs }) => ({
      id,
      address,
      token,
      slots: 3,
      cursor: 3,
      tier: scenario === 99 ? 10 : 8,
      phase: 'Ready',
      block: 50,
      records: [{ action: 'TierVerified', address, hash: txs[0], block: 32 + id }],
    })),
  }
  const index = () =>
    guideProofs((path) => JSON.stringify(path.startsWith('deployments/') ? manifest : report))
  assert.deepEqual(index(), [
    { id: 1, scenario: 99, tier: 10, hash: rounds[1].txs[0], block: 33 },
    { id: 0, scenario: 100, tier: 8, hash: rounds[0].txs[0], block: 32 },
  ])
  assert.deepEqual(
    guideProofs(() => ''),
    [],
  )
  const row = report.rounds[0]
  for (const change of [
    { phase: 'Open' },
    { tier: 10 },
    { address: token },
    { token: row.address },
    { records: [] },
    { records: [{ ...row.records[0], hash: rounds[1].txs[0] }] },
  ]) {
    report.rounds[0] = { ...row, ...change }
    assert.deepEqual(index(), [])
  }
  report.rounds[0] = row
  report.chainId = 56
  assert.deepEqual(index(), [])
})
