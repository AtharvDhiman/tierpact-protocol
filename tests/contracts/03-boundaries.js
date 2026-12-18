const assert = require('node:assert/strict')
const { ethers, fhevm } = require('hardhat')
const {
  tx,
  scale,
  setup,
  now,
  at,
  deploy,
  create,
  approve,
  order,
  submit,
  settle,
  decrypt,
  balance,
  proof,
  fail,
} = require('./helpers.cjs')
const { localOnly, stored } = require('./harness.cjs')

describe('Binding, permission boundaries and public evidence', () => {
  it('pins terms per vault and rejects incorrect terms, accounts, duplicate slots and malformed proofs', async () => {
    const {
      token,
      factory,
      vault,
      seller,
      buyers: [a, b],
      deadline,
    } = await setup(2)
    assert.equal(await factory.count(), 1n)
    assert.equal(await factory.token(), token.target)
    assert.equal(await vault.token(), token.target)
    assert.equal(await vault.seller(), seller.address)
    assert.equal(await vault.product(), 'Demo compute credits')
    assert.equal(await vault.SCALE(), scale)
    assert.equal(await vault.CAPACITY(), 8n)
    assert.equal(await vault.deadline(), BigInt(deadline))
    assert.equal(await vault.recoveryAt(), BigInt(deadline + 86400))
    assert.equal(await vault.confidentialProtocolId(), ethers.MaxUint256)
    await assert.rejects(deploy('RoundFactory', seller.address))
    await assert.rejects(deploy('RoundFactory', vault.target))
    await assert.rejects(factory.createRound('', deadline))
    await assert.rejects(factory.createRound('x'.repeat(121), deadline))
    await assert.rejects(factory.createRound('x', await now()))
    await assert.rejects(factory.createRound('x', deadline + 30 * 86400))
    assert.equal(await factory.count(), 1n)
    const [q, m, p] = await order(vault, a, 40, 10)
    await fail(vault.submitOrder(q, m, p), vault, 'Ineligible')
    await fail(vault.connect(a).submitOrder(q, m, '0x'), vault, 'MissingProof')
    await assert.rejects(vault.connect(a).submitOrder(q, m, '0x01'))
    await assert.rejects(vault.connect(b).submitOrder(q, m, p))
    assert.equal(await vault.slotCount(), 0n)
    assert.equal(await vault.joined(b.address), false)
    assert.equal(await balance(token, a), 1000n * scale)

    const other = (await create(factory)).vault
    const input = await order(other, a, 20, 12)
    assert.equal(await token.isOperator(a.address, other.target), false)
    await assert.rejects(other.connect(a).submitOrder(...input))
    await approve(token, other, a, deadline)
    await assert.rejects(other.connect(a).submitOrder(q, m, p))
    await approve(token, vault, a, await now())
    await assert.rejects(vault.connect(a).submitOrder(q, m, p))
    assert.equal(await vault.slotCount(), 0n)
    assert.equal(await balance(token, a), 1000n * scale)
    await approve(token, vault, a, deadline)
    await tx(vault.connect(a).submitOrder(q, m, p))
    await fail(vault.connect(a).submitOrder(q, m, p), vault, 'Ineligible')
    await fail(submit(vault, a, 8, 12), vault, 'Ineligible')
    assert.equal(await vault.slotCount(), 1n)
    await approve(token, vault, a, 0)
    await tx(other.connect(a).submitOrder(...input))
    assert.equal(await balance(token, a), 360n * scale)
    const ownDeposit = (await vault.receipt(a.address)).deposited
    const { acl } = await localOnly()
    assert.equal(await acl.persistAllowed(ownDeposit, other.target), false)
    assert.equal(await decrypt(other, a, (await other.receipt(a.address)).deposited), 240n * scale)
    await settle({ vault, observer: b, deadline })
    await tx(vault.connect(a).withdrawRefund())
    assert.equal(await balance(token, a), 760n * scale)
    assert.equal(await other.stage(), 0n)
    await fail(other.connect(a).withdrawRefund(), other, 'WrongStage')
    assert.equal(await other.sellerDue(), ethers.ZeroHash)
  })

  it('uses exact deadline, hides intermediate aggregates and classifies SDK ACL refusals', async () => {
    const env = await setup(3)
    const {
      token,
      vault,
      seller,
      observer,
      buyers: [a, b, c],
      deadline,
    } = env
    await submit(vault, a, 40, 10)
    await fail(vault.advance(), vault, 'WrongStage')
    await fail(vault.connect(a).withdrawRefund(), vault, 'WrongStage')
    await fail(vault.withdrawProceeds(), vault, 'WrongStage')
    await fail(vault.connect(a).redeemOne(), vault, 'WrongStage')
    await fail(vault.distributeNextRefund(), vault, 'WrongStage')
    assert.equal(await vault.refundCursor(), 0n)
    const stale = await order(vault, c, 25, 8)
    await at(deadline - 1)
    await submit(vault, b, 35, 10)
    await at(deadline)
    await fail(vault.connect(c).submitOrder(...stale), vault, 'WrongStage')
    await tx(vault.connect(observer).advance())
    assert.equal(await vault.stage(), 1n)
    assert.equal(await vault.tierHandle(), ethers.ZeroHash)
    await tx(vault.connect(c).advance())
    assert.equal(await vault.cursor(), 1n)
    assert.equal((await vault.receipt(a.address)).charge, ethers.ZeroHash)
    assert.equal(await vault.sellerDue(), ethers.ZeroHash)
    const { acl } = await localOnly()
    for (const handle of [await stored(vault, '_provisional'), await stored(vault, '_price')]) {
      assert.equal(await acl.persistAllowed(handle, vault.target), true)
      assert.equal(await acl.isAllowedForDecryption(handle), false)
      for (const reader of [seller, observer, a, b])
        assert.equal(await acl.persistAllowed(handle, reader.address), false)
    }
    await fail(vault.publishTier(8, '0x'), vault, 'WrongStage')
    await fail(vault.withdrawProceeds(), vault, 'WrongStage')
    await tx(vault.connect(b).advance())
    await fail(vault.advance(), vault, 'WrongStage')

    const result = await vault.receipt(a.address)
    assert.equal(await decrypt(vault, a, result.ceiling, 'euint16'), 10n)
    for (const stranger of [b, seller, observer]) {
      await assert.rejects(
        decrypt(vault, stranger, result.ceiling, 'euint16'),
        /not authorized|not allowed|permission/i,
      )
    }
    await assert.rejects(
      decrypt(vault, a, await vault.sellerDue()),
      /not authorized|not allowed|permission/i,
    )
    assert.equal(await decrypt(vault, a, result.ceiling, 'euint16'), 10n)
    await assert.rejects(fhevm.publicDecrypt([result.charge]))
    await tx(vault.connect(a).redeemOne())
    const spent = await vault.redemptions(a.address, 1)
    assert.equal(await acl.persistAllowed(spent.success, seller.address), true)
    assert.equal(await acl.persistAllowed(spent.success, b.address), false)
    assert.equal(await acl.isAllowedForDecryption(spent.success), false)
    assert.equal(await balance(token, c), 1000n * scale)
  })

  it('binds the euint16 proof to one final handle even for two empty rounds in the same block', async () => {
    const first = await setup(0)
    const next = await create(first.factory)
    // Equal plaintext, same time and same parent block. Only the vault domain differs.
    await at(next.deadline)
    await ethers.provider.send('evm_setAutomine', [false])
    try {
      const a = await first.vault.advance({ gasLimit: 3_000_000 })
      const b = await next.vault.connect(first.observer).advance({ gasLimit: 3_000_000 })
      await ethers.provider.send('evm_mine', [])
      const [aReceipt, bReceipt] = await Promise.all([tx(a, 'freeze'), tx(b, 'freeze')])
      assert.equal(aReceipt.blockNumber, bReceipt.blockNumber)
    } finally {
      await ethers.provider.send('evm_setAutomine', [true])
    }
    const [price, p] = await proof(first.vault)
    assert.equal(price, 0n)
    assert.notEqual(await first.vault.tierHandle(), await next.vault.tierHandle())
    await assert.rejects(next.vault.publishTier(price, p))
    await assert.rejects(first.vault.publishTier(12, p))
    assert.equal(await first.vault.verified(), false)
    await tx(first.vault.publishTier(price, p))
    assert.equal(await first.vault.verified(), true)
    await tx(next.vault.publishTier(...(await proof(next.vault))))
    await tx(first.vault.withdrawProceeds())
    assert.equal(await balance(first.token, first.seller), 0n)
  })
})

