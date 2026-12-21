// Intercepteur générique de Lira. Le maillage est construit localement, en unités
// arbitraires. L'angle choisi à la souris ou au doigt est celui de la caméra.
const facets = []
function plate(points, shade = 1, highlight = 0) {
  facets.push({ points, shade, highlight })
}

// Sections transversales successives de la coque et des nacelles.
function pod(rows, paint = 1) {
  const rings = rows.map(([y, x, z, w, h]) =>
    [
      [-0.56, 1],
      [0.56, 1],
      [1, 0.15],
      [0.78, -0.75],
      [0, -1],
      [-0.78, -0.75],
      [-1, 0.15]
    ].map(([u, v]) => [x + u * w, y, z + v * h])
  )
  plate(rings[0], paint)
  rings.slice(1).forEach((r, j) => {
    const p = rings[j]
    r.forEach((v, k) => {
      const n = (k + 1) % r.length
      plate([p[k], p[n], r[n], v], paint * (k === 0 ? 1.5 : k === 1 || k === 6 ? 1 : 0.6))
    })
  })
  plate(rings.at(-1), 0.6)
}

function nozzle(x, y, z, r) {
  for (const [inset, shade, highlight] of [
    [1, 0.25, 0],
    [0.82, 1, 1],
    [0.65, 0.25, 0],
    [0.42, 2, 2]
  ]) {
    plate(
      Array.from({ length: 12 }, (_, k) => {
        const a = (k * Math.PI) / 6
        return [x + r * inset * Math.cos(a), y + (1 - inset) * 4, z + r * inset * Math.sin(a)]
      }),
      shade,
      highlight
    )
  }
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

// Le tri des surfaces et la projection ne changent que lors d'une rotation.
// Le niveau de santé teinte tout le dessin, sans endommager une pièce précise.
export function projectShip(yaw, elevation) {
  const ca = Math.cos(yaw),
    sa = Math.sin(yaw),
    ce = Math.cos(elevation),
    se = Math.sin(elevation)
  let radius = 0
  const layers = facets.map(({ points, shade, highlight }) => {
    let depth = 0
    const vertices = points.map(([x, y, z]) => {
      const u = x * ca - y * sa,
        v = x * sa + y * ca
      const d = v * ce + z * se,
        scale = (0.99 * 650) / (650 - d)
      const px = u * scale,
        py = (v * se - z * ce) * scale
      depth += d
      radius = Math.max(radius, Math.hypot(px / 207, py / 133))
      return px.toFixed(1) + ',' + py.toFixed(1)
    })
    depth /= points.length
    const light = Math.round(Math.min(92, Math.max(4, shade * 26 + depth / 10)))
    const stroke = highlight === 2 ? 'white' : 'currentColor'
    const path =
      '<polygon points="' +
      vertices.join(' ') +
      '" fill="color-mix(in srgb,#02101d,currentColor ' +
      light +
      '%)" fill-opacity=".85" stroke="' +
      stroke +
      '" stroke-opacity="' +
      (highlight ? 1 : 0.76) +
      '" stroke-width="' +
      (highlight ? 1.65 : 1.04) +
      '"/>'
    return { depth: depth + highlight * 3, path }
  })
  layers.sort((a, b) => a.depth - b.depth)
  return (
    '<g transform="scale(' + Math.min(1, 0.9 / radius) + ')">' + layers.map((f) => f.path).join('') + '</g>'
  )
}
