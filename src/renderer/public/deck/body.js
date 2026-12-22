// Mannequin original de Lira, dans une tenue ajustée. Unités en cm, Y vertical.
// Les sections [hauteur, demi-largeur, profondeur, décalage Z, décalage X]
// sont interpolées une seule fois, avant toute animation des articulations.
const { sin, cos, PI } = Math
function loft(rows, sides = 18, detail = 2, sculpt = null) {
  const vertices = []
  function ring([y, rx, rz, z = 0, x = 0]) {
    for (let i = 0; i < sides; i++) {
      const angle = (i * 2 * PI) / sides
      const u = rx * sin(angle)
      const v = rz * cos(angle)
      vertices.push(x + u, y, z + v + (sculpt ? sculpt(u, y, v) : 0))
    }
  }
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[Math.max(i - 1, 0)],
      b = rows[i],
      c = rows[i + 1],
      d = rows[Math.min(i + 2, rows.length - 1)]
    ring(b)
    for (let j = 1; j < detail; j++) {
      const t = j / detail
      const section = []
      for (let k = 0; k < 5; k++) {
        const p = b[k] ?? 0,
          q = c[k] ?? 0
        const enter = (q - (a[k] ?? 0)) * 0.5,
          leave = ((d[k] ?? 0) - p) * 0.5
        section.push(p + (q - p) * t * t * (3 - 2 * t) + t * (1 - t) * (enter * (1 - t) - leave * t))
      }
      ring(section)
    }
  }
  ring(rows.at(-1))
  return { vertices: new Float32Array(vertices), sides }
}
function hill(x, y) {
  return Math.exp(-x * x - y * y)
}

const trunk = loft(
  [
    [81, 0, 0],
    [83, 10, 7],
    [88, 16.35, 11.6, -1.3],
    [94, 17.1, 12, -1.2],
    [101, 16.1, 10.6],
    [108, 15.2, 10.5, 0.4],
    [114, 15.5, 10.3, 0.3],
    [120, 17.1, 10.9, 0.2],
    [129, 20, 12.1, 0.4],
    [135, 20.8, 12.5, 0.6],
    [140, 21.6, 11.1],
    [144, 21.6, 9.3],
    [147, 18.3, 8.5, -0.8],
    [150, 12.7, 7.4, -1.1],
    [153, 7.55, 6.7, -0.9],
    [156, 6.1, 6.3],
    [161, 6.6, 6.9, 0.9],
    [165, 0, 0]
  ],
  40,
  2,
  (x, y, z) => {
    const u = Math.abs(x)
    if (z < 0) return -0.8 * hill((u - 8) / 5, (y - 137) / 10) + 1.2 * hill(u / 2, (y - 121) / 24)
    const chest = 1.6 * hill((u - 8.5) / 7, (y - 134) / 5.5) - 0.57 * hill(u / 1.35, (y - 134) / 7)
    const clavicle = 0.9 * hill((u - 9) / 7, (y - 143 - u * 0.18) / 1.3)
    const abdomen = 0.52 * hill((u - 4) / 3, (y - 117) / 12)
    return (chest + clavicle + abdomen) * Math.min(1, z / 6)
  }
)

