import { memo, useLayoutEffect, useRef, useState } from 'react'
import { animateOrbit } from './orbitMotion'
import './orbit.css'

const controls = [
  ['planet', 'Expand planetary rings'],
  ['cube', 'Split the cube'],
  ['crystal', 'Burst the crystal'],
] as const

export function OrbitControls() {
  const [active, setActive] = useState({ planet: false, cube: false, crystal: false })
  return controls.map(([object, label]) => (
    <button
      type="button"
      key={object}
      className="tp-orbit-hit"
      data-object={object}
      title={label}
      aria-label={label}
      aria-pressed={active[object]}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={() => setActive((current) => ({ ...current, [object]: !current[object] }))}
    />
  ))
}

// Fixed coordinates keep the illustration stable across edits and motion settings.
const stars = Array.from({ length: 130 }, (_, i) => ({
  x: ((i * 137) % 887) - 70,
  y: ((i * i * 33 + i * 17) % 347) - 29,
  r: i % 6 ? 0.82 : 1.5,
}))

function Optics() {
  return (
    <defs>
      <linearGradient id="orb-fade" gradientUnits="userSpaceOnUse" x1="-140" x2="895">
        <stop stopColor="white" stopOpacity="0" />
        <stop offset=".14" stopColor="white" />
        <stop offset=".84" stopColor="white" />
        <stop offset="1" stopColor="white" stopOpacity="0" />
      </linearGradient>
      <mask id="orb-mask" maskUnits="userSpaceOnUse" x="-140" y="-80" width="1035" height="490">
        <rect x="-140" y="-80" width="1035" height="490" fill="url(#orb-fade)" />
      </mask>
      <radialGradient id="orb-glass" cx=".29" cy=".22" r=".84">
        <stop stopColor="#c3c5ff" />
        <stop offset=".18" stopColor="#9570ff" />
        <stop offset=".38" stopColor="#6042c6" />
        <stop offset=".67" stopColor="#231866" />
        <stop offset=".84" stopColor="#131742" />
        <stop offset=".95" stopColor="#293d97" />
        <stop offset="1" stopColor="#79f4ff" />
      </radialGradient>
      <linearGradient id="orb-silk" x1="0" y1=".08" x2=".94" y2=".78">
        <stop stopColor="#8b67ff" />
        <stop offset=".28" stopColor="#e7d1ff" />
        <stop offset=".48" stopColor="#9b6aff" />
        <stop offset=".8" stopColor="#758bff" />
        <stop offset="1" stopColor="#75fffb" />
      </linearGradient>
      <linearGradient id="orb-prism" x1="0" y1=".12" x2=".73" y2="1">
        <stop stopColor="#ffe8ff" />
        <stop offset=".17" stopColor="#ad97ff" />
        <stop offset=".54" stopColor="#6539f8" />
        <stop offset=".86" stopColor="#332485" />
        <stop offset="1" stopColor="#67e8ff" />
      </linearGradient>
      <linearGradient id="orb-blue" x1="0" y1="0" x2=".66" y2=".95">
        <stop stopColor="#69fcff" />
        <stop offset=".35" stopColor="#587aff" />
        <stop offset=".58" stopColor="#322077" />
        <stop offset=".9" stopColor="#482fc8" />
        <stop offset="1" stopColor="#c197ff" />
      </linearGradient>
      <path id="orb-star" d="M0-11Q.85-1 8 0 1 1 0 11-1 1-8 0-.85-1 0-11Z" fill="#efffff" />
      <g id="orb-cube" stroke="#c9cdff" strokeWidth=".85" strokeLinejoin="round">
        <circle r="7" fill="#8bfcff" />
        <use href="#orb-star" stroke="none" />
        {['prism', 'silk', 'blue'].map((tone) => (
          <g key={tone} className="tp-cube-face">
            <rect x="-16" y="-16" width="32" height="32" rx="1" fill={'url(#orb-' + tone + ')'} />
            <path d="M-13-13H13V13H-13Z" stroke="#efffff" opacity=".65" fill="none" />
            <path d="M-16-16H16L-16-8Z" fill="white" opacity=".47" stroke="none" />
            <path d="M-6-6H6V6H-6Z" fill="#382b98" stroke="white" />
            <path d="M-3-3H3V3H-3Z" fill="#d8fdff" />
          </g>
        ))}
      </g>
      <g id="orb-crystal" stroke="#abd1ff" strokeWidth=".6" strokeLinejoin="round">
        <g className="tp-gem-faces">
          {[
            'silk',
            'blue',
            'prism',
            'silk',
            'blue',
            'prism',
            'blue',
            'prism',
            'blue',
            'prism',
            'blue',
            'prism',
          ].map((tone, i) => (
            <path key={i} fill={'url(#orb-' + tone + ')'} />
          ))}
        </g>
        <g className="tp-orb-sparks">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <path
              key={angle}
              transform={'rotate(' + angle + ')'}
              d="M0-34 4-45 0-55-4-45Z"
              fill="url(#orb-silk)"
            />
          ))}
        </g>
      </g>
    </defs>
  )
}

