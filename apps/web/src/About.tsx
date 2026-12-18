import { useEffect, useRef, useState } from 'react'
import { reference, showcase } from '../../../packages/core'
import { Asterisk } from './Asterisk'
import './about.css'

const words =
  'TierPact lets buyers pool orders for compute credits. Each buyer sets a private limit, and the group pays the lowest price it qualifies for.'.split(
    ' ',
  )

// These describe the two fixed examples, independently of edits in the scenario lab.
const orders = showcase(100)
const previous = reference(showcase(99)).price
const current = reference(orders)
const metrics = [
  { value: orders.length, label: 'Buyers in the demo' },
  { value: Number(current.d[0]), label: 'Credits in the group order' },
  {
    value: Number((100n * (previous - current.price)) / previous),
    label: 'Lower unit price vs. 99 credits',
    suffix: '%',
  },
]

function Stats({ still }: { still: boolean }) {
  const row = useRef<HTMLDListElement>(null)
  const [progress, setProgress] = useState(0)
  const complete = progress === 1
  useEffect(() => {
    if (complete || !row.current) return
    if (still || !('IntersectionObserver' in window)) {
      setProgress(1)
      return
    }
    let frame = 0
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.4) return
        observer.disconnect()
        const start = performance.now()
        const count = (now: number) => {
          const t = Math.max(0, Math.min(1, (now - start) / 1400))
          setProgress(1 - (1 - t) ** 3)
          if (t < 1) frame = requestAnimationFrame(count)
        }
        frame = requestAnimationFrame(count)
      },
      { threshold: 0.4 },
    )
    observer.observe(row.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [still, complete])

  return (
    <dl ref={row} className="fh-about-stats" aria-label="The 100-credit example">
      {metrics.map(({ label, value, suffix }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <span aria-hidden="true">
              {still ? value : Math.round(value * progress)}
              {suffix}
            </span>
            <span className="fh-about-sr">
              {value}
              {suffix}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default function About({ paused }: { paused: boolean }) {
  const statement = useRef<HTMLParagraphElement>(null)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [bright, setBright] = useState(0)
  const still = paused || reduced

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])

  useEffect(() => {
    if (still) return
    let frame = 0
    const update = () => {
      frame = 0
      if (!statement.current) return
      const top = statement.current.getBoundingClientRect().top
      const progress = (0.95 - top / window.innerHeight) / 0.75
      setBright(Math.ceil(Math.max(0, Math.min(1, progress)) * words.length))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [still])

  return (
    <section
      id="about"
      tabIndex={-1}
      aria-labelledby="fh-about-title"
      className="fh-about"
      data-still={still}
    >
      <h2 id="fh-about-title">
        <span aria-hidden="true">
          <Asterisk />
        </span>
        About TierPact
      </h2>
      <p className="fh-about-statement" ref={statement}>
        {words.map((word, i) => (
          <span className="fh-about-word" data-bright={still || i < bright} key={i + word}>
            {i > 0 && ' '}
            {word}
            {i === 0 && (
              <span aria-hidden="true" className="fh-about-tiles">
                <span>
                  <Asterisk />
                </span>
                <span>
                  <Asterisk />
                </span>
                <span>
                  <Asterisk />
                </span>
              </span>
            )}
          </span>
        ))}
      </p>
      <Stats still={still} />
      <div className="fh-about-bronze" aria-hidden="true" />
    </section>
  )
}
