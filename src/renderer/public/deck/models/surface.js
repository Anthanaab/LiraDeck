// Engins de surface génériques, construits ici point par point : un véhicule à roues et une
// moto antigravité. Même repère que les vaisseaux : X vers la droite, Y vers l’arrière, Z vers le haut.
const lift = 34

function face(points, { shade = 1, drive = false } = {}) {
  const [a, b, c] = points
  const u = b.map((n, k) => n - a[k])
  const v = c.map((n, k) => n - a[k])
  const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  // Les faces sont vues des deux côtés : seule compte leur inclinaison.
  const flat = Math.abs(normal[2]) / (Math.hypot(...normal) || 1)
  return { points, shade: shade * (0.9 + 0.35 * flat), highlight: 0, ...(drive ? { drive } : {}) }
}

// Volume tendu entre des sections de même nombre de points, fermé aux deux bouts.
function loft(rings, look) {
  const sides = rings.slice(1).flatMap((ring, i) =>
    ring.map((point, k) => {
      const next = (k + 1) % ring.length
      return face([rings[i][k], rings[i][next], ring[next], point], look)
    })
  )
  return [face(rings[0], look), ...sides, face(rings.at(-1), look)]
}
// Section aux angles coupés, à la profondeur `y`, centrée sur `x`.
function section(y, half, low, high, cut = 5, x = 0) {
  const c = Math.min(cut, half * 0.6, (high - low) * 0.45)
  return [
    [x - half + c, y, low],
    [x + half - c, y, low],
    [x + half, y, low + c],
    [x + half, y, high - c],
    [x + half - c, y, high],
    [x - half + c, y, high],
    [x - half, y, high - c],
    [x - half, y, low + c]
  ]
}
const raised = (faces) => {
  const moved = new Map()
  const up = (p) => {
    if (!moved.has(p)) moved.set(p, [p[0], p[1], p[2] + lift])
    return moved.get(p)
  }
  return faces.map((item) => ({ ...item, points: item.points.map(up) }))
}

function wheel(x, y, z, radius, width) {
  const ring = (at, r) =>
    Array.from({ length: 18 }, (_, i) => {
      const a = (i * Math.PI) / 9
      return [at, y + r * Math.cos(a), z + r * Math.sin(a)]
    })
  const out = Math.sign(x)
  const [inner, outer] = [x - (out * width) / 2, x + (out * width) / 2]
  return [
    ...loft([ring(inner, radius * 0.9), ring(inner + out * 4, radius), ring(outer - out * 4, radius), ring(outer, radius * 0.86)], {
      shade: 0.55
    }),
    ...loft([ring(outer, radius * 0.56), ring(outer + out * 3, radius * 0.44)], { shade: 1.25 })
  ]
}

function rover() {
  const both = (build) => [-1, 1].flatMap(build)
  const axles = [-74, 72]
  return raised([
    // Châssis, capot plongeant et plateau arrière.
    ...loft([
      section(-112, 27, -8, 6),
      section(-100, 36, -14, 13),
      section(-44, 41, -16, 24),
      section(46, 43, -16, 22),
      section(98, 40, -12, 20),
      section(108, 33, -6, 14)
    ]),
    // Cabine : montants clairs, vitrage sombre.
    ...loft([section(-46, 33, 22, 26), section(-16, 31, 22, 60), section(34, 31, 22, 61), section(47, 33, 20, 34)], {
      shade: 0.5
    }),
    ...loft([section(-20, 33, 59, 65, 3), section(38, 33, 60, 66, 3)]),
    ...both((side) => [
      ...loft([section(-49, 2.5, 21, 27, 1, side * 34), section(-17, 2.5, 58, 64, 1, side * 32)]),
      ...loft([section(6, 2.5, 20, 62, 1, side * 33), section(12, 2.5, 20, 62, 1, side * 33)]),
      ...loft([section(35, 2.5, 58, 64, 1, side * 32), section(50, 2.5, 20, 28, 1, side * 34)]),
      // Ridelles du plateau et bas de caisse.
      ...loft([section(52, 2.5, 20, 34, 1, side * 39), section(100, 2.5, 18, 31, 1, side * 36)]),
      ...loft([section(-38, 7, -14, -4, 3, side * 47), section(36, 7, -14, -4, 3, side * 47)]),
      // Phares.
      ...loft([section(-114, 6, 0, 7, 2, side * 19), section(-108, 7, -1, 9, 2, side * 19)], { drive: true }),
      ...axles.flatMap((y) => [
        ...wheel(side * 60, y, -14, 29, 24),
        ...loft([section(y - 5, 13, -16, -8, 2, side * 38), section(y + 5, 13, -16, -8, 2, side * 38)], { shade: 0.7 }),
        ...loft([
          section(y - 34, 13, 4, 9, 2, side * 58),
          section(y - 18, 14, 18, 23, 2, side * 58),
          section(y + 18, 14, 18, 23, 2, side * 58),
          section(y + 34, 13, 4, 9, 2, side * 58)
        ])
      ])
    ]),
    // Pare-chocs, rampe de phares et caisse arrière.
    ...loft([section(-121, 34, -13, -4, 3), section(-112, 38, -14, -3, 3)], { shade: 0.8 }),
    ...loft([section(-24, 22, 65, 71, 2), section(-17, 22, 65, 71, 2)], { drive: true }),
    ...loft([section(58, 24, 20, 39), section(94, 24, 18, 37)], { shade: 0.8 })
  ])
}

function hoverbike() {
  const both = (build) => [-1, 1].flatMap(build)
  return raised([
    ...loft([
      section(-128, 5, 0, 8),
      section(-96, 14, -8, 19),
      section(-40, 17, -10, 31),
      section(0, 15, -8, 22),
      section(58, 17, -6, 25),
      section(104, 10, 4, 25),
      section(118, 5, 10, 20)
    ]),
    // Selle et bulle.
    ...loft([section(2, 10, 20, 27), section(34, 11, 22, 30), section(62, 9, 24, 38)], { shade: 0.5 }),
    ...loft([section(-62, 9, 26, 31, 2), section(-34, 13, 28, 49, 4)], { shade: 0.45 }),
    ...loft([section(-31, 34, 37, 41, 2), section(-26, 34, 37, 41, 2)]),
    ...both((side) => [
      ...loft([section(-22, 3, 34, 41, 1, side * 34), section(-8, 3, 32, 39, 1, side * 36)], { shade: 0.6 }),
      // Patins porteurs, avec leur lueur en dessous.
      ...loft([
        section(-106, 4, -14, -8, 2, side * 36),
        section(-82, 11, -20, -3, 4, side * 40),
        section(66, 11, -20, -3, 4, side * 40),
        section(96, 6, -15, -5, 3, side * 38)
      ]),
      ...loft([section(-74, 7, -24, -20, 1, side * 40), section(58, 7, -24, -20, 1, side * 40)], { drive: true }),
      ...[-62, 44].flatMap((y) =>
        loft([section(y - 9, 16, -9, -2, 2, side * 22), section(y + 9, 16, -9, -2, 2, side * 22)], { shade: 0.75 })
      )
    ]),
    ...loft([section(116, 7, 8, 22, 3), section(123, 5, 10, 20, 3)], { drive: true })
  ])
}

export const surfaceShapes = { ground: rover, gravlev: hoverbike }