const face = loft(
  [
    [156.5, 0, 0, 8.3],
    [157, 3.2, 4.2, 6.6],
    [159.6, 5.6, 7.4, 3.1],
    [162, 6.9, 9.4, 1.3],
    [165, 7.2, 10.1, 0.6],
    [168, 7.5, 10.1, 0.4],
    [171.5, 7.8, 10.4, 0.15],
    [175, 7.6, 9.7],
    [178.2, 6.3, 8.1],
    [180.5, 3.6, 4.5],
    [181.4, 0, 0]
  ],
  40,
  3,
  (x, y, z) => {
    if (z <= 0) return 0
    const u = Math.abs(x)
    const eye =
      -1.38 * hill((u - 3.1) / 2.05, (y - 168.2) / 1.3) + 0.55 * hill((u - 3) / 2.65, (y - 170.2) / 0.92)
    const nose = 1.62 * hill(u / 1.14, (y - 166.8) / 3.3) + 1.62 * hill(u / 1.44, (y - 164.75) / 1.04)
    const cheek = 0.8 * hill((u - 4.3) / 2.25, (y - 165.7) / 1.5)
    const lips = 0.65 * hill(u / 2.5, (y - 161.7) / 1.15) - 0.48 * hill(u / 2.3, (y - 161.55) / 0.27)
    return eye + nose + cheek + lips
  }
)
const ear = loft(
  [
    [-3, 0, 0],
    [-2, 1.1, 1.3],
    [1.2, 1.3, 1.85],
    [2.6, 0.8, 1.4],
    [3.1, 0, 0]
  ],
  12
)
const upper = loft([
  [6.4, 0, 0],
  [4.8, 4.7, 4.7],
  [1.5, 7.1, 7.2],
  [-3, 7.5, 7.8],
  [-8.6, 6.65, 6.7],
  [-13, 5.9, 6.6],
  [-18, 5.7, 6.5, 0.2],
  [-23, 4.8, 5.4, 0.5],
  [-28, 4.1, 4.6, -0.3],
  [-32, 4, 4.1, -0.4],
  [-35, 0, 0]
])
const lower = loft([
  [4.1, 0, 0],
  [2.5, 3.9, 3.9],
  [-1.3, 4.4, 4.3],
  [-6, 5, 5.35, 0.3],
  [-10, 4.7, 4.8, 0.4],
  [-16, 3.95, 3.8, 0.6],
  [-22, 3.13, 2.72, 0.4],
  [-25.8, 2.9, 2.38, 0.4],
  [-29, 0, 0]
])
const palm = loft(
  [
    [2.6, 0, 0],
    [0.5, 2.98, 2.25],
    [-3.4, 3.93, 2.25, 0.25],
    [-7.6, 4.15, 1.65],
    [-9.2, 3.5, 1.2],
    [-10, 0, 0]
  ],
  16
)
const digit = loft(
  [
    [0.6, 0, 0],
    [0, 0.98, 1],
    [-3, 0.89, 0.98, 0.15],
    [-5.9, 0.76, 0.83, 0.72],
    [-7.3, 0.63, 0.76, 1.36],
    [-7.85, 0, 0, 1.6]
  ],
  10
)
const thumb = loft(
  [
    [1, 0, 0],
    [0, 1.75, 1.8],
    [-3, 1.35, 1.63, 0.65],
    [-6.3, 1.15, 1.18, 1.35],
    [-7.25, 0, 0, 1.6]
  ],
  12
)
const thigh = loft(
  [
    [11, 0, 0],
    [7, 6.6, 8, -0.6],
    [2, 8.5, 10.45, -1.3],
    [-5, 9.4, 10.4, -0.2],
    [-14, 8.6, 9.9, 0.9],
    [-21, 7.9, 8.9, 1.1],
    [-30, 6.4, 6.95, 1.2],
    [-37, 5.6, 5.75, 0.8],
    [-42, 5.2, 5.55],
    [-46, 0, 0]
  ],
  28
)
const calf = loft(
  [
    [4.8, 0, 0],
    [2.5, 5, 5.5],
    [0, 5.15, 5.8],
    [-4, 4.8, 5.2, -0.45],
    [-10, 5.5, 6.45, -1.4],
    [-15, 5.8, 6.9, -1.95],
    [-21, 4.95, 5.6, -1.9],
    [-30, 3.4, 4, -1.1],
    [-37, 2.86, 3.8, -1],
    [-41, 3.34, 3.8, -0.4],
    [-44, 3.1, 4.4],
    [-46, 0, 0]
  ],
  24
)
const foot = loft(
  [
    [3, 0, 0],
    [0.5, 3, 4.4],
    [-2, 3.25, 7, 1.2],
    [-4.8, 4.15, 11.5, 5.4],
    [-6.6, 4.75, 13.2, 7.25],
    [-8.9, 4.6, 13.2, 7.2],
    [-9.2, 0, 0, 7.2]
  ],
  24
)

