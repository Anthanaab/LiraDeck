import test from 'node:test'
import assert from 'node:assert/strict'
import protobuf from 'protobufjs'
import { decode } from '../src/main/starcitizen/stream.js'
import { createSession } from '../src/main/starcitizen/session.js'
import { driveKeys } from '../src/renderer/public/deck/drive.js'
import { surfaceShapes } from '../src/renderer/public/deck/models/surface.js'
import { powerNames, warnings } from '../src/renderer/public/deck/systems.js'
import { readyActions, moreActions } from '../src/shared/readyCommands.js'

const block = (fields) => {
  const w = protobuf.Writer.create()
  for (const [id, type, value] of fields) {
    w.uint32((id << 3) | ({ float: 5, string: 2, block: 2 }[type] ?? 0))
    if (type === 'block') w.bytes(block(value))
    else w[type](value)
  }
  return w.finish()
}
let sequence = 0
// `type` : 1 vaisseau, 2 à roues, 3 antigravité. `panel` : instruments, absents s’il est nul.
const frame = (type, panel, name = 'Cyclone') =>
  decode(
    block([
      [1, 'block', [[1, 'uint64', ++sequence]]],
      [
        3,
        'block',
        [
          [
            2,
            'block',
            [
              [1, 'string', name],
              [2, 'string', name],
              [4, 'int32', type],
              ...(panel ? [[8, 'block', [[1, 'block', [[1, 'bool', true]]], [3, 'block', panel]]]] : []),
              [11, 'float', 0.5]
            ]
          ]
        ]
      ]
    ])
  )
function play() {
  let push
  let time = 0
  const session = createSession(
    (_, onFrame) => {
      push = onFrame
      return Object.assign(() => {}, {
        list: async () => [{ name: 'v_lights', group: 'lights_controller', holdable: false }],
        trigger: async () => 1
      })
    },
    () => time
  )
  session.start('essai')
  return {
    session,
    async send(value) {
      time += 100
      push(value)
      await new Promise((ok) => setImmediate(ok))
      return session.deck('desktop')
    }
  }
}

test('Véhicule terrestre · le type du jeu le distingue d’un vaisseau', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 9].map((type) => frame(type, null).vehicle.kind),
    [null, 'spaceship', 'ground', 'gravlev', 'boat', null]
  )
})

test('Véhicule terrestre · sans instrument de vol, la liaison et les commandes restent actives', async () => {
  const { session, send } = play()
  const view = await send(frame(2, null))
  assert.equal(view.status, 'Flux actif')
  assert.deepEqual([view.kind, view.speed, view.hydrogen, view.health], ['ground', null, null, 0.5])
  assert.deepEqual(
    (await send(frame(2, null))).controls.actions.map((action) => action.name),
    ['v_lights']
  )
  // Un vaisseau sans instrument garde l’ancien comportement.
  assert.equal((await send(frame(1, null))).status, 'Sans données')
  session.disconnect()
})

test('Véhicule terrestre · rouler dans une pente n’est pas une approche, un réservoir absent n’est pas vide', async () => {
  const { session, send } = play()
  const slope = [
    [1, 'float', 20],
    [7, 'float', 1],
    [8, 'float', -9]
  ]
  const car = await send(frame(2, slope))
  assert.deepEqual([car.approach, car.hydrogen, car.speed], [null, null, 20])
  // Seule la coque à 50 % compte ici.
  assert.deepEqual(warnings(car), ['Dégâts'])
  const ship = await send(frame(1, slope, 'Mustang'))
  assert.equal(ship.approach.landed, true)
  assert.equal(ship.hydrogen, 0)
  session.disconnect()
})

test('Véhicule terrestre · chaque touche vise une action connue', () => {
  const known = [...readyActions, ...moreActions.map((action) => action.name ?? action)]
  for (const [, , action] of Object.values(driveKeys)) assert(known.includes(action), action)
  assert(Object.hasOwn(powerNames, 'reactors') && Object.hasOwn(powerNames, 'generators'))
})

test('Véhicule terrestre · silhouettes complètes et symétriques', () => {
  for (const build of Object.values(surfaceShapes)) {
    const points = build().flatMap((face) => face.points)
    assert(points.flat().every(Number.isFinite))
    const xs = points.map((p) => p[0])
    assert(Math.abs(Math.max(...xs) + Math.min(...xs)) < 0.01)
  }
})
