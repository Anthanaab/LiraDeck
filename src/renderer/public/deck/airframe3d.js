import { triangle, shadeScan, bandFrequency, empty } from './depth.js'
import { shipRenderer } from './ship-gpu.js'

// Intercepteur générique de Lira. Le maillage est construit localement, en unités
// arbitraires. L'angle choisi à la souris ou au doigt est celui de la caméra.
let facets = []
function plate(points, shade = 1, highlight = 0) {
  facets.push({ points, shade, highlight })
}

// Des superellipses arrondissent les flancs sans effacer les méplats
// qui distinguent les soutes et les carénages.
const curve = (x) => Math.sign(x) * Math.abs(x) ** 0.72
const profile = Array.from({ length: 24 }, (_, i) => {
  const a = (i * Math.PI) / 12
  return [curve(Math.sin(a)), curve(Math.cos(a))]
})
function pod(rows, paint = 1) {
  const rings = rows.map(([y, x, z, w, h]) => profile.map(([u, v]) => [x + u * w, y, z + v * h]))
  plate(rings[0], paint)
  rings.slice(1).forEach((r, j) => {
    const p = rings[j]
    r.forEach((v, k) => {
      const n = (k + 1) % r.length
      const normal = (profile[k][1] + profile[n][1]) * 0.5
      plate([p[k], p[n], r[n], v], paint * (0.9 + 0.32 * normal))
    })
  })
  plate(rings.at(-1), 0.6)
}