// Composition des repères locaux. Les extrémités suivent les épaules et le bassin.
const origin = (x, y, z) => [x, y, z]
const lengths = [0, -0.65, 0.18, 1.5]
function joint(parent, x, y, z, pitch = 0, roll = 0, yaw = 0) {
  const a = cos(pitch),
    b = sin(pitch),
    c = cos(roll),
    d = sin(roll),
    e = cos(yaw),
    f = sin(yaw)
  const move = (u, v, w) => {
    const h = a * v - b * w,
      k = b * v + a * w,
      i = c * u - d * h
    return parent(x + i * e + k * f, y + d * u + c * h, z + k * e - i * f)
  }
  // Ramener la chaîne à une transformation affine par segment plutôt que par sommet.
  const base = move(0, 0, 0)
  const axis = (p) => p.map((n, i) => n - base[i])
  const X = axis(move(1, 0, 0)),
    Y = axis(move(0, 1, 0)),
    Z = axis(move(0, 0, 1))
  return (u, v, w, out = [], i = 0) => {
    for (let j = 0; j < 3; j++) out[i + j] = base[j] + u * X[j] + v * Y[j] + w * Z[j]
    return out
  }
}

export function poseBody(draw, t, angle, eva) {
  const breath = sin(t * 1.52)
  const camera = joint(origin, 0, 0, 0, 0.033, 0, angle)
  const root = joint(
    camera,
    0,
    eva ? 4 * sin(t * 1.12) : 0,
    0,
    eva ? -0.14 : 0,
    eva ? 0.1 + 0.055 * cos(t) : 0
  )
  const hip = joint(root, 0, 1, 0)
  const spine = joint(hip, 0, -94 + 0.36 * breath, 0, 0.004 * breath, 0, 0.018 * sin(t))
  draw(trunk, spine)
  const head = joint(spine, 0, 165, 0, 0.018 * cos(t), 0, 0.072 * sin(t * 0.71))
  draw(face, joint(head, 0, -166, 0))
  const chest = spine(-4, 135, 14)
  for (const s of [-1, 1]) {
    draw(ear, joint(head, s * 7.55, 0.9, 0.45, 0, 0, -s * 0.13))
    const shoulder = joint(
      spine,
      18.85 * s,
      141.65,
      0,
      0.04,
      s * (eva ? 0.85 + 0.1 * sin(t + s) : 0.57 + 0.014 * breath)
    )
    draw(upper, shoulder)
    const elbow = joint(shoulder, 0, -31, 0, eva ? -0.69 + 0.16 * cos(t + s) : -0.17, s * 0.15)
    draw(lower, elbow)
    const wrist = joint(elbow, 0, -24.8, 0, -0.08, -s * 0.54, -s * 0.51)
    draw(palm, wrist)
    draw(thumb, joint(wrist, -s * 3.4, -3.15, 0.42, -0.14, -s * 0.42))
    for (let i = 0; i < 4; i++) {
      const x = s * (i - 1.5)
      draw(digit, joint(wrist, 2.1 * x, -8.5 + lengths[i], 0, -0.13, 0.061 * x))
    }
    const femur = joint(
      hip,
      s * 8.15,
      0,
      0,
      eva ? -0.54 + 0.19 * sin(t * 0.72 + s) : -0.048,
      s * (eva ? 0.19 : 0.075)
    )
    draw(thigh, femur)
    const knee = joint(femur, 0, -42, 0, eva ? 0.8 + 0.1 * sin(t + s) : 0.096)
    draw(calf, knee)
    draw(foot, joint(knee, 0, -42, 0, eva ? 0.37 : -0.048, -s * 0.075, s * 0.14))
  }
  return chest
}
