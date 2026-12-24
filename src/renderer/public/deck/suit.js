import { triangle, shadeScan, empty } from './depth.js'
import { beatPhase } from './pulse.js'
import { poseBody } from './body.js'

function surface(w, h) {
  const depth = new Float32Array(w * h)
  const frame = new ImageData(w, h)
  let positions = new Float32Array(0)
  let scale
  function draw({ vertices, sides, order }, pose) {
    if (positions.length < vertices.length) positions = new Float32Array(vertices.length)
    const p = positions
    for (let i = 0; i < vertices.length; i += 3) {
      pose(vertices[i], vertices[i + 1], vertices[i + 2], p, i)
      const perspective = (scale * 720) / (720 - p[i + 2])
      p[i] = w / 2 + p[i] * perspective
      p[i + 1] = h / 2 - p[i + 1] * perspective
      p[i + 2] *= scale
    }
    if (order) {
      for (let i = 0; i < order.length; i += 3)
        triangle(depth, w, h, p, order[i] * 3, order[i + 1] * 3, order[i + 2] * 3)
      return
    }
    const row = sides * 3
    for (let i = row; i < vertices.length; i += 3) {
      const next = i + 3 - ((i + 3) % row === 0 ? row : 0)
      triangle(depth, w, h, p, i, i - row, next)
      triangle(depth, w, h, p, next, next - row, i - row)
    }
  }

  return (ctx, t, angle, eva, beat, pose) => {
    depth.fill(empty)
    scale = Math.min(w / (eva ? 168 : 156), h / (eva ? 212 : 200))
    const [x, y, z] = poseBody(draw, t, angle, eva, pose)
    shadeScan(depth, frame, scale, t)
    ctx.putImageData(frame, 0, 0)
    if (beat > 0.01 && z > 7) {
      const ratio = (scale * 720) / (720 - z)
      const cx = w / 2 + x * ratio,
        cy = h / 2 - y * ratio
      const r = scale * (5 + beat * 6)
      const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      light.addColorStop(0, 'rgba(255,131,157,' + beat + ')')
      light.addColorStop(0.33, 'rgba(255,66,119,' + 0.78 * beat + ')')
      light.addColorStop(1, 'rgba(255,68,124,0)')
      ctx.fillStyle = light
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    }
  }
}

export function suitView(canvas, trace) {
  const ctx = canvas.getContext('2d')
  let moving = true,
    render
  let angle = 0.32,
    drag = null,
    mode = null,
    pulse = 0,
    raf = 0,
    then = 0,
    requested = true,
    phase = 0
  // La silhouette glisse d’une posture à l’autre au lieu de sauter.
  let posture = null
  const pose = { walk: 0, crouch: 0, gun: 0, stride: 0 }
  function settle(elapsed) {
    const goal = { walk: posture?.walking, crouch: posture?.crouched, gun: posture?.armed }
    for (const [key, on] of Object.entries(goal)) {
      const gap = Number(!!on) - pose[key]
      pose[key] = Math.abs(gap) < 0.01 || !moving ? Number(!!on) : pose[key] + gap * (1 - Math.exp(-elapsed / 130))
    }
    if (!moving) pose.stride = 0
    else if (pose.walk) pose.stride = (pose.stride + (elapsed / 1000) * (0.95 - 0.25 * pose.crouch)) % 1
  }
  function loop(now) {
    raf = 0
    if (!mode || document.hidden) return
    if (moving) raf = requestAnimationFrame(loop)
    if (!requested && now - then < 1000 / 24) return
    const ratio = Math.min(
      1.6,
      Math.max(1.4, devicePixelRatio),
      1024 / Math.max(canvas.clientHeight, canvas.clientWidth)
    )
    const w = Math.round(canvas.clientWidth * ratio),
      h = Math.round(canvas.clientHeight * ratio)
    if (!w || !h) return
    if (!render || canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      render = surface(w, h)
    }
    phase = moving ? beatPhase(phase, then ? now - then : 0, pulse) : 0.48
    settle(then ? Math.min(200, now - then) : 0)
    then = now
    requested = false
    const time = !moving ? 0 : now / 1000
    const eva = mode === 'EVA'
    const beat = pulse > 0 && moving ? Math.exp(-phase * 7) : 0
    trace(phase, beat)
    render(ctx, time, angle + 0.26 * pose.walk + (drag ? 0 : Math.sin(time * 0.57) * 0.065), eva, beat, pose)
  }
  function refresh() {
    requested = true
    if (!raf && mode) raf = requestAnimationFrame(loop)
  }
  new ResizeObserver(refresh).observe(canvas)
  document.addEventListener('visibilitychange', () => {
    then = 0
    refresh()
  })
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, angle, id: e.pointerId }
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    angle = drag.angle + ((e.clientX - drag.x) * 2 * Math.PI) / canvas.clientWidth
    refresh()
  }
  canvas.onlostpointercapture = () => {
    drag = null
  }
  const rotate = (delta) => {
    angle = delta ? angle + delta : 0.32
    refresh()
  }
  canvas.onkeydown = (e) => {
    if (['ArrowRight', 'ArrowLeft', 'Home'].includes(e.key)) {
      e.preventDefault()
      rotate(e.key === 'Home' ? 0 : e.key === 'ArrowRight' ? 0.22 : -0.22)
    }
  }
  return {
    reset: () => rotate(0),
    rotate,
    animate(enabled) {
      moving = enabled
      then = 0
      refresh()
    },
    update(person) {
      const next = person?.posture ?? null
      const changed =
        person?.mode !== mode ||
        (person?.pulse ?? 0) !== pulse ||
        ['walking', 'crouched', 'armed'].some((key) => !!next?.[key] !== !!posture?.[key])
      posture = next
      pulse = person?.pulse ?? 0
      mode = person?.mode
      if (!mode) {
        cancelAnimationFrame(raf)
        raf = phase = pulse = then = 0
        drag = null
        render = null
        Object.assign(pose, { walk: 0, crouch: 0, gun: 0, stride: 0 })
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      } else if (changed || (!raf && moving)) refresh()
    }
  }
}
