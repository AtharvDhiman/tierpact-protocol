import { useLayoutEffect, useRef, type PointerEvent, type KeyboardEvent } from 'react'
import { drawStack } from './stackModel'

const startAngle = Math.PI / 4
const defaultTilt = 0.444
function camera() {
  return {
    angle: startAngle,
    tilt: defaultTilt,
    velocity: 0,
    time: 0,
    pointer: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastT: 0,
    drag: false,
    origin: defaultTilt,
    wake: () => {},
  }
}
type Camera = ReturnType<typeof camera>

export function useRotation(large = false) {
  const cam = useRef(camera()).current
  const turn = (step: number) => {
    cam.angle += (step * Math.PI) / 8
    cam.velocity = 0
    cam.wake()
  }
  const reset = () => {
    cam.angle = startAngle
    cam.tilt = defaultTilt
    cam.velocity = 0
    cam.wake()
  }
  function end(e: PointerEvent<HTMLElement>) {
    if (cam.pointer !== e.pointerId) return
    if (e.timeStamp - cam.lastT > 90 || e.type === 'pointercancel') cam.velocity = 0
    cam.pointer = -1
    e.currentTarget.removeAttribute('data-drag')
  }
  const bind = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0 || !e.isPrimary) return
      cam.pointer = e.pointerId
      cam.drag = false
      cam.startX = cam.lastX = e.clientX
      cam.startY = e.clientY
      cam.origin = cam.tilt
      cam.velocity = 0
      cam.lastT = e.timeStamp
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (cam.pointer !== e.pointerId) return
      const dy = e.clientY - cam.startY
      if (!cam.drag && Math.hypot(e.clientX - cam.startX, dy) < 6) return
      if (!cam.drag) e.currentTarget.dataset.drag = 'true'
      cam.drag = true
      const step = (e.clientX - cam.lastX) * (large ? 0.012 : 0.018)
      cam.angle += step
      cam.velocity = Math.max(-6, Math.min(6, (step * 1000) / Math.max(8, e.timeStamp - cam.lastT)))
      if (large) cam.tilt = Math.max(0.16, Math.min(1.24, cam.origin + dy * 0.005))
      cam.lastT = e.timeStamp
      cam.lastX = e.clientX
      cam.wake()
    },
    onPointerCancel: end,
    onPointerUp: end,
    onLostPointerCapture: end,
    onKeyDown(e: KeyboardEvent<HTMLElement>) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') turn(e.key === 'ArrowRight' ? 1 : -1)
      else if (large && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        cam.tilt = Math.max(0.16, Math.min(1.24, cam.tilt + (e.key === 'ArrowUp' ? -1 : 1) * 0.13))
        cam.wake()
      } else if (e.key === 'Home') reset()
      else return
      e.preventDefault()
    },
  }
  return { cam, bind, turn, reset }
}

type Props = {
  cam: Camera
  active: number
  focus?: number | null
  paused: boolean
  single?: number
  spread?: boolean
}

// One clock and one backing store per visible viewer. No polling when paused,
// off-screen, in a hidden tab or using the system reduced-motion preference.
export function ModelCanvas({ cam, active, focus, paused, single, spread = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const state = useRef({ active, pulse: 0, lift: [0, 0, 0], spread: 0, angle: cam.angle, tilt: cam.tilt })
  const large = single !== undefined
  useLayoutEffect(() => {
    const canvas = ref.current
    const c = canvas?.getContext('2d')
    if (!canvas || !c) return
    const width = large ? 400 : 720,
      height = large ? 370 : 330
    const prefs = window.matchMedia('(prefers-reduced-motion: reduce)')
    const model = state.current
    if (model.active !== active) {
      model.active = active
      model.pulse = 1
    }
    let visible = true,
      frame = 0,
      last = 0
    function draw(now: number) {
      frame = 0
      if (!visible || document.hidden || !canvas || !c) return
      const still = paused || prefs.matches
      const dt = still ? 0 : Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
      last = now
      if (still) cam.velocity = 0
      if (cam.pointer === -1) {
        cam.angle += cam.velocity * dt
        cam.velocity *= Math.exp(-5 * dt)
      }
      cam.time += dt
      const mix = still ? 1 : 1 - Math.exp(-10 * dt)
      model.angle += (cam.angle - model.angle) * (cam.pointer === -1 ? mix : 1)
      model.tilt += (cam.tilt - model.tilt) * mix
      model.spread += (Number(spread) - model.spread) * mix
      model.pulse = still ? 0 : Math.max(model.pulse - dt * 1.1, 0)
      const time = cam.time
      c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
      c.clearRect(0, 0, width, height)
      for (let i = 0; i < 3; i++) {
        if (large && i !== single) continue
        const selected = focus === i && !large
        model.lift[i] += (Number(selected) - model.lift[i]) * mix
        const pulse = i === active ? Math.sin(model.pulse * Math.PI) : 0
        const hover = model.lift[i] + pulse * 0.88
        const idle = still || cam.pointer !== -1 ? 0 : 1
        c.save()
        c.translate(large ? 200 : 130 + i * 230, large ? 185 : 250)
        drawStack(c, {
          tier: i,
          active: i === active,
          tilt: model.tilt,
          yaw: model.angle + pulse * 0.32 + idle * (large ? 0.31 : 0.083) * Math.sin(time * 0.78 + i * 0.8),
          lift: hover * 10 + idle * 2.2 * Math.sin(time * 1.45 + i),
          focus: hover,
          spread: model.spread,
          time,
          large,
        })
        c.restore()
      }
      if (!still) frame = requestAnimationFrame(draw)
    }
    const wake = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw)
    }
    const resize = () => {
      const ratio = Math.min(2.5, Math.max(1.6, window.devicePixelRatio))
      const w = Math.ceil(canvas.clientWidth * ratio),
        h = Math.ceil(canvas.clientHeight * ratio)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      if (frame) cancelAnimationFrame(frame)
      draw(performance.now())
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
    })
    observer.observe(canvas)
    const size = new ResizeObserver(resize)
    size.observe(canvas)
    cam.wake = wake
    prefs.addEventListener('change', wake)
    document.addEventListener('visibilitychange', wake)
    resize()
    return () => {
      cam.wake = () => {}
      observer.disconnect()
      size.disconnect()
      cancelAnimationFrame(frame)
      prefs.removeEventListener('change', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [cam, active, focus, paused, single, large, spread])
  return <canvas ref={ref} aria-hidden="true" className="tp-model" />
}
