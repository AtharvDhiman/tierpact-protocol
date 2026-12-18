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
const stars = Array.from({ length: 49 }, (_, i) => ({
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
        <stop stopColor="#f0dbc0" />
        <stop offset=".18" stopColor="#c39b77" />
        <stop offset=".38" stopColor="#a36649" />
        <stop offset=".67" stopColor="#5d2821" />
        <stop offset=".84" stopColor="#3a1919" />
        <stop offset=".95" stopColor="#89563e" />
        <stop offset="1" stopColor="#ffd39c" />
      </radialGradient>
      <linearGradient id="orb-silk" x1="0" y1=".08" x2=".94" y2=".78">
        <stop stopColor="#bd9979" />
        <stop offset=".28" stopColor="#fff3da" />
        <stop offset=".48" stopColor="#b98a55" />
        <stop offset=".8" stopColor="#c4af94" />
        <stop offset="1" stopColor="#ffd197" />
      </linearGradient>
      <linearGradient id="orb-prism" x1="0" y1=".12" x2=".73" y2="1">
        <stop stopColor="#fff5e7" />
        <stop offset=".17" stopColor="#deb483" />
        <stop offset=".54" stopColor="#ad6540" />
        <stop offset=".86" stopColor="#693226" />
        <stop offset="1" stopColor="#eac691" />
      </linearGradient>
      <linearGradient id="orb-bronze" x1="0" y1="0" x2=".66" y2=".95">
        <stop stopColor="#ffdfb5" />
        <stop offset=".35" stopColor="#b68560" />
        <stop offset=".58" stopColor="#643420" />
        <stop offset=".9" stopColor="#8c5041" />
        <stop offset="1" stopColor="#f1d3a5" />
      </linearGradient>
      <path id="orb-star" d="M0-11Q.85-1 8 0 1 1 0 11-1 1-8 0-.85-1 0-11Z" fill="#fff8e9" />
      <g id="orb-cube" stroke="#eedec7" strokeWidth=".85" strokeLinejoin="round">
        <circle r="7" fill="#ffcf8d" />
        <use href="#orb-star" stroke="none" />
        {['prism', 'silk', 'bronze'].map((tone) => (
          <g key={tone} className="tp-cube-face">
            <rect x="-16" y="-16" width="32" height="32" rx="1" fill={'url(#orb-' + tone + ')'} />
            <path d="M-13-13H13V13H-13Z" stroke="#fff8e9" opacity=".65" fill="none" />
            <path d="M-16-16H16L-16-8Z" fill="white" opacity=".47" stroke="none" />
            <path d="M-6-6H6V6H-6Z" fill="#642b20" stroke="white" />
            <path d="M-3-3H3V3H-3Z" fill="#fff7db" />
          </g>
        ))}
      </g>
      <g id="orb-crystal" stroke="#ebc799" strokeWidth=".6" strokeLinejoin="round">
        <g className="tp-gem-faces">
          {[
            'silk',
            'bronze',
            'prism',
            'silk',
            'bronze',
            'prism',
            'bronze',
            'prism',
            'bronze',
            'prism',
            'bronze',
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
        <path className="tp-wire-globe" stroke="#f5dbc1" opacity=".53" strokeWidth=".85" fill="none" />
        <path d="M-39-15 A42 42 0 0 1 25-33 A48 48 0 0 0-39-15Z" fill="#fff6dd" />
        <path d="M-40-8Q-22 15 41-5L39 8Q-18 24-40-8" opacity=".25" fill="#2e1816" />
        <g className="tp-ring" fill="none" stroke="url(#orb-silk)">
          <path d="M-85 0 A85 16 0 0 0 85 0" strokeWidth="1.2" />
          <path d="M-75 0 A75 12 0 0 0 75 0" strokeWidth="6" filter="url(#tier-bloom)" />
          <path d="M-75 0 A75 12 0 0 0 75 0" strokeWidth="3.2" />
          <path d="M-70 0 A70 9 0 0 0 70 0" strokeWidth="1.3" stroke="#fff" />
        </g>
        {[6, 3.6, 4.3, 3].map((r, i) => (
          <g className="tp-satellite" key={r}>
            <circle r={r * 3} fill="url(#ice-field)" />
            <circle r={r} fill={i % 2 ? '#ffdfad' : 'url(#orb-glass)'} stroke="#f3ebe3" />
          </g>
        ))}
        <use href="#orb-star" x="-18" y="-38" />
        <use href="#orb-star" x="55" y="8" />
      </g>
    </g>
  )
}

// Amber pulses share the rounded wire geometry of the landing section.
function Trails() {
  return (
    <g fill="none" stroke="#b98a55" strokeWidth="1.2">
      <path d="M-140 182H80Q94 182 94 196V232Q94 246 108 246H860" opacity=".46" />
      <path d="M-140 195H66Q80 195 80 209V245Q80 259 94 259H860" opacity=".23" />
      <path d="M106 153H675Q689 153 689 139V91Q689 77 703 77H845" opacity=".45" />
      <path
        d="M-140 182H80Q94 182 94 196V232Q94 246 108 246H860"
        className="tp-comet"
        pathLength="100"
        strokeDasharray="5.6 94.4"
        strokeWidth="2.2"
        strokeLinecap="round"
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
