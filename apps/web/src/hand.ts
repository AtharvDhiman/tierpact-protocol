// Store only display-sized poses, not full 1244 × 1664 decoded video frames.
type Pose = { draw(): void; release(): void }
type Renderer = { cache(source: CanvasImageSource): Pose; close(): void }

const vertex = `
  attribute vec2 point;
  varying vec2 uv;
  void main() {
    gl_Position = vec4(point, 0., 1.);
    uv = point * vec2(.5, -.5) + .5;
  }
`
const fragment = `
  precision mediump float;
  uniform sampler2D frame;
  varying vec2 uv;
  void main() {
    vec3 rgb = texture2D(frame, uv).rgb;
    float edge = max(rgb.r, rgb.b);
    float d = rgb.g - edge;
    float alpha = 1. - smoothstep(.10, .38, d);
    rgb.g = mix(rgb.g, .96 * edge, smoothstep(.05, .16, d));
    gl_FragColor = vec4(rgb * alpha, alpha);
  }
`

function renderer(canvas: HTMLCanvasElement): Renderer {
  const scale = matchMedia('(max-width: 760px)').matches ? 0.6 : 1
  const scratch = document.createElement('canvas')
  scratch.width = canvas.width * scale
  scratch.height = canvas.height * scale
  const ctx = scratch.getContext('2d', { alpha: false })!
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
  })
  if (!gl) return softwareRenderer(canvas)

  const program = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  const points = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, points)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'point')
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  gl.enableVertexAttribArray(position)
  return {
    cache(source) {
      ctx.drawImage(source, 0, 0, scratch.width, scratch.height)
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scratch)
      return {
        draw() {
          gl.bindTexture(gl.TEXTURE_2D, texture)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
        },
        release: () => gl.deleteTexture(texture),
      }
    },
    close() {
      gl.deleteProgram(program)
      gl.deleteBuffer(points)
    },
  }
}

// Keep the cutout even when the browser has disabled GPU acceleration.
function softwareRenderer(canvas: HTMLCanvasElement): Renderer {
  const out = canvas.getContext('2d')!
  const buffer = document.createElement('canvas')
  buffer.width = 396
  buffer.height = 528
  const ctx = buffer.getContext('2d', { willReadFrequently: true })!
  const smooth = (v: number) => {
    const t = Math.min(1, Math.max(0, v))
    return t * t * (3 - 2 * t)
  }
  return {
    cache(source) {
      ctx.drawImage(source, 0, 0, buffer.width, buffer.height)
      const pixels = ctx.getImageData(0, 0, buffer.width, buffer.height)
      const p = pixels.data
      for (let i = 0; i < p.length; i += 4) {
        const edge = Math.max(p[i], p[i + 2])
        const d = (p[i + 1] - edge) / 255
        p[i + 3] = 255 * (1 - smooth((d - 0.1) / 0.28))
        p[i + 1] += (0.96 * edge - p[i + 1]) * smooth((d - 0.05) / 0.11)
      }
      return {
        draw() {
          ctx.putImageData(pixels, 0, 0)
          out.clearRect(0, 0, canvas.width, canvas.height)
          out.drawImage(buffer, 0, 0, canvas.width, canvas.height)
        },
        release() {},
      }
    },
    close() {},
  }
}

export function prepareHand(canvas: HTMLCanvasElement, stillOnly: boolean) {
  const gpu = renderer(canvas)
  const still = new Image()
  const poses: { time: number; frame: Pose }[] = []
  const clip = document.createElement('video')
  let poster: Pose | undefined
  let current = -1
  let ready = false
  let disposed = false
  let raf = 0
  let videoCallback = 0
  const root = import.meta.env.BASE_URL + 'finance/'
  function drawPoster() {
    if (!poster) return
    poster.draw()
    canvas.dataset.pose = 'still'
  }
  still.onload = () => {
    if (disposed) return
    poster = gpu.cache(still)
    if (!ready) drawPoster()
  }
  still.src = root + 'hand.webp'

  function show(x: number) {
    if (!ready) return
    // The device is face-on just over one third of the way through the turn.
    const u = Math.max(0, Math.min(1, 0.5 + (x - 0.5) * 1.12))
    const time = (u < 0.5 ? u * 0.72 : 0.36 + (u - 0.5) * 1.28) * poses[poses.length - 1].time
    let index = 0
    while (index + 1 < poses.length && time > (poses[index].time + poses[index + 1].time) / 2) index++
    if (index === current) return
    poses[index].frame.draw()
    current = index
    canvas.dataset.pose = String(index)
  }
  const sample = (time: number) => {
    if (disposed || stillOnly || ready || clip.readyState < 2) return
    if (!poses.length || time - poses[poses.length - 1].time >= 0.068)
      poses.push({ time, frame: gpu.cache(clip) })
  }
  function schedule() {
    if (disposed || stillOnly || ready || clip.ended || clip.error) return
    if (typeof clip.requestVideoFrameCallback === 'function') {
      videoCallback = clip.requestVideoFrameCallback((_, meta) => {
        sample(meta.mediaTime)
        schedule()
      })
    } else {
      raf = requestAnimationFrame(() => {
        sample(clip.currentTime)
        schedule()
      })
    }
  }
  const start = () => {
    clip
      .play()
      .then(schedule)
      .catch((e) => {
        if (!disposed && !stillOnly && e.name === 'NotAllowedError')
          window.addEventListener('pointerdown', start, { once: true })
      })
  }
  function loadTurn() {
    clip.muted = true
    clip.playsInline = true
    clip.onended = () => {
      sample(clip.duration)
      ready = poses.length > 1
      // Keep the keyed poster available even when the browser goes offline.
      clip.removeAttribute('src')
      clip.load()
    }
    clip.src = root + 'turn.mp4'
    start()
  }
  function stopTurn() {
    window.removeEventListener('pointerdown', start)
    cancelAnimationFrame(raf)
    if (videoCallback) clip.cancelVideoFrameCallback(videoCallback)
    clip.onended = null
    clip.pause()
    clip.removeAttribute('src')
    clip.load()
    for (const pose of poses) pose.frame.release()
    poses.length = 0
    current = -1
    ready = false
  }
  if (!stillOnly) loadTurn()
  return {
    show,
    setStillOnly(value: boolean) {
      if (value === stillOnly) return
      stillOnly = value
      if (value) {
        drawPoster()
        stopTurn()
      } else loadTurn()
    },
    dispose() {
      disposed = true
      still.onload = null
      stopTurn()
      poster?.release()
      gpu.close()
    },
  }
}
