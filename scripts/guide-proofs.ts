import { readFileSync } from 'node:fs'
import type { Manifest, Round } from '../packages/sdk/evidence'

// Index the last public replay at build time. The guide never opens a provider.
export function guideProofs(read = (path: string) => readFileSync(path, 'utf8')) {
  try {
    const manifest: Manifest = JSON.parse(read('deployments/97.json'))
    const report: { chainId: number; verified: boolean; rounds: Round[] } = JSON.parse(
      read('evidence/bsc-verified.json'),
    )
    if (manifest.chainId !== 97 || report.chainId !== 97 || report.verified !== true) return []
    if (!/^0x[\da-f]{40}$/i.test(manifest.token.address)) return []
    const proofs = []
    const vaults = new Set<string>()
    for (const scenario of [99, 100] as const) {
      const entries = manifest.rounds.filter((r) => r.scenario === scenario)
      if (entries.length !== 1) return []
      const { id, address, txs } = entries[0]
      if (!Number.isSafeInteger(id) || id < 0 || !/^0x[\da-f]{40}$/i.test(address)) return []
      if (vaults.has(address.toLowerCase())) return []
      vaults.add(address.toLowerCase())
      const matches = report.rounds.filter((r) => r.id === id)
      if (matches.length !== 1) return []
      const round = matches[0]
      if (
        round.address !== address ||
        round.token !== manifest.token.address ||
        round.phase !== 'Ready' ||
        round.tier !== (scenario === 99 ? 10 : 8) ||
        round.slots !== 3 ||
        round.cursor !== 3
      )
        return []
      const events = round.records.filter((event) => event.action === 'TierVerified')
      if (events.length !== 1 || events[0].address !== address) return []
      const { hash, block } = events[0]
      if (
        typeof hash !== 'string' ||
        !/^0x[\da-f]{64}$/i.test(hash) ||
        !Array.isArray(txs) ||
        !txs.includes(hash) ||
        !Number.isSafeInteger(round.block) ||
        !Number.isSafeInteger(block) ||
        block <= 0 ||
        block > round.block
      )
        return []
      proofs.push({ id, scenario, tier: round.tier, hash, block })
    }
    return proofs[0].hash.toLowerCase() === proofs[1].hash.toLowerCase() ? [] : proofs
  } catch {
    // Missing or incomplete deployments still support the synthetic walkthrough.
    return []
  }
}
