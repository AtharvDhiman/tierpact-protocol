// Orthographic projection, in world units. Each plate has a curved perimeter,
// extruded walls, separate bevels and a top. Paint the stack from the base up.
type XY = [number, number]
type Paint = string | CanvasGradient
type Context = CanvasRenderingContext2D
const tau = 2 * Math.PI
const { sin, cos } = Math
const violet = ['#a291ff', '#c9daff', '#7547fe', '#353179', '#111335', '#8599ff']
const mint = ['#4cfdf4', '#d1fffa', '#01cbc5', '#105360', '#092438', '#41cce5']

// A square with four quarter-circle corners in the horizontal XZ plane.
const perimeter: XY[] = []
for (let corner = 0; corner < 4; corner++) {
  const angle = (corner * tau) / 4
  const x = 65 * (cos(angle) - sin(angle)),
    z = 65 * (sin(angle) + cos(angle))
  for (let j = 0; j <= 6; j++) {
    const a = angle + (j * tau) / 24
    perimeter.push([x + 13 * cos(a), z + 13 * sin(a)])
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
  const [neon, rim, beam, mid, dark, cool] = active ? mint : violet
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
  aura(c, 0, -32, 140, beam + (active ? '87' : '45'), 0.7)
  // Orbiting indicators sit on the ground plane. The raised fronts occlude the backs.
  function ring(y: number, r: number, color: string, line: number, arc = tau, start = 0) {
    c.beginPath()
    c.ellipse(0, y, r, r * depth, 0, start, start + arc)
    c.lineWidth = line
    c.strokeStyle = color
    c.stroke()
  }
  ring(4, 111, neon + '68', 0.85)
  c.setLineDash([1.2, 5.6])
  ring(4, 116, neon + '88', 1.5)
  c.setLineDash([])
  if (active || focus > 0.05) {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.58 + (i * tau) / 3 + yaw
      ring(4, 111, neon, 1.8, 0.62, a)
      dot(c, 111 * cos(a), 4 + 111 * depth * sin(a), 2, rim)
    }
  }
  if (spread > 0.04) {
    // Light columns inside the chassis show the separation between each pair of plates.
    aura(c, 0, -top * up * 0.5, 49, neon + '77', 2.6)
    for (const x of [-48, 0, 48]) {
      c.fillStyle = gradient(c.createLinearGradient(x - 3, 0, x + 3, 0), beam + '55', rim, beam + '33')
      c.fillRect(x - 3, -top * up, 6, top * up)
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
    const glass = gradient(
      c.createLinearGradient(-size, y, size, y),
      neon,
      mid,
      dark,
      mid,
      dark,
      mid,
      dark,
      mid,
      neon,
    )
    const wall = near.concat(edge(23).reverse())
    ink(c, wall, glass, rim, 0.8)
    c.save()
    c.clip()
    // Glass highlights follow the corner normals as the model turns.
    for (let k = 0; k < 4; k++) {
      const a = angle + Math.PI / 4 + (k * tau) / 4
      if (sin(a) < 0) continue
      const x = 92 * cos(a) + 13 * cos(a)
      const glint = gradient(
        c.createLinearGradient(x - 11, 0, x + 11, 0),
        dark + '00',
        neon + '55',
        rim,
        neon + '50',
        dark + '00',
      )
      c.fillStyle = glint
      c.fillRect(x - 11, y - 108, 22, 236)
    }
    c.setLineDash([0.8, 3])
    ink(c, edge(11), null, neon + '77', 7)
    c.setLineDash([])
    c.restore()
    ink(c, edge(3), null, rim + 'bd', 1)
    ink(c, edge(17), null, neon + 'a8', 1.15)
    ink(c, edge(21), null, beam + '66', 5)
    ink(c, edge(21), null, active ? rim : neon, 1.4)
    // Small data lights sweep across each visible face.
    for (let k = 0; k < 4; k++) {
      const a = angle + (Math.PI * k) / 2
      if (sin(a) < 0.02) continue
      const detail = (u: number, h: number) =>
        project(
          78 * cos((k * tau) / 4) - u * sin((k * tau) / 4),
          78 * sin((k * tau) / 4) + u * cos((k * tau) / 4),
          -h,
        )
      ink(c, [detail(-61, 10), detail(-43, 10)], null, rim, 2.6)
      const pos = ((t * 32 + layer * 31) % 88) - 29
      ink(c, [detail(pos - 15, 10), detail(pos, 10)], null, neon, 1.5)
      dot(c, ...detail(pos, 10), 1.55, '#fff')
      ink(c, [detail(51, 6), detail(51, 15)], null, cool, 0.8)
      ink(c, [detail(56, 6), detail(56, 15)], null, rim, 0.8)
    }
    const panel = (scale: number, fill: Paint | null, stroke: Paint, width: number) => {
      const pts: XY[] = face.map(([x, b]) => [x * scale, y + (b - y) * scale])
      ink(c, [...pts, pts[0]], fill, stroke, width)
    }
    const surface = gradient(c.createLinearGradient(-80, y - 28, 85, y + 36), cool, mid, dark, mid, cool)
    panel(1, surface, rim, 1.6)
    panel(0.956, dark + '88', neon, 1)
    panel(0.89, null, rim + '9a', 0.8)
    panel(0.82, null, neon + '70', 0.9)
    if (!cap) {
      if (spread > 0.02) {
        c.save()
        c.globalAlpha = spread
        ring(y, 54, neon, 2)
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
    c.save()
    c.clip()
    c.strokeStyle = neon + '37'
    c.lineWidth = 0.7
    c.beginPath()
    for (let i = -65; i <= 65; i += 10) {
      c.moveTo(...project(i, -70))
      c.lineTo(...project(i, 70))
      c.moveTo(...project(-70, i))
      c.lineTo(...project(70, i))
    }
    c.stroke()
    c.restore()
    aura(c, 0, y, 103, neon + 'b2', depth)
    panel(0.63, dark + 'cf', rim, 1.1)
    panel(0.56, mid + 'dc', neon, 0.85)
    ring(y, 36, neon + 'bb', 1)
    for (let n = 0; n < 3; n++) ring(y, 40, rim, 1.9, 1.2, t * 1.3 + (tau * n) / 3)
    const h = active ? 22 + sin(t * 2) * 3 : 10
    // A luminous extruded TierPact mark floating over its reflection.
    const plate = (a: number, b: number): XY[] => [
      project(-a, -a, b),
      project(a, -a, b),
      project(a, a, b),
      project(-a, a, b),
      project(-a, -a, b),
    ]
    const mark = plate(20, h)
    aura(c, 0, y - h * up, 57, neon + 'cf', 0.84)
    ink(c, plate(20, h - 9), mid + 'a6', neon, 2.7)
    ink(c, plate(20, h - 3), beam, neon, 1.4)
    ink(c, mark, mid, rim, 3.2)
    ink(c, plate(8, h), '#ffffff', rim, 1.5)
    if (active || focus > 0.05) {
      const column = c.createLinearGradient(0, y - 77, 0, y + 6)
      column.addColorStop(0, neon + '00')
      column.addColorStop(1, neon + '38')
      ink(
        c,
        [
          [-47, y - 75],
          [47, y - 75],
          [39, y],
          [0, y + 14],
          [-39, y],
        ],
        column,
      )
      for (let i = 0; i < 22; i++) {
        const f = (i * 0.43 + t * 0.29) % 1
        const a = t * 0.6 + i * 2.4
        const x = 45 * cos(a)
        const py = y + depth * 45 * sin(a) - f * 67
        dot(c, x, py, 1.55 * (1 - f) + 0.3, i % 3 ? rim : neon)
      }
    }
  }
  c.restore()
}
