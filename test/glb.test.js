import test from 'node:test'
import assert from 'node:assert/strict'
import { readFigure, readGlb } from '../scripts/glb.mjs'
import { shipModel } from '../scripts/make-ship.mjs'

export function glb(positions, indices, node = {}, extra = {}) {
  const bin = Buffer.concat([Buffer.from(Float32Array.from(positions).buffer), Buffer.from(Uint32Array.from(indices).buffer)])
  const json = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ ...node, children: [1] }, { mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: positions.length / 3, type: 'VEC3' },
      { bufferView: 1, componentType: 5125, count: indices.length, type: 'SCALAR' }
    ],
    bufferViews: [
      { buffer: 0, byteLength: positions.length * 4 },
      { buffer: 0, byteOffset: positions.length * 4, byteLength: indices.length * 4 }
    ],
    buffers: [{ byteLength: bin.length }],
    ...extra
  }
  let text = Buffer.from(JSON.stringify(json))
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)])
  const head = (length, type) => {
    const b = Buffer.alloc(8)
    b.writeUInt32LE(length, 0)
    b.writeUInt32LE(type, 4)
    return b
  }
  const start = Buffer.alloc(12)
  start.writeUInt32LE(0x46546c67, 0)
  start.writeUInt32LE(2, 4)
  start.writeUInt32LE(28 + text.length + bin.length, 8)
  return Buffer.concat([start, head(text.length, 0x4e4f534a), text, head(bin.length, 0x004e4942), bin])
}
// Une flèche plate, pointe vers Z positif, avec une couture de texture en double.
const arrow = [0, 0, 2, 1, 0, -2, -1, 0, -2, 0, 0, 2, -1, 0, -2, 0, 1, -2]

test('GLB · position des nœuds, coutures réunies, nez vers l’avant du Deck', async () => {
  const shape = readGlb(glb(arrow, [0, 1, 2, 3, 4, 5], { translation: [5, 0, 0], scale: [2, 2, 2] }))
  assert.equal(shape.positions.length, 12)
  assert.deepEqual([...shape.triangles], [0, 1, 2, 0, 2, 3])
  assert.deepEqual([...shape.positions.subarray(0, 3)], [5, 0, 4])
  const { spots, step } = await shipModel(shape)
  const [nose, right, left, top] = [0, 3, 6, 9].map((i) => [...spots.subarray(i, i + 3)].map((n) => n / step))
  assert.equal(nose[1], -145)
  assert.ok(right[1] === 145 && right[0] === -left[0] && top[2] > nose[2])
  const turned = await shipModel(shape, 2)
  assert.equal(turned.spots[1] / turned.step, 145)
})
test('GLB · fichier étranger ou compressé refusé avec un message clair', () => {
  assert.throws(() => readGlb(Buffer.from('pas un modèle, juste du texte')), /pas un .glb/)
  const packed = glb(arrow, [0, 1, 2], {}, { extensionsRequired: ['KHR_draco_mesh_compression'] })
  assert.throws(() => readGlb(packed), /compressé/)
})
test('GLB · modèle trop lourd allégé sans perdre son contour', async () => {
  const n = 120,
    points = [],
    order = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) points.push(i / n - 0.5, 0.2 * Math.sin(i / 9) * Math.cos(j / 9), j / n - 0.5)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const a = i * (n + 1) + j
      order.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
    }
  const { order: light, spots, step } = await shipModel(readGlb(glb(points, order)), 0, 5000)
  assert.ok(light.length / 3 <= 5000 && light.length / 3 > 1000)
  assert.ok(Math.max(...spots) / step > 140)
})
test('Chasseur · nez devant, trois tuyères allumées à l’arrière, coque symétrique', async () => {
  const { projectShip } = await import('../src/renderer/public/deck/airframe3d.js')
  const lit = (yaw) => {
    const { material, width } = projectShip(yaw, Math.PI / 9, 0)
    const columns = new Set()
    material.forEach((v, i) => v === 255 && columns.add(i % width))
    return [...columns].sort((a, b) => a - b)
  }
  const rear = lit(0)
  assert.equal(rear.filter((x, i) => i && x - rear[i - 1] > 3).length, 2)
  assert.ok(Math.abs(rear[0] + rear.at(-1) - 420) < 6)
  assert.equal(lit(Math.PI).length, 0)
})
test('Modèle 3D · un fichier sans squelette est refusé comme personnage', () => {
  assert.throws(() => readFigure(glb(arrow, [0, 1, 2])), /Aucun squelette/)
})
