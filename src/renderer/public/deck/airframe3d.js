import { triangle, shadeScan, bandFrequency, empty } from './depth.js'
import { shipRenderer } from './ship-gpu.js'
import chasseur from './models/chasseur.js'
import transport from './models/transport.js'
import mere from './models/mere.js'
import industriel from './models/industriel.js'
import { surfaceShapes } from './models/surface.js'

// Coques génériques de Lira, en unités arbitraires, converties de modèles 3D.
// L'angle choisi à la souris ou au doigt est celui de la caméra.
// L’axe longitudinal va de la proue (Y négatif) aux tuyères. Un modèle d’un seul tenant
// reçoit ses tuyères ici : centre X et Z, rayon, et profondeur Y du fond.
const ships = [
  [chasseur],
  [
    transport,
    [
      [-92, 0, 12.5, 136],
      [92, 0, 12.5, 136],
      [-13.3, 18, 3.3, 136],
      [13.3, 18, 3.3, 136]
    ]
  ],
  [
    mere,
    [
      [-46.7, -4.7, 8, 126],
      [47.3, -4.7, 8, 126],
      [-47, -25.3, 8, 126],
      [47.7, -25.3, 8, 126]
    ]
  ],
  [
    industriel,
    [
      [-29, 26, 14, 133],
      [28.7, 26, 14, 133],
      [-86, 27, 10, 95],
      [88.7, 25, 9, 84],
      [-88, -10.7, 9.5, 85],
      [88.3, -10.7, 9.5, 84]
    ]
  ]
]
// Une coque n’est décodée qu’au premier affichage.
const shapes = {}
function shapeOf(variant) {
  if (Object.hasOwn(surfaceShapes, variant)) return (shapes[variant] ??= surfaceShapes[variant]())
  const at = ships[variant] ? variant : 0
  return (shapes[at] ??= importedShape(...ships[at]))
}
// Coque venue d’un .glb (scripts/make-ship.mjs). Le dessus reste un peu plus clair, la
// verrière plus sombre. L’intérieur des objets « tuyere », ou des tuyères données par
// `drives`, reçoit la lueur des réacteurs.
function bytes(text) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer
}
export function importedShape({ step, spots, order, parts = [] }, drives = []) {
  const values = new Int16Array(bytes(spots)),
    ids = new Uint16Array(bytes(order))
  const points = Array.from({ length: values.length / 3 }, (_, i) =>
    // Remontée au-dessus du socle lumineux.
    [0, 1, 2].map((k) => values[i * 3 + k] / step + (k === 2 ? 16 : 0))
  )
  const shape = Array.from({ length: ids.length / 3 }, (_, i) => {
    const [a, b, c] = [0, 1, 2].map((k) => points[ids[i * 3 + k]])
    const [ux, uy, uz] = b.map((n, k) => n - a[k])
    const [vx, vy, vz] = c.map((n, k) => n - a[k])
    const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const up = normal[2] / (Math.hypot(...normal) || 1)
    return { points: [a, b, c], shade: 0.95 + 0.3 * up, highlight: 0 }
  })
  let from = 0
  for (const [name, count] of parts) {
    const part = shape.slice(from, (from += count))
    if (/^verriere/i.test(name)) for (const face of part) face.shade *= 0.45
    if (!/^tuyere/i.test(name)) continue
    const span = [0, 2].map((k) => {
      const all = part.flatMap((face) => face.points.map((p) => p[k]))
      const low = all.reduce((m, n) => Math.min(m, n)),
        high = all.reduce((m, n) => Math.max(m, n))
      return [(low + high) / 2, (high - low) / 2]
    })
    for (const face of part)
      face.drive = face.points.every(
        (p) => Math.hypot((p[0] - span[0][0]) / span[0][1], (p[2] - span[1][0]) / span[1][1]) < 0.62
      )
  }
  // Face arrière seulement : l’entrée d’air d’une nacelle ne s’allume pas.
  for (const [x, z, radius, aft] of drives)
    for (const face of shape)
      if (face.points.every((p) => p[1] > aft - 4 && Math.hypot(p[0] - x, p[2] - 16 - z) < radius * 1.06)) face.drive = true
  return shape
}
// Les points communs aux plaques ne sont projetés qu’une fois par vue.
const models = new Map()
function mesh(shape) {
  const indices = new Map()
  const points = []
  const faces = shape.map(({ points: vertices, shade, highlight, drive }) => {
    const ids = vertices.map((p) => {
      if (!indices.has(p)) {
        indices.set(p, points.length * 3)
        points.push(p)
      }
      return indices.get(p)
    })
    return { ids, light: drive ? 255 : Math.round(32 * shade + highlight * 14) }
  })
  return { points, faces }
}