function nozzle(x, y, z, r) {
  for (const [inset, shade, highlight] of [
    [1, 0.25, 0],
    [0.82, 1, 1],
    [0.76, 0.25, 0],
    [0.62, 2, 2]
  ]) {
    plate(
      Array.from({ length: 32 }, (_, k) => {
        const a = (k * Math.PI) / 16
        return [x + r * inset * Math.cos(a), y + (1 - inset) * 4, z + r * inset * Math.sin(a)]
      }),
      shade,
      highlight
    )
  }
  facets.at(-1).drive = true
}
pod([
  [-145, 0, 1, 2, 2],
  [-107, 0, 4, 9, 6],
  [-74, 0, 6, 16, 8],
  [-44, 0, 7, 23, 11],
  [6, 0, 3, 31, 16],
  [41, 0, 1, 27, 15],
  [75, 0, 0, 17, 13],
  [89, 0, 0, 16, 13]
])
nozzle(0, 90, 0, 13)
// Verrière et carénage dorsal.
pod(
  [
    [-97, 0, 12, 2, 1],
    [-75, 0, 16, 9, 5],
    [-58, 0, 20, 14, 10],
    [-30, 0, 22, 14, 10],
    [-14, 0, 22, 13, 8],
    [6, 0, 19, 9, 4]
  ],
  0.85
)
pod(
  [
    [5, 0, 18, 9, 4],
    [32, 0, 17, 12, 6],
    [66, 0, 11, 7, 4],
    [82, 0, 10, 3, 2]
  ],
  0.7
)
for (const s of [-1, 1]) {
  const panel = (points, shade, highlight) =>
    plate(
      points.map(([x, y, z]) => [x * s, y, z]),
      shade,
      highlight
    )
  // Plans porteurs en flèche, ailerons, bords d'attaque et panneaux de visite.
  const wing = [
    [17, -39, 3],
    [51, -26, 5],
    [81, 0, 4],
    [163, 62, 7],
    [156, 76, 6],
    [98, 60, 6],
    [62, 50, 5],
    [23, 72, 1]
  ]
  const mid = [52, 22, 10]
  const lower = ([x, y]) => [x, y, -3]
  wing.forEach((a, i) => {
    const b = wing[(i + 1) % wing.length]
    panel([a, b, mid], [0.65, 1, 1.35, 1.8, 0.7, 1.05, 0.5, 0.75][i])
    panel([a, b, lower(b), lower(a)], 0.36)
    panel([lower(a), lower(b), [47, 27, -7]], 0.64)
  })
  panel(
    [
      [75, 9, 8],
      [141, 58, 8],
      [81, 42, 10]
    ],
    0.36,
    1
  )
  panel(
    [
      [78, 16, 10],
      [123, 50, 10],
      [82, 37, 11]
    ],
    0.88
  )
  panel(
    [
      [81, 47, 10],
      [145, 66, 9],
      [135, 67, 9],
      [81, 53, 10]
    ],
    1.6,
    1
  )
  panel(
    [
      [145, 60, 8],
      [162, 61, 8],
      [156, 87, 20],
      [147, 83, 17]
    ],
    0.95,
    1
  )
  panel(
    [
      [152, 65, 11],
      [160, 63, 10],
      [156, 76, 16]
    ],
    2,
    2
  )
  panel(
    [
      [23, -41, 7],
      [37, -11, 11],
      [43, 45, 11],
      [27, 59, 12]
    ],
    0.7,
    1
  )
  panel(
    [
      [28, -23, 10],
      [39, 9, 13],
      [32, 36, 14]
    ],
    1.6,
    1
  )
  // Raidisseurs des ailes et montants de la verrière.
  for (let i = 0; i < 6; i++) {
    const x = 83 + 10 * i
    const a = 15 + 7.5 * i,
      b = 42 + 2.55 * i
    panel(
      [
        [x, a, 9.6],
        [x + 1.6, a + 1.3, 9.6],
        [x + 1.6, b, 9.6],
        [x, b, 9.6]
      ],
      0.65
    )
  }
  panel(
    [
      [1, -85, 20],
      [8, -65, 28],
      [7, -52, 30.7],
      [1, -56, 30.7]
    ],
    1.25,
    1
  )
  panel(
    [
      [1, -50, 30.7],
      [7, -48, 30.7],
      [7, -29, 30.7],
      [1, -28, 30.7]
    ],
    1.25,
    1
  )
  // Double empennage incliné et deux réacteurs latéraux.
  const rows = [
    [-56, 60, 4, 2, 2],
    [-32, 60, 5, 11, 9],
    [-9, 60, 5, 14, 12],
    [12, 60, 7, 16, 14],
    [45, 60, 6, 17, 15],
    [72, 60, 5, 14, 14],
    [85, 60, 5, 16, 16],
    [95, 60, 5, 13, 13]
  ]
  pod(
    rows.map(([y, x, ...rest]) => [y, x * s, ...rest]),
    1.1
  )
  nozzle(s * 60, 96, 5, 13)
  panel(
    [
      [57, 15, 20],
      [64, 29, 25],
      [81, 70, 53],
      [75, 81, 49],
      [56, 67, 17]
    ],
    0.9,
    1
  )
  panel(
    [
      [61, 36, 25],
      [78, 70, 49],
      [74, 71, 47],
      [60, 51, 25]
    ],
    1.8,
    1
  )
  panel(
    [
      [55, -25, 17],
      [65, -25, 17],
      [69, 5, 21],
      [51, 5, 21]
    ],
    0.5
  )
  for (let y = -18; y < 3; y += 6)
    panel(
      [
        [54, y, 20],
        [66, y, 20],
        [65, y + 2, 20],
        [55, y + 2, 20]
      ],
      1.7,
      1
    )
  for (let y = 21; y < 55; y += 8)
    panel(
      [
        [2, y, 25],
        [9, y + 3, 24],
        [9, y + 6, 24],
        [2, y + 3, 25]
      ],
      1.65,
      1
    )
  panel(
    [
      [2, -139, 6],
      [6, -106, 11],
      [2, -97, 13]
    ],
    2,
    2
  )
}

