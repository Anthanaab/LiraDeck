// Transforme un personnage .glb au squelette Mixamo en module pour Lira Deck :
//   node scripts/make-figure.mjs personnage.glb pieton Walking Running
// Seuls la forme, les poids, le squelette, la marche et la course sont gardés.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { readFigure } from './glb.mjs'

const [file, name, walkName = 'Walking', runName = 'Running'] = process.argv.slice(2)
if (!file || !/^[a-z-]+$/.test(name ?? '')) throw Error('Usage : node scripts/make-figure.mjs personnage.glb nom [marche] [course]')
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

// Un cycle en 32 poses : rotation de chaque os et place du bassin.
const frames = 32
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
function cycle(clip) {
  const motion = figure.animations.find((a) => a.name === clip)
  if (!motion)
    throw Error(clip + ' absent. Mouvements du fichier : ' + figure.animations.map((a) => a.name).join(', '))
  const start = Math.min(...motion.tracks.map((t) => t.times[0]))
  const end = Math.max(...motion.tracks.map((t) => t.times.at(-1)))
  const root = bones.find((b) => b.parent < 0)
  const track = (node, path) => motion.tracks.find((t) => t.node === node && t.path === path)
  const poses = Array.from({ length: frames }, (_, f) => {
    const time = start + ((end - start) * f) / frames
    const place = track(root.node, 'translation')
    return {
      turns: bones.map(({ node, rotation }) => {
        const found = track(node, 'rotation')
        return found ? sample(found, time, 4) : rotation
      }),
      hips: (place ? sample(place, time, 3) : root.translation).map((n) => +n.toFixed(4))
    }
  })
  return { poses, seconds: +(end - start).toFixed(3) }
}
const walk = cycle(walkName),
  run = cycle(runName)
// La course commence au même appui que la marche : passer de l’une à l’autre ne croise pas les jambes.
const legs = bones.flatMap((b, i) => (/UpLeg$/.test(b.name) ? [i] : []))
const alike = (shift) =>
  walk.poses.reduce((sum, { turns }, f) => {
    const other = run.poses[(f + shift) % frames].turns
    return sum + legs.reduce((part, i) => part + Math.abs(turns[i].reduce((dot, n, k) => dot + n * other[i][k], 0)), 0)
  }, 0)
const shift = run.poses.reduce((best, _, i) => (alike(i) > alike(best) ? i : best), 0)
run.poses = run.poses.map((_, f) => run.poses[(f + shift) % frames])
const motion = ({ poses, seconds }) =>
  `{
    seconds: ${seconds},
    turns: '${text(Int16Array, poses.flatMap((p) => p.turns.flat().map((n) => Math.round(n * 32767))))}',
    hips: ${JSON.stringify(poses.map((p) => p.hips))}
  }`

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
  walk: ${motion(walk)},
  run: ${motion(run)}
}
`
)
console.log(name, order.length / 3, 'triangles,', known.size, 'points,', bones.length, 'os, marche', walk.seconds, 's, course', run.seconds, 's, décalage', shift)
