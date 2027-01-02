import { flightMotion, silhouettes } from './attitude.js'
import { surfaceShapes } from './models/surface.js'
import { directions, sectors } from './shields.js'
import { shipDisplay, projector } from './airframe3d.js'
import { createJump, jumpOf, paintTunnel } from './jump.js'
import { countdown } from './tableau.js'

const pct = (n) => (Number.isFinite(n) ? Math.round(100 * n) + '%' : '—')
const rad = Math.PI / 180
// Vue de poursuite : dans l’axe, derrière et un peu au-dessus, réacteurs au premier plan.
const home = { yaw: 0, elevation: 20 }
const round = (n) => Math.round(n * 10) / 10
const xy = (a) => round(207 * Math.sin(a)) + ' ' + round(-133 * Math.cos(a))

function sectorPath(angle, count) {
  const width = count === 1 ? Math.PI - 0.002 : Math.PI / count - 0.045
  return 'M' + xy(angle - width) + ' A207 133 0 ' + Number(count === 1) + ' 1 ' + xy(angle + width)
}

function hullColor(value) {
  if (!Number.isFinite(value)) return 'var(--hud-legend,#8093a1)'
  const a = value > 0.55 ? 'var(--hud-lit,var(--cyan))' : '#ffab43'
  const b = value > 0.55 ? '#ffab43' : '#ff515f'
  const amount = Math.max(0, Math.min(1, value > 0.55 ? (0.93 - value) / 0.38 : (0.55 - value) / 0.43))
  return 'color-mix(in srgb,' + a + ',' + b + ' ' + round(Math.pow(amount, 0.55) * 100) + '%)'
}

// L'impact non localisé entoure l'ensemble. Seule une face estimée mérite un arc.
export function markImpact(root, event, animate) {
  const ring = root.querySelector('.impactRing')
  const face = event?.face ?? null
  const mark = face === null ? ring : root.querySelector('[data-face="' + face + '"] .impactRing')
  const target = mark || ring
  if (root.lastImpact === event?.id && root.impactMark === target) {
    if (!animate) root.pulse?.cancel()
    return
  }
  root.pulse?.cancel()
  root.impactMark?.classList.remove('lit')
  root.lastImpact = event?.id
  root.impactMark = target
  if (!event || !target) return
  target.classList.add('lit')
  if (!animate || event.age >= 800) return
  root.pulse = target.animate(
    [
      { strokeWidth: 3, opacity: 1, transform: 'scale(.95)' },
      { strokeWidth: 13, opacity: 0.9, transform: 'scale(1.02)', offset: 0.32 },
      { strokeWidth: 4, opacity: 0.6, transform: 'scale(1.065)' }
    ],
    { duration: 800, delay: -(event.age || 0), easing: 'ease-out' }
  )
}

