import {
  ArrowRight,
  MoveHorizontal,
  Maximize2,
  ArrowDown,
  Pause,
  Play,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  FlaskConical,
  Sparkles,
  Boxes,
  PackageCheck,
  BadgeDollarSign,
  SlidersHorizontal,
  ShieldCheck,
  Layers3,
  Minus,
  Plus,
  ReceiptText,
  RotateCcw,
  TrendingDown,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { reference, showcase, type Example } from '../../../packages/core/index'
import Landing from './Landing'
import Flow, { Coin } from './Flow'
import { ModelCanvas, useRotation } from './ModelCanvas'
import { OrbitControls } from './Orbit'
import { TierViewer } from './TierViewer'
import { TierScene } from './TierScene'
import './explore.css'
import './buyers.css'

const buyers = ['Buyer A', 'Buyer B', 'Buyer C'] as const
const prices = [12n, 10n, 8n] as const
const thresholds = [1n, 60n, 100n] as const
const amounts = new Intl.NumberFormat('en-US')
const money = (value?: bigint) => (value === undefined ? '–' : amounts.format(value))
const preset = (size: Example) => showcase(size).map(({ q, m }) => ({ q: String(q), m }))
type Row = ReturnType<typeof preset>[number]
type Outcome = ReturnType<typeof reference>
const isValid = (value: string) => /^(?:[1-9]\d?|100)$/.test(value)
const disclosure = 'Illustrative orders · no blockchain writes'
const countFilled = (result?: Outcome) => result?.receipts.reduce((total, r) => total + r.qty, 0n)

function matches(rows: Row[], size: Example) {
  return preset(size).every(({ q, m }, i) => q === rows[i]?.q && m === rows[i]?.m)
}

function PriceCurve({
  paused,
  expand,
  price,
  selected,
  select,
}: {
  price?: bigint
  selected: number | null
  select: (index: number | null) => void
  expand: () => void
  paused: boolean
}) {
  const { cam, bind, reset } = useRotation()
  const [pointed, point] = useState<number | null>(null)
  const active = prices.findIndex((p) => p === price)
  const description =
    'Price per compute credit in tpUSD. 1 eligible credit unlocks 12, 60 unlock 10, and 100 unlock 8. ' +
    (price === undefined ? 'Check quantities.' : price ? 'Active price ' + price + '.' : 'No deal.')
  return (
    <>
      <div
        className="tp-curve"
        role="group"
        aria-label="Inspect a price tier"
        onPointerMove={(e) => {
          if (
            e.pointerType !== 'mouse' ||
            e.currentTarget.closest('[data-paused="true"]') ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
          )
            return
          const el = e.currentTarget
          const box = el.getBoundingClientRect()
          el.style.setProperty('--orbit-x', ((e.clientX - box.left) / box.width - 0.5) * 15 + 'px')
          el.style.setProperty('--orbit-y', ((e.clientY - box.top) / box.height - 0.5) * 12 + 'px')
        }}
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty('--orbit-x')
          e.currentTarget.style.removeProperty('--orbit-y')
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') select(null)
        }}
      >
        <TierScene description={description} active={active} />
        <ModelCanvas cam={cam} active={active} focus={pointed ?? selected} paused={paused} />
        {prices.map((p, i) => (
          <button
            key={String(p)}
            type="button"
            aria-label={'Inspect ' + p + ' tpUSD tier'}
            aria-pressed={selected === i}
            {...bind}
            aria-describedby="tier-detail tp-gesture"
            disabled={price === undefined}
            className="tp-tier-hit"
            data-active={i === active}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') point(i)
            }}
            onPointerLeave={() => point(null)}
            onFocus={() => point(i)}
            onBlur={() => point(null)}
            style={{ left: ((15 + i * 230) * 100) / 720 + '%' }}
            onClick={(e) => {
              if (!e.detail || !cam.drag) select(selected === i ? null : i)
            }}
          >
            <span className="tp-tier-tag" style={{ top: ((14 + i * 38) * 100) / 330 + '%' }}>
              {i === active && <Check size={14} strokeWidth={3} />}
              <b>{String(p)}</b> tpUSD
            </span>
            <span className="tp-threshold">
              {String(thresholds[i])}+ {i ? 'credits' : 'credit'}
            </span>
          </button>
        ))}
        <OrbitControls />
      </div>
      <div className="tp-3d-tools">
        <span id="tp-gesture">
          <MoveHorizontal size={16} aria-hidden="true" /> Drag to rotate
          <span className="tp-sr"> or use the left and right arrow keys. Press Home to reset.</span>
        </span>
        <button type="button" title="Reset rotation" aria-label="Reset rotation" onClick={reset}>
          <RotateCcw size={14} />
        </button>
        <button type="button" onClick={expand} disabled={price === undefined}>
          <Maximize2 size={14} aria-hidden="true" />
          3D view
        </button>
      </div>
    </>
  )
}

