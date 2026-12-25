import pieton from '../src/renderer/public/deck/models/pieton.js'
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
    const measure = ({ vertices, order }, pose) => {
      assert.ok(order.every((id) => id * 3 < vertices.length))
      for (let i = 0; i < vertices.length; i += 3) {
        const [x, y, z] = pose(vertices[i], vertices[i + 1], vertices[i + 2])
        const k = 720 / (720 - z)
        maxX = Math.max(maxX, Math.abs(x * k))
        maxY = Math.max(maxY, Math.abs(y * k))
      }
    }
    for (let i = 0; i < 20; i++) poseBody(measure, i * 0.77, (i * Math.PI) / 10, eva)
    assert.ok(maxX > (eva ? 52 : 38) && maxX < (eva ? 84 : 78))
    assert.ok(maxY > 88 && maxY < (eva ? 106 : 100))
  }
})
test('Silhouette · marche, accroupi et arme restent cadrés, pieds au sol, sans modifier la pose debout', () => {
  const floor = (pose, angle = 0) => {
    let maxX = 0,
      low = 0,
      high = -Infinity,
      parts = 0
    poseBody(
      ({ vertices }, place) => {
        parts++
        for (let i = 0; i < vertices.length; i += 3) {
          const [x, y, z] = place(vertices[i], vertices[i + 1], vertices[i + 2])
          assert.ok([x, y, z].every(Number.isFinite))
          maxX = Math.max(maxX, Math.abs((x * 720) / (720 - z)))
          low = Math.min(low, y)
          high = Math.max(high, y)
        }
      },
      1,
      angle,
      false,
      pose
    )
    return { maxX, low, high, parts }
  }
  const standing = floor({})
  for (const crouch of [0, 0.5, 1])
    for (const gun of [0, 0.5, 1])
      for (const walk of [0, 1])
        for (let stride = 0; stride < 1; stride += 0.1) {
          const seen = floor({ walk, crouch, gun, stride }, 0.32 + 0.26 * walk)
          assert.ok(seen.maxX < 78, 'cadre ' + seen.maxX)
          assert.ok(Math.abs(seen.low - standing.low) < 4.5, 'sol ' + (seen.low - standing.low))
          assert.equal(seen.parts > standing.parts, gun > 0)
        }
  assert.ok(floor({ crouch: 1 }).high < standing.high - 30)
  // En course, un pied touche le sol à chaque foulée et les deux le quittent entre deux appuis.
  for (const gun of [0, 1]) {
    const lows = Array.from({ length: 20 }, (_, i) => {
      const seen = floor({ walk: 1, run: 1, gun, stride: i / 20 }, 0.58)
      assert.ok(seen.maxX < 78, 'cadre ' + seen.maxX)
      return seen.low - standing.low
    })
    assert.ok(Math.min(...lows) > -4.5 && Math.min(...lows) < 4.5, 'sol ' + Math.min(...lows))
    assert.ok(Math.max(...lows) > 5, 'envol ' + Math.max(...lows))
  }
})
test('Vaisseau · vue de poursuite, réacteurs devant et coque symétrique', () => {
  for (let i = 0; i < 4; i++) {
    const { width, depth, material } = projectShip(0, Math.PI / 9, i)
    const mean = (keep) => {
      const seen = depth.filter((z, p) => z !== empty && keep(material[p]))
      return seen.reduce((a, b) => a + b, 0) / seen.length
    }
    assert.ok(material.filter((v) => v === 255).length > 40)
    assert.ok(mean((v) => v === 255) > mean((v) => v !== 255) + 10)
    // De face, aucune lueur : les entrées d’air restent éteintes.
    assert.ok(projectShip(Math.PI, Math.PI / 9, i).material.every((v) => v !== 255))
    let left = 0,
      right = 0
    depth.forEach((z, p) => z !== empty && (p % width < width / 2 ? left++ : right++))
    assert.ok(Math.abs(left - right) / (left + right) < 0.02)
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
test('Silhouette · les données du modèle sont complètes et chaque point suit ses os à parts entières', () => {
  const bytes = (text) => Buffer.from(text, 'base64')
  const points = bytes(pieton.spots).length / 6
  const owners = bytes(pieton.owners),
    shares = bytes(pieton.shares)
  assert.equal(owners.length, points * 4)
  assert.ok(owners.every((bone) => bone < pieton.bones.length))
  for (let i = 0; i < shares.length; i += 4) assert.equal(shares[i] + shares[i + 1] + shares[i + 2] + shares[i + 3], 255)
  assert.equal(bytes(pieton.inverse).length, pieton.bones.length * 64)
  for (const clip of [pieton.walk, pieton.run]) {
    assert.equal(bytes(clip.turns).length, pieton.bones.length * pieton.frames * 8)
    assert.equal(clip.hips.length, pieton.frames)
    assert.ok(clip.seconds > 0)
  }
})