// Géométries originales. L’axe longitudinal va de la proue (Y négatif) aux tuyères.
const shapes = [facets]
function model(build) {
  facets = []
  build()
  shapes.push(facets)
}
function spine(rows, shade) {
  pod(
    rows.map(([y, z, w, h]) => [y, 0, z, w, h]),
    shade
  )
}
function pair(draw) {
  for (const s of [-1, 1]) {
    draw(
      (rows, shade) =>
        pod(
          rows.map(([y, x, z, w, h]) => [y, x * s, z, w, h]),
          shade
        ),
      (points, shade, light) =>
        plate(
          points.map(([x, y, z]) => [x * s, y, z]),
          shade,
          light
        ),
      s
    )
  }
}
// Transport. Baie dorsale, conteneurs sur deux rails, cockpit proéminent.
model(() => {
  spine(
    [
      [-140, 1, 18, 12],
      [-117, 5, 39, 25],
      [-70, 3, 44, 28],
      [-51, 0, 31, 16],
      [82, 0, 32, 17],
      [118, 5, 44, 22]
    ],
    1.15
  )
  spine(
    [
      [-136, 14, 12, 4],
      [-109, 23, 26, 10],
      [-82, 25, 29, 14],
      [-68, 25, 24, 7]
    ],
    0.45
  )
  spine(
    [
      [-58, 12, 11, 7],
      [80, 12, 11, 7]
    ],
    1.6
  )
  pair((side, plate, s) => {
    plate(
      [
        [2, -133, 19],
        [22, -112, 30],
        [20, -94, 35],
        [2, -104, 36]
      ],
      1.7,
      1
    )
    for (const y of [-58, -12, 34]) {
      side(
        [
          [y, 43, 0, 23, 20],
          [y + 4, 43, 0, 26, 23],
          [y + 39, 43, 0, 26, 23],
          [y + 43, 43, 0, 23, 20]
        ],
        0.95
      )
      for (const d of [7, 32])
        plate(
          [
            [26, y + d, 24],
            [60, y + d, 24],
            [60, y + d + 4, 24],
            [26, y + d + 4, 24]
          ],
          1.7,
          1
        )
      plate(
        [
          [33, y + 12, 24],
          [53, y + 12, 24],
          [53, y + 29, 24],
          [33, y + 29, 24]
        ],
        0.48
      )
    }
    for (const y of [-72, 71])
      plate(
        [
          [15, y - 14, 4],
          [97, y, 0],
          [103, y + 19, 1],
          [21, y + 12, 4]
        ],
        1.1
      )
    side(
      [
        [-90, 92, 0, 6, 6],
        [-76, 92, 1, 15, 13],
        [52, 92, 0, 12, 12],
        [82, 92, 0, 24, 23],
        [125, 92, 0, 23, 22]
      ],
      1.14
    )
    side(
      [
        [76, 92, 9, 16, 13],
        [94, 92, 10, 19, 17],
        [106, 92, 11, 17, 14]
      ],
      1.7
    )
    plate(
      [
        [88, -60, 14],
        [96, -60, 14],
        [96, 50, 12],
        [88, 50, 12]
      ],
      1.55,
      1
    )
    nozzle(92 * s, 126, 0, 18)
    nozzle(21 * s, 119, 4, 14)
  })
})
// Vaisseau mère. Catamaran de hangars ouverts sur l’avant, passerelle étagée à l’arrière.
model(() => {
  spine(
    [
      [-61, 0, 20, 7],
      [-31, 0, 44, 14],
      [75, 0, 48, 21],
      [128, 0, 34, 17]
    ],
    0.82
  )
  spine(
    [
      [32, 13, 16, 10],
      [56, 20, 30, 17],
      [104, 20, 26, 20],
      [119, 12, 15, 8]
    ],
    1.25
  )
  spine(
    [
      [58, 35, 13, 7],
      [75, 44, 19, 13],
      [98, 45, 15, 11]
    ],
    1.45
  )
  spine(
    [
      [62, 53, 13, 3],
      [71, 53, 28, 5],
      [88, 52, 22, 6]
    ],
    0.52
  )
  pair((side, plate, s) => {
    side(
      [
        [-164, 48, 1, 9, 5],
        [-136, 55, 0, 18, 13],
        [-57, 60, 0, 23, 16],
        [48, 62, 0, 31, 24],
        [104, 59, 0, 26, 21],
        [137, 54, 0, 20, 19]
      ],
      1.15
    )
    side(
      [
        [-128, 57, 12, 9, 3],
        [-37, 61, 15, 16, 5],
        [55, 60, 21, 17, 5],
        [75, 61, 22, 10, 5]
      ],
      0.42
    )
    for (let i = 0; i < 10; i++) {
      const y = -124 + 17 * i
      const x = 55 + 0.036 * (y + 124)
      plate(
        [
          [x - 4, y, 16 + i],
          [x + 5, y, 16 + i],
          [x + 5, y + 5, 16 + i],
          [x - 4, y + 5, 16 + i]
        ],
        1.6,
        1
      )
    }
    for (let i = 0; i < 4; i++) {
      const y = -31 + 28 * i
      side(
        [
          [y, 88, 0, 5, 9],
          [y + 10, 92, 0, 11, 14],
          [y + 21, 92, 0, 11, 14]
        ],
        1.3
      )
      plate(
        [
          [84, y + 11, 15],
          [100, y + 11, 15],
          [100, y + 16, 15],
          [84, y + 16, 15]
        ],
        2,
        2
      )
    }
    plate(
      [
        [0, 62, 55],
        [26, 68, 55],
        [26, 71, 58],
        [0, 66, 57]
      ],
      2,
      2
    )
    plate(
      [
        [6, 82, 45],
        [8, 89, 80],
        [10, 91, 80],
        [13, 99, 44]
      ],
      1.5,
      1
    )
    plate(
      [
        [35, 54, 24],
        [69, 69, 26],
        [80, 121, 22],
        [55, 119, 22]
      ],
      1.75,
      1
    )
    nozzle(s * 54, 138, 0, 17)
    nozzle(s * 16, 129, 0, 12)
  })
})
// Industriel. Cabine courte, deux bras articulés et nacelles de travail.
model(() => {
  spine(
    [
      [-91, 5, 18, 12],
      [-71, 3, 30, 23],
      [-29, 2, 41, 20],
      [46, 1, 48, 31],
      [99, 0, 40, 26]
    ],
    1
  )
  spine(
    [
      [-83, 14, 15, 6],
      [-53, 23, 23, 18],
      [-18, 23, 24, 20],
      [-5, 15, 18, 8]
    ],
    0.62
  )
  pair((side, plate, s) => {
    plate(
      [
        [2, -78, 22],
        [18, -58, 33],
        [16, -42, 43],
        [2, -44, 44]
      ],
      1.6,
      1
    )
    side(
      [
        [-34, 41, 4, 15, 15],
        [-7, 63, 3, 17, 17],
        [39, 76, 2, 22, 23],
        [90, 77, 2, 20, 21]
      ],
      1.36
    )
    side(
      [
        [-99, 100, 2, 7, 9],
        [-78, 105, 5, 12, 11],
        [4, 87, 7, 13, 12],
        [21, 77, 6, 14, 14]
      ],
      0.8
    )
    side(
      [
        [-93, 101, 6, 10, 9],
        [-77, 104, 8, 15, 16],
        [-65, 102, 6, 12, 12]
      ],
      1.7
    )
    side(
      [
        [-141, 61, 3, 4, 4],
        [-126, 70, 6, 8, 10],
        [-96, 101, 8, 10, 11],
        [-85, 102, 6, 11, 11]
      ],
      1.22
    )
    plate(
      [
        [58, -144, 7],
        [75, -129, 15],
        [75, -122, 10],
        [56, -137, 7]
      ],
      2,
      2
    )
    for (const y of [-55, -43, -31]) {
      const x = 87 - y * 0.2
      plate(
        [
          [x - 6, y, 19],
          [x + 6, y, 19],
          [x + 6, y + 5, 19],
          [x - 6, y + 5, 19]
        ],
        1.8,
        1
      )
    }
    for (const y of [0, 30, 60]) {
      side(
        [
          [y, 21, 23, 14, 11],
          [y + 6, 21, 23, 16, 15],
          [y + 24, 21, 23, 16, 15],
          [y + 27, 21, 23, 14, 11]
        ],
        1.4
      )
      plate(
        [
          [16, y + 7, 39],
          [25, y + 7, 39],
          [25, y + 20, 39],
          [16, y + 20, 39]
        ],
        0.4,
        1
      )
    }
    nozzle(s * 77, 91, 2, 16)
    nozzle(s * 21, 100, 0, 18)
  })
})
facets = shapes[0]

// Coque venue d’un .glb (scripts/make-ship.mjs). Le dessus reste un peu plus clair.
function bytes(text) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer
}
export function importedShape({ step, spots, order }) {
  const values = new Int16Array(bytes(spots)),
    ids = new Uint16Array(bytes(order))
  const points = Array.from({ length: values.length / 3 }, (_, i) =>
    [0, 1, 2].map((k) => values[i * 3 + k] / step)
  )
  return Array.from({ length: ids.length / 3 }, (_, i) => {
    const [a, b, c] = [0, 1, 2].map((k) => points[ids[i * 3 + k]])
    const [ux, uy, uz] = b.map((n, k) => n - a[k])
    const [vx, vy, vz] = c.map((n, k) => n - a[k])
    const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const up = normal[2] / (Math.hypot(...normal) || 1)
    return { points: [a, b, c], shade: 0.95 + 0.3 * up, highlight: 0 }
  })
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
  const shape = shapes[variant] ?? shapes[0]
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
