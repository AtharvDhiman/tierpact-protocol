import { useEffect, useRef } from 'react'
import { prepareHand } from './hand'

const follow = (value: number, target: number, dt: number, rate: number) =>
  target + (value - target) * Math.exp(-dt * rate)

export function useFinanceMotion() {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const page = root.current!
    const surface = canvas.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const hero = page.querySelector<HTMLElement>('.fh-hero')!
    const cards = Array.from(hero.querySelectorAll<HTMLElement>('.fh-card'))
    let stillOnly = reduced.matches
    let hand = prepareHand(surface, stillOnly)
    let px = 0.5,
      py = 0.5,
      x = 0.5,
      y = 0.5,
      turn = 0.5
    let lastInput = -Infinity
    let lastTime = performance.now()
    let raf = 0
    let visible = true
    let heroBottom = 0
    const setPointer = (e: PointerEvent) => {
      px = Math.min(1, Math.max(0, e.clientX / innerWidth))
      py = Math.min(1, Math.max(0, e.clientY / innerHeight))
      lastInput = performance.now()
    }
    const leave = () => {
      lastInput = -Infinity
    }
    const positions: { x: number; y: number; w: number; h: number }[] = []
    const measure = () => {
      heroBottom = hero.getBoundingClientRect().bottom + scrollY
      for (const [i, card] of cards.entries()) {
        const box = card.parentElement!.getBoundingClientRect()
        positions[i] = {
          x: box.left + box.width / 2,
          y: box.top + scrollY + box.height / 2,
          w: box.width,
          h: box.height,
        }
      }
    }
    const resize = new ResizeObserver(measure)
    resize.observe(hero)
    measure()

    function animate(now: number) {
      raf = 0
      // A frame can observe the new preference before the change event arrives.
      if (reduced.matches !== stillOnly) syncMotion()
      if (!visible || stillOnly || document.hidden || page.dataset.paused === 'true') return
      const dt = Math.min((now - lastTime) * 0.001, 0.08)
      lastTime = now
      const idle = now - lastInput > 4000
      const tx = idle ? 0.5 + 0.34 * Math.sin(now * 0.0007) : px
      const ty = idle ? 0.5 + 0.2 * Math.sin(now * 0.00045) : py
      x = follow(x, tx, dt, idle ? 2.2 : 7)
      y = follow(y, ty, dt, idle ? 2.2 : 7)
      const scroll = scrollY
      page.style.setProperty('--pointer-x', x.toFixed(4))
      if (scroll < heroBottom) {
        hero.style.setProperty('--pointer-y', y.toFixed(4))
        turn = follow(turn, tx, dt, 9)
        hand.show(turn)
        for (const [i, card] of cards.entries()) {
          const center = positions[i]
          const dx = x * innerWidth - center.x
          const dy = y * innerHeight + scroll - center.y
          card.style.setProperty('--cx', (dx / innerWidth).toFixed(4))
          card.style.setProperty('--cy', Math.max(-1, Math.min(1, dy / innerHeight)).toFixed(4))
          card.style.setProperty('--gx', 50 + (dx / center.w) * 70 + '%')
          card.style.setProperty('--gy', 50 + (dy / center.h) * 70 + '%')
        }
      }
      raf = requestAnimationFrame(animate)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(animate)
    }
    function syncMotion() {
      if (stillOnly === reduced.matches) return
      stillOnly = reduced.matches
      hand.setStillOnly(stillOnly)
      toggleMotionControl()
      page.style.removeProperty('--pointer-x')
      hero.style.removeProperty('--pointer-y')
      for (const card of cards) card.removeAttribute('style')
      if (!stillOnly) wake()
    }
    const restoreContext = () => {
      hand.dispose()
      hand = prepareHand(surface, stillOnly)
      wake()
    }
    function toggleMotionControl() {
      const button = hero.querySelector<HTMLButtonElement>('.fh-node')!
      button.disabled = stillOnly
      button.setAttribute('aria-hidden', String(stillOnly))
    }
    toggleMotionControl()
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      wake()
    })
    visibility.observe(page)
    const pause = new MutationObserver(wake)
    pause.observe(page, { attributes: true, attributeFilter: ['data-paused'] })
    window.addEventListener('pointermove', setPointer, { passive: true })
    window.addEventListener('pointerdown', setPointer, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    document.addEventListener('visibilitychange', wake)
    surface.addEventListener('webglcontextrestored', restoreContext)
    reduced.addEventListener('change', syncMotion)
    wake()
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      visibility.disconnect()
      pause.disconnect()
      window.removeEventListener('pointermove', setPointer)
      window.removeEventListener('pointerdown', setPointer)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', wake)
      surface.removeEventListener('webglcontextrestored', restoreContext)
      reduced.removeEventListener('change', syncMotion)
      hand.dispose()
    }
  }, [])
  return { root, canvas }
}
