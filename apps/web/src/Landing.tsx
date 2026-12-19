import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, ChartNoAxesColumn, Clock3, Pause, Play, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { reference, showcase } from '../../../packages/core/index'
import { Asterisk } from './Asterisk'
import About from './About'
import { useFinanceMotion } from './useFinanceMotion'
import './landing.css'

function jumpTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.focus({ preventScroll: true })
  el.scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

export function LandingNav({ account, error }: { account: ReactNode; error: string }) {
  const [opened, setOpened] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!opened) return
    function outside(event: Event) {
      if (!menu.current?.contains(event.target as Node)) setOpened(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpened(false)
      toggle.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [opened])
  return (
    <header className="fh-header">
      <nav aria-label="Main">
        <div ref={menu} className="fh-brand" data-open={opened}>
          <Link
            to="/"
            aria-label="TierPact home"
            onClick={() => {
              setOpened(false)
              window.scrollTo(0, 0)
            }}
          >
            <i>
              <Asterisk />
            </i>
            tierpact.
          </Link>
          <button
            ref={toggle}
            aria-label={opened ? 'Close menu' : 'Open menu'}
            type="button"
            aria-controls="fh-nav"
            aria-expanded={opened}
            onClick={() => setOpened(!opened)}
          >
            <span />
            <span />
          </button>
          <div id="fh-nav" inert={!opened} className="fh-links">
            <button
              type="button"
              onClick={() => {
                setOpened(false)
                jumpTo('lab')
              }}
            >
              Scenario lab <span>01</span>
            </button>
            <Link to="/rounds">
              Rounds <span>02</span>
            </Link>
            <Link to="/orders">
              My orders <span>03</span>
            </Link>
            <Link to="/verify">
              Verify <span>04</span>
            </Link>
          </div>
        </div>
        <div className="fh-tools">
          {account}
          <Link className="fh-button" to="/rounds">
            View rounds
          </Link>
        </div>
      </nav>
      {error && (
        <p className="fh-error" role="alert">
          {error}
        </p>
      )}
    </header>
  )
}

const tracks = [
  'M0 262H124Q140 262 140 278V428Q140 444 156 444H296',
  'M0 318H280Q296 318 296 334V860',
  'M0 500H70Q86 500 86 484V468Q86 452 102 452H1136',
  'M0 556H98Q114 556 114 540V526Q114 510 130 510H1284Q1300 510 1300 526V548Q1300 564 1316 564H1432',
  'M0 618H120',
  'M140 606V572Q140 556 156 556H1264Q1280 556 1280 572V606Q1280 622 1296 622H1432',
  'M1432 262H1306Q1290 262 1290 278V428Q1290 444 1274 444H1136',
  'M1432 318H1152Q1136 318 1136 334V860',
  'M1340 452V484Q1340 500 1356 500H1432',
]

function Circuit() {
  return (
    <>
      <svg
        className="fh-wires"
        viewBox="0 0 1432 860"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="#cfcabb"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        {tracks.map((d) => (
          <path key={d} d={d} />
        ))}
        {[1, 2, 3, 7].map((i, j) => (
          <path
            key={i}
            className="fh-pulse"
            d={tracks[i]}
            strokeWidth="2"
            stroke="#b98a55"
            strokeLinecap="round"
            style={{ animationDuration: [7, 8, 9, 11][j] + 's', animationDelay: -j * 2.4 - 1.1 + 's' }}
          />
        ))}
      </svg>
      <div className="fh-chips" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <i key={i}>
            <span />
            <span />
            <span />
          </i>
        ))}
      </div>
    </>
  )
}

