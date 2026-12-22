import test from 'node:test'
import assert from 'node:assert/strict'
import { decode } from '../src/main/starcitizen/stream.js'
import { createSession } from '../src/main/starcitizen/session.js'
import { fresh, upgrade, colors, symbols, readings } from '../src/renderer/public/deck/profiles.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { empty } from '../src/renderer/public/deck/depth.js'
import { projectShip } from '../src/renderer/public/deck/airframe3d.js'

test('Voyant HIT de la télémétrie · champ absent, non spécifié, nominal, éteint et alertes', () => {
  const field = (tag, bytes) => [tag, bytes.length, ...bytes]
  for (const [code, hit] of [
    [null, null],
    [0, null],
    [1, false],
    [2, null],
    [3, true],
    [4, true],
    [5, true],
    [6, true],
    [7, null]
  ]) {
    const flags = code === null ? [] : field(58, [64, 5, 72, code, 80, 6])
    const data = decode(Buffer.from([10, 2, 8, 1, ...field(26, field(18, flags))]))
    assert.equal(data.vehicle.hit, hit)
  }
})
const home = [0.9, 0.8, 0.7, 0.6]
function rig() {
  let t = 0,
    sequence = 0,
    send
  const session = createSession(
    (_, cb) => {
      send = cb
      return () => {}
    },
    () => t,
    { setTimeout: () => ({}), clearTimeout: () => {} }
  )
  session.start('', undefined, false)
  function sample(faces = home, hit = false, level = 0.75, model = 'A', dt = 50, step = 1) {
    t += dt
    send({
      header: { sequence: (sequence += step) },
      vehicle: { model, hit, shields: { faces, level }, flight: { instruments: { hydrogen_fuel: 0.3 } } }
    })
  }
  const read = (ms = 0) => {
    t += ms
    return session.snapshot()
  }
  return { sample, read, session }
}
test('Un tir bref reste visible sur les deux écrans. Face probable dans l’ordre du jeu, puis extinction', () => {
  for (const size of [2, 4])
    for (let i = 0; i < size; i++) {
      const { sample, read, session } = rig()
      const faces = home.slice(0, size)
      sample(faces)
      faces[i] -= 0.3
      sample(faces, true, 0.6)
      assert.equal(read().impact, null)
      sample(faces, false, 0.6)
      sample(faces, false, 0.6)
      const first = read().impact
      assert.deepEqual(first, { id: 1, face: i, age: 0 })
      assert.deepEqual(session.deck('test').impact, first)
      assert.equal(read(1300).impact, null)
    }
})
test('Bulle, boucliers épuisés, charge totale seule, plusieurs pertes, redistribution et variations incohérentes restent globales', () => {
  for (const [before, after, level] of [
    [[0.8], [0.4], 0.4],
    [[], [], 0.1],
    [home, [0.5, 0.8, 0.7, 0.6], 0],
    [home, [0.5, 0.7, 0.7, 0.6], 0.55],
    [home, [0.5, 0.8, 0.7, 0.65], 0.66],
    [home, [0.5, 0.8, 0.7, 0.6], 0.75],
    [home, [0.5, null, 0.7, 0.6], 0.55],
    [home, [0.899, 0.8, 0.7, 0.6], 0.74],
    [home, [0.5, 0.8, 0.7, 0.6], null],
    [home, home, 0.75]
  ]) {
    const { sample, read } = rig()
    sample(before)
    sample(after, true, level)
    assert.equal(read(125).impact.face, null)
  }
})
test('Une hausse ou une seconde perte juste après le voyant invalide le côté. Une baisse seule ne suffit pas', () => {
  for (const value of [0.7, 0.9]) {
    const { sample, read } = rig()
    sample()
    sample([0.6, 0.8, 0.7, 0.6], true, 0.68)
    sample([0.6, value, 0.7, 0.6], false, 0.65)
    assert.equal(read(60).impact.face, null)
  }
  const { sample, read } = rig()
  sample()
  sample([0.6, 0.8, 0.7, 0.6], false, 0.67)
  assert.equal(read(100).impact, null)
})
test('Événement unique sur voyant maintenu, pas de rapprochement à travers une coupure', () => {
  for (const [model, dt, seq] of [
    ['B', 50, 1],
    ['A', 500, 1],
    ['A', 50, 2]
  ]) {
    const { sample, read, session } = rig()
    sample()
    for (let i = 0; i < 32; i++) {
      sample([0.5, 0.8, 0.7, 0.6], true, 0.65, model, i ? 50 : dt, i ? 1 : seq)
      if (i === 2) assert.equal(read().impact.face, null)
    }
    assert.equal(read().impact, null)
    assert.equal(read(2100).hit, null)
    session.disconnect()
    assert.equal(read().impact, null)
  }
})
test('Intégrité séparée, aucune alerte fantôme après perte de télémétrie, de voyant ou changement de modèle', () => {
  for (const end of ['new', 'lost', 'missing', 'stale']) {
    const { sample, read, session } = rig()
    sample()
    sample([0.5, 0.8, 0.7, 0.6], true, 0.65)
    assert.equal(read(100).impact.face, 0)
    if (end === 'new') sample(home, false, 0.75, 'B')
    if (end === 'lost') session.disconnect()
    if (end === 'missing') sample(home, null)
    assert.equal(read(end === 'stale' ? 2100 : 0).impact, null)
  }
})
test('Hologramme · conservation des anciens décors et du nouveau MFD, projection finie', () => {
  const l = upgrade(fresh())
  for (const n of [16, 17, 18, 19]) {
    l.details[0].center = { source: n, color: 'blue' }
    assert.equal(portable(l, symbols, colors).details[0].center.source, n)
  }
  assert.equal(readings[19][0], 'Hologramme 3D')
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI, 4 * Math.PI]) {
    const { depth, width, height } = projectShip(angle, Math.PI / 4)
    assert.equal(depth.length, width * height)
    assert.ok(depth.every(Number.isFinite))
    assert.ok(depth.some((z) => z !== empty))
  }
})

test('Deux impacts rapprochés · la seconde alerte ne réutilise pas la face du premier tir', () => {
  const { sample, read } = rig()
  sample()
  sample([0.6, 0.8, 0.7, 0.6], true, 0.68)
  sample([0.6, 0.8, 0.7, 0.6], false, 0.68)
  sample([0.6, 0.8, 0.7, 0.6], true, 0.68)
  assert.deepEqual(read(100).impact, { id: 2, face: null, age: 0 })
})
