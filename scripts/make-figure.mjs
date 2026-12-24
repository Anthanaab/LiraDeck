// Transforme un personnage .glb au squelette Mixamo en module pour Lira Deck :
//   node scripts/make-figure.mjs personnage.glb pieton Walking
// Seuls la forme, les poids, le squelette et le mouvement de marche sont gardés.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { readFigure } from './glb.mjs'

const [file, name, walkName = 'Walking'] = process.argv.slice(2)
if (!file || !/^[a-z-]+$/.test(name ?? '')) throw Error('Usage : node scripts/make-figure.mjs personnage.glb nom [marche]')
const figure = readFigure(readFileSync(file))
const { positions, triangles, joints, weights, bones } = figure
const step = 10000

// Les points de même place et de mêmes poids sont réunis, coutures de texture comprises.
const known = new Map(),
  spots = [],
  owners = [],
  shares = []
const ids = Array.from({ length: positions.length / 3 }, (_, i) => {
  const p = [...positions.subarray(i * 3, i * 3 + 3)].map((n) => Math.round(n * step))
  const key = p.join()
  if (!known.has(key)) {
    known.set(key, known.size)
    spots.push(...p)
    const share = [...weights.subarray(i * 4, i * 4 + 4)]
    const sum = share.reduce((a, b) => a + b, 0)
    const whole = share.map((n) => Math.round((n / sum) * 255))
    whole[whole.indexOf(Math.max(...whole))] += 255 - whole.reduce((a, b) => a + b, 0)
    shares.push(...whole)
    owners.push(...joints.subarray(i * 4, i * 4 + 4))
  }
  return known.get(key)
})
const order = []
for (let i = 0; i < triangles.length; i += 3) {
  const [a, b, c] = [0, 1, 2].map((k) => ids[triangles[i + k]])
  if (a !== b && b !== c && a !== c) order.push(a, b, c)
}
if (known.size > 65535) throw Error('Trop de points')

// Un cycle de marche en 32 poses : rotation de chaque os et place du bassin.
const frames = 32
const walk = figure.animations.find((a) => a.name === walkName)
if (!walk) throw Error('Marche absente. Mouvements du fichier : ' + figure.animations.map((a) => a.name).join(', '))
const start = Math.min(...walk.tracks.map((t) => t.times[0]))
const end = Math.max(...walk.tracks.map((t) => t.times.at(-1)))
function sample({ times, values, step: held }, time, width) {
  let k = 0
  while (k < times.length - 2 && times[k + 1] <= time) k++
  const next = Math.min(k + 1, times.length - 1)
  const f = held || next === k ? 0 : Math.max(0, Math.min(1, (time - times[k]) / (times[next] - times[k])))
  const a = values.subarray(k * width, (k + 1) * width),
    b = values.subarray(next * width, (next + 1) * width)
  const flip = width === 4 && a.reduce((sum, n, i) => sum + n * b[i], 0) < 0 ? -1 : 1
  const mixed = [...a].map((n, i) => n + (b[i] * flip - n) * f)
  const size = width === 4 ? Math.hypot(...mixed) : 1
  return mixed.map((n) => n / size)
}
const turns = [],
  hips = []
for (let f = 0; f < frames; f++) {
  const time = start + ((end - start) * f) / frames
  for (const { node, rotation } of bones) {
    const track = walk.tracks.find((t) => t.node === node && t.path === 'rotation')
    turns.push(...(track ? sample(track, time, 4) : rotation).map((n) => Math.round(n * 32767)))
  }
  const root = bones.find((b) => b.parent < 0)
  const track = walk.tracks.find((t) => t.node === root.node && t.path === 'translation')
  hips.push((track ? sample(track, time, 3) : root.translation).map((n) => +n.toFixed(4)))
}

const text = (Type, data) => Buffer.from(Type.from(data).buffer).toString('base64')
const folder = new URL('../src/renderer/public/deck/models/', import.meta.url)
mkdirSync(folder, { recursive: true })
const short = (n) => +n.toFixed(5)
writeFileSync(
  new URL(name + '.js', folder),
  `// Produit par scripts/make-figure.mjs, ne pas modifier à la main.
export default {
  step: ${step},
  spots: '${text(Int16Array, spots)}',
  order: '${text(Uint16Array, order)}',
  owners: '${text(Uint8Array, owners)}',
  shares: '${text(Uint8Array, shares)}',
  inverse: '${text(Float32Array, figure.inverse)}',
  bones: ${JSON.stringify(bones.map((b) => [b.name.replace(/^mixamorig:/, ''), b.parent, b.translation.map(short), b.rotation.map(short)]))},
  frames: ${frames},
  turns: '${text(Int16Array, turns)}',
  hips: ${JSON.stringify(hips)}
}
`
)
console.log(name, order.length / 3, 'triangles,', known.size, 'points,', bones.length, 'os')
