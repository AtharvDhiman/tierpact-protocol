import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { parseEther } from 'ethers'
import { explainError, insist, openRpc } from '../packages/sdk/safety'
import { initWallets, manifest, manifestPath, save } from './bsc-common'
import { preflight } from './bsc-preflight'
import { verify } from './bsc-verify'

async function main() {
  if (existsSync('.env.bsc')) loadEnvFile('.env.bsc')
  const [command, ...args] = process.argv.slice(2)
  insist(
    ['preflight', 'deploy', 'demo', 'verify'].includes(command),
    'Choose preflight, deploy, demo or verify.',
  )
  if (command === 'deploy' && args.length === 1 && args[0] === '--init-test-wallets') return initWallets()
  const mayWrite = command === 'deploy' || command === 'demo'
  const match = args.find((a) => /^--advance=\d+$/.test(a))
  insist(
    args.every((a) => mayWrite && (a === '--write' || (command === 'demo' && a === match))),
    'Invalid arguments. Writes require an explicit --write on deploy or demo.',
  )
  const write = mayWrite && args.includes('--write')
  const cap = parseEther(process.env.TP_MAX_TX_TBNB || '0.02')
  insist(
    cap > 0n && cap <= parseEther('0.05'),
    'Choose a per-transaction gas cap above 0 and at most 0.05 tBNB.',
  )
  const existing = command === 'verify' ? manifest() : undefined
  if (!write && mayWrite)
    console.log(
      'DRY RUN • No signatures or transactions. Manifest:',
      existsSync(manifestPath) ? 'present' : 'absent',
    )
  const rpc = await openRpc(process.env.TP_RPC)
  try {
    if (existing) {
      const result = await verify(rpc, existing)
      save('evidence/bsc-verified.json', result)
      console.log('Public chain 97 checks passed.', result.scope)
      return
    }
    const report = await preflight(rpc, cap, command === 'preflight')
    if (command === 'preflight') save('evidence/bsc-preflight.json', report)
    console.log(JSON.stringify(report, null, 2))
    if (!write) {
      if (command === 'preflight' && report.blockers.length) process.exitCode = 2
      return
    }
    const { run } = await import('./bsc-run')
    await run(rpc, cap, command, match ? Number(match.split('=')[1]) : undefined)
  } finally {
    rpc.destroy()
  }
}

main().catch((error) => {
  // Never serialize providers, signer objects, transaction data, decrypt results or SDK errors.
  console.error('Blocked.', explainError(error))
  process.exitCode = 1
})
