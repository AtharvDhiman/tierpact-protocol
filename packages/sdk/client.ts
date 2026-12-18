import { Contract, getAddress, type JsonRpcProvider } from 'ethers'
import { RoundVault } from './abi'
import { encrypt, decrypt, tierProof, type LoadRelayer } from './crypto'
import {
  checkCode,
  events,
  factoryInterface,
  parseManifest,
  replay,
  validateDeployment,
  type Manifest,
  type Round,
} from './evidence'
import { estimateMaximum, guardedWrite, insist, latest, same, validateSession, type Session } from './safety'

export type Receipt = {
  q: bigint
  m: bigint
  paid: bigint
  full: boolean
  qty: bigint
  charge: bigint
  refund: bigint
  remaining: bigint
  credits: bigint
  attempts: number
}
export type SellerReceipt = { proceeds: bigint; remaining: bigint }
export type EncryptedOrder = Awaited<ReturnType<typeof encrypt>>
type Contracts = Awaited<ReturnType<typeof validateDeployment>>

export class TierPact {
  private constructor(
    private readonly manifest: Manifest,
    private readonly rpc: JsonRpcProvider,
    private readonly crypto: LoadRelayer,
    private readonly contracts: Contracts,
    private readonly session?: Session,
  ) {}
  static async connect(input: unknown, rpc: JsonRpcProvider, crypto: LoadRelayer, session?: Session) {
    const m = parseManifest(input)
    if (session) {
      insist(session.rpc === rpc, 'RPC mismatch.')
      await validateSession(session)
    }
    return new TierPact(m, rpc, crypto, await validateDeployment(rpc, m), session)
  }
  get account() {
    return this.session?.account
  }
  private signed() {
    insist(this.session, 'Connect a testnet wallet.')
    return this.session
  }
  private async send(contract: Contract, method: string, args: readonly unknown[] = []) {
    return guardedWrite(this.signed(), method, {
      to: await contract.getAddress(),
      data: contract.interface.encodeFunctionData(method, args),
    })
  }
  async discover() {
    await latest(this.rpc)
    const n = Number(await this.contracts.factory.count())
    insist(Number.isSafeInteger(n) && n >= 0, 'Invalid registry size.')
    return Array.from({ length: Math.min(n, 1000) }, (_, i) => n - 1 - i)
  }
  private async vault(id: number) {
    insist(Number.isSafeInteger(id) && id >= 0, 'Invalid round ID.')
    const address: string = await this.contracts.factory.rounds(id)
    const v = new Contract(address, RoundVault, this.rpc)
    const entry = this.manifest.rounds.find((row) => row.id === id)
    if (entry) insist(same(address, entry.address), 'Registry address mismatch.')
    const [, token, protocol] = await Promise.all([
      checkCode(this.rpc, address, 'RoundVault', entry?.codeHash),
      v.token(),
      v.confidentialProtocolId(),
    ])
    insist(same(token, this.manifest.token.address) && protocol === 10001n, 'Invalid payment token or protocol.')
    return v
  }
  async readRound(id: number): Promise<Round> {
    const { block, timestamp } = await latest(this.rpc)
    const v = await this.vault(id)
    const tag = { blockTag: block }
    const [
      seller,
      product,
      deadline,
      recoveryAt,
      stage,
      cursor,
      refundCursor,
      slots,
      verified,
      tier,
      capacity,
      scale,
    ] = await Promise.all([
      v.seller(tag),
      v.product(tag),
      v.deadline(tag),
      v.recoveryAt(tag),
      v.stage(tag),
      v.cursor(tag),
      v.refundCursor(tag),
      v.slotCount(tag),
      v.verified(tag),
      v.tier(tag),
      v.CAPACITY(tag),
      v.SCALE(tag),
    ])
    insist(
      slots <= 8n &&
        cursor <= slots &&
        refundCursor <= slots &&
        capacity === 8n &&
        scale === 1_000_000n &&
        recoveryAt === deadline + 86400n &&
        stage <= 3n,
      'Inconsistent vault state.',
    )
    insist(!verified || (stage === 2n && [0n, 8n, 10n, 12n].includes(tier)), 'Invalid public tier state.')
    const buyers: string[] = await Promise.all(Array.from({ length: Number(slots) }, (_, i) => v.buyers(i, tag)))
    return {
      id,
      block,
      timestamp,
      seller,
      product,
      address: await v.getAddress(),
      token: this.manifest.token.address,
      symbol: 'tpUSD',
      decimals: 6,
      buyers,
      deadline: Number(deadline),
      recoveryAt: Number(recoveryAt),
      slots: Number(slots),
      cursor: Number(cursor),
      refundCursor: Number(refundCursor),
      phase: (['Open', 'Allocating', 'Ready', 'Recovery'] as const)[Number(stage)],
      tier: verified ? Number(tier) : null,
      records: [],
    }
  }
  async verify(id: number): Promise<Round> {
    const round = await this.readRound(id)
    return { ...round, records: await replay(this.rpc, this.manifest, round) }
  }
  async accountState(id: number) {
    const s = this.signed()
    await validateSession(s)
    const v = await this.vault(id)
    const [claimed, operator, ordered, attempts] = await Promise.all([
      this.contracts.token.claimed(s.account),
      this.contracts.token.isOperator(s.account, await v.getAddress()),
      v.joined(s.account),
      v.attempts(s.account),
    ])
    return {
      claimed: Boolean(claimed),
      operator: Boolean(operator),
      ordered: Boolean(ordered),
      attempts: Number(attempts),
    }
  }
  async launch(product: string, minutes: number) {
    insist(
      Number.isSafeInteger(minutes) &&
        minutes > 0 &&
        minutes <= 43200 &&
        product.trim() &&
        new TextEncoder().encode(product).length <= 120,
      'Use a product of 1–120 UTF-8 bytes and 1 minute to 30 days.',
    )
    const { timestamp } = await latest(this.rpc)
    const receipt = await this.send(this.contracts.factory, 'createRound', [product, timestamp + minutes * 60])
    const created = events(receipt, this.manifest.factory.address, factoryInterface).find(
      (e) => e.name === 'RoundCreated',
    )
    insist(
      created && same(created.args.seller, this.signed().account),
      'Round creation not confirmed. Refresh before retrying.',
    )
    return Number(created.args.id)
  }
  async claim() {
    const token = this.contracts.token
    insist(!(await token.claimed(this.signed().account)), 'This wallet already received its test allotment.')
    insist((await token.claims()) < (await token.MAX_CLAIMS()), 'The test faucet has reached its cap.')
    return (await this.send(token, 'claim')).hash
  }
  private async openSlot(id: number) {
    const round = await this.readRound(id)
    const account = this.signed().account
    insist(
      round.phase === 'Open' && round.timestamp < round.deadline,
      'Order deadline passed. Refresh to see the next step.',
    )
    insist(!same(account, round.seller), 'Use a buyer account distinct from the seller.')
    insist(!round.buyers.some((b) => same(b, account)), 'An order is already recorded. Unlock your receipt.')
    insist(round.slots < 8, 'All buyer slots are taken.')
    return round
  }
  async grant(id: number) {
    const r = await this.openSlot(id)
    return (
      await this.send(this.contracts.token, 'setOperator', [r.address, Math.min(r.timestamp + 600, r.deadline)])
    ).hash
  }
  async revoke(id: number) {
    return (await this.send(this.contracts.token, 'setOperator', [await (await this.vault(id)).getAddress(), 0]))
      .hash
  }
  async prepareOrder(id: number, q: bigint, m: bigint) {
    estimateMaximum(q, m)
    const r = await this.openSlot(id)
    return encrypt(this.signed(), this.crypto, r.address, q, m)
  }
  async submit(id: number, sealed: EncryptedOrder) {
    const r = await this.openSlot(id)
    const account = this.signed().account
    insist(
      same(sealed.account, account) && same(sealed.vault, r.address),
      'Re-encrypt with the correct wallet and vault.',
    )
    insist(
      await this.contracts.token.isOperator(account, r.address),
      'Operator permission missing or expired. Review and grant access again.',
    )
    return (await this.send(await this.vault(id), 'submitOrder', [...sealed.handles, sealed.proof])).hash
  }
  async order(id: number, q: bigint, m: bigint) {
    return this.submit(id, await this.prepareOrder(id, q, m))
  }
  private async action(id: number, method: string, args: readonly unknown[] = []) {
    return (await this.send(await this.vault(id), method, args)).hash
  }
  async advance(id: number) {
    const r = await this.readRound(id)
    insist(
      r.timestamp >= r.deadline && (r.phase === 'Open' || r.phase === 'Allocating'),
      'Refresh the deadline and phase before advancing.',
    )
    return this.action(id, 'advance')
  }
  async recover(id: number) {
    const r = await this.readRound(id)
    insist(r.timestamp >= r.recoveryAt, 'The recovery grace period has not elapsed.')
    return this.advance(id)
  }
  async publish(id: number) {
    const r = await this.readRound(id)
    insist(r.phase === 'Ready' && r.tier === null, 'A tier proof is not required at this stage.')
    const v = await this.vault(id)
    const args = await tierProof(this.signed(), this.crypto, await v.tierHandle())
    return (await this.send(v, 'publishTier', args)).hash
  }
  withdrawRefund(id: number) {
    return this.action(id, 'withdrawRefund')
  }
  withdrawProceeds(id: number) {
    return this.action(id, 'withdrawProceeds')
  }
  distribute(id: number) {
    return this.action(id, 'distributeNextRefund')
  }
  redeem(id: number) {
    return this.action(id, 'redeemOne')
  }
  fulfill(id: number, buyer: string, attempt: number) {
    return this.action(id, 'fulfill', [getAddress(buyer), attempt])
  }
  async attempts(id: number, buyer: string) {
    return Number(await (await this.vault(id)).attempts(getAddress(buyer)))
  }
  async checkedIn(id: number, buyer: string, attempt: number) {
    return Boolean((await (await this.vault(id)).redemptions(getAddress(buyer), attempt)).checkedIn)
  }
  async redemption(id: number, buyer: string, attempt: number) {
    const s = this.signed()
    const v = await this.vault(id)
    insist(
      same(s.account, buyer) || same(s.account, await v.seller()),
      'Only the buyer or seller can unlock this result.',
    )
    const { success } = await v.redemptions(getAddress(buyer), attempt)
    insist(BigInt(success) !== 0n, 'This attempt does not exist.')
    return (await decrypt(s, this.crypto, await v.getAddress(), [success]))[0] === 1n
  }
  async receipt(id: number): Promise<Receipt> {
    const s = this.signed()
    const v = await this.vault(id)
    const { block } = await validateSession(s)
    const [row, count] = await Promise.all([
      v.receipt(s.account, { blockTag: block }),
      v.attempts(s.account, { blockTag: block }),
    ])
    insist(BigInt(row.quantity) !== 0n, 'No order for this wallet.')
    const [q, m, paid, funded, qty, charge, refund, remaining, credits] = await decrypt(
      s,
      this.crypto,
      await v.getAddress(),
      Array.from(row),
    )
    return { q, m, paid, full: funded === 1n, qty, charge, refund, remaining, credits, attempts: Number(count) }
  }
  async sellerReceipt(id: number): Promise<SellerReceipt> {
    const s = this.signed()
    const v = await this.vault(id)
    insist(
      same(await v.seller(), s.account) && (await v.stage()) === 2n,
      'Final proceeds are restricted to the seller after settlement.',
    )
    const handles = await Promise.all([v.sellerDue(), v.sellerRemaining()])
    const [proceeds, remaining] = await decrypt(s, this.crypto, await v.getAddress(), handles)
    return { proceeds, remaining }
  }
  async balance() {
    const s = this.signed()
    const h = await this.contracts.token.confidentialBalanceOf(s.account)
    if (BigInt(h) === 0n) return 0n
    return (await decrypt(s, this.crypto, this.manifest.token.address, [h]))[0]
  }
}