describe('Recovery cutoff', () => {
  it('admits the last allocation one second before grace ends, then forbids cancellation', async () => {
    const {
      vault,
      deadline,
      observer,
      buyers: [buyer],
    } = await setup(1)
    await submit(vault, buyer, 60, 10)
    await at(deadline)
    await tx(vault.connect(observer).advance())
    assert.equal(await now(), deadline)
    const cutoff = await vault.recoveryAt()
    await at(cutoff - 1n)
    await tx(vault.connect(observer).advance())
    assert.equal(await vault.stage(), 2n)
    await at(cutoff)
    await fail(vault.advance(), vault, 'WrongStage')
    assert.equal((await proof(vault))[0], 10n)
  })

  it('invalidates provisional allocations at the exact cutoff and refunds each deposit only once', async () => {
    const {
      token,
      vault,
      deadline,
      buyers: [a, b],
      observer,
    } = await setup(2)
    await submit(vault, a, 60, 10)
    await submit(vault, b, 30, 12)
    await at(deadline)
    await tx(vault.advance())
    await tx(vault.advance())
    assert.equal(await vault.cursor(), 1n)
    await at(await vault.recoveryAt())
    await tx(vault.connect(observer).advance())
    assert.equal(await vault.stage(), 3n)
    assert.equal(await vault.cursor(), 1n)
    assert.equal(await vault.tierHandle(), ethers.ZeroHash)
    assert.equal(await vault.sellerDue(), ethers.ZeroHash)
    await fail(vault.advance(), vault, 'WrongStage')
    await fail(vault.publishTier(10, '0x'), vault, 'WrongStage')
    await fail(vault.withdrawProceeds(), vault, 'WrongStage')
    await fail(vault.connect(a).redeemOne(), vault, 'WrongStage')
    const before = await vault.receipt(a.address)
    assert.equal(before.allocated, ethers.ZeroHash)
    assert.equal(before.charge, ethers.ZeroHash)
    assert.equal(before.credits, ethers.ZeroHash)
    assert.equal(await decrypt(vault, a, before.remainingRefund), 600n * scale)
    await tx(vault.connect(observer).distributeNextRefund())
    await tx(vault.connect(a).withdrawRefund())
    await tx(vault.connect(b).withdrawRefund())
    await tx(vault.connect(observer).distributeNextRefund())
    for (const buyer of [a, b]) {
      assert.equal(await balance(token, buyer), 1000n * scale)
      assert.equal(await decrypt(vault, buyer, (await vault.receipt(buyer.address)).remainingRefund), 0n)
    }
  })
})
