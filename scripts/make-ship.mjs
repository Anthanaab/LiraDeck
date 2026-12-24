// Transforme un .glb en coque d’hologramme pour Lira Deck :
//   node scripts/make-ship.mjs modele.glb nom [quarts de tour] [triangles]
// La page du Deck ne charge aucun fichier de données : la coque devient un module.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { MeshoptSimplifier } from 'meshoptimizer'
import { readGlb } from './glb.mjs'

// Repère du Deck : X à droite, Y vers l’arrière, Z vers le haut. En glTF, Y monte et la
// face avant regarde Z positif ; `turns` corrige un modèle posé dans un autre sens.
export async function shipModel({ positions, triangles }, turns = 0, limit = 20000) {
  if (triangles.length > limit * 3) {
    await MeshoptSimplifier.ready
    ;[triangles] = MeshoptSimplifier.simplify(triangles, positions, 3, limit * 3, 0.05, ['Prune'])
  }
  const used = [...new Set(triangles)]
  const place = new Map(used.map((id, i) => [id, i]))
  const points = used.map((id) => {
    let [x, y, z] = positions.subarray(id * 3, id * 3 + 3)
    for (let i = 0; i < turns; i++) [x, z] = [z, -x]
    return [-x, -z, y]
  })
  const range = [0, 1, 2].map((k) => {
    let low = Infinity,
      high = -Infinity
    for (const p of points) {
      low = Math.min(low, p[k])
      high = Math.max(high, p[k])
    }
    return [(low + high) / 2, (high - low) / 2]
  })
  const scale = Math.min(163 / range[0][1], 145 / range[1][1], 90 / range[2][1])
  const step = 200
  const spots = Int16Array.from(points.flatMap((p) => p.map((n, k) => Math.round((n - range[k][0]) * scale * step))))
  const order = Uint16Array.from(triangles, (id) => place.get(id))
  if (points.length > 65535) throw Error('Trop de points')
  return { step, spots, order }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [file, name, turns = '0', limit = '20000'] = process.argv.slice(2)
  if (!file || !/^[a-z-]+$/.test(name ?? '')) throw Error('Usage : node scripts/make-ship.mjs modele.glb nom [quarts de tour] [triangles]')
  const { step, spots, order } = await shipModel(readGlb(readFileSync(file)), Number(turns), Number(limit))
  const text = (data) => Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('base64')
  const folder = new URL('../src/renderer/public/deck/models/', import.meta.url)
  mkdirSync(folder, { recursive: true })
  writeFileSync(
    new URL(name + '.js', folder),
    `// Produit par scripts/make-ship.mjs, ne pas modifier à la main.\nexport default {\n  step: ${step},\n  spots: '${text(spots)}',\n  order: '${text(order)}'\n}\n`
  )
  console.log(name, order.length / 3, 'triangles,', spots.length / 3, 'points')
}