export function shipSurface(width = 420) {
  const height = Math.round((width * 2) / 3)
  return { width, height, depth: new Float32Array(width * height), material: new Uint8Array(width * height) }
}

// Points de la coque dans l’image, avec leur profondeur. Quelques centaines de calculs.
export function shipPoints(yaw, elevation, variant, bank, pitch, width, height) {
  const cb = Math.cos(bank),
    sb = Math.sin(bank),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch)
  const ca = Math.cos(yaw),
    sa = Math.sin(yaw),
    ce = Math.cos(elevation),
    se = Math.sin(elevation)
  const factor = width / 420
  const shape = shapeOf(variant)
  if (!models.has(shape)) models.set(shape, mesh(shape))
  const model = models.get(shape)
  const points = new Float32Array(model.points.length * 3)
  const lift = 26 * ce
  let radius = 0
  model.points.forEach(([right, aft, top], index) => {
    const x = right * cb + top * sb,
      rolled = top * cb - right * sb
    const y = aft * cp + rolled * sp,
      z = rolled * cp - aft * sp
    const u = x * ca - y * sa,
      v = x * sa + y * ca
    const d = v * ce + z * se,
      scale = (1.09 * 620) / (620 - d)
    const py = v * se - z * ce
    const i = index * 3
    points[i] = u * scale
    points[i + 1] = py * scale - lift
    points[i + 2] = d
    radius = Math.max(radius, Math.hypot(points[i] / 207, points[i + 1] / 133))
  })
  const fit = factor * Math.min(1, 0.9 / radius)
  for (let i = 0; i < points.length; i += 3) {
    points[i] = points[i] * fit + width / 2
    points[i + 1] = points[i + 1] * fit + height / 2
    points[i + 2] *= fit
  }
  return { faces: model.faces, points }
}

export function projectShip(yaw, elevation, variant = 0, bank = 0, pitch = 0, surface = shipSurface()) {
  const { width, height, depth, material } = surface
  const { faces, points } = shipPoints(yaw, elevation, variant, bank, pitch, width, height)
  depth.fill(empty)
  material.fill(0)
  for (const { ids, light } of faces) {
    for (let i = 2; i < ids.length; i++)
      triangle(depth, width, height, points, ids[0], ids[i - 1], ids[i], material, light)
  }
  return surface
}

// Conserver le bleu de la silhouette pour Lira. Les autres teintes suivent le
// constructeur et l’intégrité, sans modifier la projection ni les boucliers.
let swatch
function palette(color, chosen) {
  if (!swatch) {
    const c = document.createElement('canvas')
    c.width = c.height = 1
    swatch = c.getContext('2d', { willReadFrequently: true })
  }
  swatch.fillStyle = color
  swatch.fillRect(0, 0, 1, 1)
  const rgb = Array.from(swatch.getImageData(0, 0, 1, 1).data.slice(0, 3))
  const [r, g, b] = rgb
  if (!chosen && b > r + 55 && b >= g && g > r) return null
  const low = Math.min(...rgb),
    range = Math.max(...rgb) - low
  return rgb.map((c) => (range < 44 ? 0.5 : ((c - low) / range) ** (r > g && g > b ? 1.5 : 1)))
}

// La carte graphique dessine la coque quand elle est disponible. Sans elle, ou si
// le système reprend son contexte en plein jeu, le processeur prend le relais.
let gpu
function graphics() {
  if (gpu === undefined) {
    try {
      gpu = shipRenderer()
    } catch {
      gpu = null
    }
  }
  if (gpu?.lost()) gpu = null
  return gpu
}

