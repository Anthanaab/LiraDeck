import pieton from './models/pieton.js'

// Explorateur de l’hologramme. Modèle au squelette Mixamo converti par
// scripts/make-figure.mjs. Unités en mètres, Y vers le haut, regard vers Z positif.
// La marche vient du modèle. Accroupi, arme et EVA sont posés ici sur le squelette :
// les pieds et les mains visent un point, les genoux et les coudes suivent.
const { sin, cos, PI } = Math
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
const spots = new Int16Array(bytes(pieton.spots).buffer)
const order = new Uint16Array(bytes(pieton.order).buffer)
const owners = bytes(pieton.owners)
const shares = bytes(pieton.shares)
const inverse = new Float32Array(bytes(pieton.inverse).buffer)
const turns = new Int16Array(bytes(pieton.turns).buffer)
const { bones, frames, hips, step } = pieton
const id = Object.fromEntries(bones.map(([name], i) => [name, i]))
// Les parents passent avant leurs enfants.
const chain = []
const visit = (i) => {
  if (chain.includes(i)) return
  if (bones[i][1] >= 0) visit(bones[i][1])
  chain.push(i)
}
bones.forEach((_, i) => visit(i))

// Vecteurs et quaternions [x, y, z, w].
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const mix = (a, b, k) => a.map((n, i) => n + (b[i] - n) * k)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v) => {
  const n = Math.hypot(...v) || 1
  return v.map((x) => x / n)
}
const compose = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
]
const invert = (q) => [-q[0], -q[1], -q[2], q[3]]
const spin = (axis, angle) => [...times(unit(axis), sin(angle / 2)), cos(angle / 2)]
function rotate(q, v) {
  const t = times(cross(q, v), 2)
  return plus(plus(v, times(t, q[3])), cross(q, t))
}
function blend(a, b, k) {
  const near = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1
  return unit(a.map((n, i) => n + (b[i] * near - n) * k))
}
function between(from, to) {
  const a = unit(from),
    b = unit(to)
  const w = 1 + dot(a, b)
  return w < 1e-6 ? [1, 0, 0, 0] : unit([...cross(a, b), w])
}
// Amène la direction et le côté d’un os sur une direction et un côté voulus.
function align(ahead, side, wantedAhead, wantedSide) {
  const first = between(ahead, wantedAhead)
  const axis = unit(wantedAhead)
  const flat = (v) => unit(minus(v, times(axis, dot(v, axis))))
  const a = flat(rotate(first, side)),
    b = flat(wantedSide)
  return compose(spin(axis, Math.atan2(dot(cross(a, b), axis), dot(a, b))), first)
}

// Squelette de travail : rotation locale, puis rotation et place dans le modèle.
const rest = bones.map(([, , , rotation]) => rotation)
function skeleton(local, root) {
  const turn = [],
    at = []
  const self = {
    turn,
    at,
    solve() {
      for (const i of chain) {
        const [, parent, offset] = bones[i]
        turn[i] = parent < 0 ? local[i] : compose(turn[parent], local[i])
        at[i] = parent < 0 ? root : plus(at[parent], rotate(turn[parent], offset))
      }
      return self
    },
    move(by) {
      root = plus(root, by)
      return self.solve()
    },
    // Tourne un os, et tout ce qu’il porte, autour d’axes du modèle.
    twist(name, q) {
      const i = id[name],
        parent = bones[i][1]
      local[i] = unit(compose(invert(turn[parent]), compose(q, turn[i])))
      return self.solve()
    },
    face(name, q, k = 1) {
      const i = id[name]
      return self.twist(name, compose(blend(turn[i], q, k), invert(turn[i])))
    },
    // Deux segments jusqu’à un point ; `pole` indique où part le genou ou le coude.
    reach(first, middle, last, target, pole) {
      const [a, b, c] = [first, middle, last].map((name) => at[id[name]])
      const one = Math.hypot(...minus(b, a)),
        two = Math.hypot(...minus(c, b))
      const line = minus(target, a)
      const span = Math.max(Math.abs(one - two) + 0.01, Math.min(one + two - 0.002, Math.hypot(...line)))
      const along = unit(line)
      const side = unit(minus(pole, times(along, dot(pole, along))))
      const near = (span * span + one * one - two * two) / (2 * span)
      const bend = plus(times(along, near), times(side, Math.sqrt(Math.max(0, one * one - near * near))))
      self.twist(first, between(minus(b, a), bend))
      return self.twist(middle, between(minus(at[id[last]], at[id[middle]]), minus(times(along, span), bend)))
    }
  }
  return self.solve()
}
const X = [1, 0, 0],
  Z = [0, 0, 1]