function Chart({
  pause,
  paused,
  price,
  requested,
  demand,
  filled,
  at99,
  at100,
}: {
  price?: bigint
  requested?: bigint
  demand?: Outcome['d']
  filled?: bigint
  paused: boolean
  pause: (value: boolean) => void
  at99: boolean
  at100: boolean
}) {
  const [view, show] = useState(false)
  const active = prices.findIndex((p) => p === price)
  const [selected, select] = useState<number | null>(null)
  const scenario = at99 ? 99 : at100 ? 100 : null
  useEffect(() => {
    select(null)
  }, [scenario])
  const percentage =
    requested && filled !== undefined ? (100 * Number(filled)) / Number(requested) : undefined
  const eligible = selected === null ? undefined : demand?.[2 - selected]
  const inspected =
    selected === null || eligible === undefined
      ? ''
      : (() => {
          const min = thresholds[selected]
          const gap = min - eligible
          const outcome =
            gap > 0n
              ? gap + (gap === 1n ? ' credit short.' : ' credits short.')
              : prices[selected] === price
                ? 'This is the best qualifying rate.'
                : 'A lower rate qualifies.'
          return prices[selected] + ' tpUSD · ' + eligible + ' eligible, ' + min + ' needed. ' + outcome
        })()
  const summary =
    price === undefined
      ? 'Enter 1 to 100 whole credits for each buyer.'
      : at99
        ? 'One more credit drops the price from 10 to 8 for everyone.'
        : at100
          ? '75 → 100 filled. A and B pay 150 tpUSD less together.'
          : !price
            ? 'No tier qualifies. Each buyer gets a full refund.'
            : filled === requested
              ? 'All three buyers qualify at this price.'
              : 'Buyers with lower ceilings get their full deposit back.'
  return (
    <section className="tp-chart" aria-label="Price by eligible volume">
      <PriceCurve
        paused={paused || view}
        expand={() => show(true)}
        price={price}
        selected={selected}
        select={select}
      />
      {view && demand && (
        <TierViewer
          tiers={prices.map((p, i) => ({ price: p, needed: thresholds[i], eligible: demand[2 - i] }))}
          active={active}
          start={selected ?? (active < 0 ? 2 : active)}
          paused={paused}
          pause={pause}
          close={() => show(false)}
        />
      )}
      <div className="tp-chart-top">
        <div>
          <h2>
            <BadgeDollarSign size={16} aria-hidden="true" /> Price per credit
          </h2>
          <div className="tp-price">
            <strong key={String(price)} data-testid="price" className={price === 0n ? 'tp-no-deal' : ''}>
              {price === 0n ? 'No deal' : money(price)}
            </strong>
            {!!price && <span>tpUSD</span>}
          </div>
        </div>
        <dl aria-live="polite" aria-atomic="true">
          <div>
            <dt>
              <Boxes size={16} aria-hidden="true" />
              Requested
            </dt>
            <dd data-testid="requested">{money(requested)}</dd>
          </div>
          <div className="tp-fill-cell">
            <dt>
              <PackageCheck size={16} aria-hidden="true" />
              Filled
            </dt>
            <dd data-testid="filled">{money(filled)}</dd>
            {percentage !== undefined && (
              <svg
                className="tp-gauge"
                viewBox="0 0 48 48"
                role="img"
                aria-label={money(filled) + ' of ' + money(requested) + ' credits filled'}
              >
                <circle
                  cx="24"
                  cy="24"
                  r="22"
                  fill="none"
                  stroke="var(--teal)"
                  strokeDasharray="1 3.32"
                  opacity=".55"
                />
                <g fill="none" strokeWidth="4" transform="rotate(-90 24 24)">
                  <circle cx="24" cy="24" r="17.5" stroke="var(--outline)" />
                  <circle
                    cx="24"
                    cy="24"
                    r="17.5"
                    stroke="var(--jade)"
                    pathLength="100"
                    strokeDasharray={percentage + ' 100'}
                  />
                </g>
                <text x="24" y="27.5" textAnchor="middle" fill="var(--ink)">
                  {Math.round(percentage)}%
                </text>
              </svg>
            )}
          </div>
        </dl>
      </div>
      <p role="status" id="tier-detail">
        <TrendingDown size={18} aria-hidden="true" />
        <span>{inspected || summary}</span>
        {inspected && (
          <button
            type="button"
            className="tp-dismiss"
            aria-label="Close tier details"
            onClick={() => select(null)}
          >
            <X size={16} />
          </button>
        )}
        <span className="tp-sr">
          {price === 0n ? 'No deal.' : price ? ' Price ' + price + ' tpUSD per credit.' : ''}
        </span>
      </p>
    </section>
  )
}

