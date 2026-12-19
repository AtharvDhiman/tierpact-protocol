import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronDown, Globe, LockKeyhole, ScanLine } from 'lucide-react'
import { type Example, reference, showcase } from '../../../packages/core/index'
import { explorer } from './session'
import './guide.css'

const examples = [99, 100, 'no-sale'] as const
const viewers = ['Public', 'Buyer A', 'Buyer B', 'Buyer C', 'Seller'] as const
type Viewer = (typeof viewers)[number]
const units = (v: bigint) => v + ' tpUSD'
const sample = (key: Example) => {
  const orders = showcase(key)
  const result = reference(orders)
  const filled = result.receipts.reduce((sum, r) => sum + r.qty, 0n)
  return { ...result, orders, filled }
}
type Sample = ReturnType<typeof sample>
const before = sample(99)
const after = sample(100)
const proofRecords: { id: number; scenario: number; tier: number; hash: string; block: number }[] =
  import.meta.env.PROJECT_PROOFS
const docs = 'https://github.com/AtharvDhiman/tierpact-protocol/blob/main/docs/'

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children} <ArrowUpRight size={15} aria-hidden="true" />
    </a>
  )
}

function ExampleOrder({ example, result }: { example: Example; result: Sample }) {
  const [requested, atTen] = result.d
  return (
    <div aria-live="polite" aria-atomic="true">
      <div className="guide-total">
        <strong>
          {String(result.filled)} <span>/ {String(requested)} filled</span>
        </strong>
        <b>{result.price ? units(result.price) + ' each' : 'No sale'}</b>
      </div>
      <div className="guide-grid" aria-hidden="true">
        {Array.from({ length: 100 }, (_, index) => (
          <i key={index} data-fill={index < result.filled ? 'sold' : index < requested ? 'out' : 'empty'} />
        ))}
      </div>
      <div className="guide-legend">
        <span>Filled · {String(result.filled)}</span>
        <span>Unfilled · {String(requested - result.filled)}</span>
        <span>Gap to 100 · {String(100n - requested)}</span>
      </div>
      <p>
        {example === 99
          ? 'C wants 24 credits and caps the price at 8. The group falls one short of 100 at that price. Only A and B can pay 10, so C can reclaim all 192 tpUSD.'
          : example === 100
            ? 'C asks for 25 instead of 24. The vault counts C again at 8, even though C cannot pay 10. All three orders now qualify at the lower price.'
            : 'Only ' +
              atTen +
              ' credits qualify at 10, one short of 60. Fewer than 100 qualify at 8 and none at 12. Buyers can reclaim all ' +
              units(result.deposits) +
              '.'}
      </p>
    </div>
  )
}

function Visibility({ viewer, result }: { viewer: Viewer; result: Sample }) {
  const buyer = viewers.indexOf(viewer) - 1
  const order = result.orders[buyer]
  const receipt = result.receipts[buyer]
  const isPublic = viewer === 'Public'
  const Icon = isPublic ? Globe : LockKeyhole
  return (
    <section className="guide-slip" aria-label="Visible fields" aria-live="polite" aria-atomic="true">
      <div>
        <Icon size={17} aria-hidden="true" />
        {viewer} · example view
      </div>
      <dl>
        <div>
          <dt>Final tier</dt>
          <dd>{result.price ? units(result.price) : 'No sale'}</dd>
        </div>
        {isPublic ? (
          <>
            <div>
              <dt>Wallets &amp; timing</dt>
              <dd>Visible</dd>
            </div>
            <div>
              <dt>Quantities &amp; limits</dt>
              <dd>Encrypted</dd>
            </div>
            <div>
              <dt>Individual payments</dt>
              <dd>Encrypted</dd>
            </div>
          </>
        ) : viewer === 'Seller' ? (
          <>
            <div>
              <dt>Proceeds</dt>
              <dd>{units(result.seller)}</dd>
            </div>
            <div>
              <dt>Filled volume</dt>
              <dd>{result.price ? String(result.seller / result.price) + ' inferred' : '0'}</dd>
            </div>
            <div>
              <dt>Buyer limits</dt>
              <dd>Encrypted</dd>
            </div>
          </>
        ) : (
          <>
            <div>
              <dt>Order / limit</dt>
              <dd>
                {String(order.q)} at {units(order.m)}
              </dd>
            </div>
            <div>
              <dt>Filled / paid</dt>
              <dd>
                {String(receipt.qty)} / {units(receipt.charge)}
              </dd>
            </div>
            <div>
              <dt>Refund</dt>
              <dd>{units(receipt.refund)}</dd>
            </div>
          </>
        )}
      </dl>
      <p>
        {isPublic
          ? 'Anyone can check the price and see wallet activity. Small groups can still give away clues.'
          : viewer === 'Seller'
            ? 'The seller can decrypt total proceeds. Dividing by the price reveals filled volume when a sale clears.'
            : 'This buyer can unlock their own receipt. The other buyers’ quantities, limits and payments stay encrypted.'}
      </p>
    </section>
  )
}

