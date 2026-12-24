// Lecture d’un fichier .glb pour les coques de l’hologramme : forme seule, sans texture.
const kinds = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }

function open(file) {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  if (file.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) throw Error('Ce fichier n’est pas un .glb')
  let json, bin
  for (let at = 12; at + 8 <= file.byteLength; ) {
    const length = view.getUint32(at, true),
      type = view.getUint32(at + 4, true)
    const chunk = file.subarray(at + 8, at + 8 + length)
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(chunk))
    else if (type === 0x004e4942) bin = new Uint8Array(chunk)
    at += 8 + length
  }
  if (!json || !bin) throw Error('Fichier .glb incomplet')
  const packed = (json.extensionsRequired ?? []).filter((name) => /draco|meshopt|quantization/i.test(name))
  if (packed.length) throw Error('Fichier .glb compressé (' + packed.join(', ') + ') : exporter sans compression')

  function accessor(index) {
    const { bufferView, byteOffset = 0, componentType, count, type, sparse } = json.accessors[index]
    const Part = kinds[componentType],
      width = sizes[type]
    if (!Part || !width || sparse || bufferView === undefined) throw Error('Données de forme non prises en charge')
    const source = json.bufferViews[bufferView]
    const stride = source.byteStride ?? width * Part.BYTES_PER_ELEMENT
    const values = new Part(count * width)
    for (let i = 0; i < count; i++) {
      const from = (source.byteOffset ?? 0) + byteOffset + i * stride
      const bytes = bin.slice(from, from + width * Part.BYTES_PER_ELEMENT)
      values.set(new Part(bytes.buffer), i * width)
    }
    return values
  }
  return { json, accessor }
}

export function readGlb(file) {
  const { json, accessor } = open(file)
  const positions = [],
    triangles = [],
    parts = []
  const known = new Map()
  function add(mesh, matrix) {
    for (const { attributes, indices, mode = 4 } of json.meshes[mesh].primitives) {
      if (mode !== 4) continue
      const points = accessor(attributes.POSITION)
      const order = indices === undefined ? Array.from({ length: points.length / 3 }, (_, i) => i) : accessor(indices)
      // Les points de même place sont réunis : les coutures de texture ne comptent pas.
      const ids = Array.from({ length: points.length / 3 }, (_, i) => {
        const p = apply(matrix, points.subarray(i * 3, i * 3 + 3))
        const key = p.map((n) => Math.fround(n)).join()
        if (!known.has(key)) {
          known.set(key, positions.length / 3)
          positions.push(...p)
        }
        return known.get(key)
      })
      for (let i = 0; i + 2 < order.length; i += 3) {
        const [a, b, c] = [ids[order[i]], ids[order[i + 1]], ids[order[i + 2]]]
        if (a !== b && b !== c && a !== c) triangles.push(a, b, c)
      }
    }
  }
  function visit(index, parent) {
    const node = json.nodes[index]
    const matrix = multiply(parent, node.matrix ?? compose(node))
    if (node.mesh !== undefined) {
      const before = triangles.length
      add(node.mesh, matrix)
      parts.push({ name: node.name ?? '', count: (triangles.length - before) / 3 })
    }
    for (const child of node.children ?? []) visit(child, matrix)
  }
  for (const root of json.scenes[json.scene ?? 0].nodes) visit(root, compose({}))
  if (!triangles.length) throw Error('Aucune forme dans ce fichier')
  return { positions: Float32Array.from(positions), triangles: Uint32Array.from(triangles), parts }
}

// Personnage articulé : points au repos, poids par os, squelette et mouvements.
export function readFigure(file) {
  const { json, accessor } = open(file)
  const at = json.nodes.findIndex((node) => node.mesh !== undefined && node.skin !== undefined)
  if (at < 0) throw Error('Aucun squelette dans ce fichier')
  const { mesh, skin } = json.nodes[at]
  const { joints, inverseBindMatrices } = json.skins[skin]
  const [{ attributes, indices }] = json.meshes[mesh].primitives
  const parent = new Map(json.nodes.flatMap((node, i) => (node.children ?? []).map((child) => [child, i])))
  const animations = (json.animations ?? []).map(({ name, channels, samplers }) => ({
    name,
    tracks: channels.map(({ sampler, target }) => ({
      node: target.node,
      path: target.path,
      step: samplers[sampler].interpolation === 'STEP',
      times: accessor(samplers[sampler].input),
      values: accessor(samplers[sampler].output)
    }))
  }))
  return {
    positions: accessor(attributes.POSITION),
    triangles: Uint32Array.from(accessor(indices)),
    joints: accessor(attributes.JOINTS_0),
    weights: accessor(attributes.WEIGHTS_0),
    inverse: accessor(inverseBindMatrices),
    bones: joints.map((node) => {
      const { name, rotation = [0, 0, 0, 1], translation = [0, 0, 0] } = json.nodes[node]
      return { node, name, rotation, translation, parent: joints.indexOf(parent.get(node)) }
    }),
    animations
  }
}

// Matrices glTF, rangées par colonnes.
function compose({ translation: [x, y, z] = [0, 0, 0], rotation: [i, j, k, w] = [0, 0, 0, 1], scale: [a, b, c] = [1, 1, 1] }) {
  return [
    a * (1 - 2 * (j * j + k * k)), a * 2 * (i * j + k * w), a * 2 * (i * k - j * w), 0,
    b * 2 * (i * j - k * w), b * (1 - 2 * (i * i + k * k)), b * 2 * (j * k + i * w), 0,
    c * 2 * (i * k + j * w), c * 2 * (j * k - i * w), c * (1 - 2 * (i * i + j * j)), 0,
    x, y, z, 1
  ]
}
const multiply = (a, b) =>
  Array.from({ length: 16 }, (_, n) => [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + (n % 4)] * b[(n >> 2) * 4 + k], 0))
const apply = (m, [x, y, z]) => [0, 1, 2].map((n) => m[n] * x + m[n + 4] * y + m[n + 8] * z + m[n + 12])
