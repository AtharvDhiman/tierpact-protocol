const assert = require('node:assert/strict')
const { ethers, fhevm } = require('hardhat')
const { FhevmType } = require('@fhevm/hardhat-plugin')

describe('Zama local harness · cleartext only', function () {
  it('stores a permitted value across calls and moves real ERC-7984 ledger units', async function () {
    const [a, b] = await ethers.getSigners()
    assert.equal((await ethers.provider.getNetwork()).chainId, 31337n)
    const probe = await ethers.deployContract('Probe')
    await probe.waitForDeployment()
    await fhevm.assertCoprocessorInitialized(probe, 'Probe')
    assert.equal(await probe.confidentialProtocolId(), ethers.MaxUint256)
    const input = await fhevm.createEncryptedInput(probe.target, a.address).add16(27).encrypt()
    await (await probe.store(input.handles[0], input.inputProof)).wait()
    const handle = await probe.stored()
    assert.equal(await fhevm.userDecryptEuint(FhevmType.euint16, handle, probe.target, a), 27n)
    await assert.rejects(fhevm.userDecryptEuint(FhevmType.euint16, handle, probe.target, b))

    const token = await ethers.deployContract('contracts/TierPactUSD.sol:TierPactUSD')
    await token.waitForDeployment()
    assert.equal(await token.decimals(), 6n)
    assert.equal(await token.symbol(), 'tpUSD')
    assert.equal(await token.ALLOTMENT(), 1_000_000_000n)
    assert.equal(await token.MAX_CLAIMS(), 10_000n)
    await (await token.claim()).wait()
    await assert.rejects(
      token.claim(),
      (error) => error.data === token.interface.getError('Unavailable').selector,
    )
    const payment = await fhevm.createEncryptedInput(token.target, a.address).add64(300_000_000).encrypt()
    await (
      await token['confidentialTransfer(address,bytes32,bytes)'](
        b.address,
        payment.handles[0],
        payment.inputProof,
      )
    ).wait()
    for (const [user, expected] of [
      [a, 700_000_000n],
      [b, 300_000_000n],
    ]) {
      const balance = await token.confidentialBalanceOf(user.address)
      assert.equal(await fhevm.userDecryptEuint(FhevmType.euint64, balance, token.target, user), expected)
    }
  })
})
