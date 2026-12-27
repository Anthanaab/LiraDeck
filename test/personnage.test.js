import test from 'node:test'
import assert from 'node:assert/strict'
import { decode } from '../src/main/starcitizen/stream.js'
import { createSession } from '../src/main/starcitizen/session.js'
import { characterView, demoCharacter, demoPosture } from '../src/main/starcitizen/character.js'
import { flightMotion, silhouettes } from '../src/renderer/public/deck/attitude.js'
import { projectShip } from '../src/renderer/public/deck/airframe3d.js'
import { fresh, upgrade, colors, symbols } from '../src/renderer/public/deck/profiles.js'
import { portable } from '../src/renderer/public/deck/systems.js'

test('Personnage · lecture des numéros du flux, zéro réel et donnée indisponible', () => {
  const block = (n, data) => [n * 8 + 2, data.length, ...data]
  const num = (n, value) => {
    const bytes = Buffer.alloc(4)
    bytes.writeFloatLE(value)
    return [n * 8 + 5, ...bytes]
  }
  const health = block(1, num(2, 100))
  const oxygen = block(2, [...num(1, 0.875), ...num(2, 1)])
  const food = block(3, [...num(1, 2), ...num(2, 0)])
  const body = block(1, [...health, ...oxygen, ...food, ...num(7, 84), ...num(8, 0), ...num(9, 0), 80, 2])
  const air = block(3, num(1, -12))
  const msg = Buffer.from([10, 0, ...block(6, [...body, 18, 2, 8, 2, ...air])])
  assert.deepEqual(characterView(decode(msg).actor), {
    mode: 'EVA',
    health: 0,
    oxygen: 87.5,
    food: null,
    water: null,
    temperature: null,
    pulse: 84,
    gravity: 0,
    pressure: 0,
    intoxication: 2,
    outside: -12,
    radiation: 0,
    breathable: false
  })
  const guest = characterView({ state: { motion: 1 } })
  assert.equal(guest.breathable, null)
  assert.equal(guest.pulse, null)
  for (const motion of [undefined, 0, 3, 7]) assert.equal(characterView({ state: { motion } }), null)
})
test('Personnage · distinguer deux demandes de la même démo sans exposer les constantes', (t) => {
  const session = createSession()
  t.after(() => session.disconnect())
  let previous
  for (const mode of ['À pied', 'À pied', 'EVA', 'EVA', 'À pied']) {
    session.simulate(mode)
    const view = session.deck('desktop')
    assert.equal(view.character.mode, mode)
    assert.equal(view.controls, null)
    assert.ok(Number.isInteger(view.characterDemoId))
    assert.notEqual(view.characterDemoId, previous)
    previous = view.characterDemoId
    assert.equal(session.deck('desktop').characterDemoId, previous)
    for (const outside of [session.snapshot(), session.deck('owner'), session.deck('remote')]) {
      assert.equal(outside.characterDemoId, undefined)
      assert.equal(outside.character, undefined)
    }
  }
  session.simulate('En vol')
  assert.equal(session.deck('desktop').characterDemoId, undefined)
})
test('Postures · la démonstration les montre toutes, seulement à pied et sur le poste local', (t) => {
  const seen = Array.from({ length: 8 }, (_, i) => demoPosture(i * 3000))
  assert.deepEqual(demoPosture(8 * 3000), seen[0])
  for (const key of ['walking', 'running', 'crouched', 'armed']) assert.ok(seen.some((p) => p[key]))
  assert.equal(new Set(seen.map((p) => JSON.stringify(p))).size, 8)
  const session = createSession()
  t.after(() => session.disconnect())
  session.simulate('À pied')
  assert.deepEqual(session.deck('desktop').character.posture, seen[0])
  session.simulate('EVA')
  assert.equal(session.deck('desktop').character.posture, undefined)
})
test('Siège, marche, EVA et gel · garder les constantes sur le poste local, verrouiller le vol', async () => {
  let push,
    now = 0,
    sent = 0,
    lists = 0
  const stop = Object.assign(() => {}, {
    list: async () => {
      lists++
      return [{ name: 'v_lights' }]
    },
    trigger: async () => {
      sent++
      return 1
    }
  })
  const s = createSession(
    (_, data) => {
      push = data
      return stop
    },
    () => now
  )
  s.start()
  const send = (sequence, actor, vehicle) => push({ header: { sequence }, actor, vehicle })
  const ship = { model: 'Test', flight: { instruments: { hydrogen_fuel: 0 } } }
  const walk = demoCharacter('À pied'),
    eva = demoCharacter('EVA')
  const seated = { ...walk, state: { motion: 3 } }
  send(1, seated, ship)
  await new Promise((resolve) => setImmediate(resolve))
  const flight = s.deck('desktop')
  assert.equal(flight.hydrogen, 0)
  assert.ok(flight.controls.ticket)
  assert.equal(flight.character, undefined)
  send(2, walk, ship)
  assert.equal(s.deck('desktop').character.pulse, 76)
  assert.equal(s.deck('desktop').characterDemoId, undefined)
  assert.equal(s.snapshot().hydrogen, null)
  assert.equal(s.snapshot().status, 'À pied')
  assert.equal(s.snapshot().character, undefined)
  assert.equal(s.deck('owner').character, undefined)
  assert.equal(s.deck('desktop').controls, null)
  assert.equal(s.remote(), null)
  await s.trigger('desktop', { ticket: flight.controls.ticket, kind: 'api', value: 'v_lights' })
  send(3, eva)
  send(2, walk)
  assert.equal(s.deck('desktop').character.mode, 'EVA')
  now = 2000
  assert.equal(s.deck('desktop').character, undefined)
  assert.equal(s.snapshot().status, 'Données périmées')
  send(4, walk)
  send(5, undefined)
  assert.equal(s.deck('desktop').character, undefined)
  // Une liste à bord, une en descendant, une au retour du flux.
  assert.equal(lists, 3)
  send(6, seated, ship)
  assert.equal(s.snapshot().status, 'Flux actif')
  send(7, walk)
  s.disconnect()
  assert.equal(s.deck('desktop').character, undefined)
  assert.equal(sent, 0)
})
test('Hologramme · franchir le nord, poser et interrompre le signal', () => {
  const move = flightMotion()
  const sample = (heading, time, extra) =>
    move({ speed: 120, verticalSpeed: 6, heading, model: 'A', ...extra }, time)
  assert.equal(sample(359, 0).bank, 0)
  assert.equal(sample(1, 200).bank, 16)
  assert.equal(sample(359, 400).bank, -16)
  assert.equal(sample(180, 500).bank, 0)
  assert.equal(sample(181, 600, { model: 'B' }).bank, 0)
  assert.equal(sample(182, 700, { approach: { landed: true } }), null)
  assert.equal(sample(180, 800, { frameAge: 2000 }), null)
  assert.equal(sample(181, 900, { speed: 0 }), null)
  assert.equal(sample(null, 1000, { verticalSpeed: null }), null)
  assert.ok(sample(22, 1200, { verticalSpeed: -12 }).pitch < 0)
  assert.equal(move(null, 1400), null)
})
test('Hologrammes · quatre formes distinctes et préférence par MFD conservée', () => {
  const shapes = []
  for (const [i] of silhouettes.entries()) {
    const l = upgrade(fresh())
    l.details[0].center = { source: 19, silhouette: i, fixed: true, color: 'blue' }
    const saved = portable(l, symbols, colors).details[0].center
    assert.equal(saved.silhouette ?? 0, i)
    assert.equal(saved.fixed, true)
    const { depth } = projectShip(1, 0.5, i, 0.3, -0.1)
    assert.ok(depth.every(Number.isFinite))
    for (const other of [...shapes, projectShip(1, 0.5, i).depth]) {
      assert.ok(depth.some((z, k) => z !== other[k]))
    }
    shapes.push(depth)
  }
  assert.equal(shapes.length, 4)
})
