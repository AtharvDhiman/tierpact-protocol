import { memo } from 'react'
import { Orbit } from './Orbit'

// All plates use the same beveled diamond. The two edges meet at the front ridge.
const diamond =
  'M-101 -5 -12 -46 Q0 -51 12 -46 L101 -5 Q111 0 101 5 L12 46 Q0 51 -12 46 L-101 5 Q-111 0 -101 -5Z'
const positions = [130, 360, 590]
function Grid({ active }: { active: number }) {
  return (
    <g aria-hidden="true" mask="url(#tier-fade)">
      <rect x="-130" width="980" height="370" fill="url(#tier-floor)" />
      {positions.map((x, i) => (
        <g key={x} transform={'translate(' + x + ' 257)'} stroke="currentColor" fill="none">
          <use href="#tier-rhombus" transform="scale(1.28)" opacity=".56" />
          {i === active && (
            <use
              href="#tier-rhombus"
              transform="scale(1.28)"
              className="tp-powered"
              stroke="#7affef"
              strokeWidth="1.6"
            />
          )}
          <use href="#tier-rhombus" transform="scale(1.43)" opacity=".21" strokeDasharray="3 4" />
          {[-1, 1].map((side) => (
            <g key={side} transform={'scale(' + side + ' 1)'}>
              <path d="M32 51 167 113M40 47 184 114M-45 -43 -162 -97V-142" opacity=".62" />
              <path d="M-74 -30 -134 -57V-95L-201 -126" strokeDasharray="2 4" />
              <circle cx="80" cy="73" r="2" fill="currentColor" />
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}

// The SVG sets the stage. Interactive meshes render above it in ModelCanvas.
export const TierScene = memo(function TierScene({
  active,
  description,
}: {
  active: number
  description: string
}) {
  return (
    <svg className="tp-scene" viewBox="0 0 720 330" role="img" aria-label={description}>
      <title>{description}</title>
      <defs>
        <path id="tier-rhombus" d={diamond} />

        <filter id="tier-bloom" x="-50%" y="-80%" width="200%" height="260%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <radialGradient id="ice-field">
          <stop stopColor="#9384ff" stopOpacity=".84" />
          <stop offset=".5" stopColor="#9384ff" stopOpacity=".28" />
          <stop offset="1" stopColor="#9384ff" stopOpacity="0" />
        </radialGradient>
        <pattern id="tier-floor" width="86" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 0 86 40 M0 40 86 0" stroke="currentColor" strokeOpacity=".4" strokeWidth=".8" />
          <circle cx="43" cy="20" r="1.2" fill="currentColor" opacity=".8" />
        </pattern>
        <radialGradient id="tier-mask">
          <stop stopColor="white" />
          <stop offset=".61" stopColor="white" stopOpacity=".9" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="tier-fade" x="-220" y="-160" width="1200" height="640" maskUnits="userSpaceOnUse">
          <ellipse cx="360" cy="229" rx="485" ry="139" fill="url(#tier-mask)" />
        </mask>
      </defs>
      <Orbit />
      <Grid active={active} />
      <g className="tp-arc" stroke="currentColor" fill="none">
        <circle cx="406" cy="71" r="2.6" fill="#c2bbff" />
        <circle cx="326" cy="44" r="2" fill="currentColor" />
        <circle cx="493" cy="29" r="2" fill="currentColor" />
        <path d="M-43 258Q-1 -60 326 44T784 157" strokeWidth=".8" opacity=".45" strokeDasharray="3 6" />
        <path d="M-36 84Q120 200 406 71T784 90" strokeWidth=".75" opacity=".55" />
        <path
          d="M-36 84Q120 200 406 71T784 90"
          className="tp-trace"
          strokeWidth="1.6"
          strokeDasharray="5 860"
        />
        <path d="M80 269Q307 -29 493 29T732 210" strokeWidth=".8" opacity=".39" />
      </g>
    </svg>
  )
})
