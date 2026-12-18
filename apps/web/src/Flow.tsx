import { Check, ChevronDown, UsersRound, Workflow } from 'lucide-react'
import { useId, useState, type PointerEvent } from 'react'
import type { reference } from '../../../packages/core'
import './flow.css'

const buyers = ['Buyer A', 'Buyer B', 'Buyer C']
const marks = [
  'M-13 10 0-12 5-4-3 10ZM1 10 7 0 13 10Z',
  'M-10-11H1A6 6 0 0 1 1 1H-10ZM-10 4H6A4 4 0 0 1 6 12H-10Z',
  'M12 0A12 12 0 1 1 0-12V-5A5 5 0 1 0 5 0ZM3-12A11 11 0 0 1 12-3H3Z',
]
const numbers = new Intl.NumberFormat('en-US')

// Each coin uses the same identity and color as its row in the buyer table.
export function Coin({ index }: { index: number }) {
  const id = useId()
  return (
    <svg viewBox="0 0 72 72" aria-hidden="true" className="flow-object">
      <defs>
        <linearGradient id={id + 'rim'} x2=".8" y2="1">
          <stop stopColor="white" />
          <stop offset=".25" stopColor="currentColor" />
          <stop offset=".53" stopColor="#4c2a20" />
          <stop offset=".82" stopColor="currentColor" />
          <stop offset="1" stopColor="#fff7e8" />
        </linearGradient>
        <linearGradient id={id + 'face'} x2=".45" y2=".9">
          <stop stopColor="currentColor" stopOpacity=".76" />
          <stop offset=".6" stopColor="currentColor" stopOpacity=".06" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".32" />
        </linearGradient>
      </defs>
      <g transform="translate(34 33) rotate(-19) scale(.9 1)">
        <circle cx="4" cy="6" r="28" fill="#2d1614" stroke="currentColor" />
        <circle
          cx="3"
          cy="5"
          r="27"
          fill="none"
          stroke="currentColor"
          strokeDasharray="1.6 3.1"
          strokeWidth="4"
          opacity=".65"
        />
        <circle r="28" fill="#361a18" stroke={'url(#' + id + 'rim)'} strokeWidth="3.5" />
        <circle r="26" fill={'url(#' + id + 'face)'} />
        <circle r="22.5" fill="none" stroke="currentColor" strokeDasharray="14 3 1 3 1 3 10.4" />
        <path d={marks[index]} transform="translate(0 1.5)" fill="#1e1210" />
        <path d={marks[index]} fill="currentColor" stroke="white" strokeOpacity=".7" strokeWidth=".5" />
        <path d="M-23-15A27 27 0 0 1 2-27" stroke="white" strokeWidth="2.6" fill="none" />
      </g>
    </svg>
  )
}