// Debout : le modèle a les bras écartés, ils sont ramenés près du corps.
const stand = [...rest]
const still = skeleton(stand, bones[id.Hips][2])
for (const [side, s] of [
  ['Left', 1],
  ['Right', -1]
]) {
  still.twist(side + 'Arm', spin(Z, -s * 0.24))
  still.twist(side + 'ForeArm', spin(X, -0.12))
}
const restTurn = skeleton([...rest], bones[id.Hips][2]).turn
const fingers = ['Index', 'Middle', 'Ring', 'Pinky']

// Direction des doigts et côté de la paume, mesurés sur la main elle-même.
function handAxes(body, side, s) {
  const point = (name) => body.at[id[side + name]]
  const ahead = unit(minus(point('HandMiddle1'), point('Hand')))
  return { ahead, palm: unit(times(cross(minus(point('HandIndex1'), point('HandPinky1')), ahead), s)) }
}
function curl(body, side, s, amount) {
  const { ahead, palm } = handAxes(body, side, s)
  const axis = cross(ahead, palm)
  for (const finger of fingers)
    for (const part of [1, 2]) body.twist(side + 'Hand' + finger + part, spin(axis, amount))
}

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
// Fusil d’invention en centimètres, le long de Y : crosse en haut, canon vers le bas.
const rifle = [
  loft([[3, 0, 0], [3, 1.5, 4.6, -1], [-5, 1.5, 4, -0.6], [-13, 1.6, 2.3], [-14, 0, 0]], 10, 1),
  loft([[-12, 0, 0], [-12, 2.3, 4.1], [-37, 2.5, 4.3], [-39, 0, 0]], 10, 1),
  loft([[-38, 0, 0], [-38, 2.2, 3], [-59, 1.9, 2.6], [-60, 0, 0]], 10, 1),
  loft([[-59, 0, 0], [-59, 0.95, 0.95], [-73, 0.95, 0.95], [-73, 1.5, 1.5], [-79, 1.5, 1.5], [-79, 0, 0]], 10, 1),
  loft([[-19, 0, 0, 6.2], [-19, 1.5, 1.7, 6.2], [-34, 1.7, 1.9, 6.2], [-34, 0, 0, 6.2]], 10, 1),
  loft([[-30, 0, 0, -9], [-30, 1.4, 6, -9], [-37, 1.4, 6, -9.5], [-37, 0, 0, -9.5]], 10, 1),
  loft([[-16, 0, 0, -7], [-16, 1.4, 5, -7], [-20, 1.4, 5, -7], [-20, 0, 0, -7]], 10, 1)
]

function aim(from, to, front) {
  const y = unit(minus(from, to))
  const x = unit(cross(y, front))
  const z = cross(x, y)
  return (u, v, w) => [0, 1, 2].map((j) => from[j] + (u * x[j] + v * y[j] + w * z[j]) / 100)
}