function BuyerMark({ i }: { i: number }) {
  const shapes = [
    <path key="a" d="M2 20 12 3l4 7-6 10H2Zm11 0 4.5-7.5L22 20h-9Z" />,
    <path key="b" d="M4 3h9a5 5 0 0 1 0 10H4V3Zm0 12h12a3 3 0 1 1 0 6H4v-6Z" />,
    <path key="c" d="M21 12a9 9 0 1 1-9-9v5a4 4 0 1 0 4 4Zm-7-9a8 8 0 0 1 7 7h-7Z" />,
  ]
  return (
    <span aria-hidden="true" className={'tp-buyer-mark mark-' + i}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
        <title>Startup {i + 1}</title>
        {shapes[i]}
      </svg>
    </span>
  )
}

function BuyerRow({
  i,
  row,
  receipt,
  update,
  open,
}: {
  i: number
  row: Row
  receipt?: Outcome['receipts'][number]
  update: (row: Row) => void
  open: () => void
}) {
  const buyer = buyers[i]
  const valid = isValid(row.q)
  function adjust(delta: number) {
    const qty = valid ? Number(row.q) + delta : 1
    update({ ...row, q: String(qty) })
  }
  return (
    <tr data-testid={'buyer-' + buyer?.slice(-1)}>
      <th scope="row">
        <span className="tp-buyer">
          <BuyerMark i={i} />
          {buyer}
        </span>
      </th>
      <td data-label="Quantity" className="tp-quantity">
        <div className="tp-adjust" data-invalid={!valid}>
          <button
            type="button"
            aria-label={'Decrease ' + buyer + ' quantity'}
            onClick={() => adjust(-1)}
            disabled={row.q === '1'}
          >
            <Minus size={15} aria-hidden="true" />
          </button>
          <input
            value={row.q}
            type="number"
            min="1"
            max="100"
            step="1"
            inputMode="numeric"
            required
            aria-label={buyer + ' quantity'}
            aria-invalid={!valid}
            aria-describedby={!valid ? 'tp-error-' + i : undefined}
            onChange={(e) => update({ ...row, q: e.target.value })}
          />
          <button
            type="button"
            aria-label={'Increase ' + buyer + ' quantity'}
            onClick={() => adjust(1)}
            disabled={row.q === '100'}
          >
            <Plus size={15} aria-hidden="true" />
          </button>
        </div>
        {!valid && (
          <span role="alert" className="tp-invalid" id={'tp-error-' + i}>
            Use 1–100 whole credits
          </span>
        )}
      </td>
      <td data-label="Price ceiling" className="tp-ceiling">
        <span>
          <select
            aria-label={buyer + ' ceiling'}
            value={String(row.m)}
            onChange={(e) => update({ ...row, m: BigInt(e.target.value) })}
          >
            <option value="8">8</option>
            <option value="10">10</option>
            <option value="12">12</option>
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </td>
      <td data-label="Deposit">{valid ? money(BigInt(row.q) * row.m) : '–'}</td>
      <td data-label="Filled">{money(receipt?.qty)}</td>
      <td data-label="Charge">{money(receipt?.charge)}</td>
      <td data-label="Refund" className={receipt?.refund ? 'tp-refund' : ''}>
        {money(receipt?.refund)}
      </td>
      <td className="tp-view">
        <button
          type="button"
          aria-label={'View ' + buyer + ' receipt'}
          title={'View ' + buyer + ' receipt'}
          onClick={open}
          disabled={!receipt}
        >
          <ReceiptText size={18} aria-hidden="true" />
          <span>Receipt</span>
        </button>
      </td>
    </tr>
  )
}

