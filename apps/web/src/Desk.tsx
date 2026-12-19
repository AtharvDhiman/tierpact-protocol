import { useCallback, useEffect, useId, useState, useRef, type ReactNode, type PointerEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircuitBoard,
  Cpu,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RefreshCw,
  ShieldCheck,
  Layers3,
  ScanLine,
  ReceiptText,
  Clock3,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { local, short, explorer, useSession, money, walletPaused, type Client } from './session'
import {
  estimateMaximum,
  explainError,
  initBrowserCrypto,
  type Receipt,
  type Round,
  type SellerReceipt,
} from '../../../packages/sdk'
import './desk.css'
const date = (t: number) => new Date(t * 1000).toISOString().slice(0, 19).replace('T', ' ') + ' UTC'
const same = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase()
const active = (r: Round) => r.phase === 'Open' && r.timestamp < r.deadline
const done = (r: Round) => r.phase === 'Ready' || r.phase === 'Recovery'
const tier = (r: Round) =>
  r.phase === 'Recovery'
    ? 'Refund only'
    : r.tier === null
      ? r.phase === 'Ready'
        ? 'Tier proof pending'
        : 'Undecided'
      : r.tier === 0
        ? 'No deal'
        : r.tier + ' ' + r.symbol
const phase = (r: Round) =>
  !done(r) && r.timestamp >= r.recoveryAt
    ? 'Recovery available'
    : r.phase === 'Open' && !active(r)
      ? 'Close due'
      : r.phase
const fmt = (amt: bigint, r: Round) => money(amt, r.decimals) + ' ' + r.symbol
type State = Awaited<ReturnType<Client['accountState']>>
type Execute = (name: string, fn: () => Promise<unknown>, success?: string) => Promise<void>

/** Two inclined rings, a lens and an embossed glyph share a single perspective. */
function OrbitalLens({ verify, orders }: { verify: boolean; orders: boolean }) {
  const Glyph = verify ? ShieldCheck : orders ? LockKeyhole : Layers3
  return (
    <span className="desk-orbit" aria-hidden="true">
      <svg className="desk-lens" viewBox="-110 -110 220 220" focusable="false">
        <defs>
          <linearGradient id="lens-edge" x1=".17" y1="0" x2=".85" y2="1">
            <stop stopColor="#fff" />
            <stop offset=".19" stopColor="#b699ff" />
            <stop offset=".53" stopColor="#573bb4" />
            <stop offset=".74" stopColor="#8bcaff" />
            <stop offset="1" stopColor="#d9ffff" />
          </linearGradient>
          <linearGradient id="lens-orbit">
            <stop stopColor="#7643f5" stopOpacity="0" />
            <stop offset=".25" stopColor="#8f6eee" />
            <stop offset=".54" stopColor="#f4edff" />
            <stop offset=".68" stopColor="#83f4ff" />
            <stop offset="1" stopColor="#6e6fff" stopOpacity=".25" />
          </linearGradient>
          <radialGradient id="lens-core" cx=".39" cy=".44" r=".59">
            <stop stopColor="#17143f" />
            <stop offset=".63" stopColor="#32256b" />
            <stop offset=".8" stopColor="#682fe8" />
            <stop offset=".93" stopColor="#c59bff" />
            <stop offset="1" stopColor="#391a87" />
          </radialGradient>
          <linearGradient id="lens-glass" x1=".1" y1=".12" x2=".8" y2=".89">
            <stop stopColor="#faf7ff" stopOpacity=".92" />
            <stop offset=".27" stopColor="#9773ff" stopOpacity=".29" />
            <stop offset=".67" stopColor="#5f59ff" stopOpacity=".03" />
            <stop offset="1" stopColor="#79f8ff" stopOpacity=".76" />
          </linearGradient>
          <radialGradient id="lens-light">
            <stop stopColor="#ecebff" />
            <stop offset=".09" stopColor="#bca7ff" stopOpacity=".78" />
            <stop offset="1" stopColor="#8562f9" stopOpacity="0" />
          </radialGradient>
          <g id="lens-star" fill="#ebeaff">
            <circle r="19" fill="url(#lens-light)" />
            <path d="M-10 0Q0-.6 0-8 0-.6 10 0 0 .6 0 8 0 .6-10 0Z" />
          </g>
          <g id="lens-band" fill="none" stroke="url(#lens-orbit)">
            <circle r="232" strokeWidth="1.6" opacity=".57" />
            <circle r="220" opacity=".45" strokeDasharray="2 5" strokeWidth="1.75" />
            <circle r="178" strokeWidth="2.75" />
            <circle cx="178" r="5" fill="#e6f6ff" stroke="none" />
            <circle cx="-178" r="9" stroke="#c6b1fc" strokeWidth="1.5" />
            <circle cx="-178" r="4" fill="#ecebff" stroke="none" />
            <circle
              r="178"
              className="lens-scan"
              pathLength="100"
              stroke="#fff"
              strokeWidth="3.5"
              strokeDasharray="4 96"
              strokeDashoffset="-21"
            />
          </g>
        </defs>
        <g>
          <circle r="118" fill="url(#lens-light)" opacity=".65" />
          <g fill="none" stroke="#b5b1ff">
            <circle r="108" opacity=".24" strokeDasharray="1 6" />
            <circle r="96" opacity=".32" />
            <circle r="89" strokeWidth="4" strokeDasharray=".9 6.09" opacity=".47" />
            <path
              d="M-78-56A96 96 0 0 1 12-95M81 51A96 96 0 0 1 3 96"
              stroke="url(#lens-edge)"
              strokeWidth="2"
            />
          </g>
          <use href="#lens-star" x="-138" y="-18" />
          <use href="#lens-star" x="141" y="20" />
          <g className="lens-iris" stroke="url(#lens-edge)">
            <circle r="77" fill="url(#lens-core)" strokeWidth="2" />
            <g fill="none" transform="rotate(-23)" opacity=".62">
              {[-52, -39, -25, -12, 0, 12, 25, 39, 52].map((y) => (
                <ellipse key={y} cy={y} rx={Math.sqrt(75 ** 2 - y ** 2)} ry="14" />
              ))}
            </g>
            <circle r="67" fill="url(#lens-glass)" strokeWidth="1.5" />
            <path d="M-61 20A65 65 0 0 1 48-44Q-35-30-61 20Z" fill="url(#lens-glass)" stroke="none" />
            <circle r="49" fill="#171033" fillOpacity=".76" />
            <circle r="44" fill="url(#lens-glass)" strokeOpacity=".6" />
            <path
              d="M-36-58A69 69 0 0 1 26-64 M20 67A70 70 0 0 0 67 20"
              stroke="#dfd4ff"
              fill="none"
              strokeWidth="2"
            />
          </g>
          <use href="#lens-star" x="-44" y="-61" />
          <use href="#lens-star" x="52" y="34" />
        </g>
      </svg>
      <svg className="desk-ring ring-outer" viewBox="-242 -242 484 484" focusable="false">
        <use href="#lens-band" />
      </svg>
      <svg className="desk-ring ring-inner" viewBox="-242 -242 484 484" focusable="false">
        <use href="#lens-band" />
      </svg>
      <Glyph className="desk-emboss" color="#e6fdff" strokeWidth={1.55} />
    </span>
  )
}

function Banner({ verify, orders, round }: { verify: boolean; orders: boolean; round?: Round }) {
  const [expanded, setExpanded] = useState(false)
  const guide = useId()
  const heading = verify ? 'What can I verify?' : orders ? 'Who can see my receipt?' : 'How do tiers work?'
  const answer = verify
    ? 'Match the vault address and event hashes to the round. A published tier confirms the price. A payout event alone cannot tell you how much a buyer received.'
    : orders
      ? local
        ? 'Switch between local accounts to inspect each role. The rehearsal uses test data and offers no confidentiality.'
        : 'Only the ordering wallet can authorize your buyer receipt. The view locks when you switch accounts or after two minutes.'
      : 'Each illuminated layer marks a lower price. Eligible orders unlock 12 tpUSD at one credit, 10 at 60 and 8 at 100. Only fully funded orders that cover the price count.'
  function tilt(e: PointerEvent<HTMLButtonElement>) {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width - 0.5
    const y = (e.clientY - box.top) / box.height - 0.5
    e.currentTarget.style.setProperty('--tilt-x', -y * 16 + 'deg')
    e.currentTarget.style.setProperty('--tilt-y', x * 32 + 'deg')
  }
  function center(e: PointerEvent<HTMLButtonElement>) {
    e.currentTarget.style.removeProperty('--tilt-x')
    e.currentTarget.style.removeProperty('--tilt-y')
  }
  return (
    <header className="desk-banner" data-detail={!!round} data-expanded={expanded}>
      <div className="desk-banner-copy">
        <div className="eyebrow">
          <CircuitBoard aria-hidden="true" size={16} />
          {local ? 'Hardhat · 31337' : 'BSC testnet · 97'} <span>/</span>{' '}
          {verify ? 'Public receipts' : orders ? 'Private workspace' : 'Compute vouchers'}
        </div>
        <h1>
          {round ? <bdi>{round.product}</bdi> : verify ? 'Verify a round' : orders ? 'My orders' : 'Rounds'}
        </h1>
        {!round && !expanded && (
          <p className="intro">
            {walletPaused
              ? 'MetaMask flagged this site. Wallet connections are paused. You can still check rounds and public receipts.'
              : verify
              ? 'Check vault code, public transactions and the final price without connecting a wallet.'
              : orders
                ? 'Find your orders, unlock receipts and claim any refunds from settled rounds.'
                : 'Join a group to buy compute credits or open a round as a seller. Each round has eight buyer slots.'}
          </p>
        )}
        <div id={guide} className="desk-guide" hidden={!expanded} aria-live="polite">
          <strong>{heading}</strong>
          <p>{answer}</p>
        </div>
      </div>
      <button
        className="desk-orb-control"
        type="button"
        aria-label={heading}
        title={expanded ? 'Close guide' : heading}
        aria-expanded={expanded}
        aria-controls={guide}
        onClick={() => setExpanded(!expanded)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setExpanded(false)
        }}
        onPointerMove={tilt}
        onPointerLeave={center}
        onPointerCancel={center}
      >
        <OrbitalLens verify={verify} orders={orders} />
        <span className="desk-orb-mark" aria-hidden="true">
          <Plus size={16} />
        </span>
      </button>
    </header>
  )
}