function Planet() {
  return (
    <g className="tp-planet" transform="translate(660 22) rotate(-23)">
      <g className="tp-drift">
        <circle r="98" fill="url(#ice-field)" opacity=".64" />
        <g className="tp-ring" fill="none" stroke="url(#orb-silk)">
          <ellipse rx="85" ry="16" strokeWidth=".8" />
          <ellipse rx="75" ry="12" strokeWidth="4" opacity=".53" />
          <ellipse rx="96" ry="22" strokeDasharray="1 6" opacity=".76" />
        </g>
        <circle r="43" fill="url(#orb-glass)" stroke="url(#orb-silk)" strokeWidth="1.6" />
        <path className="tp-wire-globe" stroke="#d7ddff" opacity=".53" strokeWidth=".85" fill="none" />
        <path d="M-39-15 A42 42 0 0 1 25-33 A48 48 0 0 0-39-15Z" fill="#f2e5ff" />
        <path d="M-40-8Q-22 15 41-5L39 8Q-18 24-40-8" opacity=".25" fill="#080f3a" />
        <g className="tp-ring" fill="none" stroke="url(#orb-silk)">
          <path d="M-85 0 A85 16 0 0 0 85 0" strokeWidth="1.2" />
          <path d="M-75 0 A75 12 0 0 0 75 0" strokeWidth="6" filter="url(#tier-bloom)" />
          <path d="M-75 0 A75 12 0 0 0 75 0" strokeWidth="3.2" />
          <path d="M-70 0 A70 9 0 0 0 70 0" strokeWidth="1.3" stroke="#fff" />
        </g>
        {[6, 3.6, 4.3, 3].map((r, i) => (
          <g className="tp-satellite" key={r}>
            <circle r={r * 3} fill="url(#ice-field)" />
            <circle r={r} fill={i % 2 ? '#adfff4' : 'url(#orb-glass)'} stroke="#f5f6ff" />
          </g>
        ))}
        <use href="#orb-star" x="-18" y="-38" />
        <use href="#orb-star" x="55" y="8" />
      </g>
    </g>
  )
}

// Light filaments extend out past the chart, behind the solid stack faces.
function Trails() {
  return (
    <g fill="none" stroke="url(#orb-silk)">
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          opacity={i === 7 ? 0.62 : 0.22}
          strokeWidth={i === 7 ? 1.8 : 0.74}
          d={`M-300 ${327 + i * 4} C-117 ${370 - i * 4} -128 ${232 - i * 7} 23 ${237 - i * 3} S444 361 684 ${162 - i * 3} S853 ${42 + i * 9} 1028 ${96 + i * 13}`}
        />
      ))}
      <path
        d="M-299 355C-117 342 -128 183 23 216S444 361 684 141 S853 105 1028 187"
        className="tp-comet"
        pathLength="100"
        stroke="#dcdeff"
        strokeDasharray="1.8 25"
        strokeWidth="2"
      />
    </g>
  )
}

export const Orbit = memo(function Orbit() {
  const scene = useRef<SVGGElement>(null)
  useLayoutEffect(() => animateOrbit(scene.current!), [])
  return (
    <g ref={scene} aria-hidden="true">
      <Optics />
      <g className="tp-atmosphere">
        <g fill="currentColor">
          {stars.map(({ x, y, r }) => (
            <circle key={x} cx={x} cy={y} r={r} opacity={r > 1 ? 0.77 : 0.52} />
          ))}
        </g>
        <g mask="url(#orb-mask)">
          <Trails />
        </g>
        <g className="tp-parallax">
          <Planet />
          <g className="tp-cube-host" transform="translate(245 20) rotate(15)">
            <g className="tp-drift tp-capsule">
              <circle r="56" opacity=".62" fill="url(#ice-field)" />
              <use href="#orb-cube" />
              <use href="#orb-star" x="-21" y="-11" />
              <use href="#orb-cube" transform="translate(34 17) scale(.29)" />
            </g>
          </g>
          <g className="tp-outrigger" transform="translate(-16 70) rotate(-21)">
            <g className="tp-drift">
              <circle r="60" fill="url(#ice-field)" opacity=".55" />
              <use href="#orb-crystal" />
              <use href="#orb-crystal" transform="translate(-29 12) scale(.38)" />
            </g>
          </g>
          <g className="tp-drift tp-shards">
            <use
              className="tp-gem-host"
              href="#orb-crystal"
              transform="translate(475 87) rotate(18) scale(.76)"
            />
            <use
              className="tp-rim-cube"
              href="#orb-cube"
              transform="translate(740 185) rotate(-18) scale(.77)"
            />
            <use href="#orb-cube" transform="translate(-65 282) rotate(24) scale(.52)" />
            <use href="#orb-crystal" transform="translate(772 142) rotate(24) scale(.25)" />
          </g>
        </g>
        {[
          [37, 15],
          [205, 61],
          [398, 0],
          [512, 37],
          [535, 103],
          [-51, 185],
          [718, 114],
          [744, 263],
          [-8, 301],
          [452, 305],
          [241, 286],
        ].map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${i % 3 === 0 ? 1 : 0.58})`}>
            <circle r="15" opacity=".62" fill="url(#ice-field)" />
            <use href="#orb-star" className="tp-glint" style={{ animationDelay: -i * 1.37 + 's' }} />
          </g>
        ))}
      </g>
    </g>
  )
})
