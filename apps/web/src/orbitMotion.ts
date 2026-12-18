const { sin, cos, PI } = Math
const parallels = Array.from({ length: 33 }, (_, n) => {
  const latitude = ((n - 16) * PI) / 32
  return [43 * cos(latitude), 43 * sin(latitude)]
})

// Orthographic projection of the visible hemisphere. The rear half of each
// meridian disappears at the limb instead of showing through the surface.
function graticule(yaw: number, tilt: number) {
  const c = cos(tilt)
  const s = sin(tilt)
  let path = ''
  const parallel = (x: number, y: number, z: number, pen: string) =>
    pen + x.toFixed(1) + ' ' + (y * c + z * s).toFixed(1)
  for (let i = 0; i < 20; i++) {
    const a = yaw + (i * PI) / 10
    const dx = sin(a)
    const dz = cos(a)
    let pen = 'M'
    for (const [radius, y] of parallels) {
      if (radius * dz * c < y * s) continue
      path += parallel(radius * dx, y, radius * dz, pen)
      pen = 'L'
    }
  }
  for (let i = 4; i <= 28; i += 3) {
    const [radius, y] = parallels[i]
    const limit = Math.acos(Math.max(-1, Math.min(1, (y * s) / (radius * c))))
    for (let j = -16; j <= 16; j++) {
      const a = (j * limit) / 16
      path += parallel(radius * sin(a), y, radius * cos(a), j === -16 ? 'M' : 'L')
    }
  }
  return path
}

// Columns of a rotated 3D basis. The sign of the normal's z component picks
// the visible side. The other two columns project that face into the SVG.
function cube(faces: NodeListOf<SVGGElement>, t: number, split: number) {
  const yaw = 0.78 + t * 0.54
  const pitch = 0.52 + t * 0.29
  const x = cos(yaw)
  const z = sin(yaw)
  const c = cos(pitch)
  const s = sin(pitch)
  const axes = [
    [x, -z * s, -z * c],
    [0, c, -s],
    [z, x * s, x * c],
  ]
  faces.forEach((face, i) => {
    const [nx, ny, nz] = axes[i]
    const [a, b] = axes[(i + 1) % 3]
    const [u, v] = axes[(i + 2) % 3]
    const depth = (nz < 0 ? -1 : 1) * (16 + 13 * split)
    face.setAttribute('transform', `matrix(${a} ${b} ${u} ${v} ${nx * depth} ${ny * depth})`)
  })
}

// Cull back-facing triangles of the rotating hexagonal bipyramid.
function gem(paths: NodeListOf<SVGPathElement>, t: number) {
  const turn = PI / 3
  for (let i = 0; i < 6; i++) {
    const a = t * 0.72 + i * turn
    const x = 17 * sin(a)
    const y = 7 * cos(a)
    const u = 17 * sin(a + turn)
    const v = 7 * cos(a + turn)
    const line = `L${x} ${y} ${u} ${v}Z`
    paths[i].setAttribute('d', x * (v + 33) < u * (y + 33) ? 'M0 -33' + line : '')
    paths[i + 6].setAttribute('d', x * (v - 32) > u * (y - 32) ? 'M0 32' + line : '')
  }
}

export function animateOrbit(scene: SVGGElement) {
  const chart = scene.closest('.tp-curve')!
  const lab = chart.closest('.explore')!
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const wire = scene.querySelector('.tp-wire-globe')!
  const moons = scene.querySelectorAll('.tp-satellite')
  const rings = scene.querySelectorAll('.tp-ring')
  const tiles = scene.querySelectorAll<SVGGElement>('.tp-cube-face')
  const facets = scene.querySelectorAll<SVGPathElement>('.tp-gem-faces path')
  const spark = scene.querySelector('.tp-orb-sparks')!
  let frame = 0
  let last = 0
  let time = 0
  let visible = true
  const state = ['planet', 'cube', 'crystal'].map((key) => ({ key, value: 0, target: 0 }))
  function render(step: number) {
    for (const obj of state) obj.value += (obj.target - obj.value) * step
    const tilt = 1 + state[0].value * 0.94
    wire.setAttribute('d', graticule(time * 0.28, Math.asin((16 * tilt) / 85)))
    for (const ring of rings) ring.setAttribute('transform', 'scale(1 ' + tilt + ')')
    moons.forEach((moon, i) => {
      const angle = 2.55 + i * 2.37 + time * (i % 2 ? -0.72 : 0.53)
      const x = (i % 2 ? 96 : 85) * cos(angle)
      const z = sin(angle)
      const y = (i % 2 ? 22 : 16) * z * tilt
      const size = (1 + z * 0.13) * (i < 2 ? 1 : state[0].value)
      const alpha = z > 0 ? 1 : Math.min(1, Math.max(0, (Math.hypot(x, y) - 40) / 9))
      moon.setAttribute('opacity', String(alpha))
      moon.setAttribute('transform', `translate(${x} ${y}) scale(${size})`)
    })
    cube(tiles, time, state[1].value)
    gem(facets, time)
    spark.setAttribute('transform', `rotate(${time * 32}) scale(${state[2].value})`)
    spark.setAttribute('opacity', String(state[2].value))
  }
  function tick(now: number) {
    if (now - last >= 32) {
      const dt = Math.min(0.08, (now - last) / 1000)
      time += dt
      last = now
      render(1 - Math.exp(-dt * 8))
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    for (const obj of state) {
      const control = chart.querySelector('.tp-orbit-hit[data-object="' + obj.key + '"]')
      obj.target = Number(control?.getAttribute('aria-pressed') === 'true')
    }
    const paused = reduced.matches || lab.getAttribute('data-paused') === 'true'
    render(paused ? 1 : 0)
    if (paused || !visible || document.hidden) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  const changes = new MutationObserver(sync)
  changes.observe(lab, { attributes: true, attributeFilter: ['data-paused'] })
  changes.observe(chart, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] })
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  visibility.observe(chart)
  reduced.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  sync()
  return () => {
    cancelAnimationFrame(frame)
    changes.disconnect()
    visibility.disconnect()
    reduced.removeEventListener('change', sync)
    document.removeEventListener('visibilitychange', sync)
  }
}
