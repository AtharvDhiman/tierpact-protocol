const assert = require('node:assert/strict')
const { ethers, fhevm } = require('hardhat')
const { reference } = require('tsx/cjs/api').require('../../packages/core/index.ts', __filename)
const { scale, tx, setup, submit, settle, decrypt, balance, proof, fail } = require('./helpers.cjs')
const { demand, localOnly } = require('./harness.cjs')

const examples = [
  {
    name: 99,
    q: 24n,
    d: [99n, 75n, 0n],
    deposit: 942n,
    price: 10n,
    fill: [40n, 35n, 0n],
    charge: [400n, 350n, 0n],
    refund: [0n, 0n, 192n],
    seller: 750n,
  },
  {
    name: 100,
    q: 25n,
    d: [100n, 75n, 0n],
    deposit: 950n,
    price: 8n,
    fill: [40n, 35n, 25n],
    charge: [320n, 280n, 200n],
    refund: [80n, 70n, 0n],
    seller: 800n,
  },
]

describe('Two independent campaigns', () => {
  for (const e of examples) {
    it(`${e.name} requested · every private row, allowance, public proof and realized balance`, async () => {
      const env = await setup()
      const { vault, token, seller, buyers, observer } = env
      const { acl, caps } = await localOnly()
      if (process.env.TIERPACT_MEASURE === '1') {
        console.info(
          JSON.stringify({
            step: 'limits',
            maxPerTx: Number(await caps.getMaxHCUPerTx()),
            depthLimit: Number(await caps.getMaxHCUDepthPerTx()),
          }),
        )
      }
      const orders = [
        { q: 40n, m: 10n },
        { q: 35n, m: 10n },
        { q: e.q, m: 8n },
      ]
      const expected = reference(orders, scale)
      assert.deepEqual(expected, {
        price: e.price,
        d: e.d,
        deposits: e.deposit * scale,
        seller: e.seller * scale,
        receipts: e.fill.map((qty, i) => ({
          qty,
          charge: e.charge[i] * scale,
          refund: e.refund[i] * scale,
        })),
      })
      for (const [i, user] of buyers.entries()) {
        const receipt = await submit(vault, user, orders[i].q, orders[i].m)
        const { globalHCU, maxHCUDepth } = fhevm.computeTransactionHCU(receipt)
        const [block, consumed] = await caps.getBlockMeter()
        assert.equal(block, BigInt(receipt.blockNumber))
        assert.equal(consumed, BigInt(globalHCU))
        assert.ok(globalHCU < (await caps.getMaxHCUPerTx()))
        assert.ok(maxHCUDepth < (await caps.getMaxHCUDepthPerTx()))
        assert.deepEqual(await demand(env), reference(orders.slice(0, i + 1)).d)
        const publicEvent = receipt.logs.find((l) => l.fragment?.name === 'OrderRecorded')
        assert.deepEqual([...publicEvent.args], [user.address, BigInt(i)])
      }
      assert.deepEqual(await demand(env), e.d)
      await settle(env)
      const [price, signatures] = await proof(vault)
      await tx(vault.connect(observer).publishTier(price, signatures))
      assert.equal(await vault.tier(), e.price)
      assert.equal(await acl.isAllowedForDecryption(await vault.tierHandle()), true)

      let admitted = 0n
      let charged = 0n
      let refundable = 0n
      for (const [i, user] of buyers.entries()) {
        const r = await vault.receipt(user.address)
        const paid = await decrypt(vault, user, r.deposited)
        admitted += paid
        charged += await decrypt(vault, user, r.charge)
        refundable += await decrypt(vault, user, r.refund)
        assert.equal(paid, orders[i].q * orders[i].m * scale)
        assert.equal(await decrypt(vault, user, r.ceiling, 'euint16'), orders[i].m)
        assert.equal(await decrypt(vault, user, r.quantity, 'euint16'), orders[i].q)
        assert.equal(await decrypt(vault, user, r.funded, 'ebool'), true)
        for (const h of [r.allocated, r.credits])
          assert.equal(await decrypt(vault, user, h, 'euint16'), e.fill[i])
        assert.equal(await decrypt(vault, user, r.charge), e.charge[i] * scale)
        for (const h of [r.refund, r.remainingRefund])
          assert.equal(await decrypt(vault, user, h), e.refund[i] * scale)
        for (const handle of new Set([...r])) {
          assert.equal(await acl.persistAllowed(handle, vault.target), true)
          assert.equal(await acl.isAllowedForDecryption(handle), false)
          for (const candidate of [...buyers, seller, observer]) {
            assert.equal(await acl.persistAllowed(handle, candidate.address), candidate === user)
          }
        }
        assert.equal(await balance(token, user), 1000n * scale - paid)
      }
      assert.equal(admitted, e.deposit * scale)
      assert.equal(admitted, charged + refundable)
      assert.equal(charged, e.seller * scale)
      const total = await vault.sellerDue()
      assert.equal(await decrypt(vault, seller, total), charged)
      assert.equal(await acl.isAllowedForDecryption(total), false)
      for (const reader of [...buyers, observer])
        assert.equal(await acl.persistAllowed(total, reader.address), false)
      await fail(vault.connect(observer).withdrawProceeds(), vault, 'Ineligible')
      await tx(vault.withdrawProceeds())
      await tx(vault.withdrawProceeds())
      assert.equal(await balance(token, seller), charged)
      assert.equal(await decrypt(vault, seller, await vault.sellerRemaining()), 0n)
      assert.equal(await decrypt(vault, seller, await vault.sellerDue()), charged)

      for (const [i, user] of buyers.entries()) {
        await tx(vault.connect(observer).distributeNextRefund())
        await tx(vault.connect(user).withdrawRefund())
        const final = await vault.receipt(user.address)
        assert.equal(await decrypt(vault, user, final.remainingRefund), 0n)
        assert.equal(await decrypt(vault, user, final.refund), e.refund[i] * scale)
        assert.equal(await balance(token, user), (1000n - e.charge[i]) * scale)
        assert.equal(await acl.persistAllowed(final.remainingRefund, seller.address), false)
      }
      await fail(vault.distributeNextRefund(), vault, 'WrongStage')
      assert.equal(await vault.refundCursor(), 3n)
      assert.equal(await token.confidentialBalanceOf(observer.address), ethers.ZeroHash)
      const { db } = await localOnly()
      assert.equal(await db.get(await token.confidentialBalanceOf(vault.target)), 0n)
    })
  }
})
