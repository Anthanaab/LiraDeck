import { directions, sectors } from './shields.js'
import { projectShip } from './airframe3d.js'

const pct = (n) => (Number.isFinite(n) ? Math.round(100 * n) + '%' : '—')
const rad = Math.PI / 180
const home = { yaw: -28, elevation: 38 }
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

export function hologram(panel, { interactive, demo, animate, onImpact }) {
  panel.classList.add('hologram')
  panel.innerHTML = `
    <svg viewBox="-317 -182 634 364" class="shipView" role="img" aria-label="Vue 3D manuelle du vaisseau générique">
      <g fill="none" stroke="currentColor" opacity=".29">
        <ellipse rx="196" ry="122" stroke-dasharray="2 7" stroke-width="4"/>
        <ellipse rx="164" ry="96" stroke-dasharray="18 6 2 6"/>
        <path d="M-225 0H225 M0 -172V172 M-266 -114h32m-16 -9v18M234 -114h32m-16 -9v18M-266 114h32m-16 -9v18M234 114h32m-16 -9v18" stroke-dasharray="5 6"/>
      </g>
      <g class="holoModel" stroke-linejoin="round" fill="currentColor"></g>
      <ellipse class="impactRing" rx="211" ry="136"/>
      <g class="holoFaces"></g>
    </svg>
    <div class="holoStats"><span>Intégrité <b></b></span><span>Boucliers <b></b></span></div>
    <div class="holoControls"><span></span></div>`
  const view = panel.querySelector('svg')
  const ship = view.querySelector('.holoModel')
  const arcs = view.querySelector('.holoFaces')
  const [hp, sh] = panel.querySelectorAll('b')
  const controls = panel.lastElementChild
  const label = controls.firstElementChild
  let { yaw, elevation } = home
  let count = -1,
    drag,
    pending,
    current,
    sample,
    example = 0
  let samples = []
  function turn() {
    ship.innerHTML = projectShip(yaw * rad, elevation * rad)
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
      rotate(home.yaw, home.elevation)
    }
    function rotate(x, y) {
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
      samples = sectors(count).map(({ index, short }) => {
        const group = arcs.children[index]
        return { group, short, text: group.querySelector('text'), line: group.querySelector('.holoLevel') }
      })
      turn()
    }
    ship.style.color = hullColor(d?.health)
    ship.style.opacity = d ? 1 : 0.32
    hp.textContent = pct(d?.health)
    hp.style.color = ship.style.color
    sh.textContent = pct(d?.shield)
    const impact = d?.impact
    for (const [i, { group, short, text, line }] of samples.entries()) {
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
      line.style.transition = known && line.dataset.known === 'yes' ? '' : 'none'
      line.dataset.known = known ? 'yes' : 'no'
      line.setAttribute('stroke-dasharray', (known ? round(n * 100) : 0) + ' 101')
    }
    markImpact(view, impact, animate())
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
    paint(sample || data)
  }
}