function Evidence() {
  return (
    <section className="guide-evidence" aria-label="Public testnet evidence">
      <div className="guide-kicker">
        <ScanLine size={16} aria-hidden="true" /> BSC Testnet · Chain 97
      </div>
      <h2 id="guide-proof" tabIndex={-1}>
        Check the public record
      </h2>
      {proofRecords.length === 2 ? (
        <>
          <p>
            Two separate vaults published their prices. Look for <code>TierVerified</code> in the transaction
            logs. We disclosed the example quantities ourselves. The proof covers the final price only.
          </p>
          {proofRecords.map(({ id, scenario, tier, hash, block }) => (
            <div className="guide-record" key={id}>
              <span>
                Round {id} <small>· {scenario} requested</small>
              </span>
              <b>{tier} tpUSD</b>
              <code>Block {block}</code>
              <Link to={'/verify/' + id}>
                Replay round {id} <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <External href={explorer + '/tx/' + hash}>BscScan #{id}</External>
            </div>
          ))}
        </>
      ) : (
        <p>
          This build has no matching pair of testnet reports. <Link to="/verify">Open public receipts</Link>
        </p>
      )}
      {import.meta.env.PROD && import.meta.env.MODE !== 'rehearsal' && (
        <p className="guide-report">
          <a href={import.meta.env.BASE_URL + 'testing.html'}>
            MetaMask run · 11 transactions <ArrowRight size={15} aria-hidden="true" />
          </a>
          <span>
            Separate local build on chain 97. Public attempts alone cannot establish a private payout or
            redemption.
          </span>
        </p>
      )}
    </section>
  )
}

const extra = after.filled - before.filled
const gross = after.seller - before.seller
const saved = after.receipts[2].charge - before.receipts[2].charge - gross
function Economics() {
  const [cost, setCost] = useState(1)
  const margin = Number(gross) - Number(extra) * cost
  return (
    <section className="guide-impact" aria-label="Buyer and seller comparison">
      <h2>Who gains from one more credit?</h2>
      <p>
        Compare the two disclosed examples in test tokens. A and B each buy the same quantity in both rounds.
      </p>
      <dl>
        <div>
          <dt>Credits sold</dt>
          <dd>
            {String(before.filled)} → {String(after.filled)}
          </dd>
        </div>
        <div>
          <dt>A + B spending</dt>
          <dd>−{units(saved)}</dd>
        </div>
        <div>
          <dt>C spending</dt>
          <dd>+{units(after.receipts[2].charge)}</dd>
        </div>
        <div>
          <dt>Seller gross</dt>
          <dd>+{units(gross)}</dd>
        </div>
      </dl>
      <details>
        <summary>
          Can the seller afford the discount? <ChevronDown size={18} aria-hidden="true" />
        </summary>
        <p>
          In this example the seller earns {units(gross)} more and delivers {String(extra)} more credits. Try
          a different delivery cost.
        </p>
        <label htmlFor="guide-cost">
          Cost per credit <b>{cost.toFixed(1)} tpUSD</b>
        </label>
        <input
          type="range"
          id="guide-cost"
          value={cost}
          min="0"
          max="4"
          step="0.2"
          onChange={(e) => setCost(Number(e.target.value))}
        />
        <output htmlFor="guide-cost">
          Change in margin before overhead{' '}
          <b>
            {margin > 0 ? '+' : ''}
            {margin.toFixed(0)} tpUSD
          </b>
        </output>
        <p>
          At 2 per credit the extra revenue just covers delivery. Order mix matters too. If all 99 could
          already pay 10, dropping to 8 at 100 would cut revenue from 990 to 800 before costs.
        </p>
      </details>
    </section>
  )
}

export default function Guide() {
  const [example, choose] = useState<Example>(99)
  const [viewer, view] = useState<Viewer>('Public')
  const result = sample(example)
  return (
    <article className="wrap guide">
      <div className="guide-top">
        <div>
          <div className="guide-kicker">Compute credits · No wallet needed</div>
          <h1>
            One more credit. <em>20% less per unit.</em>
          </h1>
          <p>
            Three competing AI startups want a bulk rate. With Zama, the vault checks each price against
            encrypted orders, so no buyer has to show a rival their budget.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const title = document.getElementById('guide-proof')
            title?.focus({ preventScroll: true })
            title?.scrollIntoView({ block: 'center' })
          }}
        >
          See testnet proof <ArrowDown size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="guide-demo">
        <section>
          <h2>Change the order</h2>
          <p>Try 99 → 100. Each example uses a separate synthetic round.</p>
          <div className="guide-tabs" role="group" aria-label="Example round">
            {examples.map((key) => (
              <button type="button" key={key} aria-pressed={example === key} onClick={() => choose(key)}>
                {key === 'no-sale' ? 'No sale' : key + ' credits'}
              </button>
            ))}
          </div>
          <ExampleOrder example={example} result={result} />
        </section>
        <section>
          <h2>Who sees what?</h2>
          <p>Switch roles to preview permissions. These are sample receipts.</p>
          <div className="guide-tabs" role="group" aria-label="View as">
            {viewers.map((name) => (
              <button type="button" key={name} aria-pressed={viewer === name} onClick={() => view(name)}>
                {name}
              </button>
            ))}
          </div>
          <Visibility result={result} viewer={viewer} />
        </section>
      </div>
      <Evidence />
      <Economics />
      <div className="guide-links">
        <External href={docs + 'privacy.md'}>Privacy limits</External>
        <External href={docs + 'pilot.md'}>Proposed customer pilot</External>
        <External href={docs + 'production.md'}>Path to production</External>
      </div>
    </article>
  )
}
