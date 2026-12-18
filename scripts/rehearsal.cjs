// In-memory Hardhat demonstration. This endpoint exists only in the loopback rehearsal server.
const { ethers, fhevm, network } = require('hardhat')
const { FhevmType } = require('@fhevm/hardhat-plugin')
async function main() {
  if (network.name !== 'hardhat' || (await ethers.provider.getNetwork()).chainId !== 31337n)
    throw Error('Only Hardhat is allowed')
  const users = (await ethers.getSigners()).slice(0, 5)
  const token = await ethers.deployContract('TierPactUSD')
  const factory = await ethers.deployContract('RoundFactory', [token.target])
  await factory.waitForDeployment()
  const latest = async () => ethers.provider.getBlock('latest')
  const mine = async (time) => {
    await network.provider.send('evm_setNextBlockTimestamp', [time])
    await network.provider.send('evm_mine')
  }
  const create = async (signer, product, duration) => {
    const id = Number(await factory.count())
    await (
      await factory.connect(signer).createRound(product, (await latest()).timestamp + duration * 60)
    ).wait()
    return id
  }
  const send = async (tx) => (await (await tx).wait()).hash
  const order = async (v, user, q, m) => {
    const data = await fhevm.createEncryptedInput(v.target, user.address).add16(q).add16(m).encrypt()
    return send(v.submitOrder(...data.handles, data.inputProof))
  }
  async function run({ role, method, args }) {
    const u = users[role]
    if (!u || !Number.isInteger(role) || !Array.isArray(args)) throw Error()
    const [id, x, y] = args
    const t = token.connect(u)
    if (method === 'account') return u.address
    if (method === 'launch') return create(u, id, x)
    if (method === 'claim') return send(t.claim())
    if (method === 'discover')
      return Array.from({ length: Number(await factory.count()) }, (_, i) => i).reverse()
    const v = await ethers.getContractAt('RoundVault', await factory.rounds(id), u)
    const b = await latest()
    const decrypt = async (h, width = 64) =>
      h === ethers.ZeroHash ? 0n : await fhevm.userDecryptEuint(FhevmType['euint' + width], h, v.target, u)
    const bool = (h) => fhevm.userDecryptEbool(h, v.target, u)
    const deadline = Number(await v.deadline())
    switch (method) {
      case 'accountState':
        return {
          claimed: await t.claimed(u.address),
          operator: await t.isOperator(u.address, v.target),
          ordered: await v.joined(u.address),
          attempts: Number(await v.attempts(u.address)),
        }
      case 'readRound':
      case 'verify': {
        const slots = Number(await v.slotCount())
        const events = await v.queryFilter('*')
        const records = []
        for (const e of events) {
          if (!e.fragment) continue
          const receipt = await e.getTransactionReceipt()
          if (receipt.status !== 1 || e.address !== v.target) throw Error()
          records.push({
            action: e.fragment.name,
            address: e.address,
            hash: e.transactionHash,
            block: e.blockNumber,
            timestamp: (await e.getBlock()).timestamp,
          })
        }
        return {
          id,
          address: v.target,
          seller: await v.seller(),
          token: await v.token(),
          product: await v.product(),
          symbol: await t.symbol(),
          decimals: Number(await t.decimals()),
          deadline,
          recoveryAt: Number(await v.recoveryAt()),
          slots,
          cursor: Number(await v.cursor()),
          refundCursor: Number(await v.refundCursor()),
          buyers: await Promise.all(Array.from({ length: slots }, (_, i) => v.buyers(i))),
          phase: ['Open', 'Allocating', 'Ready', 'Recovery'][Number(await v.stage())],
          tier: (await v.verified()) ? Number(await v.tier()) : null,
          block: b.number,
          timestamp: b.timestamp,
          records,
        }
      }
      case 'grant':
        return send(t.setOperator(v.target, Math.min(deadline, b.timestamp + 600)))
      case 'revoke':
        return send(t.setOperator(v.target, 0))
      case 'order':
        return order(v, u, Number(x), Number(y))
      case 'advance':
      case 'recover':
        return send(v.advance())
      case 'distribute':
        return send(v.distributeNextRefund())
      case 'redeem':
        return send(v.redeemOne())
      case 'withdrawRefund':
        return send(v.withdrawRefund())
      case 'withdrawProceeds':
        return send(v.withdrawProceeds())
      case 'fulfill':
        return send(v.fulfill(x, y))
      case 'checkedIn':
        return (await v.redemptions(x, y))[1]
      case 'attempts':
        return Number(await v.attempts(x))
      case 'redemption':
        return bool((await v.redemptions(x, y))[0])
      case 'publish': {
        const h = await v.tierHandle()
        const proof = await fhevm.publicDecrypt([h])
        return send(v.publishTier(proof.clearValues[h], proof.decryptionProof))
      }
      case 'receipt': {
        if (!(await v.joined(u.address))) throw Error()
        const r = await v.receipt(u.address)
        return {
          q: await decrypt(r.quantity, 16),
          m: await decrypt(r.ceiling, 16),
          paid: await decrypt(r.deposited),
          full: await bool(r.funded),
          qty: await decrypt(r.allocated, 16),
          charge: await decrypt(r.charge),
          refund: await decrypt(r.refund),
          remaining: await decrypt(r.remainingRefund),
          credits: await decrypt(r.credits, 16),
          attempts: Number(await v.attempts(u.address)),
        }
      }
      case 'sellerReceipt':
        return {
          proceeds: await decrypt(await v.sellerDue()),
          remaining: await decrypt(await v.sellerRemaining()),
        }
      case 'skip':
        await mine(x === 'recovery' ? Number(await v.recoveryAt()) : deadline)
        return true
      default:
        throw Error()
    }
  }
  const port = Number(process.env.REHEARSAL_PORT || 4188)
  const { createServer } = await import('vite')
  const server = await createServer({
    mode: 'rehearsal',
    server: { hmr: false, watch: null, port, strictPort: true, host: '127.0.0.1', cors: false },
    plugins: [
      {
        name: 'tierpact-rehearsal',
        configureServer(vite) {
          vite.middlewares.use('/__rehearsal', async (req, res) => {
            const host = '127.0.0.1:' + port
            if (
              req.method !== 'POST' ||
              req.headers.host !== host ||
              req.headers.origin !== 'http://' + host ||
              req.headers['content-type'] !== 'application/json'
            ) {
              res.writeHead(403)
              return res.end()
            }
            try {
              let body = ''
              for await (const chunk of req) {
                body += chunk
                if (body.length > 4096) throw Error()
              }
              const value = await run(JSON.parse(body))
              res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
              res.end(JSON.stringify(value, (_, x) => (typeof x === 'bigint' ? { uint: x.toString() } : x)))
            } catch {
              res.writeHead(409)
              res.end('Local contract call refused. Refresh the round and check permissions.')
            }
          })
        },
      },
    ],
  })
  await server.listen()
  server.printUrls()
}
// The Zama plugin provisions its in-process host only under the Hardhat test task.
it('Interactive local rehearsal server', async function () {
  this.timeout(0)
  await main()
  await new Promise(() => {})
})
