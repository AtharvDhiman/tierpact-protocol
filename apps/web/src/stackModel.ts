// Orthographic projection, in world units. Each plate has a curved perimeter,
// extruded walls, separate bevels and a top. Paint the stack from the base up.
type XY = [number, number]
type Paint = string | CanvasGradient
type Context = CanvasRenderingContext2D
const tau = 2 * Math.PI
const { sin, cos } = Math
const oxblood = {
  neon: '#e5cba6',
  rim: '#fff3de',
  beam: '#a85a38',
  mid: '#7b3932',
  dark: '#331718',
  bronze: '#bf9372',
  glass: '#542421',
}
const amber = {
  neon: '#ffbf65',
  rim: '#fff8e7',
  beam: '#ff812a',
  mid: '#b96b32',
  dark: '#592912',
  bronze: '#f1d7a4',
  glass: '#80421e',
}

// A square with four quarter-circle corners in the horizontal XZ plane.
const perimeter: XY[] = []
for (let corner = 0; corner < 4; corner++) {
  const angle = (corner * tau) / 4
  const x = 67 * (cos(angle) - sin(angle)),
    z = 67 * (sin(angle) + cos(angle))
  for (let j = 0; j <= 6; j++) {
    const a = angle + (j * tau) / 24
    perimeter.push([x + 11 * cos(a), z + 11 * sin(a)])
  }
}