function Receipt({
  i,
  row,
  receipt,
  price,
  close,
}: {
  i: number
  row: Row
  receipt: Outcome['receipts'][number]
  price: bigint
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog className="tp-receipt" aria-label={buyers[i] + ' receipt'} ref={dialog} onClose={close}>
      <div className="tp-receipt-head">
        <strong>
          <ReceiptText size={17} aria-hidden="true" /> Synthetic receipt
        </strong>
        <button type="button" aria-label="Close receipt" onClick={() => dialog.current?.close()}>
          <X size={19} aria-hidden="true" />
        </button>
      </div>
      <h2>
        <BuyerMark i={i} />
        {buyers[i]}
      </h2>
      <p>{disclosure}</p>
      <dl>
        <div>
          <dt>Compute credits requested</dt>
          <dd>{row.q}</dd>
        </div>
        <div>
          <dt>Maximum per credit</dt>
          <dd>{money(row.m)} tpUSD</dd>
        </div>
        <div>
          <dt>Deposit</dt>
          <dd>{money(receipt.charge + receipt.refund)} tpUSD</dd>
        </div>
        <div>
          <dt>Group price per credit</dt>
          <dd>{price ? money(price) + ' tpUSD' : 'No deal'}</dd>
        </div>
        <div>
          <dt>Charged</dt>
          <dd>{money(receipt.charge)} tpUSD</dd>
        </div>
        <div>
          <dt>Refund</dt>
          <dd>{money(receipt.refund)} tpUSD</dd>
        </div>
      </dl>
      <div className="tp-receipt-qty">
        Usable test credits<strong>{money(receipt.qty)}</strong>
      </div>
      <p>
        {receipt.qty
          ? 'Each credit represents one simulated compute job.'
          : price
            ? 'Your ceiling was below the group price, so you get a full refund.'
            : 'No tier qualified, so you get a full refund.'}
      </p>
    </dialog>
  )
}

