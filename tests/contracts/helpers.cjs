const assert = require('node:assert/strict')
const { ethers, fhevm } = require('hardhat')
const { FhevmType } = require('@fhevm/hardhat-plugin')

const scale = 1_000_000n
const now = async () => (await ethers.provider.getBlock('latest')).timestamp
const at = (timestamp) => ethers.provider.send('evm_setNextBlockTimestamp', [Number(timestamp)])
async function tx(promise, step) {
  const receipt = await (await promise).wait()
  assert.equal(receipt.status, 1)
  if (step && process.env.TIERPACT_MEASURE === '1') {
    const { globalHCU, maxHCUDepth } = fhevm.computeTransactionHCU(receipt)
    console.info(JSON.stringify({ step, gas: String(receipt.gasUsed), globalHCU, maxHCUDepth }))
  }
  return receipt
}
async function deploy(name, ...params) {
  const dir = name === 'ShortToken' ? 'test/' : ''
  const contract = await ethers.deployContract(`contracts/${dir}${name}.sol:${name}`, params)
  await contract.waitForDeployment()
  return contract
}
async function setup(n = 3, kind = 'TierPactUSD') {
  const [seller, observer, ...wallets] = await ethers.getSigners()
  const buyers = wallets.slice(0, n)
  const token = await deploy(kind)
  const factory = await deploy('RoundFactory', token.target)
  for (const buyer of buyers) await tx(token.connect(buyer).claim())
  const { vault, deadline } = await create(factory)
  for (const buyer of buyers) await approve(token, vault, buyer, deadline)
  return { seller, observer, buyers, token, factory, vault, deadline }
}
async function approve(token, vault, buyer, expiry) {
  return tx(token.connect(buyer).setOperator(vault.target, expiry))
}
async function create(factory) {
  const deadline = (await now()) + 600
  const id = await factory.count()
  await tx(factory.createRound('Demo compute credits', deadline), 'create')
  const vault = await ethers.getContractAt('contracts/RoundVault.sol:RoundVault', await factory.rounds(id))
  return { vault, deadline }
}
async function order(vault, buyer, q, m) {
  const { handles, inputProof } = await fhevm
    .createEncryptedInput(vault.target, buyer.address)
    .add16(q)
    .add16(m)
    .encrypt()
  return [...handles, inputProof]
}
async function submit(vault, buyer, q, m) {
  return tx(vault.connect(buyer).submitOrder(...(await order(vault, buyer, q, m))), 'submitOrder')
}
async function settle({ vault, observer, deadline }) {
  await at(deadline)
  const runner = vault.connect(observer)
  await tx(runner.advance(), 'freeze')
  const n = await vault.slotCount()
  for (let i = 0n; i < n; ++i) {
    assert.equal(await vault.cursor(), i)
    await tx(runner.advance(), i + 1n === n ? 'finish' : 'allocate')
  }
  assert.equal(await vault.cursor(), n)
  assert.equal(await vault.stage(), 2n)
}
async function decrypt(contract, reader, handle, type = 'euint64') {
  if (type === 'ebool') return fhevm.userDecryptEbool(handle, contract.target, reader)
  return fhevm.userDecryptEuint(FhevmType[type], handle, contract.target, reader)
}
async function balance(token, user) {
  return decrypt(token, user, await token.confidentialBalanceOf(user.address))
}
async function proof(vault) {
  const handle = await vault.tierHandle()
  const { clearValues, decryptionProof } = await fhevm.publicDecrypt([handle])
  return [clearValues[handle], decryptionProof]
}
async function fail(promise, contract, name) {
  const selector = contract.interface.getError(name).selector
  return assert.rejects(promise, (e) => e.data === selector || e.message.includes(name))
}
module.exports = {
  scale,
  tx,
  now,
  at,
  deploy,
  setup,
  approve,
  create,
  order,
  submit,
  settle,
  decrypt,
  balance,
  proof,
  fail,
}