function Payout({ refund }: { refund: boolean }) {
  const id = useId()
  return (
    <svg viewBox="0 0 76 76" aria-hidden="true" className="flow-object">
      <defs>
        <linearGradient id={id + 'edge'}>
          <stop stopColor="currentColor" />
          <stop offset=".07" stopColor="#502a21" />
          <stop offset=".3" stopColor="currentColor" stopOpacity=".55" />
          <stop offset=".67" stopColor="#321718" />
          <stop offset=".88" stopColor="currentColor" stopOpacity=".65" />
          <stop offset="1" stopColor="#321718" />
        </linearGradient>
      </defs>
      {[0, 1, 2].map((level) => (
        <g key={level} transform={'translate(38 ' + (51 - level * 10) + ')'} stroke="currentColor">
          <path d="M-27 0V8A27 10 0 0 0 27 8V0Z" fill={'url(#' + id + 'edge)'} />
          <path
            d="M-26 4A26 10 0 0 0 26 4"
            strokeDasharray="1 2"
            strokeWidth="4.5"
            opacity=".55"
            fill="none"
          />
          <ellipse rx="27" ry="10" fill="#341a15" strokeWidth="1.6" />
          <ellipse rx="22" ry="7.5" fill="currentColor" fillOpacity=".36" />
        </g>
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d={refund ? 'M49 26V20Q49 12 41 12H25M32 5 25 12 32 19' : 'M38 5V24M31 17 38 24 45 17'}
          stroke="currentColor"
          strokeWidth="4"
        />
        <path d="M15 34Q21 39 32 40" stroke="white" strokeWidth="1.6" />
      </g>
    </svg>
  )
}

// The pedestal, paired glass doors and lock occupy separate planes in the same perspective.
function Vault() {
  const id = useId()
  const paint = (name: string) => 'url(#' + id + name + ')'
  const shell = 'M150 16 216 54V132L150 170 84 132V54Z'
  const shackle = 'M131 89V73A19 19 0 0 1 169 73V89'
  const frame = '0 0 300 212'
  return (
    <span className="flow-rig" aria-hidden="true">
      <svg viewBox={frame}>
        <defs>
          <radialGradient id={id + 'aura'}>
            <stop stopColor="#cc924c" stopOpacity=".7" />
            <stop offset="1" stopColor="#b98a55" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id + 'glass'} x1=".1" y1="0" x2=".9" y2="1">
            <stop stopColor="#fff9e6" />
            <stop offset=".25" stopColor="#bd9772" />
            <stop offset=".49" stopColor="#673229" />
            <stop offset=".66" stopColor="#96544a" />
            <stop offset=".92" stopColor="#efc790" />
            <stop offset="1" stopColor="#fff2dc" />
          </linearGradient>
          <linearGradient id={id + 'base'}>
            {['#f4d6b0', '#46251f', '#bc8564', '#6c3630', '#331913', '#9c705c', '#4c211b', '#ffcf96'].map(
              (color, i) => (
                <stop key={color} offset={i / 7} stopColor={color} />
              ),
            )}
          </linearGradient>
          <linearGradient id={id + 'metal'} x2=".86" y2=".56">
            <stop stopColor="white" />
            <stop offset=".38" stopColor="#d9c29f" />
            <stop offset=".54" stopColor="#ffefdf" />
            <stop offset="1" stopColor="#ffc785" />
          </linearGradient>
        </defs>
        <ellipse cx="150" cy="110" rx="150" ry="101" fill={paint('aura')} />
        <g fill="none" stroke="#bd9567">
          <g className="flow-orbit">
            <circle cx="150" cy="93" r="92" opacity=".6" strokeDasharray="2 5" />
            <circle cx="150" cy="93" r="85" opacity=".8" strokeDasharray="34 8 1 5 1 22" />
            <path d="M58 93A92 92 0 0 1 79 35M242 93A92 92 0 0 1 221 151" stroke="#ffcf96" strokeWidth="2" />
            <circle cx="79" cy="35" r="3" fill="#fff2d9" />
            <circle cx="221" cy="151" r="3" fill="#fff2d9" />
          </g>
          <ellipse cx="150" cy="168" rx="133" ry="40" opacity=".5" strokeDasharray="3 6" />
        </g>
        {[175, 160].map((y) => (
          <g key={y} transform={'translate(150 ' + y + ')'} stroke="#cfa175">
            <path d="M-94 0V12A94 22 0 0 0 94 12V0Z" fill={paint('base')} />
            <path
              d="M-94 6A94 22 0 0 0 94 6"
              fill="none"
              stroke="#ecd9bd"
              strokeDasharray="1 3"
              strokeWidth="5"
            />
            <ellipse rx="94" ry="22" fill="#462321" strokeWidth="1.7" />
            <ellipse rx="82" ry="18" fill={paint('aura')} stroke="#ffba67" strokeWidth="1.6" />
          </g>
        ))}
        <path d={shell} fill="#552820" stroke="#b98a55" strokeWidth="3" />
        <path d={shell} fill={paint('aura')} stroke="#fbc792" strokeDasharray="6 3" />
        <defs>
          <g id={id + 'front'} strokeLinejoin="round">
            <path d={shell} fill="#381a18" stroke="#e4c6a0" strokeWidth="2" />
            <path d={shell} fill={paint('glass')} stroke={paint('metal')} strokeWidth="1.2" />
            <path d="M150 16V170L84 54H216L84 132" fill="#ffffff" opacity=".16" />
            <path d="M216 54 150 93 216 132 150 170V16" fill="#451d1c" opacity=".44" />
            <path
              d={shell}
              transform="translate(18 11.16) scale(.88)"
              fill="#3f1e17"
              fillOpacity=".86"
              stroke={paint('metal')}
            />
            <path
              d={shell}
              transform="translate(27 16.74) scale(.82)"
              fill={paint('aura')}
              stroke="#ab8561"
              strokeDasharray="2 3"
            />
            <path d="M92 62V119M208 70V124M119 43 150 25 186 46" stroke="white" fill="none" opacity=".55" />
            <path d="M150 25V162" stroke="#f4ddc5" opacity=".4" />
            <path d="M90 79v27M210 79v27" stroke="#ffda9a" strokeWidth="3" strokeLinecap="round" />
          </g>
        </defs>
      </svg>
      {['left', 'right'].map((side, i) => (
        <svg key={side} className={'flow-door flow-' + side} viewBox={i * 150 + ' 0 150 212'}>
          <use href={'#' + id + 'front'} />
        </svg>
      ))}
      <svg className="flow-latch" viewBox={frame}>
        <g className="flow-lock">
          <g className="flow-shackle" fill="none">
            <path d={shackle} stroke="#a77952" strokeWidth="11" />
            <path d={shackle} stroke={paint('metal')} strokeWidth="7" />
          </g>
          <rect x="120" y="84" width="60" height="50" rx="10" fill={paint('glass')} />
          <rect
            x="120"
            y="82"
            width="60"
            height="47"
            rx="9"
            fill={paint('metal')}
            stroke="#fff6e7"
            strokeWidth="2"
          />
          <path d="M147 107a6 6 0 1 1 6 0l2 9h-10Z" fill="#4b231e" />
        </g>
      </svg>
    </span>
  )
}

function tilt(event: PointerEvent<HTMLButtonElement>) {
  const el = event.currentTarget
  if (
    event.pointerType !== 'mouse' ||
    el.getAttribute('aria-expanded') === 'true' ||
    el.closest('[data-paused="true"]') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--yaw', ((event.clientX - rect.left) / rect.width - 0.5) * 32 + 'deg')
  el.style.setProperty('--pitch', (0.5 - (event.clientY - rect.top) / rect.height) * 20 + 'deg')
}

function Escrow({ owner, deposit, seller }: { owner: string; deposit: bigint; seller: bigint }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const values = [deposit, seller, deposit - seller].map((amount) => numbers.format(amount))
  return (
    <>
      <button
        className="flow-toggle"
        type="button"
        aria-label={(open ? 'Hide' : 'Show') + ' escrow breakdown'}
        aria-expanded={open}
        aria-controls={id}
        onPointerMove={tilt}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      >
        <Vault />
        <span className="flow-total">
          {owner} escrow <strong>{values[0]}</strong>
          <ChevronDown size={16} aria-hidden="true" />
        </span>
      </button>
      <div id={id} className="flow-equation" aria-hidden={!open}>
        <b>{owner} · tpUSD</b>
        <div className="flow-math">
          <strong>{values[0]}</strong> = <strong>{values[1]}</strong> + <strong>{values[2]}</strong>
        </div>
        <div className="flow-key">
          <span>Deposit</span>
          <span>Seller</span>
          <span>Refund</span>
        </div>
        <div className="flow-ratio" aria-hidden="true">
          <div style={{ width: deposit ? Number((seller * 10000n) / deposit) / 100 + '%' : '0%' }} />
        </div>
      </div>
    </>
  )
}

// Paths join the middle of each CSS grid cell. A matrix transposes them on narrow screens.
const wires = [
  'M0 50H90Q99 50 106 57L174 125Q181 132 190 132H300',
  'M0 150H300',
  'M0 250H90Q99 250 106 243L174 175Q181 168 190 168H300',
  'M300 138H415Q424 138 431 131L480 82Q487 75 496 75H600',
  'M300 162H415Q424 162 431 169L480 218Q487 225 496 225H600',
]

export default function Flow({ result }: { result?: ReturnType<typeof reference> }) {
  const [selected, select] = useState<number | null>(null)
  if (!result) {
    return (
      <section className="tp-flow" aria-label="Illustrative deposit flow">
        <p>Complete all three quantities to see how the deposits split.</p>
      </section>
    )
  }
  const row = selected === null ? undefined : result.receipts[selected]
  const deposit = row ? row.charge + row.refund : result.deposits
  const seller = row?.charge ?? result.seller
  const refund = deposit - seller
  const owner = selected === null ? 'Group' : buyers[selected]
  return (
    <section className="tp-flow" aria-label="Illustrative deposit flow">
      <div className="flow-heading">
        <div>
          <h2 tabIndex={-1} id="tp-split-heading">
            <Workflow size={20} aria-hidden="true" />
            Where deposits go
          </h2>
          <p>Synthetic tpUSD · Select a buyer or open the vault to see the split.</p>
        </div>
        <button type="button" aria-pressed={selected === null} onClick={() => select(null)}>
          <UsersRound size={16} aria-hidden="true" /> All buyers
        </button>
      </div>
      <div className="flow-scene">
        <div className="flow-inputs" role="group" aria-label="Trace a buyer">
          {result.receipts.map(({ charge, refund }, i) => (
            <button
              key={buyers[i]}
              type="button"
              data-tone={i}
              aria-pressed={selected === i}
              aria-label={buyers[i] + ' deposit of ' + numbers.format(charge + refund) + ' tpUSD'}
              onClick={() => select(selected === i ? null : i)}
            >
              <Coin index={i} />
              <span>
                {buyers[i]}
                <strong>{numbers.format(charge + refund)}</strong>
              </span>
              {selected === i && <Check aria-hidden="true" size={16} />}
            </button>
          ))}
        </div>
        <div className="flow-hub">
          <svg
            className="flow-wires"
            viewBox="0 0 600 300"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <g>
              {wires.map((d, i) => {
                const active = i < 3 ? selected === null || selected === i : (i === 3 ? seller : refund) > 0n
                return (
                  <g key={d} data-tone={i} data-active={active} stroke="currentColor">
                    <path d={d} strokeWidth="8" opacity=".09" />
                    <path d={d} strokeWidth="1.6" opacity=".72" />
                    {active && (
                      <path
                        key={owner}
                        className="flow-pulse"
                        d={d}
                        pathLength="100"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray="5 95"
                        strokeDashoffset={i < 3 ? -22 : -72}
                      />
                    )}
                  </g>
                )
              })}
            </g>
          </svg>
          <Escrow owner={owner} deposit={deposit} seller={seller} />
        </div>
        <dl className="flow-outputs">
          <div data-tone="3">
            <dt>
              <Payout refund={false} />
              To seller
            </dt>
            <dd>{numbers.format(seller)}</dd>
          </div>
          <div data-tone="4">
            <dt>
              <Payout refund />
              {row ? 'Refund' : 'Refunds'}
            </dt>
            <dd>{numbers.format(refund)}</dd>
          </div>
        </dl>
      </div>
      <p role="status" className="tp-sr">
        {owner} deposited {numbers.format(deposit)} tpUSD. The seller receives {numbers.format(seller)} tpUSD.
        Buyers receive {numbers.format(refund)} tpUSD back.
      </p>
    </section>
  )
}
