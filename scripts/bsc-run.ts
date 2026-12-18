import { existsSync } from 'node:fs'
import { Contract, type JsonRpcProvider } from 'ethers'
import { reference, showcase } from '../packages/core'
import { RoundFactory } from '../packages/sdk/abi'
import { TierPact } from '../packages/sdk/client'
import {
  checkCode,
  events,
  factoryInterface,
  validateDeployment,
  type Campaign,
  type Deployment,
  type Manifest,
} from '../packages/sdk/evidence'
import { loadNode } from '../packages/sdk/node'
import {
  explorer,
  guardedWrite,
  insist,
  latest,
  same,
  validateSession,
  type Session,
} from '../packages/sdk/safety'
import {
  addresses,
  confirmed,
  deployment,
  loadJournal,
  manifest,
  manifestPath,
  once,
  save,
  session,
  type Journal,
} from './bsc-common'
import { verify } from './bsc-verify'

async function deploy(s: Session, j: Journal) {
  if (existsSync(manifestPath)) {
    await validateDeployment(s.rpc, manifest())
    console.log('Verified existing factory. No replacement.')
    return
  }
  async function create(name: 'TierPactUSD' | 'RoundFactory', ...args: string[]): Promise<Deployment> {
    const receipt = await once(s, j, 'deploy-' + name, async () => {
      const { data } = await deployment(name, ...args)
      return (await guardedWrite(s, 'deploy ' + name, { data })).hash
    })
    const address = receipt.contractAddress
    insist(address, 'Deployment did not create a contract.')
    return {
      address,
      hash: receipt.hash,
      block: receipt.blockNumber,
      codeHash: await checkCode(s.rpc, address, name),
      url: explorer + '/address/' + address,
    }
  }
  const token = await create('TierPactUSD')
  const factory = await create('RoundFactory', token.address)
  const m: Manifest = {
    version: 1,
    chainId: 97,
    abi: 'tierpact-v1',
    build: 'tierpact-protocol 1.0.0 • solc 0.8.30 Cancun viaIR 200',
    token,
    factory,
    provenance: 'TierPact Test USD • tpUSD • 6 decimals • capped OpenZeppelin ERC-7984 • no value',
    rounds: [],
  }
  await validateDeployment(s.rpc, m)
  save(manifestPath, m)
  console.log('Confirmed token and factory on chain 97.', manifestPath)
}

async function launch(s: Session, j: Journal, m: Manifest, scenario: 99 | 100) {
  const existing = m.rounds.find((x) => x.scenario === scenario)
  if (existing) {
    insist(same(existing.seller, s.account), 'Use the original showcase seller.')
    return existing
  }
  const product = 'TierPact • synthetic compute credits • ' + scenario
  const receipt = await once(s, j, 'launch-' + scenario, async () => {
    const { timestamp } = await latest(s.rpc)
    const data = factoryInterface.encodeFunctionData('createRound', [product, timestamp + 1200])
    return (await guardedWrite(s, 'createRound', { to: m.factory.address, data })).hash
  })
  const created = events(receipt, m.factory.address, factoryInterface).find((e) => e.name === 'RoundCreated')
  insist(created && same(created.args.seller, s.account), 'Round creation missing from factory.')
  const { vault: address, id, deadline } = created.args
  const factory = new Contract(m.factory.address, RoundFactory, s.rpc)
  insist(same(await factory.rounds(id), address), 'Unexpected vault registry entry.')
  const campaign: Campaign = {
    id: Number(id),
    address,
    product,
    seller: s.account,
    scenario,
    deadline: Number(deadline),
    block: receipt.blockNumber,
    hash: receipt.hash,
    codeHash: await checkCode(s.rpc, address, 'RoundVault'),
    url: explorer + '/address/' + address,
    txs: [],
  }
  m.rounds.push(campaign)
  save(manifestPath, m)
  return campaign
}

async function advance(
  c: TierPact,
  s: Session,
  id: number,
  step: (key: string, run: () => Promise<string>) => Promise<void>,
) {
  for (let n = 0; n <= 9; n++) {
    const r = await c.readRound(id)
    if (r.phase === 'Ready' || r.phase === 'Recovery') return r
    insist(r.timestamp >= r.deadline, 'Round still open. Rerun at the chain deadline.')
    const key = 'advance-' + r.phase + '-' + r.cursor
    if (r.timestamp >= r.recoveryAt) await step('recover', () => c.recover(id))
    else await step(key, () => c.advance(id))
    await validateSession(s)
  }
  throw Error('No cursor progress.')
}

