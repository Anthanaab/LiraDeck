import test from 'node:test'
import assert from 'node:assert/strict'
import { triangle, shadeScan, empty } from '../src/renderer/public/deck/depth.js'
import { poseBody } from '../src/renderer/public/deck/body.js'
import { projectShip, shipSurface } from '../src/renderer/public/deck/airframe3d.js'

test('Profondeur · entre deux surfaces, le point avant reste visible dans les deux ordres', () => {
  const front = [1, 1, 6, 6, 1, 6, 1, 6, 6]
  const back = [-2, -2, 2, 10, -2, 2, -2, 10, 2]
  const paint = (first, last) => {
    const z = new Float32Array(64).fill(-Infinity)
    triangle(z, 8, 8, first, 0, 3, 6)
    triangle(z, 8, 8, last, 6, 3, 0)
    return z
  }
  const pixels = paint(front, back)
  assert.deepEqual(pixels, paint(back, front))
  assert.equal(pixels[18], 6)
  assert.equal(pixels[0], 2)
  assert.equal(pixels[63], -Infinity)
  const before = pixels.slice()
  triangle(pixels, 8, 8, front, 0, 0, 3)
  assert.deepEqual(before, pixels)
})
test('Silhouette · le corps entier reste cadré à pied et en EVA pendant la rotation', () => {
  for (const eva of [false, true]) {
    let maxX = 0,
      maxY = 0
    const measure = ({ vertices, sides }, pose) => {
      assert.equal(vertices.length % (sides * 3), 0)
      for (let i = 0; i < vertices.length; i += 3) {
        const [x, y, z] = pose(vertices[i], vertices[i + 1], vertices[i + 2])
        const k = 720 / (720 - z)
        maxX = Math.max(maxX, Math.abs(x * k))
        maxY = Math.max(maxY, Math.abs(y * k))
      }
    }
    for (let i = 0; i < 20; i++) poseBody(measure, i * 0.77, (i * Math.PI) / 10, eva)
    assert.ok(maxX > 52 && maxX < (eva ? 84 : 72.5))
    assert.ok(maxY > 88 && maxY < (eva ? 106 : 97))
  }
})
test('Coques · relief cadré de profil, de dessus et en virage', () => {
  for (let i = 0; i < 4; i++) {
    for (const angle of [
      [0, Math.PI / 2],
      [-1, 0.47],
      [Math.PI / 2, 0.18],
      [Math.PI, 1]
    ]) {
      const { width, height, depth, material } = projectShip(...angle, i, 0.2, -0.12)
      assert.ok(depth.every(Number.isFinite))
      assert.ok(material.every((v, p) => (v === 0) === (depth[p] === empty)))
      const visible = depth.filter((z) => z !== empty)
      assert.ok(visible.length > 1000)
      assert.ok(visible.some((z) => z > 0) && visible.some((z) => z < 0))
      assert.ok(
        depth.every(
          (z, p) =>
            z === empty || (p % width > 0 && p % width < width - 1 && p >= width && p < width * (height - 1))
        )
      )
    }
  }
})

test('Balayage · même lumière sur un relief identique, bandes courbées et teinte du constructeur', () => {
  const width = 30,
    height = 30
  const depth = new Float32Array(width * height)
  const frame = { width, height, data: new Uint8ClampedArray(width * height * 4) }
  const plate = new Uint8Array(depth.length).fill(32)
  shadeScan(depth, frame, 3, 0)
  const blue = frame.data.slice()
  shadeScan(depth, frame, 3, 0, plate)
  assert.deepEqual(frame.data, blue)
  // Les bandes sont horizontales sur un plan et décalées sur un second plan.
  const k = 4 * (10 * width + 6),
    other = k + 4 * 15
  assert.equal(blue[k + 1], blue[other + 1])
  assert.notEqual(blue[k + 1], blue[k + 1 + width * 4])
  for (let i = 0; i < depth.length; i++) if (i % width > 15) depth[i] = 15
  shadeScan(depth, frame, 3, 0, plate)
  assert.notEqual(frame.data[k + 1], frame.data[other + 1])
  assert.ok(frame.data[k + 2] > frame.data[k])
  shadeScan(depth, frame, 3, 0, plate, [1, 0.45, 0])
  assert.ok(frame.data[k] > frame.data[k + 2])
  assert.equal(frame.data[k + 3], blue[k + 3])
})
test('Rotation · aucune trace de la coque précédente après la réutilisation de la surface', () => {
  const shared = shipSurface(315)
  projectShip(-1, 0.5, 2, 0, 0, shared)
  projectShip(0.6, 1, 1, 0, 0, shared)
  const fresh = projectShip(0.6, 1, 1, 0, 0, shipSurface(315))
  assert.deepEqual(shared, fresh)
})