function Slots({ count }: { count: number }) {
  return (
    <span className="desk-slots">
      <svg className="desk-meter" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <g fill="none" strokeWidth="3.5" strokeLinecap="round">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((slot) => (
            <path
              key={slot}
              d="M24 3a21 21 0 0 1 10.5 2.814"
              transform={`rotate(${(slot - 1) * 45 + 7.5} 24 24)`}
              stroke={slot <= count ? 'var(--beam)' : 'var(--line)'}
            />
          ))}
        </g>
        <UsersRound size={20} x={14} y={14} strokeWidth={1.75} />
      </svg>
      <span>{count} / 8 slots</span>
    </span>
  )
}

/** One luminous plate per unlocked price step. Sealed or unsold rounds show just the base. */
function TierStack({ tier }: { tier: Round['tier'] }) {
  const id = useId()
  const depth = tier === 8 ? 3 : tier === 10 ? 2 : tier === 12 ? 1 : 0
  return (
    <span className="desk-cube" data-depth={depth} aria-hidden="true">
      <svg viewBox="0 0 100 98" focusable="false">
        <defs>
          <linearGradient id={id + 'side'}>
            <stop stopColor="#423083" />
            <stop offset=".06" stopColor="var(--glass)" />
            <stop offset=".16" stopColor="#433988" />
            <stop offset=".46" stopColor="#6957c8" />
            <stop offset=".5" stopColor="var(--glint)" />
            <stop offset=".54" stopColor="#21155b" />
            <stop offset=".89" stopColor="#36276b" />
            <stop offset=".96" stopColor="var(--glass)" />
            <stop offset="1" stopColor="#271d73" />
          </linearGradient>
          <linearGradient id={id + 'top'} x1=".12" y1=".04" x2=".86" y2=".85">
            <stop stopColor="var(--glint)" />
            <stop offset=".32" stopColor="var(--glass)" />
            <stop offset=".68" stopColor="#403496" />
            <stop offset="1" stopColor="var(--glass)" />
          </linearGradient>
          <g id={id + 'plate'} strokeLinejoin="round">
            <path
              d="M9 0v9q0 3 4 5l32 17q5 3 10 0l32-17q4-2 4-5V0Z"
              stroke="var(--glass)"
              fill={`url(#${id}side)`}
            />
            <path
              d="m13-5 32-17q5-3 10 0L87-5q8 5 0 10L55 22q-5 3-10 0L13 5q-8-5 0-10Z"
              stroke="var(--glint)"
              fill={`url(#${id}top)`}
            />
            <path d="m18 0 32-17L82 0 50 17Z" fill="#110e402e" stroke="var(--glint)" strokeOpacity=".6" />
            <path
              d="m17 12 23 12m20 0 23-12"
              fill="none"
              strokeWidth="3"
              strokeDasharray="1 3"
              stroke="var(--glint)"
            />
          </g>
        </defs>
        <ellipse cx="50" cy="79" rx="34" ry="12" fill="#0f0a3b" opacity=".2" />
        <g transform="translate(0 60)" opacity=".8">
          <use href={'#' + id + 'plate'} />
        </g>
      </svg>
      {Array.from({ length: depth }, (_, i) => (
        <svg key={i} viewBox="0 0 100 98" focusable="false" className="desk-cube-plate">
          <g transform={`translate(0 ${47 - i * 13})`}>
            <use href={'#' + id + 'plate'} />
            {i === depth - 1 && (
              <g transform="translate(32 -12) scale(1.5 1)">
                <Check size={24} strokeWidth={3.75} color="#fff" />
              </g>
            )}
          </g>
        </svg>
      ))}
    </span>
  )
}

