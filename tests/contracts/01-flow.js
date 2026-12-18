const assert = require('node:assert/strict')
const { ethers } = require('hardhat')
const { scale, tx, setup, submit, settle, decrypt, balance, proof, fail } = require('./helpers.cjs')

describe('Single-credit lifecycle', () => {
  it('settles without a seller, pays before proof and spends once', async () => {
    const env = await setup(1)
    const {
      token,
      vault,
      seller,
      observer,
      buyers: [buyer],
    } = env
    await submit(vault, buyer, 1, 12)
    const entry = await vault.receipt(buyer.address)
    assert.equal(await decrypt(vault, buyer, entry.funded, 'ebool'), true)
    assert.equal(await decrypt(vault, buyer, entry.deposited), 12n * scale)
    assert.equal(entry.allocated, ethers.ZeroHash)
    await settle(env)
    assert.equal(await vault.verified(), false)
    await tx(vault.connect(buyer).withdrawRefund(), 'refund')
    await tx(vault.withdrawProceeds(), 'proceeds')
    assert.equal(await balance(token, seller), 12n * scale)
    assert.equal(await balance(token, buyer), 988n * scale)
    await fail(vault.connect(observer).redeemOne(), vault, 'Ineligible')
    for (const attempt of [1, 2]) {
      await tx(vault.connect(buyer).redeemOne(), 'redeem')
      const r = await vault.redemptions(buyer.address, attempt)
      for (const party of [seller, buyer]) {
        assert.equal(await decrypt(vault, party, r.success, 'ebool'), attempt === 1)
      }
      assert.equal(await decrypt(vault, buyer, (await vault.receipt(buyer.address)).credits, 'euint16'), 0n)
      await fail(vault.connect(observer).fulfill(buyer.address, attempt), vault, 'Ineligible')
      await tx(vault.fulfill(buyer.address, attempt))
      assert.equal((await vault.redemptions(buyer.address, attempt)).checkedIn, true)
      assert.equal((await tx(vault.fulfill(buyer.address, attempt))).logs.length, 0)
    }
    await fail(vault.fulfill(buyer.address, 3), vault, 'InvalidAttempt')
    const [price, signatures] = await proof(vault)
    assert.equal(price, 12n)
    await assert.rejects(vault.publishTier(10, signatures))
    await tx(vault.connect(observer).publishTier(price, signatures), 'verify')
    assert.equal(await vault.verified(), true)
    assert.equal(await vault.tier(), 12n)
    await fail(vault.publishTier(price, signatures), vault, 'WrongStage')
  })
})
