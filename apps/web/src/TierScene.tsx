import { memo } from 'react'
import { Orbit } from './Orbit'

const positions = [130, 360, 590]

// Shallow orbits connect the three price tiers behind their contact shadows.
function Tracks({ active }: { active: number }) {
  return (
    <g aria-hidden="true" fill="none">
      <g stroke="url(#tier-rail)" strokeWidth=".9">
        <ellipse cx="360" cy="237" rx="431" ry="83" opacity=".51" />
        <ellipse cx="360" cy="237" rx="452" ry="90" opacity=".35" strokeDasharray="1 6" />
        <path d="M-96 293 Q254 97 835 282" opacity=".65" />
      </g>
      {positions.map((x, i) => (
        <g key={x} transform={'translate(' + x + ' 254)'}>
          <ellipse
            rx="153"
            ry="66"
            fill={i === active ? 'url(#tier-amber)' : 'url(#ice-field)'}
            opacity=".57"
          />
          <ellipse rx="117" ry="51" stroke="#b98a55" strokeOpacity=".19" />
          {i === active && (
            <ellipse
              rx="117"
              ry="51"
              className="tp-powered"
              pathLength="502"
              stroke="#ffd598"
              strokeWidth="1.6"
            />
          )}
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
        <filter id="tier-bloom" x="-50%" y="-80%" width="200%" height="260%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <radialGradient id="ice-field">
          <stop stopColor="#f5d6af" stopOpacity=".73" />
          <stop offset=".45" stopColor="#b17e51" stopOpacity=".38" />
          <stop offset="1" stopColor="#ae6d35" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tier-amber">
          <stop stopColor="#ffd5ab" />
          <stop offset=".58" stopColor="#ef8d34" stopOpacity=".5" />
          <stop offset="1" stopColor="#e6ac69" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tier-rail">
          <stop stopColor="#b98a55" stopOpacity="0" />
          <stop offset=".23" stopColor="#b98a55" stopOpacity=".64" />
          <stop offset=".65" stopColor="#c79767" stopOpacity=".73" />
          <stop offset="1" stopColor="#d8c7a4" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Orbit />
      <Tracks active={active} />
      <g className="tp-arc" stroke="url(#tier-rail)" fill="none" aria-hidden="true">
        <path d="M-63 72H194Q209 72 209 87V119Q209 134 224 134H778" strokeWidth=".85" opacity=".67" />
        <path
          d="M-63 72H194Q209 72 209 87V119Q209 134 224 134H778"
          className="tp-trace"
          strokeWidth="1.6"
          strokeDasharray="52 813"
          pathLength="865"
        />
        <path d="M-63 61H205Q220 61 220 76V108Q220 123 235 123H778" strokeWidth=".9" opacity=".57" />
      </g>
    </svg>
  )
})