/** Illustration only. No account data or wallet access is used. */
function LockedOrders() {
  return (
    <svg className="desk-vault" viewBox="0 0 330 220" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="vault-page" x1=".08" y1=".12" x2="1" y2="1">
          <stop stopColor="#dfd6ff" />
          <stop offset=".23" stopColor="#9586ff" />
          <stop offset=".73" stopColor="#4937a7" />
          <stop offset="1" stopColor="#28224f" />
        </linearGradient>
        <linearGradient id="vault-chrome">
          <stop stopColor="#262756" />
          <stop offset=".06" stopColor="#adbbff" />
          <stop offset=".16" stopColor="#fafaff" />
          <stop offset=".4" stopColor="#9994f6" />
          <stop offset=".67" stopColor="#4a45bb" />
          <stop offset=".9" stopColor="#b7f9ff" />
          <stop offset="1" stopColor="#6458dd" />
        </linearGradient>
        <linearGradient id="vault-face" x1="0" y1="0" x2=".94" y2=".86">
          <stop stopColor="#e8faff" />
          <stop offset=".29" stopColor="#a394fb" />
          <stop offset=".55" stopColor="#5844c1" />
          <stop offset=".91" stopColor="#2d2174" />
          <stop offset="1" stopColor="#7163d0" />
        </linearGradient>
        <g id="vault-sheet">
          <rect width="146" height="113" rx="13" y="5" fill="#302068" stroke="#8c80ef" />
          <rect width="146" height="113" rx="13" fill="url(#vault-page)" stroke="#e3dfff" strokeWidth="1.2" />
          <rect x="8" y="8" width="130" height="97" rx="9" fill="#1d134d36" stroke="#fff5" />
          <path
            d="M23 28h24m-24 8h24M23 64h76M23 74h55M23 91h18"
            stroke="#f9f7ff"
            strokeWidth="4"
            strokeLinecap="round"
            opacity=".82"
          />
          <path d="M22 51H120" stroke="#fff7" strokeDasharray="3 4" />
          <path d="M23 8h69L32 105H18q-10 0-10-10V23Q8 8 23 8Z" fill="#fff" opacity=".12" />
        </g>
      </defs>
      <g fill="none" stroke="var(--beam)" strokeOpacity=".43">
        <ellipse cx="167" cy="180" rx="145" ry="24" strokeDasharray="2 6" />
        <ellipse cx="167" cy="180" rx="117" ry="17" />
      </g>
      <g transform="translate(43 60) skewY(-14)">
        <use href="#vault-sheet" opacity=".59" className="vault-back" />
        <use href="#vault-sheet" x="20" y="21" opacity=".87" className="vault-mid" />
        <use href="#vault-sheet" x="40" y="42" />
      </g>
      <g className="vault-lock">
        <g transform="translate(178 116) skewY(-11)">
          <path d="M14 3v-20a26 26 0 0 1 52 0V3" fill="none" stroke="#322868" strokeWidth="18" />
          <path d="M14 3v-20a26 26 0 0 1 52 0V3" fill="none" stroke="url(#vault-chrome)" strokeWidth="14" />
          <path d="M13-25Q22-50 51-43" fill="none" stroke="#fff" strokeOpacity=".79" strokeWidth="2" />
          <rect x="-5" width="101" height="75" rx="14" fill="url(#vault-chrome)" stroke="#b3b2fb" />
          <rect x="-6" width="89" height="75" rx="14" fill="url(#vault-face)" stroke="#dcd8ff" />
          <rect x="0" y="6" width="77" height="63" rx="9" fill="#291f7599" stroke="#f9f5ff75" />
          <path d="M-2 23V12Q-2 3 10 3h62Z" fill="#fff" opacity=".18" />
          <path d="M33 39a11 11 0 1 1 11 0l4 16H29Z" fill="#160e48" stroke="#a999ff" />
          <path d="M35 38a8 8 0 1 1 7 0l2 14H33Z" fill="#b4faff" />
        </g>
      </g>
      <g fill="var(--beam)">
        <path d="M249 19Q250 34 264 35 250 36 249 51 247 36 234 35 247 34 249 19M40 132Q40 141 50 142 40 143 40 152 39 143 30 142 39 141 40 132" />
        <circle cx="291" cy="79" r="3" />
        <circle cx="25" cy="94" r="2" />
      </g>
    </svg>
  )
}

function RoundLink({ r, verify }: { r: Round; verify: boolean }) {
  return (
    <Link to={(verify ? '/verify/' : '/rounds/') + r.id} className="panel row">
      <span className="desk-round-name">
        <TierStack tier={r.tier} />
        <small>
          Round #{r.id}{' '}
          <span className="desk-phase" data-done={done(r)}>
            {phase(r)}
          </span>
        </small>
        <b>
          <bdi>{r.product}</bdi>
        </b>
        <small className="desk-block">
          Block {r.block} · {date(r.timestamp)}
        </small>
      </span>
      <Slots count={r.slots} />
      <span className="desk-price" data-confirmed={r.tier !== null}>
        <small>
          {r.tier !== null ? (
            <>
              <Check size={14} /> {local ? 'Local tier' : 'Verified tier'}
            </>
          ) : (
            'Final tier'
          )}
        </small>
        <b>{tier(r)}</b>
      </span>
      <span className="desk-arrow">
        <ArrowRight size={18} />
      </span>
    </Link>
  )
}