// La surface est persistante et ne change qu’avec la pose ou la taille.
// Le balayage animé est composé en CSS, y compris si le vaisseau est immobile.
export function shipDisplay(group) {
  group.innerHTML =
    '<foreignObject x="-210" y="-140" width="420" height="280"><canvas xmlns="http://www.w3.org/1999/xhtml" aria-hidden="true"></canvas></foreignObject>'
  let canvas = group.querySelector('canvas')
  let screen = graphics() && canvas.getContext('bitmaprenderer')
  let ctx = screen ? null : canvas.getContext('2d')
  let previous, surface, frame, tint, colorKey
  function show() {
    const { width, height } = surface
    const image = graphics()?.draw(shipPoints(...previous, width, height), width, height, bandFrequency(width / 160), tint)
    if (image) return screen.transferFromImageBitmap(image)
    // Un canevas ne change pas de mode : le remplacer pour finir au processeur.
    gpu = screen = null
    const next = canvas.cloneNode()
    canvas.replaceWith(next)
    canvas = next
    ctx = canvas.getContext('2d')
    reserve(width)
    draw(...previous)
  }
  function reserve(width) {
    surface = screen ? { width, height: Math.round((width * 2) / 3) } : shipSurface(width)
    canvas.width = width
    canvas.height = surface.height
    frame = screen ? null : ctx.createImageData(width, canvas.height)
  }
  function paint() {
    if (!surface || !previous) return
    if (screen) return show()
    const { depth, material, width } = surface
    shadeScan(depth, frame, width / 160, 0, material, tint)
    ctx.putImageData(frame, 0, 0)
  }
  function draw(yaw, elevation, variant = 0, bank = 0, pitch = 0) {
    previous = [yaw, elevation, variant, bank, pitch]
    if (!surface) return
    if (screen) return show()
    projectShip(yaw, elevation, variant, bank, pitch, surface)
    paint()
  }
  function resize() {
    const cssWidth = canvas.getBoundingClientRect().width
    if (!cssWidth) return
    const width = Math.max(
      210,
      Math.min(960, Math.round((cssWidth * Math.max(devicePixelRatio, 1.5)) / 3) * 3)
    )
    if (width === surface?.width) return
    reserve(width)
    color(false)
    if (previous) draw(...previous)
  }
  function color(refresh = true) {
    // Le Studio prépare les cartes hors du document. La teinte héritée
    // n'est disponible qu'une fois le panneau inséré et mesuré.
    if (!surface || !group.isConnected) return
    const chosen = document.documentElement.style.getPropertyValue('--ship')
    const key =
      group.style.color +
      '|' +
      chosen +
      '|' +
      document.documentElement.style.getPropertyValue('--cyan') +
      '|' +
      document.documentElement.dataset.theme
    if (key === colorKey) return
    colorKey = key
    tint = palette(getComputedStyle(group).color, !!chosen)
    group.classList.toggle('holoBlue', !tint)
    if (refresh) paint()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(group.ownerSVGElement)
  resize()
  return { draw, color }
}

// Socle décoratif dans deux plans. Les arcs de télémétrie restent distincts.
// Les identifiants des dégradés doivent être propres à chaque instrument.
let projectorId = 0
export function projector() {
  const id = 'beam-' + ++projectorId
  const base = `
    <defs>
      <linearGradient id="${id}" x2="0" y2="1">
        <stop stop-color="currentColor" stop-opacity="0"/>
        <stop offset=".76" stop-color="currentColor" stop-opacity=".04"/>
        <stop offset="1" stop-color="currentColor" stop-opacity=".23"/>
      </linearGradient>
      <radialGradient id="${id}-disc">
        <stop stop-color="currentColor" stop-opacity=".43"/>
        <stop offset=".65" stop-color="currentColor" stop-opacity=".08"/>
        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g class="holoBase" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M-170 -88L-101 82Q0 117 101 82L170 -88Z" stroke="none" fill="url(#${id})"/>
      <path d="M-78 83L-165 -14M78 83L165 -14M-78 83L-122 0M78 83L122 0" opacity=".27" stroke-width=".8"/>
      <ellipse cy="82" rx="151" ry="38" stroke="none" fill="url(#${id}-disc)"/>
      <ellipse cy="82" rx="122" ry="26" opacity=".58" stroke-dasharray="2 4"/>
      <ellipse cy="82" rx="104" ry="21" opacity=".76"/>
      <ellipse cy="82" rx="87" ry="16" stroke-width="2" opacity=".64" stroke-dasharray="15 7 2 7"/>
      <path d="M-187 0A187 85 0 0 1 187 0 M-190 0A190 115 0 0 1 190 0" opacity=".22"/>
      <path d="M-171 0A171 60 0 0 1 171 0" opacity=".45" stroke-dasharray="8 6 1 4"/>
      <path d="M-184 0A184 67 0 0 1 184 0" opacity=".32" stroke-width="5" stroke-dasharray="1 9"/>
      <path d="M-170 -89l43 94m-21 -69l44 137M170 -89l-43 94m21 -69l-44 137" opacity=".32" stroke-dasharray="1 5"/>
    </g>`
  const front = `
    <g class="holoFront" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M-184 0A184 67 0 0 0 184 0" stroke-dasharray="1 9" opacity=".37" stroke-width="5"/>
      <path d="M-171 0A171 60 0 0 0 171 0" opacity=".45"/>
      <path class="holoSweep" d="M-171 0A171 60 0 0 0 171 0" pathLength="300" stroke-width="2.4" stroke-dasharray="22 3 2 3 2 68"/>
      <path d="M-111 82A111 24 0 0 0 111 82" opacity=".92" stroke-dasharray="42 12 4 12" stroke-width="2"/>
    </g>`
  return { base, front }
}