export function hologram(
  panel,
  { interactive, demo, animate, onImpact, pilot = false, variant = 0, fixed = false, jumps = () => true }
) {
  panel.classList.add('hologram')
  const stage = projector()
  panel.innerHTML = `
    <svg viewBox="-317 -182 634 364" class="shipView" role="img" aria-label="Vue 3D manuelle du vaisseau générique">
      <g class="holoReticle"><g fill="none" stroke="currentColor" opacity=".29">
        <ellipse rx="196" ry="122" stroke-dasharray="2 7" stroke-width="4"/>
        <path d="M-225 0H225 M0 -172V172 M-266 -114h32m-16 -9v18M234 -114h32m-16 -9v18M-266 114h32m-16 -9v18M234 114h32m-16 -9v18" stroke-dasharray="5 6"/>
      </g></g>
      <foreignObject class="holoJump" x="-317" y="-182" width="634" height="364" hidden><canvas xmlns="http://www.w3.org/1999/xhtml" aria-hidden="true"></canvas></foreignObject>
      ${stage.base}
      <text class="holoClass" x="-306" y="-144" fill="currentColor" stroke="none" font-size="16"></text>
      <text class="holoEstimate" x="306" y="156" text-anchor="end" fill="currentColor" stroke="none" font-size="16"></text>
      <g class="holoModel"></g>
      ${stage.front}
      <ellipse class="impactRing" rx="211" ry="136"/>
      <g class="holoFaces"></g>
    </svg>
    <div class="holoStats"><span>Intégrité <b></b></span><span>Boucliers <b></b></span></div>
    <div class="holoControls"><span></span></div>`
  const view = panel.querySelector('svg')
  // Le type transmis par le jeu prime sur la silhouette choisie pour le vaisseau.
  let shape
  const surfaceNames = { ground: 'Véhicule terrestre', gravlev: 'Véhicule antigravité' }
  function pickShape(kind) {
    const next = Object.hasOwn(surfaceShapes, kind ?? '') ? kind : variant
    if (next === shape) return false
    shape = next
    view.querySelector('.holoClass').textContent = surfaceNames[shape] || silhouettes[shape] || silhouettes[0]
    return true
  }
  pickShape()
  const ship = view.querySelector('.holoModel')
  const arcs = view.querySelector('.holoFaces')
  const [hp, sh] = panel.querySelectorAll('b')
  const controls = panel.lastElementChild
  const label = controls.firstElementChild
  let { yaw, elevation } = home
  let heading, compass, badges
  if (pilot) {
    panel.classList.add('pilotHolo')
    compass = document.createElement('div')
    compass.className = 'pilotBearing'
    badges = document.createElement('div')
    badges.className = 'faceBadges'
    panel.append(compass, badges)
    ship.setAttribute('transform', 'scale(1.05)')
  }
  const display = shipDisplay(ship)
  let count = -1,
    drag,
    pending,
    current,
    sample,
    example = 0
  let samples = []
  // Seul le maillage bouge. Les secteurs et les mesures de bouclier
  // restent alignés sur le repère du pilote.
  const motion = flightMotion()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const hint = view.querySelector('.holoEstimate')
  let bank = 0,
    pitch = 0,
    target = null,
    manual = false,
    animation = 0,
    last = 0
  const redraw = () => {
    display.draw(yaw * rad, elevation * rad, shape, bank * rad, pitch * rad)
  }
  function step(now) {
    animation = 0
    if (!target || !panel.isConnected || panel.closest('[hidden]')) return
    const dt = now - last
    if (dt >= 48) {
      last = now
      const ease = 1 - Math.exp(-Math.min(dt, 100) / 180)
      const move = (v, goal) => (Math.abs(v - goal) < 0.35 ? goal : v + (goal - v) * ease)
      bank = move(bank, target.bank)
      pitch = move(pitch, target.pitch)
      redraw()
    }
    if (bank !== target.bank || pitch !== target.pitch) animation = requestAnimationFrame(step)
  }
  // Saut quantique. Une vue tournée à la main ou des animations coupées gardent l’hologramme habituel.
  const jump = createJump()
  const tunnel = view.querySelector('.holoJump')
  const scene = tunnel.firstElementChild
  const fading = view.querySelectorAll('.holoReticle, .holoBase, .holoFront, .holoFaces')
  let brush = null
  let flight = 0
  let flightTime = 0
  let travelled = 0
  let inks
  function stageJump(pose) {
    const size = (pilot ? 1.05 : 1) * pose.ship
    const place = 'translate(0 ' + round(pose.lift) + ') scale(' + size.toFixed(3) + ')'
    if (ship.getAttribute('transform') !== place) ship.setAttribute('transform', place)
    for (const part of fading) part.style.opacity = pose.stage < 1 ? pose.stage.toFixed(2) : ''
    tunnel.toggleAttribute('hidden', !pose.moving)
  }
  // Une carte préparée hors du document n’a pas encore de couleur.
  function readInks() {
    const style = getComputedStyle(view)
    inks = style.color
      ? { color: style.color, bright: style.getPropertyValue('--hud-digits') || '#eaffff' }
      : null
  }
  function fly(now) {
    flight = 0
    if (!panel.isConnected || panel.closest('[hidden]')) return
    const dt = now - flightTime
    if (dt >= 30) {
      flightTime = now
      const pose = jump.pose(now)
      stageJump(pose)
      if (!pose.moving) return
      travelled += (Math.min(dt, 100) / 1000) * (0.12 + 0.75 * pose.speed)
      const width = Math.min(1100, Math.round(scene.clientWidth * (view.getBoundingClientRect().width / 634) || 634))
      if (scene.width !== width) {
        scene.width = width
        scene.height = Math.round((width * 364) / 634)
      }
      brush ??= scene.getContext('2d')
      if (!inks) readInks()
      if (inks) paintTunnel(brush, { width, height: scene.height, travelled, pose, ...inks })
    }
    flight = requestAnimationFrame(fly)
  }
  function followJump(data) {
    const active = !fixed && !manual && !reduced.matches && animate() && jumps()
    const next = data && active ? jumpOf(data) : null
    jump.update(next, performance.now())
    view.dataset.jump = jump.phase
    if (jump.pose(performance.now()).moving) {
      readInks()
      flight ||= requestAnimationFrame(fly)
    } else if (!flight) stageJump(jump.pose(performance.now()))
    return next
  }
  function follow(data) {
    const entering = !target
    const leap = followJump(data)
    const away = leap && jump.phase === 'travel'
    target = motion(!fixed && !manual && !reduced.matches ? data : null, performance.now())
    hint.textContent = away
      ? leap.eta === null
        ? ''
        : 'ARRIVÉE ' + countdown(leap.eta)
      : target
        ? 'INCL. ESTIMÉE'
        : ''
    // Dans le tunnel, le vaisseau vole droit : aucune inclinaison à estimer.
    if (away && target) target = { bank: 0, pitch: 0 }
    if (!target) {
      cancelAnimationFrame(animation)
      animation = last = 0
      if (bank || pitch) {
        bank = pitch = 0
        redraw()
      }
    } else if (entering) {
      // Première trame et recentrage manuel doivent montrer la même pose tout de suite.
      bank = target.bank
      pitch = target.pitch
      redraw()
    } else if (!animation && (bank !== target.bank || pitch !== target.pitch)) {
      animation = requestAnimationFrame(step)
    }
  }
  function turn() {
    redraw()
    for (const { index, angle } of sectors(count)) {
      const a = count === 1 ? 0 : (yaw + angle) * rad
      const group = arcs.children[index]
      const path = sectorPath(a, count)
      for (const line of group.querySelectorAll('path')) line.setAttribute('d', path)
      group
        .querySelector('text')
        .setAttribute(
          'transform',
          'translate(' + round(Math.sin(a) * 260) + ' ' + round(-Math.cos(a) * 163 + 7) + ')'
        )
    }
  }
  function button(title, fn) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = title
    b.onclick = fn
    controls.append(b)
    return b
  }
  if (interactive) {
    view.setAttribute('tabindex', '0')
    view.setAttribute(
      'aria-label',
      'Glisse pour faire pivoter le vaisseau ou utilise les flèches. Début rétablit la vue 3D.'
    )
    const overhead = button('Dessus', () => {
      if (elevation === 90 && yaw === 0) reset()
      else rotate(0, 90)
    })
    function reset() {
      rotate(home.yaw, home.elevation, true)
    }
    function rotate(x, y, resume = false) {
      manual = !resume
      follow(current)
      yaw = x % 360
      elevation = Math.max(10, Math.min(90, y))
      overhead.textContent = elevation === 90 && yaw === 0 ? '3D' : 'Dessus'
      if (!pending)
        pending = requestAnimationFrame(() => {
          pending = null
          turn()
        })
    }
    view.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return
      view.setPointerCapture(e.pointerId)
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        yaw,
        elevation,
        width: view.getBoundingClientRect().width
      }
    }
    view.onpointermove = (e) => {
      if (e.pointerId !== drag?.id) return
      rotate(
        drag.yaw + ((e.clientX - drag.x) * 390) / drag.width,
        drag.elevation - ((e.clientY - drag.y) * 165) / drag.width
      )
    }
    view.onlostpointercapture = () => {
      drag = null
    }
    view.onkeydown = (e) => {
      const arrow = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]
      if (!arrow && e.key !== 'Home') return
      e.preventDefault()
      e.stopPropagation()
      if (arrow) rotate(yaw + arrow[0], elevation + arrow[1])
      else reset()
    }
    if (pilot) button('Recentrer', reset)
    if (demo) {
      const simulate = button('Impact', () => {
        if (sample || !current) return
        const face = count > 1 ? (example + 2) % count : null
        const faces = current.faces.slice()
        faces[face ?? 0] = Math.max(0, faces[face ?? 0] - 0.32)
        sample = {
          ...current,
          health: 0.68,
          faces,
          shield: faces.reduce((a, b) => a + b, 0) / count,
          impact: { id: ++example, face, age: 0 }
        }
        simulate.disabled = true
        paint(sample)
        onImpact?.(sample)
        setTimeout(() => {
          if (!panel.isConnected) return
          sample = null
          simulate.disabled = false
          paint(current)
        }, 1400)
      })
      simulate.title = 'Simuler un impact sur cet hologramme'
    }
  }
  function paint(d) {
    if (count !== (d?.faceCount || 0)) {
      count = d?.faceCount || 0
      arcs.innerHTML = sectors(count)
        .map(
          ({ index }) => `
        <g data-face="${index}">
          <path fill="none" stroke="currentColor" stroke-width="7" opacity=".19"/>
          <path class="holoLevel" fill="none" stroke="currentColor" stroke-width="7" pathLength="100"/>
          <path class="impactRing"/>
          <text text-anchor="middle" fill="currentColor"></text>
        </g>`
        )
        .join('')
      badges?.replaceChildren()
      samples = sectors(count).map(({ index, short }) => {
        const group = arcs.children[index]
        const badge = pilot ? document.createElement('span') : null
        if (badge) badges.append(badge)
        return {
          group,
          short,
          badge,
          text: group.querySelector('text'),
          line: group.querySelector('.holoLevel')
        }
      })
      turn()
    }
    if (pilot) {
      const degrees = Number.isFinite(d?.heading) ? Math.round(d.heading) : null
      if (heading !== degrees) {
        heading = degrees
        const title = (angle) => String(((angle % 360) + 360) % 360).padStart(3, '0')
        compass.innerHTML =
          heading == null
            ? '<b>CAP —</b>'
            : [-30, -20, -10, 0, 10, 20, 30]
                .map((offset) =>
                  offset ? '<span>' + title(heading + offset) + '</span>' : '<b>' + title(heading) + '°</b>'
                )
                .join('')
      }
    }
    ship.style.color = hullColor(d?.health)
    display.color()
    ship.style.opacity = d ? 1 : 0.32
    hp.textContent = pct(d?.health)
    hp.style.color = ship.style.color
    sh.textContent = pct(d?.shield)
    const impact = d?.impact
    for (const [i, { group, short, badge, text, line }] of samples.entries()) {
      const n = d.faces?.[i]
      const known = Number.isFinite(n)
      const active = impact?.face === i
      group.style.color = active
        ? '#ff7479'
        : !known
          ? '#87959e'
          : n <= 0.25
            ? '#ff737e'
            : n <= 0.5
              ? '#ffbd68'
              : ''
      text.textContent = (active ? '! ' : '') + (short || 'Bulle') + ' ' + pct(n)
      if (badge) {
        badge.textContent = text.textContent
        badge.style.color = group.style.color
      }
      line.style.transition = known && line.dataset.known === 'yes' ? '' : 'none'
      line.dataset.known = known ? 'yes' : 'no'
      line.setAttribute('stroke-dasharray', (known ? round(n * 100) : 0) + ' 101')
    }
    const animated = animate()
    const running = !!d && !fixed && !manual && animated
    view.classList.toggle('holoRunning', running)
    if (running) {
      const now = performance.now()
      view.style.setProperty('--scan', round(100 - ((now / 52.6) % 100)) + '%')
      view.style.setProperty('--sweep', round(-(now / 50) % 100))
    }
    view.classList.toggle('holoOffline', !d)
    markImpact(view, impact, animated)
    label.classList.toggle('alert', !!impact)
    label.textContent = impact
      ? impact.face == null
        ? 'Impact · côté inconnu'
        : 'Impact · ' + directions[impact.face] + ' ?'
      : !d
        ? 'Sans signal'
        : d.hit === true
          ? 'Impact signalé'
          : count === 1
            ? 'Bulle'
            : count
              ? count + ' faces'
              : Number.isFinite(d.shield)
                ? 'Total seul'
                : '—'
    label.title =
      impact?.face != null
        ? 'Face probable du bouclier, estimée par les variations de charge.'
        : 'Aucune position de dégât connue.'
  }
  return (data) => {
    current = data
    // Sans données, la dernière silhouette reste affichée.
    if (data && pickShape(data.kind)) redraw()
    follow(data)
    paint(sample || data)
  }
}