function Address({ value, tx = false }: { value: string; tx?: boolean }) {
  return local ? (
    <code title={value}>{short(value)}</code>
  ) : (
    <a
      className="hash"
      href={explorer + (tx ? '/tx/' : '/address/') + value}
      title={value}
      target="_blank"
      rel="noreferrer"
    >
      {short(value)} <ArrowUpRight size={13} />
    </a>
  )
}
function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="info">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
function EncryptionCheck() {
  const [crypto, setCrypto] = useState('')
  const [checking, setChecking] = useState(false)
  async function check() {
    setChecking(true)
    setCrypto('')
    try {
      await initBrowserCrypto()
      setCrypto('Encryption worker and WASM available. No funds or wallet used.')
    } catch {
      setCrypto(
        'Encryption unavailable. Check browser support, worker access and connectivity before retrying.',
      )
    } finally {
      setChecking(false)
    }
  }
  return (
    <div className="desk-crypto">
      <button className="text" disabled={checking} onClick={check}>
        <Cpu size={16} aria-hidden="true" />
        {checking ? 'Checking encryption…' : 'Check browser encryption'}
      </button>
      <p role="status">{crypto}</p>
    </div>
  )
}

function Setup() {
  const { wrong, error, open, loading, client } = useSession()
  if (client) return null
  return (
    <section className="panel setup" aria-busy={loading}>
      <div className="roundicon">{loading ? <LoaderCircle className="desk-spin" /> : <Layers3 />}</div>
      <div>
        <h2>
          {loading
            ? 'Checking deployment…'
            : wrong
              ? 'Switch networks'
              : local
                ? 'Local rehearsal'
                : 'No verified deployment connected'}
        </h2>
        {loading ? (
          <p>
            {local
              ? 'Opening the local rehearsal.'
              : 'Matching contract code and deployment receipts with BSC Testnet.'}
          </p>
        ) : (
          <>
            <p role="alert">{error || 'Waiting for a verified chain 97 manifest.'}</p>
            <p>
              {local
                ? 'Use only synthetic values here.'
                : 'Public receipts appear after a verified deployment. Wallet access is optional for reading. Explore the disclosed examples at any time.'}
            </p>
            <div className="actions">
              <button onClick={() => open(wrong ? 'switch' : 'refresh')}>
                <RefreshCw size={16} />
                {wrong ? 'Switch to BSC Testnet' : 'Retry connection'}
              </button>
              <Link className="btn secondary" to="/">
                Explore scenario
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
function Launch({ client, run }: { client: Client; run: Execute }) {
  const [product, setProduct] = useState('Compute credits · Pilot batch')
  const [duration, setDuration] = useState('30')
  const navigate = useNavigate()
  const { isCurrent, epoch, open } = useSession()
  const valid =
    product.trim() !== '' &&
    new TextEncoder().encode(product.trim()).length <= 120 &&
    Number.isInteger(+duration) &&
    +duration >= 1 &&
    +duration <= 43200
  return (
    <details className="panel launch">
      <summary>
        <span>
          <Plus size={18} /> Launch a round
        </span>
        <small>Seller</small>
      </summary>
      {client.account ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (valid)
              void run('Create round', async () => {
                const id = await client.launch(product.trim(), +duration)
                if (isCurrent(epoch)) navigate('/rounds/' + id)
              })
          }}
        >
          <p>
            You will be the seller. Commit immutable terms and deploy one vault in one transaction. You cannot
            order in this round.
          </p>
          <div className="inputs">
            <label>
              Public product
              <input value={product} onChange={(e) => setProduct(e.target.value)} />
            </label>
            <label>
              Minutes until close
              <input
                type="number"
                min="1"
                max="43200"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </label>
          </div>
          <p>
            8 slots · 1 / 60 / 100 credits at 12 / 10 / 8 tpUSD. Anyone can settle. Unfinished rounds switch
            to refunds only after 24 hours.
          </p>
          {!valid && <p className="error">Enter a product of 1–120 bytes and 1–43,200 whole minutes.</p>}
          <button type="submit" disabled={!valid}>
            Create round <ArrowRight size={16} />
          </button>
        </form>
      ) : (
        <button onClick={() => open('connect')}>Connect seller wallet</button>
      )}
    </details>
  )
}
function Purchase({ r, s, client, run }: { r: Round; s: State; client: Client; run: Execute }) {
  const [quantity, setQ] = useState('25')
  const [cap, setCap] = useState('8')
  const valid = /^[1-9]\d?$|^100$/.test(quantity)
  const maximum = valid ? estimateMaximum(BigInt(quantity), BigInt(cap), r.decimals) : 0n
  return (
    <section className="panel buy">
      <div className="eyebrow">
        <LockKeyhole size={15} /> Buyer only
      </div>
      <h2>Commit an order</h2>
      <div className="inputs">
        <label>
          Credits
          <input
            type="number"
            autoComplete="off"
            value={quantity}
            onChange={(e) => setQ(e.target.value)}
            min="1"
            max="100"
          />
        </label>
        <label>
          Maximum per credit
          <select value={cap} onChange={(e) => setCap(e.target.value)}>
            {[8, 10, 12].map((x) => (
              <option key={x} value={x}>
                {x} {r.symbol}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!valid && <p className="error">Choose 1 to 100 whole credits.</p>}
      <div className="max">
        <span>Maximum escrow</span>
        <strong>{valid ? fmt(maximum, r) : '—'}</strong>
      </div>
      <p>
        One immutable order. A confirmed slot can still be invalid or underfunded. Only full escrow counts.
        All actual funds for excluded orders are refundable.
      </p>
      {!s.claimed && (
        <>
          <p>The one-time test allotment is 1,000 tpUSD. Claiming is public and has no real value.</p>
          <button onClick={() => run('Claim test funds', () => client.claim())}>Claim 1,000 tpUSD</button>
        </>
      )}
      {maximum > 1000000000n && (
        <p className="error">This exceeds one allotment. Insufficient balance can record an unfunded slot.</p>
      )}
      <h3 className="desk-step">Vault permission</h3>
      <p>
        Grant this vault operator access to your entire token balance for up to 10 minutes. Its code only
        requests the order maximum. Revoke after submission or renew after expiry.
      </p>
      {!s.operator ? (
        <button className="secondary" onClick={() => run('Grant operator', () => client.grant(r.id))}>
          Grant vault access
        </button>
      ) : (
        <p className="ok">Operator active</p>
      )}
      <h3 className="desk-step">Confirm order</h3>
      <p>
        {local
          ? 'The local harness uses cleartext test inputs.'
          : 'Encryption runs in this browser. The wallet confirms one transaction with the proof and encrypted inputs.'}
      </p>
      <button
        disabled={!valid || !s.operator}
        onClick={() =>
          run(
            'Submit order',
            () => client.order(r.id, BigInt(quantity), BigInt(cap)),
            'Order recorded. Unlock the receipt to check actual escrow.',
          )
        }
      >
        {local ? 'Submit local order' : 'Encrypt and submit'}
      </button>
    </section>
  )
}
function Private({
  r,
  client,
  run,
  receipt,
  seller,
  unlock,
  lock,
  redemption,
}: {
  r: Round
  client: Client
  run: Execute
  receipt?: Receipt
  seller?: SellerReceipt
  unlock: () => void
  lock: () => void
  redemption?: string
}) {
  const selling = same(client.account, r.seller)
  const ready = r.phase === 'Ready'
  const open = !!(receipt || seller)
  return (
    <section className="panel private" data-open={open}>
      <div className="eyebrow">
        <ReceiptText size={16} /> {selling ? 'Seller' : 'Buyer'} receipt · {local ? 'Local only' : 'Private'}
      </div>
      <h2>{selling ? 'Your proceeds' : 'Your order'}</h2>
      {!open ? (
        <>
          <p className="mask">
            <EyeOff size={18} /> •••••• &nbsp; Locked
          </p>
          <p>
            {local
              ? 'Check permissions for this local account.'
              : 'Sign a gas-free, one-day permit scoped to this vault. A redemption result requests a second permit. This view locks after two minutes or on account change.'}
          </p>
          <button onClick={unlock}>Unlock receipt</button>
        </>
      ) : (
        <>
          {receipt && (
            <>
              <div className="receiptHeader">
                <span>{r.product}</span>
                <strong>
                  {String(receipt.q)} @ {String(receipt.m)} {r.symbol}
                </strong>
              </div>
              <p className={receipt.full ? 'ok' : 'error'}>
                {receipt.full ? 'Escrow confirmed' : 'Invalid or underfunded · excluded from demand'}
              </p>
              <dl>
                <Info label="Actual deposit">{fmt(receipt.paid, r)}</Info>
                {done(r) && (
                  <>
                    <Info label="Allocated credits">{String(receipt.qty)}</Info>
                    <Info label="Charged">{fmt(receipt.charge, r)}</Info>
                    <Info label="Total refund">{fmt(receipt.refund, r)}</Info>
                    <Info label="Refund received">{fmt(receipt.refund - receipt.remaining, r)}</Info>
                    <Info label="Refund available">{fmt(receipt.remaining, r)}</Info>
                    <Info label="Usable credits">{String(receipt.credits)}</Info>
                  </>
                )}
              </dl>
              {redemption && <p className="note">{redemption}</p>}
            </>
          )}
          {seller && (
            <dl>
              <Info label="Final proceeds">{fmt(seller.proceeds, r)}</Info>
              <Info label="Received">{fmt(seller.proceeds - seller.remaining, r)}</Info>
              <Info label="Available">{fmt(seller.remaining, r)}</Info>
            </dl>
          )}
          <button className="text" onClick={lock}>
            Lock receipt
          </button>
        </>
      )}
      <div className="actions">
        {selling && ready && (
          <button
            disabled={seller?.remaining === 0n}
            onClick={() => run('Withdraw proceeds', () => client.withdrawProceeds(r.id))}
          >
            Withdraw proceeds
          </button>
        )}
        {!selling && done(r) && (
          <button
            disabled={receipt?.remaining === 0n}
            onClick={() => run('Withdraw refund', () => client.withdrawRefund(r.id))}
          >
            Withdraw refund
          </button>
        )}
        {!selling && ready && (
          <button
            className="secondary"
            disabled={receipt?.credits === 0n}
            onClick={() =>
              run(
                'Redeem one credit',
                () => client.redeem(r.id),
                'Attempt recorded. Unlock your receipt to check its result.',
              )
            }
          >
            Redeem one credit
          </button>
        )}
      </div>
      {done(r) && (
        <p>
          Each action requests one transaction. Reopen the receipt to confirm actual amounts or a successful
          redemption.
        </p>
      )}
    </section>
  )
}
async function compute() {
  // Deterministic sieve for the redemption demonstration. Input is a public constant.
  const mark = new Uint8Array(100001)
  let count = 0
  for (let i = 2; i <= 100000; i++)
    if (!mark[i]) {
      count++
      for (let j = i * i; j <= 100000; j += i) mark[j] = 1
    }
  return count
}
function CheckIn({ r, client, run }: { r: Round; client: Client; run: Execute }) {
  const [buyer, setBuyer] = useState(r.buyers[0])
  const [id, setId] = useState('1')
  const [result, setResult] = useState<{ success: boolean; used: boolean }>()
  const [job, setJob] = useState(0)
  const seq = useRef(0)
  const forget = useCallback(() => {
    seq.current++
    setResult(undefined)
    setJob(0)
  }, [])
  useEffect(() => {
    const t = setTimeout(forget, 120000)
    return () => clearTimeout(t)
  }, [result, forget])
  if (!r.slots) return null
  return (
    <section className="panel">
      <div className="eyebrow">
        <ScanLine size={16} /> Merchant check-in
      </div>
      <h2>Validate a voucher</h2>
      <p>
        Sign a one-day vault permit for a private read of one attempt. Mark each attempt once, including
        unsuccessful spends. A successful spend unlocks a browser demonstration.
      </p>
      <div className="inputs">
        <label>
          Buyer
          <select
            value={buyer}
            onChange={(e) => {
              forget()
              setBuyer(e.target.value)
            }}
          >
            {r.buyers.map((a) => (
              <option key={a} value={a}>
                {short(a)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Attempt ID
          <input
            type="number"
            min="1"
            value={id}
            onChange={(e) => {
              forget()
              setId(e.target.value)
            }}
          />
        </label>
      </div>
      <button
        className="secondary"
        disabled={!Number.isSafeInteger(+id) || +id < 1}
        onClick={() =>
          run(
            'Verify spend',
            async () => {
              forget()
              const key = seq.current
              if (+id > (await client.attempts(r.id, buyer))) throw Error('No such redemption attempt.')
              const success = await client.redemption(r.id, buyer, +id)
              const used = await client.checkedIn(r.id, buyer, +id)
              if (key === seq.current) setResult({ success, used })
            },
            'Attempt checked.',
          )
        }
      >
        Verify spend
      </button>
      {result && (
        <>
          <p>
            {result.success ? 'Credit spent' : 'No credit spent'} ·{' '}
            {result.used ? 'Already checked in' : 'Awaiting check-in'}
          </p>
          {!result.used && (
            <button
              onClick={() =>
                run(
                  'Check in',
                  async () => {
                    if (await client.checkedIn(r.id, buyer, +id)) {
                      setResult({ ...result, used: true })
                      return
                    }
                    await client.fulfill(r.id, buyer, +id)
                    if (!(await client.checkedIn(r.id, buyer, +id))) throw Error('Check-in pending.')
                    setResult({ ...result, used: true })
                    if (result.success) setJob(await compute())
                  },
                  'Check-in recorded.',
                )
              }
            >
              Check in once
            </button>
          )}
        </>
      )}
      {job > 0 && (
        <div className="note">
          Compute complete · {job.toLocaleString('en-US')} primes through 100,000. Verify by trial division or
          a sieve. Browser demo only.
        </div>
      )}
      <button className="text" onClick={forget}>
        Clear result
      </button>
    </section>
  )
}
const eventGroups = {
  Orders: ['RoundCreated', 'OrderRecorded'],
  Settlement: ['PriceFrozen', 'Allocated', 'Recovery', 'Ready', 'PublicDecryptionVerified', 'TierVerified'],
  Payouts: ['RefundSent', 'ProceedsSent'],
  Credits: ['Redeemed', 'CheckedIn'],
}
type EventGroup = keyof typeof eventGroups

function EventIcon({ action }: { action: string }) {
  const Icon =
    action === 'TierVerified'
      ? ShieldCheck
      : eventGroups.Orders.includes(action)
        ? ReceiptText
        : eventGroups.Payouts.includes(action)
          ? Wallet
          : eventGroups.Credits.includes(action)
            ? ScanLine
            : Layers3
  return <Icon className="desk-node" size={16} aria-hidden="true" />
}

function Evidence({ r }: { r: Round }) {
  const [selected, filter] = useState<EventGroup | 'All'>('All')
  const groups = (Object.keys(eventGroups) as EventGroup[]).filter((key) =>
    r.records.some((x) => eventGroups[key].includes(x.action)),
  )
  const group = groups.length > 1 && selected !== 'All' && groups.includes(selected) ? selected : 'All'
  const records = r.records.filter((x) => group === 'All' || eventGroups[group].includes(x.action))
  return (
    <section className="panel desk-events">
      <div className="eyebrow">
        <ShieldCheck size={16} /> Transaction history
      </div>
      <h2>Public evidence</h2>
      <p>
        Receipts show participation and attempts. They cannot confirm a private amount, successful spend or
        wallet balance.{' '}
        {local
          ? 'This rehearsal uses local proofs.'
          : 'The vault checks a signed decryption proof before publishing the final price.'}
      </p>
      {r.records.length === 0 ? (
        <p>{local ? 'No events found in the checked history.' : 'No vault events in the latest 991 blocks.'}</p>
      ) : (
        <>
          {groups.length > 1 && (
            <div className="desk-filters" role="group" aria-label="Filter public events">
              <button type="button" aria-pressed={group === 'All'} onClick={() => filter('All')}>
                All
              </button>
              {groups.map((key) => (
                <button type="button" key={key} aria-pressed={group === key} onClick={() => filter(key)}>
                  {key}
                </button>
              ))}
            </div>
          )}
          <ul className="history">
            {records.map((x, i) => (
              <li key={x.hash + i} data-proof={x.action === 'TierVerified'}>
                <EventIcon action={x.action} />
                <span>
                  <b>{x.action}</b>
                  <small>
                    Block {x.block} · {date(x.timestamp)}
                  </small>
                </span>
                <Address value={x.hash} tx />
              </li>
            ))}
          </ul>
        </>
      )}
      {!local && (
        <p className="desk-scope">
          {r.records.some((x) => x.action === 'RoundCreated')
            ? 'This timeline checks the factory and vault receipts listed for this round. '
            : 'Recent activity covers up to 50 transactions from the latest 991 blocks. '}
          <a href={explorer + '/address/' + r.address} target="_blank" rel="noreferrer">
            Full vault history on BscScan ↗
          </a>
        </p>
      )}
    </section>
  )
}
function Terms({ r }: { r: Round }) {
  const proof = r.tier !== null && r.records.find((x) => x.action === 'TierVerified')
  return (
    <section className="panel desk-terms">
      <TierStack tier={r.tier} />
      <div className="eyebrow">
        <Clock3 size={15} /> Immutable terms
      </div>
      <h2>{active(r) ? Math.ceil((r.deadline - r.timestamp) / 60) + ' min left' : 'Orders closed'}</h2>
      <div className="desk-tiers">
        <span>Price per credit · {r.symbol}</span>
        <ul>
          {[
            [1, 12],
            [60, 10],
            [100, 8],
          ].map(([min, price]) => (
            <li key={min} data-active={r.tier === price}>
              <span>
                {min}+ {min === 1 ? 'credit' : 'credits'}
              </span>
              <strong>
                {price} {r.tier === price && <Check size={16} aria-label="Final tier" />}
              </strong>
            </li>
          ))}
        </ul>
      </div>
      <dl>
        <Info label={r.tier !== null && !local ? 'Verified tier' : 'Final tier'}>{tier(r)}</Info>
        {proof && (
          <Info label={local ? 'Local proof' : 'Proof transaction'}>
            <Address value={proof.hash} tx />
          </Info>
        )}
        <Info label="Participation">
          <Slots count={r.slots} />
        </Info>
        <Info label="Allocation cursor">
          {r.cursor} / {r.slots}
        </Info>
        <Info label="Deadline">{date(r.deadline)}</Info>
        <Info label="Recovery cutoff">{date(r.recoveryAt)}</Info>
        <Info label="Vault">
          <Address value={r.address} />
        </Info>
        <Info label="Seller">
          <Address value={r.seller} />
        </Info>
        <Info label={'Token · ' + r.symbol}>
          <Address value={r.token} />
        </Info>
      </dl>
      <p>
        One order per wallet, 1–100 units. Before the cutoff anyone can finish settlement after close. At the
        cutoff unfinished rounds can only return actual deposits.
      </p>
      <p>
        TierPact Test USD is a zero-value test token. Vouchers demonstrate a local compute job. No commercial
        GPU time is sold.
      </p>
    </section>
  )
}
function Advance({ r, run, client }: { r: Round; run: Execute; client: Client }) {
  const { isCurrent, epoch } = useSession()
  const expired = r.timestamp >= r.recoveryAt
  const steps = expired ? 1 : (r.phase === 'Open' ? 1 : 0) + r.slots - r.cursor
  const [progress, setProgress] = useState('')
  async function advance() {
    for (let i = 1; i <= steps; i++) {
      const live = await client.readRound(r.id)
      if (done(live) || !isCurrent(epoch)) break
      setProgress('Confirmation ' + i + ' of up to ' + steps)
      await client.advance(r.id)
    }
    setProgress('')
  }
  return (
    <section className="panel">
      <h2>{done(r) ? phase(r) : active(r) ? 'Waiting for deadline' : 'Next step'}</h2>
      {local && !done(r) && (
        <div className="actions">
          {active(r) && (
            <button
              className="secondary"
              onClick={() => run('Move local clock', () => client.skip!(r.id, 'close'))}
            >
              Jump to deadline
            </button>
          )}
          {!expired && (
            <button
              className="secondary"
              onClick={() => run('Move local clock', () => client.skip!(r.id, 'recovery'))}
            >
              Jump to recovery
            </button>
          )}
        </div>
      )}
      {!active(r) && !done(r) && (
        <>
          <p>
            {expired
              ? 'Start refund-only recovery with one transaction.'
              : 'Anyone can advance. Up to ' +
                steps +
                ' confirmations, one for closing if needed and one per remaining allocation. Resume safely after refresh.'}
          </p>
          <button onClick={() => run('Advance round', advance)}>
            {expired ? 'Start recovery' : 'Advance round'}
          </button>
          <p>{progress}</p>
        </>
      )}
      {r.phase === 'Ready' && r.tier === null && (
        <>
          <p>
            Tier proof pending. Settlement and withdrawals already work. Request public decryption, then
            confirm one proof transaction.
          </p>
          <button onClick={() => run('Publish proof', () => client.publish(r.id))}>Publish tier proof</button>
        </>
      )}
      {done(r) && r.refundCursor < r.slots && (
        <>
          <p>
            One transaction sends any remaining refund to slot {r.refundCursor + 1} only. Recipients can also
            withdraw directly.
          </p>
          <button
            className="secondary"
            onClick={() => run('Distribute refund', () => client.distribute(r.id))}
          >
            Distribute next refund
          </button>
        </>
      )}
      {done(r) && r.refundCursor === r.slots && (
        <p>Refund distribution complete. Buyers can retry any outstanding balance.</p>
      )}
    </section>
  )
}
export default function Desk() {
  const { pathname } = useLocation()
  const { id: raw } = useParams()
  const verify = pathname.startsWith('/verify')
  const orders = pathname === '/orders'
  const id = raw === undefined ? undefined : Number(raw)
  const { client, open, epoch, isCurrent, hash, loading } = useSession()
  const [rounds, setRounds] = useState<Round[]>([])
  const [state, setState] = useState<State>()
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const [scan, setScan] = useState('')
  const [receipt, setReceipt] = useState<Receipt>()
  const [seller, setSeller] = useState<SellerReceipt>()
  const [redemption, setRedemption] = useState('')
  const seq = useRef(0)
  const locked = useRef(false)
  const clear = useCallback(() => {
    seq.current++
    setReceipt(undefined)
    setSeller(undefined)
    setRedemption('')
  }, [])
  useEffect(() => {
    const t = setTimeout(clear, 120000)
    return () => clearTimeout(t)
  }, [receipt, seller, clear])
  const load = useCallback(async () => {
    if (!client || (orders && !client.account)) return
    if (id !== undefined && (!Number.isSafeInteger(id) || id < 0)) throw Error('Invalid public ID')
    const ids = id === undefined ? await client.discover() : [id]
    const data = []
    for (const [index, n] of ids.entries()) {
      if (ids.length > 1) setScan(`Round ${index + 1} of ${ids.length}`)
      const r = verify ? await client.verify(n) : await client.readRound(n)
      if (!orders || r.buyers.some((a) => same(a, client.account))) data.push(r)
    }
    if (id !== undefined && client.account && !verify) setState(await client.accountState(id))
    setRounds(data)
  }, [id, verify, orders, client])
  const run: Execute = useCallback(
    async (name: string, fn: () => Promise<unknown>, success = 'Confirmed. Round refreshed.') => {
      if (locked.current || !isCurrent(epoch)) return
      locked.current = true
      setBusy(name)
      setMessage('')
      setError('')
      if (name !== 'Read receipt') clear()
      try {
        await fn()
        if (isCurrent(epoch)) {
          if (name !== 'Read receipt' && name !== 'Verify spend') await load()
          setMessage(success)
        }
      } catch (e) {
        setError(local && e instanceof Error ? e.message : explainError(e))
      } finally {
        locked.current = false
        setBusy('')
        setScan('')
      }
    },
    [clear, epoch, isCurrent, load],
  )
  useEffect(() => {
    if (client) void run('Syncing', async () => {}, '')
  }, [client, run])
  useEffect(() => {
    if (!client || id === undefined) return
    const timer = setInterval(() => {
      if (!locked.current)
        load()
          .then(() => setError(''))
          .catch((e) => setError(explainError(e)))
    }, 30000)
    return () => clearInterval(timer)
  }, [client, id, load])
  const r = rounds[0]
  const selling = same(client?.account, r?.seller)
  function unlock() {
    if (!client || !r) return
    void run(
      'Read receipt',
      async () => {
        clear()
        const n = seq.current
        if (selling) {
          const result = await client.sellerReceipt(r.id)
          if (n === seq.current) setSeller(result)
        } else {
          const value = await client.receipt(r.id)
          const spent = value.attempts
            ? await client.redemption(r.id, client.account!, value.attempts)
            : false
          if (n === seq.current) {
            setReceipt(value)
            if (value.attempts)
              setRedemption('Attempt #' + value.attempts + (spent ? ' · Credit spent' : ' · No credit spent'))
          }
        }
      },
      '',
    )
  }
  return (
    <div className="wrap desk" data-pending={loading || !!busy}>
      <Banner verify={verify} orders={orders} round={id !== undefined ? r : undefined} />
      {walletPaused && (
        <p className="note">
          <LockKeyhole size={15} /> Read only · Do not connect or sign.{' '}
          <a href={import.meta.env.BASE_URL + 'testing.html'}>View the MetaMask test report ↗</a>
        </p>
      )}
      <Setup />
      {client && (
        <>
          {(!orders || client.account) && (
            <div className="deskTitle">
              {id !== undefined ? (
                <Link to={verify ? '/verify' : '/rounds'}>
                  <ArrowLeft size={16} /> {verify ? 'Public receipts' : 'Rounds'}
                </Link>
              ) : (
                <h2>{orders ? 'Your rounds' : verify ? 'Public records' : 'Group purchases'}</h2>
              )}
              {r && id !== undefined && (
                <p className="sync">
                  <span>
                    Round #{id} · {phase(r)}
                  </span>
                  <span>
                    Block {r.block} · <span className="desk-clock-label">Chain time </span>
                    {date(r.timestamp)}
                  </span>
                </p>
              )}
              <button
                className="secondary"
                disabled={!!busy}
                onClick={() => run('Refresh', async () => {}, '')}
              >
                <RefreshCw className={busy === 'Refresh' ? 'desk-spin' : ''} size={15} /> Refresh
              </button>
            </div>
          )}
          <div className="status" role="status">
            {busy ? (
              <span className="desk-loading">
                <LoaderCircle className="desk-spin" size={17} />
                {busy === 'Syncing' ? (verify ? 'Checking public receipts' : 'Reading round data') : busy}…
                {scan && <span>{scan}</span>}
              </span>
            ) : error ? (
              <span className="error">{error} Refresh before retrying.</span>
            ) : (
              message && (
                <span className="ok">
                  <CheckCircle2 size={15} /> {message}
                </span>
              )
            )}
            {hash && (
              <span>
                {' '}
                Latest submitted transaction <Address value={hash} tx /> · Check its receipt before retrying.
              </span>
            )}
          </div>
          {error && r && (
            <p className="error">
              {id === undefined
                ? 'Showing cached rounds. Each record lists its block and chain time.'
                : 'Cached view from block ' + r.block + ' · ' + date(r.timestamp) + '.'}{' '}
              Live verification unavailable.
            </p>
          )}
          <fieldset disabled={!!busy || !!error} className="controls">
            {id === undefined ? (
              <div className="list">
                {!verify && !orders && !walletPaused && <Launch client={client} run={run} />}
                {orders && !client.account ? (
                  <section className="panel setup desk-wallet-prompt">
                    <LockedOrders />
                    <div>
                      <h2>{walletPaused ? 'Private orders are paused.' : 'Connect a wallet to find your orders.'}</h2>
                      <p>
                        {walletPaused
                          ? 'Private receipts need a wallet signature. Public round records remain available.'
                          : 'Use the test wallet you ordered with. Opening a private receipt requires a separate signature.'}
                      </p>
                      <div className="actions">
                        {!walletPaused && <button onClick={() => open('connect')}>Connect buyer wallet</button>}
                        <Link className="btn secondary" to="/rounds">
                          Browse rounds <ArrowRight size={16} />
                        </Link>
                      </div>
                    </div>
                  </section>
                ) : !busy && !rounds.length && !error ? (
                  <div className="panel">
                    No rounds found.{' '}
                    {orders || verify ? (
                      <Link to="/rounds">Browse rounds</Link>
                    ) : (
                      'Open the first round as a seller.'
                    )}
                  </div>
                ) : (
                  rounds.map((x) => <RoundLink key={x.address} r={x} verify={verify} />)
                )}
              </div>
            ) : (
              r && (
                <div className="workspace" data-verify={verify}>
                  <div className="stack">
                    {!verify && client.account && state && (
                      <>
                        {!selling && state.ordered && !receipt && (
                          <p className="note">Order recorded · Unlock your receipt to check funding.</p>
                        )}
                        {!selling &&
                          !state.ordered &&
                          active(r) &&
                          (r.slots < 8 ? (
                            <Purchase {...{ r, s: state, client, run }} />
                          ) : (
                            <div className="panel">All eight slots are taken.</div>
                          ))}
                        {(selling ? r.phase === 'Ready' : state.ordered) && (
                          <Private
                            {...{ r, client, run, receipt, seller, unlock, lock: clear, redemption }}
                          />
                        )}
                        {state.operator && (
                          <button
                            className="secondary"
                            onClick={() => run('Revoke operator', () => client.revoke(r.id))}
                          >
                            Revoke vault access
                          </button>
                        )}
                        {selling && r.phase === 'Ready' && <CheckIn {...{ r, client, run }} />}
                        <Advance {...{ r, client, run }} />
                      </>
                    )}
                    {!verify && !client.account && !walletPaused && (
                      <section className="panel">
                        <h2>Participate</h2>
                        <p>Connect a test wallet on chain 97. Actions require tBNB for gas.</p>
                        <button onClick={() => open('connect')}>Connect wallet</button>
                      </section>
                    )}
                    <Link className="btn secondary" to={(verify ? '/rounds/' : '/verify/') + id}>
                      {verify ? 'Open round' : 'View public evidence'} <ArrowRight size={16} />
                    </Link>
                    {verify && <Evidence r={r} />}
                  </div>
                  <div className="stack">
                    <Terms r={r} />
                  </div>
                </div>
              )
            )}
          </fieldset>
        </>
      )}
      {!local && (verify || !client) && <EncryptionCheck />}
      <p className="disclosure">
        <LockKeyhole size={15} />{' '}
        {local
          ? 'Local accounts use a cleartext harness. Enter synthetic values only.'
          : 'Each write costs test gas. Review the estimate in your wallet before signing. The app caps its estimate at 0.02 tBNB per transaction. Wallets, participation, timing, gas, attempts and the final tier are visible. Small groups can infer demand. Only use test data.'}
      </p>
    </div>
  )
}