function bend(t, eva, { walk, crouch, gun, stride }) {
  // Pose de départ : debout, ou l’instant voulu du cycle de marche.
  const frame = (stride - Math.floor(stride)) * frames
  const now = Math.floor(frame) % frames,
    next = (now + 1) % frames,
    part = frame - Math.floor(frame)
  const key = (f, i) => Array.from(turns.subarray((f * bones.length + i) * 4, (f * bones.length + i) * 4 + 4), (n) => n / 32767)
  const local = stand.map((q, i) => (walk ? blend(q, blend(key(now, i), key(next, i), part), walk) : q))
  const body = skeleton(local, mix(bones[id.Hips][2], mix(hips[now], hips[next], part), walk))
  const breath = sin(t * 1.52)

  if (eva) {
    for (const [side, s] of [
      ['Left', 1],
      ['Right', -1]
    ]) {
      body.twist(side + 'Arm', compose(spin(X, -0.3), spin(Z, s * (0.16 + 0.08 * sin(t + s)))))
      body.twist(side + 'ForeArm', compose(spin(Z, -s * 0.2), spin(X, -0.55 + 0.14 * cos(t + s))))
      body.twist(side + 'UpLeg', compose(spin(Z, s * 0.06), spin(X, -0.5 + 0.17 * sin(t * 0.72 + s))))
      body.twist(side + 'Leg', spin(X, 0.8 + 0.1 * sin(t + s)))
      body.twist(side + 'Foot', spin(X, 0.35))
    }
  } else {
    if (crouch) {
      // Le bassin descend, les chevilles restent où elles étaient, écartées à l’arrêt.
      const feet = [
        ['Left', 1],
        ['Right', -1]
      ].map(([side, s]) => {
        const ankle = body.at[id[side + 'Foot']]
        const spread = (1 - walk) * (s > 0 ? 0.17 : -0.17)
        const target = [ankle[0], ankle[1] + (s < 0 ? 0.05 * (1 - walk) : 0), ankle[2] * (1 - 0.25 * walk) + spread]
        return { side, s, target: mix(ankle, target, crouch), turn: body.turn[id[side + 'Foot']] }
      })
      body.move([0, -0.34 * crouch, -0.07 * crouch])
      for (const { side, s, target, turn } of feet) {
        body.reach(side + 'UpLeg', side + 'Leg', side + 'Foot', target, [0.28 * s, 0.1, 1])
        // À l’arrêt, le talon arrière se lève.
        body.face(side + 'Foot', compose(spin(X, s < 0 ? 0.35 * crouch * (1 - walk) : 0), turn))
      }
      for (const name of ['Spine', 'Spine1', 'Spine2']) body.twist(name, spin(X, 0.16 * crouch))
      body.twist('Neck', spin(X, -0.34 * crouch))
    }
    body.twist('Spine1', spin(X, 0.006 * breath))
  }
  body.twist('Head', spin([0, 1, 0], 0.08 * sin(t * 0.71) * (1 - walk)))

  let weapon = null
  // Place dans le repère du torse, donnée comme si le corps était au repos.
  const chest = id.Spine2
  const sway = compose(body.turn[chest], invert(restTurn[chest]))
  const onChest = (p) => plus(body.at[chest], rotate(sway, minus(p, [0, 1.322, 0.014])))
  if (gun > 0.02) {
    // L’arme arrive de derrière l’épaule droite jusqu’aux deux mains.
    const butt = onChest(mix([-0.14, 1.34, -0.26], [-0.15, 1.28, 0.2], gun))
    const muzzle = onChest(mix([0.1, 0.62, -0.26], [0.17, 0.93, 0.68], gun))
    const up = rotate(sway, [0, 1, 0])
    weapon = aim(butt, muzzle, up)
    const barrel = unit(minus(muzzle, butt))
    const top = unit(minus(up, times(barrel, dot(up, barrel))))
    const left = cross(top, barrel)
    for (const [side, s, grip, ahead, palm] of [
      ['Right', -1, weapon(0, -18, -7), unit(plus(barrel, times(top, -0.35))), left],
      ['Left', 1, weapon(0, -47, -3), unit(plus(times(barrel, 0.75), times(left, -0.65))), top]
    ]) {
      const wrist = minus(minus(grip, times(ahead, 0.085)), times(palm, 0.035))
      const start = body.at[id[side + 'Hand']]
      body.reach(side + 'Arm', side + 'ForeArm', side + 'Hand', mix(start, wrist, gun), rotate(sway, [0.55 * s, -1, -0.35]))
      const now = handAxes(body, side, s)
      const wanted = compose(align(now.ahead, now.palm, ahead, palm), body.turn[id[side + 'Hand']])
      body.face(side + 'Hand', wanted, gun)
    }
  }
  curl(body, 'Left', 1, 0.2 + 0.55 * gun)
  curl(body, 'Right', -1, 0.2 + 0.65 * gun)
  return { body, weapon, heart: onChest([0.04, 1.33, 0.17]) }
}

