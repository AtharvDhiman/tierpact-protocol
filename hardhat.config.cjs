require('@nomicfoundation/hardhat-ethers')
require('@fhevm/hardhat-plugin')
const { subtask } = require('hardhat/config')
const { TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD } = require('hardhat/builtin-tasks/task-names')

// Use npm's locked solc-js on both Windows and Linux. No binary download at compile time.
subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD).setAction(async ({ solcVersion }) => {
  const longVersion = require('solc').version()
  if (!longVersion.startsWith(solcVersion + '+')) throw Error('Installed solc version mismatch')
  return {
    compilerPath: require.resolve('solc/soljson.js'),
    isSolcJs: true,
    version: solcVersion,
    longVersion,
  }
})

module.exports = {
  solidity: {
    version: '0.8.30',
    settings: {
      evmVersion: 'cancun',
      optimizer: { enabled: true, runs: 200 },
      viaIR: true,
    },
  },
  paths: { tests: './tests/contracts' },
  networks: { hardhat: { chainId: 31337 } },
  mocha: { timeout: 120000 },
}
