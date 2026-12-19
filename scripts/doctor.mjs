import assert from 'node:assert/strict'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { chromium } from '@playwright/test'
import { bscTestnet } from '@zama-fhe/sdk/chains'
import { platform } from 'node:os'
const packages = JSON.parse(readFileSync('package.json'))
const require = createRequire(import.meta.url)
const adapters = new Map([
  ['@ethersproject/abi', ['hardhat', 'packages/hardhat-abi']],
  ['lodash.isequal', ['@nomicfoundation/hardhat-ethers', 'packages/hardhat-event-equality']],
])
const version = process.versions.node.split('.').map(Number)
if (version[0] < 22 || (version[0] === 22 && version[1] < 13)) throw Error('Use Node 22.13+')
console.log('TierPact', packages.version, platform(), process.arch, process.version)
for (const [key, v] of Object.entries({ ...packages.dependencies, ...packages.devDependencies })) {
  const adapter = adapters.get(key)
  if (adapter) {
    const [consumer, dir] = adapter
    const fromConsumer = createRequire(require.resolve(consumer))
    assert.equal(v, 'file:' + dir)
    assert.equal(realpathSync(fromConsumer.resolve(key)), realpathSync(dir + '/index.cjs'))
    continue
  }
  const actual = JSON.parse(readFileSync('node_modules/' + key + '/package.json')).version
  if (actual !== v) throw Error('Run npm ci to restore ' + key)
}
// Exercise the same ABI calls used in Hardhat 2's error formatter.
const { AbiHelpers } = require('hardhat/internal/util/abi-helpers')
const inputs = [{ type: 'address' }, { type: 'uint256' }]
assert.equal(AbiHelpers.computeSelector('transfer', inputs)?.toString('hex'), 'a9059cbb')
assert.equal(AbiHelpers.isValidCalldata(inputs, new Uint8Array(64)), true)
assert.equal(AbiHelpers.isValidCalldata(inputs, new Uint8Array(32)), false)
const equal = require('lodash.isequal')
assert.equal(equal({ topics: [['a', 'b']] }, { topics: [['a', 'b']] }), true)
assert.equal(equal({ topics: ['a'] }, { topics: ['b'] }), false)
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