function HowItWorks({ price, demand }: { price?: bigint; demand?: string[] }) {
  return (
    <section className="tp-notes" aria-label="How group pricing works">
      <div>
        <h2>
          <Layers3 size={19} aria-hidden="true" />
          How the price is set
        </h2>
        <p>
          Each buyer deposits quantity × price ceiling. Each tier counts fully funded orders whose ceilings
          cover its price. The lowest price with enough credits wins.
        </p>
        <ul>
          {prices.map((p, i) => (
            <li key={String(p)}>
              <strong>{String(p)} tpUSD</strong>
              <span>{demand?.[2 - i] ?? '–'} eligible</span>
              <span>{String(thresholds[i])} needed</span>
              {price === p && (
                <b>
                  <Check size={15} aria-hidden="true" />
                  Active
                </b>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2>
          <ShieldCheck size={20} aria-hidden="true" />
          What stays private?
        </h2>
        <p>
          This lab shows all three orders so you can check the math. In a testnet round, the contract computes
          on encrypted quantities and price ceilings.
        </p>
        <p>
          Buyers see their own receipts. The seller sees final proceeds. Wallets, timing and the verified tier
          are public, so small groups may reveal clues.
        </p>
        <Link to="/rounds">
          Browse rounds <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}

function LabNotice() {
  const notice = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = notice.current
    if (!node) return
    const refresh = () => {
      const pinned = String(node.getBoundingClientRect().top <= 0)
      if (node.dataset.pinned !== pinned) node.dataset.pinned = pinned
    }
    refresh()
    window.addEventListener('scroll', refresh, { passive: true })
    return () => window.removeEventListener('scroll', refresh)
  }, [])
  return (
    <div className="tp-lab-label" ref={notice}>
      <strong>
        <FlaskConical size={15} aria-hidden="true" />
        Scenario lab · synthetic
      </strong>
      <span>{disclosure}</span>
    </div>
  )
}

export default function Explore({ theme }: { theme: ReactNode }) {
  const [rows, setRows] = useState(() => preset(99))
  const [paused, setPaused] = useState(false)
  const [receipt, setReceipt] = useState<number | null>(null)
  const result = rows.every((r) => isValid(r.q))
    ? reference(rows.map((r) => ({ q: BigInt(r.q), m: r.m })))
    : undefined
  const at99 = matches(rows, 99)
  const at100 = matches(rows, 100)
  const filled = countFilled(result)
  const excluded = buyers.filter((_, i) => result?.receipts[i]?.qty === 0n)
  const explanation = !result
    ? 'Complete each order to see the updated breakdown.'
    : at99
      ? 'Buyer C can pay up to 8. The group falls one credit short of that tier, so C gets all 192 tpUSD back. The seller receives 750.'
      : at100
        ? 'C goes from 24 to 25 credits, taking requests from 99 to 100. A gets 80 back and B gets 70. The seller receives 800, up 50.'
        : !result.price
          ? 'No deal. Too few credits qualify at each price, so every deposit goes back in full.'
          : excluded.length
            ? excluded.join(' and ') +
              (excluded.length === 1 ? ' has a ceiling' : ' have ceilings') +
              ' below ' +
              result.price +
              ' tpUSD. Only orders that cover the price are filled.'
            : 'All orders qualify. Each buyer gets back the difference between their deposit and their charge.'
  return (
    <>
      <Landing paused={paused} pause={setPaused} select={(size) => setRows(preset(size))} />
      <div id="lab" tabIndex={-1} className="explore" data-paused={paused}>
        <LabNotice />
        <div className="tp-hero">
          <section className="tp-intro" aria-label="Compute credit group purchase">
            <h2>
              One more credit <br /> changes the price <br />
              <em>for everyone.</em>
            </h2>
            <p>
              Change Buyer C’s order from 24 to 25 credits to see who qualifies and how much each buyer pays.
            </p>
            <div className="tp-actions">
              <button type="button" onClick={() => setRows(preset(at100 ? 99 : 100))}>
                {at100 ? (
                  <RotateCcw size={17} aria-hidden="true" />
                ) : (
                  <Sparkles size={17} aria-hidden="true" />
                )}
                {at100 ? 'Back to 99' : 'Try 99 → 100'}
              </button>
              <Link to="/verify">
                Verify on testnet <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <div className="tp-group">
              <div className="tp-coins" role="group" aria-label="Quick receipts">
                {buyers.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    data-tone={i}
                    disabled={!result}
                    aria-label={'Open ' + name + ' receipt'}
                    title={name + ' receipt'}
                    onClick={() => setReceipt(i)}
                  >
                    <Coin index={i} />
                  </button>
                ))}
              </div>
              {result ? (
                <>
                  <span>
                    <b>{buyers.length - excluded.length} of 3</b> orders filled
                  </span>
                  <button
                    type="button"
                    className="tp-jump"
                    onClick={() => {
                      const title = document.getElementById('tp-split-heading')
                      title?.focus({ preventScroll: true })
                      title?.closest('section')?.scrollIntoView({
                        block: 'center',
                        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                          ? 'instant'
                          : 'smooth',
                      })
                    }}
                  >
                    View split <ArrowDown size={14} aria-hidden="true" />
                  </button>
                </>
              ) : (
                <span>Check buyer quantities</span>
              )}
              <button
                type="button"
                className="tp-pause"
                aria-label={paused ? 'Play animations' : 'Pause animations'}
                title={paused ? 'Play animations' : 'Pause animations'}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
              </button>
              {theme}
            </div>
          </section>
          <Chart
            pause={setPaused}
            paused={paused}
            price={result?.price}
            requested={result?.d[0]}
            demand={result?.d}
            filled={filled}
            at99={at99}
            at100={at100}
          />
        </div>

        <section className="tp-lab" aria-labelledby="tp-lab-heading">
          <div className="tp-lab-head">
            <div>
              <h2 id="tp-lab-heading">
                <SlidersHorizontal size={19} aria-hidden="true" />
                Buyer breakdown
              </h2>
              <p>Edit any order. Prices and payments use tpUSD test tokens.</p>
            </div>
            <div className="tp-controls">
              <div role="group" aria-label="Scenario presets">
                <button type="button" onClick={() => setRows(preset(99))} aria-pressed={at99}>
                  99 credits
                </button>
                <button type="button" onClick={() => setRows(preset(100))} aria-pressed={at100}>
                  100 credits
                </button>
                <button type="button" onClick={() => setRows(preset('no-sale'))} aria-pressed={matches(rows, 'no-sale')}>
                  No sale
                </button>
              </div>
              <button type="button" className="tp-reset" onClick={() => setRows(preset(99))}>
                <RotateCcw size={15} aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
          <table aria-label="Illustrative orders and payments in test tpUSD">
            <thead>
              <tr>
                <th scope="col">Buyer</th>
                <th scope="col">Quantity</th>
                <th scope="col">Price ceiling</th>
                <th scope="col">Deposit</th>
                <th scope="col">Filled</th>
                <th scope="col">Charge</th>
                <th scope="col">Refund</th>
                <th scope="col">
                  <span className="tp-sr">Receipt</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <BuyerRow
                  key={buyers[i]}
                  row={row}
                  i={i}
                  receipt={result?.receipts[i]}
                  update={(next) => setRows(rows.map((r, j) => (j === i ? next : r)))}
                  open={() => setReceipt(i)}
                />
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Group total</th>
                <td>{money(result?.d[0])}</td>
                <td>–</td>
                <td data-label="Deposit">{money(result?.deposits)}</td>
                <td data-label="Filled">{money(filled)}</td>
                <td data-label="Seller" data-testid="seller">
                  {money(result?.seller)}
                </td>
                <td data-label="Refund" data-testid="refunds">
                  {result ? money(result.deposits - result.seller) : '–'}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
          <div className="tp-explain">
            <CircleHelp size={18} aria-hidden="true" />
            <div>
              <p>{explanation}</p>
              {at100 && (
                <p>
                  At the 12 tpUSD list price, 100 credits would cost 1,200. The group pays 800, a 400
                  difference (33.33%). The 150 refund comes from deposits.
                </p>
              )}
            </div>
          </div>
        </section>
        <Flow result={result} />
        <HowItWorks price={result?.price} demand={result?.d.map(money)} />
        {receipt !== null && result && (
          <Receipt
            i={receipt}
            row={rows[receipt]!}
            receipt={result.receipts[receipt]!}
            price={result.price}
            close={() => setReceipt(null)}
          />
        )}
      </div>
    </>
  )
}
