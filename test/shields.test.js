import test from 'node:test'
import assert from 'node:assert/strict'
import { sectors, redistribute } from '../src/renderer/public/deck/shields.js'
import { createSession } from '../src/main/starcitizen/session.js'

test('Le HUD suit les faces du vaisseau et ne crée pas de quadrants fictifs', () => {
  assert.deepEqual(sectors(0), [])
  assert.deepEqual(sectors(3), [])
  assert.deepEqual(
    sectors(1).map((s) => s.name),
    ['Bulle']
  )
  assert.deepEqual(
    sectors(2).map((s) => s.name),
    ['Avant', 'Arrière']
  )
  assert.deepEqual(
    sectors(4).map((s) => s.angle),
    [0, 180, -90, 90]
  )
})
test('Simulation : renforcement sans création de charge, centre équilibré', () => {
  for (const faces of [
    [0.25, 0.75],
    [0, 0.25, 0.5, 0.75]
  ]) {
    const sum = (a) => a.reduce((x, y) => x + y, 0)
    for (const i of faces.keys()) {
      const next = redistribute(faces, i)
      assert.ok(next[i] > faces[i])
      assert.ok(next.every((v) => v >= 0 && v <= 1))
      assert.ok(Math.abs(sum(next) - sum(faces)) < 1e-10)
    }
    assert.deepEqual(
      redistribute(faces, 4),
      faces.map(() => sum(faces) / faces.length)
    )
  }
  assert.deepEqual(redistribute([1, 0], 0), [1, 0])
  assert.deepEqual(redistribute([0, 0], 4), [0, 0])
})
test('Un changement de vaisseau, une face absente ou un flux périmé bloquent la commande', async () => {
  let time = 0,
    push,
    sequence = 0
  const sent = []
  const session = createSession(
    (_, cb) => {
      push = cb
      return Object.assign(() => {}, {
        list: async () => [{ name: 'avant' }, { name: 'centre' }],
        trigger: async (name) => {
          sent.push(name)
          return 1
        }
      })
    },
    () => time
  )
  session.start()
  const update = (faces) => {
    time += 350
    push({ header: { sequence: ++sequence }, vehicle: { flight: { instruments: {} }, shields: { faces } } })
  }
  const command = (shieldZone, faceCount = session.snapshot().faceCount) => ({
    kind: 'api',
    value: shieldZone === 4 ? 'centre' : 'avant',
    shieldZone,
    faceCount,
    ticket: session.deck('desktop').controls.ticket
  })
  const send = (cmd) => session.trigger('desktop', cmd)
  update([0, 1, 0.5, 0.5])
  assert.equal(await session.enable({ keys: '', api: true }), '')
  const front = command(0)
  assert.equal(await send(front), 'Action acceptée')
  assert.match(await send(front), /expirée/)
  const old = command(4)
  update([0, 1])
  assert.match(await send(old), /indisponible/)
  assert.match(await send(command(2)), /indisponible/)
  assert.equal(await send(command(4)), 'Action acceptée')
  update([0.5])
  assert.match(await send(command(0)), /indisponible/)
  assert.match(await send(command(4)), /indisponible/)
  update([null, 1])
  assert.match(await send(command(0)), /indisponible/)
  assert.match(await send(command(4)), /indisponible/)
  update([0.5, 0.5])
  const stale = command(4)
  time += 2200
  assert.match(await send(stale), /verrouillée/)
  assert.deepEqual(sent, ['avant', 'centre'])
  session.disconnect()
})
