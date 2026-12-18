import { existsSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { bscTestnet } from '@zama-fhe/sdk/chains'
import { platform } from 'node:os'
const packages = JSON.parse(readFileSync('package.json'))
const version = process.versions.node.split('.').map(Number)
if (version[0] < 22 || (version[0] === 22 && version[1] < 13)) throw Error('Use Node 22.13+')
console.log('TierPact', packages.version, platform(), process.arch, process.version)
for (const [key, v] of Object.entries({ ...packages.dependencies, ...packages.devDependencies })) {
  const actual = JSON.parse(readFileSync('node_modules/' + key + '/package.json')).version
  if (actual !== v) throw Error('Run npm ci to restore ' + key)
}
const config = readFileSync('node_modules/@fhevm/solidity/config/ZamaConfig.sol', 'utf8').toLowerCase()
if (
  bscTestnet.id !== 97 ||
  ![bscTestnet.aclContractAddress, bscTestnet.kmsContractAddress].every((a) =>
    config.includes(a.toLowerCase()),
  )
)
  throw Error('Zama preset mismatch')
console.log('Locked dependencies present. BSC testnet 97 preset matches Solidity ACL and KMS.')
console.log(
  'Chromium',
  existsSync(chromium.executablePath()) ? 'installed' : 'use npx playwright install chromium',
)
console.log(
  'Public deployment manifest',
  existsSync('deployments/97.json') ? 'present, verify separately' : 'absent. Local checks available.',
)
console.log('No network writes. Run npm run preflight:bsc for network checks.')