function gradient(g: CanvasGradient, ...colors: string[]) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function ink(c: Context, points: XY[], fill: Paint | null, stroke?: Paint, width = 1) {
  c.beginPath()
  c.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i])
  if (fill) {
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
function aura(c: Context, x: number, y: number, r: number, color: string, stretch = 1) {
  c.save()
  c.translate(x, y)
  c.scale(1, stretch)
  c.fillStyle = gradient(c.createRadialGradient(0, 0, 0, 0, 0, r), color, color.slice(0, 7) + '00')
  c.fillRect(-r, -r, r * 2, r * 2)
  c.restore()
}
function dot(c: Context, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}

export type StackView = {
  tier: number
  active: boolean
  tilt: number
  yaw: number
  lift: number
  spread: number
  focus: number
  time: number
  large: boolean
}

export function drawStack(c: Context, v: StackView) {
  const { tier, active, tilt, yaw, lift, spread, focus, time: t, large } = v
  const { neon, rim, beam, mid, dark, bronze, glass } = active ? amber : oxblood
  const depth = sin(tilt),
    up = cos(tilt)
  const count = 5 - tier
  const pitch = 36 - 2 * tier + spread * 17
  const top = pitch * (count - 1) + 30 + lift
  const baseY = large ? (top * up) / 2 + 6 : 0
  c.save()
  c.translate(0, baseY)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  aura(c, 0, -top * up * 0.42, 135, beam + (active ? '56' : '19'), 1.12)
  aura(c, 0, 5, 111, '#1a0d0aeb', depth)
  aura(c, 0, 4, 115, beam + (active ? '9a' : '5a'), depth * 0.87)
  // Orbiting indicators sit on the ground plane. The raised fronts occlude the backs.
  function ring(y: number, r: number, color: Paint, line: number, arc = tau, start = 0) {
    c.beginPath()
    c.ellipse(0, y, r, r * depth, 0, start, start + arc)
    c.lineWidth = line
    c.strokeStyle = color
    c.stroke()
  }
  ring(4, 106, neon + '55', 0.85)
  c.setLineDash([0.5, 5.4])
  ring(4, 111, neon + '91', 1.4)
  c.setLineDash([])
  if (active || focus > 0.05) {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.58 + (i * tau) / 3 + yaw
      ring(4, 106, neon, 1.65, 0.55, a)
      dot(c, 106 * cos(a), 4 + 106 * depth * sin(a), 2, rim)
    }
  }
  for (let layer = 0; layer < count; layer++) {
    const cap = layer === count - 1
    const y = -(layer * pitch + 30 + lift * (0.14 + (0.86 * layer) / (count - 1))) * up
    const angle = yaw + (layer - (count - 1) / 2) * (focus * 0.095 + spread * 0.28)
    const co = cos(angle),
      si = sin(angle)
    const project = (x: number, z: number, h = 0): XY => [
      co * x - si * z,
      y + depth * (si * x + co * z) - h * up,
    ]
    const face = perimeter.map(([x, z]) => project(x, z))
    // The near half of a convex hull starts at max X and runs to min X.
    let right = 0,
      left = 0
    for (let i = 1; i < face.length; i++) {
      if (face[i][0] > face[right][0]) right = i
      if (face[i][0] < face[left][0]) left = i
    }
    const near =
      right < left ? face.slice(right, left + 1) : face.slice(right).concat(face.slice(0, left + 1))
    const edge = (h: number): XY[] => near.map(([x, b]) => [x, b + h * up])
    const size = face[right][0]
    // A brushed metal sandwich. The windows on the four sides share the
    // same corner posts. The reflection travels over them as the plate turns.
    const across = (...colors: string[]) => gradient(c.createLinearGradient(-size, y, size, y), ...colors)
    const brass = across(
      '#ffefd9',
      '#b79976',
      '#674637',
      '#b19572',
      '#f8e5c2',
      '#b99b76',
      '#624335',
      '#a58569',
      '#775946',
      '#9c8463',
      '#d8c7a4',
      '#8d7458',
      '#f8e6c6',
    )
    const band = (start: number, end: number, fill: Paint) =>
      ink(c, edge(start).concat(edge(end).reverse()), fill)
    const polished = across(rim, mid, bronze, dark, mid, rim, mid, dark, bronze, mid, rim)
    band(0, 24, dark)
    band(0, 21, polished)
    band(1, 4.8, brass)
    band(17, 21.5, brass)
    ink(c, edge(4.8), null, dark, 1.4)
    ink(c, edge(16.6), null, rim + 'c7', 0.95)
    ink(c, edge(21.5), null, '#261414', 1)
    ink(c, edge(23), null, beam + 'aa', 3)
    ink(c, edge(23), null, active ? rim : neon, active ? 1.7 : 0.9)
    for (let k = 0; k < 4; k++) {
      const a = (k * tau) / 4
      const facing = sin(angle + a)
      if (facing < 0.025) continue
      const side = (u: number, h: number) => project(78 * cos(a) - u * sin(a), 78 * sin(a) + u * cos(a), -h)
      const slot = [
        side(-63, 7.8),
        side(-60, 5),
        side(60, 5),
        side(63, 7.8),
        side(63, 13.8),
        side(60, 16.6),
        side(-60, 16.6),
        side(-63, 13.8),
      ]
      const enamel = gradient(
        c.createLinearGradient(...side(-63, 10), ...side(63, 10)),
        dark,
        mid,
        glass,
        dark,
        glass,
        mid,
        dark,
      )
      ink(c, slot, enamel, '#371a16', 1.2)
      // A recessed light strip, a bank of pins, and a travelling status pulse.
      ink(c, [side(-59, 10.7), side(26, 10.7)], null, beam + (active ? '96' : '21'), 6.8)
      ink(c, [side(-59, 10.7), side(26, 10.7)], null, active ? neon : bronze, active ? 2.6 : 1.6)
      const pos = ((t * 26 + layer * 17) % 72) - 47
      ink(c, [side(pos - 11, 10.7), side(pos, 10.7)], null, rim, 2)
      for (let pin = 0; pin < 5; pin++) {
        const u = 33 + pin * 5
        ink(c, [side(u, 8.2), side(u, 13)], null, pin % 2 ? bronze : rim, 1.7 * facing)
      }
      ink(c, [side(-40, 21.8), side(-32, 21.8)], null, dark, 2.8)
      ink(c, [side(32, 21.8), side(40, 21.8)], null, dark, 2.8)
      // The radius at each corner catches a narrow, nearly white specular.
      const corner = angle + a + Math.PI / 4
      if (sin(corner) > 0) {
        const x = (Math.SQRT2 * 67 + 11) * cos(corner)
        const glint = gradient(
          c.createLinearGradient(x - 8, 0, x + 8, 0),
          bronze + '00',
          neon + '51',
          rim,
          bronze + '54',
          bronze + '00',
        )
        band(0, 21, glint)
      }
    }
    const panel = (scale: number, fill: Paint | null, stroke: Paint, width: number) => {
      const pts: XY[] = face.map(([x, b]) => [x * scale, y + (b - y) * scale])
      ink(c, [...pts, pts[0]], fill, stroke, width)
    }
    // The shell has a narrow polished brass lip over a luminous glass lamination.
    panel(1, brass, rim, 1.35)
    panel(0.964, polished, dark, 1)
    const surface = gradient(
      c.createLinearGradient(-72, y - 25, 62, y + 35),
      bronze,
      mid,
      glass,
      dark,
      mid,
      bronze,
    )
    panel(0.924, surface, neon, 1.15)
    if (!cap) {
      panel(0.83, dark + 'ce', neon + '93', 0.85)
      if (spread > 0.02 || focus > 0.12) {
        c.save()
        c.globalAlpha = Math.min(1, spread + focus * 0.48)
        ring(y, 54, neon, 1.7)
        for (let j = 0; j < 6; j++) {
          const a = (j * tau) / 6 + angle + t * 0.52
          const x = 54 * cos(a),
            z = y + depth * 54 * sin(a)
          aura(c, x, z, 12, neon + 'a6')
          ink(
            c,
            [
              [x, z],
              [x, z - (pitch - 22) * up],
            ],
            null,
            neon + '9a',
            2,
          )
          dot(c, x, z, 2.2, rim)
        }
        c.restore()
      }
      continue
    }
    // A fine inset seam and fasteners form a square around the raised emblem.
    panel(0.842, dark + '4d', rim + '87', 0.9)
    for (const x of [-58, 58]) {
      for (const z of [-58, 58]) {
        const [u, w] = project(x, z)
        dot(c, u, w, 2.5, dark)
        dot(c, u, w - 0.6, 1.7, rim)
      }
    }
    const dial = gradient(c.createRadialGradient(0, y, 0, 0, y, 57), mid, glass, dark)
    c.beginPath()
    c.ellipse(0, y, 52, 52 * depth, 0, 0, tau)
    c.fillStyle = dial
    c.fill()
    ring(y, 52, brass, 1.8)
    ring(y, 47, bronze + '99', 0.8)
    for (let n = 0; n < 4; n++) {
      const a = angle + (n * tau) / 4 + (active ? t * 0.23 : 0)
      ring(y, 56, active ? rim : bronze, 1.7, 0.62, a - 0.31)
    }
    // Three staggered layers, with an inset aperture in the top one.
    const plate = (a: number, h: number): XY[] => [
      project(-a, -a, h),
      project(a, -a, h),
      project(a, a, h),
      project(-a, a, h),
    ]
    const h = active ? 24 + sin(t * 1.8) * 2 : 18
    const finish = gradient(
      c.createLinearGradient(-24, y - h - 10, 23, y - h + 15),
      rim,
      '#f2debd',
      active ? '#ffb04a' : '#b99673',
    )
    aura(c, 0, y, 54, beam + (active ? 'd9' : '59'), depth)
    ink(c, plate(19, h - 17), dark, dark, 1.4)
    ink(c, plate(19, h - 14), bronze, neon, 1.4)
    ink(c, plate(24, h - 10), dark, dark, 1.2)
    ink(c, plate(24, h - 7), brass, neon, 1.5)
    ink(c, plate(24, h - 3), dark, dark, 1.5)
    ink(c, plate(24, h), finish, rim, 1.6)
    ink(c, plate(9.3, h), dark, rim, 1.2)
    if (active || focus > 0.05) {
      const [x, w] = project(0, 0, h)
      aura(c, x, w, 41, neon + '63', 0.8)
      ink(c, plate(5, h), neon)
      for (let i = 0; i < 4; i++) {
        const a = t * 0.3 + angle + (i * tau) / 4
        const px = 56 * cos(a)
        const py = y + depth * 56 * sin(a)
        aura(c, px, py, 9, neon + 'bc')
        dot(c, px, py, 1.7, rim)
      }
    }
  }
  c.restore()
}