export async function run(rpc: JsonRpcProvider, cap: bigint, command: string, advanceId?: number) {
  const accounts = addresses()
  insist(accounts, 'No dedicated test accounts. Initialize with npm run deploy:bsc -- --init-test-wallets.')
  const state = loadJournal(accounts)
  const seller = await session(rpc, 'seller', state, cap)
  if (command === 'deploy') return deploy(seller, state)
  const m = manifest()
  const merchant = await TierPact.connect(m, rpc, loadNode, seller)
  if (advanceId !== undefined) {
    const result = await advance(merchant, seller, advanceId, async (key, run) => {
      const receipt = await once(seller, state, 'manual-' + advanceId + '-' + key, run)
      const campaign = m.rounds.find((c) => c.id === advanceId)
      if (campaign && !campaign.txs.includes(receipt.hash)) {
        campaign.txs.push(receipt.hash)
        save(manifestPath, m)
      }
    })
    console.log('Round', advanceId, result.phase, result.cursor)
    return
  }
  const buyers = await Promise.all(
    (['A', 'B', 'C'] as const).map(async (role) => {
      const s = await session(rpc, role, state, cap)
      const c = await TierPact.connect(m, rpc, loadNode, s)
      return { s, c, role }
    }),
  )
  // An identical, fixed grant for every buyer precedes both rounds.
  const { token } = await validateDeployment(rpc, m)
  for (const { s, c, role } of buyers) {
    if (!(await token.claimed(s.account))) await once(s, state, 'claim-' + role, () => c.claim())
    insist(await token.claimed(s.account), 'Test claim unconfirmed.')
  }
  const scale = 1_000_000n
  for (const scenario of [99, 100] as const) {
    const campaign = await launch(seller, state, m, scenario)
    const { id } = campaign
    const orders = showcase(scenario)
    const expected = reference(orders, scale)
    const prefix = campaign.address.toLowerCase() + '/'
    const remember = async (hash: string) => {
      if (!campaign.txs.includes(hash)) {
        const receipt = await confirmed(rpc, hash)
        insist(receipt.to && same(receipt.to, campaign.address), 'Wrong checkpoint target.')
        campaign.txs.push(hash)
        save(manifestPath, m)
      }
    }
    // Recover a transaction confirmed between saving its hash and saving the manifest.
    for (const [key, hash] of Object.entries(state.sent)) if (key.startsWith(prefix)) await remember(hash)
    const step = async (s: Session, key: string, run: () => Promise<string>) =>
      remember((await once(s, state, prefix + key, run)).hash)
    const stepSeller = (key: string, run: () => Promise<string>) => step(seller, key, run)
    for (const [i, { s, c, role }] of buyers.entries()) {
      const status = await c.accountState(id)
      if (!status.ordered) {
        const r = await c.readRound(id)
        insist(
          r.timestamp < r.deadline && r.phase === 'Open',
          'Incomplete showcase at deadline. Advance to settle or recover separately.',
        )
        if (!status.operator) {
          const base = 'grant-' + campaign.address + '-' + role + '-'
          const refresh = Object.keys(state.sent).filter((k) => k.startsWith(base)).length
          await once(s, state, base + refresh, () => c.grant(id))
        }
        await step(s, 'order-' + role, () => c.order(id, orders[i].q, orders[i].m))
      }
      const own = await c.receipt(id)
      const { q, m: ceiling } = orders[i]
      insist(
        own.full && own.paid === q * ceiling * scale && own.q === q && own.m === ceiling,
        'Private escrow mismatch. Halted before continuing.',
      )
    }
    const publicRound = await merchant.readRound(id)
    insist(
      publicRound.slots === 3,
      'Unexpected participation in the public showcase. Use manual advancement.',
    )
    console.log('Waiting for BSC deadline', new Date(campaign.deadline * 1000).toISOString())
    for (let head = await latest(rpc); head.timestamp < campaign.deadline; head = await latest(rpc)) {
      await new Promise((resolve) =>
        setTimeout(resolve, Math.min(30000, (campaign.deadline - head.timestamp) * 1000)),
      )
    }
    const r = await advance(merchant, seller, id, stepSeller)
    insist(r.phase === 'Ready', 'Recovery active. Buyers may independently withdraw actual deposits.')
    for (const [i, { s, c, role }] of buyers.entries()) {
      await step(s, 'refund-' + role, () => c.withdrawRefund(id))
      const own = await c.receipt(id)
      const row = expected.receipts[i]
      insist(
        own.qty === row.qty && own.charge === row.charge && own.refund === row.refund && own.remaining === 0n,
        'Private allocation or withdrawal mismatch.',
      )
    }
    await stepSeller('proceeds', () => merchant.withdrawProceeds(id))
    const net = await merchant.sellerReceipt(id)
    insist(net.proceeds === expected.seller && net.remaining === 0n, 'Private proceeds mismatch.')
    const buyer = buyers[0]
    await step(buyer.s, 'redeem', () => buyer.c.redeem(id))
    insist(
      (await buyer.c.redemption(id, buyer.s.account, 1)) &&
        (await merchant.redemption(id, buyer.s.account, 1)),
      'Redemption not privately confirmed.',
    )
    await stepSeller('check-in', () => merchant.fulfill(id, buyer.s.account, 1))
    const receipt = await buyer.c.receipt(id)
    insist(receipt.attempts === 1 && receipt.credits + 1n === receipt.qty, 'Credit debit mismatch.')
    // Proof publication is last and cannot hold up any payout.
    if ((await merchant.readRound(id)).tier === null) await stepSeller('publish', () => merchant.publish(id))
    insist(
      (await merchant.readRound(id)).tier === Number(expected.price),
      'Public tier differs from the declared scenario.',
    )
  }
  const both = ([99, 100] as const).map((n) => reference(showcase(n), scale))
  for (const [i, { c }] of buyers.entries()) {
    const charges = both.reduce((total, row) => total + row.receipts[i].charge, 0n)
    insist((await c.balance()) === 1000n * scale - charges, 'Private closing buyer balance mismatch.')
  }
  insist((await merchant.balance()) === both[0].seller + both[1].seller, 'Private merchant balance mismatch.')
  console.log('Authorized private assertions passed. No clear receipts saved.')
  save('evidence/bsc-verified.json', await verify(rpc, m))
}