type Size = 99 | 100
const scenarios = { 99: reference(showcase(99)), 100: reference(showcase(100)) }
function OrderCard({ size, choose }: { size: Size; choose: (size: Size) => void }) {
  const { price, receipts, seller } = scenarios[size]
  const filled = receipts.reduce((n, r) => n + Number(r.qty), 0)
  const refund = scenarios[size].deposits - seller
  const share = (Number(refund) / Number(scenarios[size].deposits)) * 100
  return (
    <div className="fh-card-space">
      <button
        className="fh-card"
        type="button"
        onClick={() => choose(size)}
        aria-label={'Explore the ' + size + '-credit scenario at ' + price + ' tpUSD per credit'}
      >
        <span className="fh-card-head">
          <span>
            Group order · {size} credits<small>Sample settlement</small>
          </span>
          <span className="fh-tags" aria-hidden="true">
            <i>
              <Clock3 />
            </i>
            <i>
              <ChartNoAxesColumn />
            </i>
            <i>
              Details <ArrowUpRight />
            </i>
          </span>
        </span>
        <span className="fh-amount">
          {String(price)} tpUSD <small>/ credit</small>
        </span>
        <span className="fh-badge">
          <span>
            {size === 100 && <Check />}
            {filled} / {size}
          </span>{' '}
          credits filled
        </span>
        <span className="fh-card-chart">
          <svg viewBox="0 0 70 70" fill="none" strokeWidth="11" aria-hidden="true">
            <circle cx="35" cy="35" r="29" stroke="currentColor" />
            <circle
              cx="35"
              cy="35"
              r="29"
              stroke="#8d8784"
              transform="rotate(-90 35 35)"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - share}
            />
          </svg>
          <span className="fh-legend">
            <b>
              Deposit split <span>tpUSD</span>
            </b>
            <span>
              Seller receives <span>{String(seller)}</span>
            </span>
            <span>
              Buyer refunds <span>{String(refund)}</span>
            </span>
            <strong>
              Total deposited <span>{String(scenarios[size].deposits)}</span>
            </strong>
          </span>
        </span>
      </button>
    </div>
  )
}

type Props = { paused: boolean; pause: (v: boolean) => void; select: (size: Size) => void }
export default function Landing({ paused, pause, select }: Props) {
  const { root, canvas } = useFinanceMotion()
  const choose = (size: Size) => {
    select(size)
    jumpTo('lab')
  }
  return (
    <div className="fh" data-paused={paused} ref={root}>
      <section className="fh-hero" aria-labelledby="fh-title">
        <Circuit />
        <button
          className="fh-node"
          type="button"
          aria-label={paused ? 'Resume page motion' : 'Pause page motion'}
          title={paused ? 'Resume page motion' : 'Pause page motion'}
          onClick={() => pause(!paused)}
        >
          <Asterisk />
          {paused ? <Play /> : <Pause />}
        </button>
        <div className="fh-headline">
          <div className="fh-powered">
            Built with <i>Z</i> Zama
          </div>
          <h1 id="fh-title">
            <span>
              <span>Collective</span> <span>buying.</span>
            </span>{' '}
            <span>
              <span>Private</span> <span>budgets.</span>
            </span>
          </h1>
          <p>
            Pool your orders for compute credits and get a better rate without sharing your spending limit.
          </p>
          <div className="fh-actions">
            <button className="fh-button fh-primary" type="button" onClick={() => jumpTo('lab')}>
              Try the demo
            </button>
            <Link className="fh-button" to="/verify/guide">
              Explore the proof <ArrowUpRight size="1.1em" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="fh-hand">
          <canvas
            width="660"
            height="880"
            ref={canvas}
            role="img"
            aria-label="A hand holding a sage green device with an amber light"
          />
        </div>
        <div className="fh-info">
          <button type="button" onClick={() => jumpTo('about')}>
            <Asterisk /> How it works
          </button>
          <p>
            Three AI startups want a volume discount.{' '}
            <span>
              TierPact pools their orders without asking rivals to share budgets in a spreadsheet.
            </span>
          </p>
        </div>
        <div className="fh-cards">
          <OrderCard size={99} choose={choose} />
          <OrderCard size={100} choose={choose} />
        </div>
      </section>
      <About paused={paused} />
    </div>
  )
}
