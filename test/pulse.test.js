import test from 'node:test'
import assert from 'node:assert/strict'
import { beatPhase, cardiacStrip } from '../src/renderer/public/deck/pulse.js'
import { shadeScan } from '../src/renderer/public/deck/depth.js'
import { projector, projectShip } from '../src/renderer/public/deck/airframe3d.js'

test('Pouls · 60 et 120 BPM donnent un ou deux pics par seconde, même à cadence irrégulière', () => {
  for (const bpm of [60, 120]) {
    const strip = cardiacStrip(bpm)
    let phase = 0
    let beats = 0
    for (const dt of [50, 70, 200, 192, 105, 82, 160, 169]) {
      const next = beatPhase(phase, dt, bpm)
      if (next < phase) beats++
      phase = next
    }
    assert.equal(beats, bpm / 60)
    assert.ok(Math.abs(phase - (28 * bpm) / 60000) < 1e-10)
    // 3,2 secondes sur 320 unités. Le dernier pic rejoint le bord droit au battement.
    const peaks = [...strip.path.matchAll(/ ([\d.]+) 7 /g)].map((m) => Number(m[1]) + strip.offset(0))
    assert.ok(peaks.includes(320))
    assert.equal(peaks.at(-1) - peaks.at(-2), 6000 / bpm)
    assert.equal(strip.offset(0) - strip.offset(beatPhase(0, 200, bpm)), 20)
    assert.doesNotMatch(strip.path, /NaN|Infinity|undefined/)
  }
})
test('Pouls · changement de fréquence sans redémarrage, zéro et absence sans pulsation', () => {
  const phase = beatPhase(0, 250, 60)
  assert.equal(beatPhase(phase, 125, 120), 0.5)
  for (const bpm of [null, undefined, NaN, Infinity, -10, 0]) {
    assert.equal(cardiacStrip(bpm), null)
    assert.equal(beatPhase(phase, 200, bpm), 0)
  }
  for (const bpm of [Number.MAX_VALUE, Number.MIN_VALUE]) assert.equal(cardiacStrip(bpm), null)
})
test('Hologrammes · projecteurs indépendants et éclairage lié au point de vue', () => {
  const a = projector(),
    b = projector()
  assert.notEqual(a.base, b.base)
  assert.match(a.front, /holoSweep/)
  for (let i = 0; i < 4; i++) {
    const pixels = (yaw) => {
      const { width, height, material, depth } = projectShip(yaw, 0.67, i)
      assert.ok(material.includes(255), 'Les réacteurs restent visibles de trois quarts arrière')
      const frame = { width, height, data: new Uint8ClampedArray(width * height * 4) }
      shadeScan(depth, frame, width / 160, 0, material)
      return frame.data
    }
    const a = pixels(0.5),
      b = pixels(-0.5)
    assert.ok(a.some((v, i) => v !== b[i]))
  }
})