// Chaque point suit jusqu’à quatre os. Résultat en centimètres, centré sur le corps.
const skinned = new Float32Array(spots.length)
const matrices = new Float32Array(bones.length * 12)
function skin({ turn, at }) {
  bones.forEach((_, b) => {
    const axes = [X, [0, 1, 0], Z].map((v) => rotate(turn[b], v))
    const m = inverse.subarray(b * 16, b * 16 + 16)
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 3; r++)
        matrices[b * 12 + c * 3 + r] =
          axes[0][r] * m[c * 4] + axes[1][r] * m[c * 4 + 1] + axes[2][r] * m[c * 4 + 2] + (c === 3 ? at[b][r] : 0)
  })
  for (let i = 0, k = 0; i < spots.length; i += 3, k += 4) {
    const x = spots[i] / step,
      y = spots[i + 1] / step,
      z = spots[i + 2] / step
    let u = 0,
      v = 0,
      w = 0
    for (let j = k; j < k + 4; j++) {
      const share = shares[j]
      if (!share) continue
      const m = owners[j] * 12
      u += share * (matrices[m] * x + matrices[m + 3] * y + matrices[m + 6] * z + matrices[m + 9])
      v += share * (matrices[m + 1] * x + matrices[m + 4] * y + matrices[m + 7] * z + matrices[m + 10])
      w += share * (matrices[m + 2] * x + matrices[m + 5] * y + matrices[m + 8] * z + matrices[m + 11])
    }
    skinned[i] = (u * 100) / 255
    skinned[i + 1] = (v * 100) / 255 - middle
    skinned[i + 2] = (w * 100) / 255
  }
  return skinned
}
const middle = 92

// `draw` reçoit des points en centimètres et la fonction qui les place devant la caméra.
// `pose` : marche, accroupi et arme entre 0 et 1, et position dans le pas.
export function poseBody(draw, t, angle, eva, { walk = 0, crouch = 0, gun = 0, stride = 0 } = {}) {
  if (eva) walk = crouch = gun = 0
  const { body, weapon, heart } = bend(t, eva, { walk, crouch, gun, stride })
  const tilt = compose(spin(X, eva ? -0.107 : 0.033), compose(spin([0, 1, 0], angle), spin(Z, eva ? 0.1 + 0.055 * cos(t) : 0)))
  const [x, y, z] = [X, [0, 1, 0], Z].map((v) => rotate(tilt, v))
  const lift = eva ? 4 * sin(t * 1.12) : 0
  const place = (u, v, w, out = [], i = 0) => {
    for (let j = 0; j < 3; j++) out[i + j] = u * x[j] + v * y[j] + w * z[j]
    out[i + 1] += lift
    return out
  }
  draw({ vertices: skin(body), order }, place)
  if (weapon)
    for (const part of rifle)
      draw(part, (u, v, w, out, i) => {
        const p = weapon(u, v, w)
        return place(p[0] * 100, p[1] * 100 - middle, p[2] * 100, out, i)
      })
  return place(heart[0] * 100, heart[1] * 100 - middle, heart[2] * 100)
}
