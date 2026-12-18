// Test-only introspection of the official 31337 cleartext host. Never imported into app or SDK.
const assert = require('node:assert/strict')
const { artifacts, ethers, fhevm } = require('hardhat')
const solc = require('solc')

let slots
async function storageMap() {
  if (slots) return slots
  const source = 'contracts/RoundVault.sol'
  const { input } = await artifacts.getBuildInfo(source + ':RoundVault')
  const settings = { ...input.settings, outputSelection: { [source]: { RoundVault: ['storageLayout'] } } }
  const output = JSON.parse(solc.compile(JSON.stringify({ ...input, settings })))
  const layout = output.contracts[source].RoundVault.storageLayout.storage
  slots = Object.fromEntries(layout.map((x) => [x.label, BigInt(x.slot)]))
  return slots
}

async function localOnly() {
  assert.equal((await ethers.provider.getNetwork()).chainId, 31337n)
  assert.equal(fhevm.isCleartext, true)
  // Local addresses from the plugin's internal/constants.ts. Nothing here is a testnet endpoint.
  const db = new ethers.Contract(
    '0x6933Afcf0F4bCE1A611baD0A6FaafF0337a7ba1E',
    [
      'function IS_CLEARTEXT() view returns (bool)',
      'function has(bytes32) view returns (bool)',
      'function get(bytes32) view returns (uint256)',
    ],
    ethers.provider,
  )
  assert.equal(await db.IS_CLEARTEXT(), true)
  const acl = new ethers.Contract(
    '0x50157CFfD6bBFA2DECe204a89ec419c23ef5755D',
    [
      'function persistAllowed(bytes32,address) view returns (bool)',
      'function isAllowedForDecryption(bytes32) view returns (bool)',
    ],
    ethers.provider,
  )
  const caps = new ethers.Contract(
    '0x233ff88A48c172d29F675403e6A8e302b0F032D9',
    [
      'function getMaxHCUPerTx() view returns (uint48)',
      'function getMaxHCUDepthPerTx() view returns (uint48)',
      'function getBlockMeter() view returns (uint48,uint48)',
    ],
    ethers.provider,
  )
  return { db, acl, caps }
}

async function stored(vault, name, offset = 0n) {
  const map = await storageMap()
  return ethers.provider.getStorage(vault.target, map[name] + offset)
}

async function demand(env) {
  const { db, acl } = await localOnly()
  const values = []
  for (const offset of [0n, 1n, 2n]) {
    const handle = await stored(env.vault, '_demand', offset)
    assert.equal(await db.has(handle), true)
    assert.equal(await acl.persistAllowed(handle, env.vault.target), true)
    for (const reader of [env.seller, env.observer, ...env.buyers]) {
      assert.equal(await acl.persistAllowed(handle, reader.address), false)
    }
    assert.equal(await acl.isAllowedForDecryption(handle), false)
    values.push(await db.get(handle))
  }
  return values
}

module.exports = { demand, localOnly, stored }
