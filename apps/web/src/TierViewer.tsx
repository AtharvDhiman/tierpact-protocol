import { useLayoutEffect, useRef, useState } from 'react'
import { Box, X, Layers3, Move3d, RotateCcw, RotateCw, Pause, Play, Check, Crosshair } from 'lucide-react'
import { ModelCanvas, useRotation } from './ModelCanvas'
import './viewer.css'

type ViewerProps = {
  tiers: { price: bigint; needed: bigint; eligible: bigint }[]
  start: number
  active: number
  paused: boolean
  pause: (paused: boolean) => void
  close: () => void
}

export function TierViewer({ tiers, start, active, paused, pause, close }: ViewerProps) {
  const el = useRef<HTMLDialogElement>(null)
  const { cam, bind, turn, reset } = useRotation(true)
  const [index, pick] = useState(start)
  const [spread, separate] = useState(false)
  const { price, needed, eligible } = tiers[index]
  const gap = needed - eligible
  useLayoutEffect(() => {
    el.current?.showModal()
  }, [])
  return (
    <dialog
      className="tp-viewer"
      aria-labelledby="viewer-title"
      ref={el}
      onClose={close}
      data-lit={index === active}
    >
      <header>
        <h2 id="viewer-title">
          <Box aria-hidden="true" size={21} />
          3D price tiers
        </h2>
        <button
          type="button"
          className="tp-pause"
          onClick={() => pause(!paused)}
          aria-label={paused ? 'Resume 3D motion' : 'Pause 3D motion'}
          title={paused ? 'Resume motion' : 'Pause motion'}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
        <button type="button" aria-label="Close 3D view" onClick={() => el.current?.close()}>
          <X size={21} />
        </button>
      </header>
      <div className="tp-viewer-body">
        <div className="tp-viewer-stage">
          <button
            type="button"
            className="tp-stage-hit"
            aria-label="Toggle model layers"
            aria-pressed={spread}
            aria-describedby="tp-stage-help"
            {...bind}
            onClick={(e) => {
              if (!e.detail || !cam.drag) separate(!spread)
            }}
          >
            <ModelCanvas cam={cam} active={active} single={index} paused={paused} spread={spread} />
          </button>
          <div className="tp-camera" role="group" aria-label="Camera controls">
            <button type="button" aria-label="Rotate left" title="Rotate left" onClick={() => turn(-1)}>
              <RotateCcw size={17} />
            </button>
            <button type="button" aria-label="Center camera" title="Center camera" onClick={reset}>
              <Crosshair size={18} />
            </button>
            <button type="button" aria-label="Rotate right" title="Rotate right" onClick={() => turn(1)}>
              <RotateCw size={17} />
            </button>
          </div>
        </div>
        <div className="tp-lens">
          <div className="tp-lens-note">Scenario lab · synthetic</div>
          <div className="tp-tier-picks" role="group" aria-label="Choose a tier">
            {tiers.map((tier, i) => (
              <button
                type="button"
                key={String(tier.price)}
                aria-label={'Show ' + tier.price + ' tpUSD tier'}
                aria-pressed={index === i}
                onClick={() => pick(i)}
              >
                {String(tier.price)} <small>tpUSD</small>
              </button>
            ))}
          </div>
          <div className="tp-lens-status" role="status">
            <h3>
              {String(price)} <span>tpUSD / credit</span>
            </h3>
            <div className="tp-demand">
              <b>{String(eligible)} eligible</b>
              <span>{String(needed)} needed</span>
            </div>
            <div className="tp-meter">
              <div style={{ width: Math.min(100, (Number(eligible) / Number(needed)) * 100) + '%' }} />
            </div>
            <p>
              {index === active ? (
                <>
                  <Check size={16} aria-hidden="true" /> Active group price
                </>
              ) : gap > 0n ? (
                String(gap) + (gap === 1n ? ' more credit needed' : ' more credits needed')
              ) : (
                'A lower price qualifies'
              )}
            </p>
          </div>
          <button type="button" className="tp-unstack" onClick={() => separate(!spread)}>
            <Layers3 size={18} />
            {spread ? 'Reassemble layers' : 'Separate layers'}
          </button>
          <p id="tp-stage-help">
            <Move3d size={16} aria-hidden="true" />
            Drag to rotate and tilt.
            <span className="tp-sr">Use the arrow keys on the model or press Home to center.</span>
          </p>
        </div>
      </div>
    </dialog>
  )
}
