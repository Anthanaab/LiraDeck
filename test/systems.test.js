import test from 'node:test'
import assert from 'node:assert/strict'
import protobuf from 'protobufjs'
import { decode } from '../src/main/starcitizen/stream.js'
import { createSession } from '../src/main/starcitizen/session.js'
import { warnings, portable } from '../src/renderer/public/deck/systems.js'
import { pack, changeButtons, validBox, transform } from '../src/renderer/public/deck/layout.js'

test('Trame RSI imbriquée : instruments, circuits, train, phares et données absentes', () => {
  const bytes = protobuf.Writer.create()
    .uint32(10)
    .fork()
    .uint32(8)
    .uint64(1)
    .ldelim()
    .uint32(26)
    .fork()
    .uint32(18)
    .fork()
    .uint32(10)
    .string('Alpha')
    .uint32(18)
    .string('model_a')
    .uint32(26)
    .string('Drake Interplanetary')
    .uint32(40)
    .bool(true)
    .uint32(66)
    .fork()
    .uint32(10)
    .fork()
    .uint32(16)
    .int32(3)
    .uint32(24)
    .int32(2)
    .ldelim()
    .uint32(26)
    .fork()
    .uint32(13)
    .float(312)
    .uint32(21)
    .float(0.125)
    .uint32(69)
    .float(-8.5)
    .ldelim()
    .ldelim()
    .uint32(74)
    .fork()
    .uint32(16)
    .bool(true)
    .uint32(72)
    .bool(true)
    .ldelim()
    .ldelim()
    .ldelim()
    .finish()
  const { vehicle: v } = decode(bytes)
  assert.equal(v.model, 'model_a')
  assert.equal(v.manufacturer, 'Drake Interplanetary')
  assert.equal(v.flight.instruments.speed, 312)
  assert.equal(v.flight.instruments.verticalSpeed, -8.5)
  assert.equal(v.indicators.lights, true)
  assert.equal(v.indicators.gear, true)
  assert.equal(v.indicators.vtol, null)
  assert.equal(v.indicators.engines, true)
  assert.equal(v.indicators.reactors, false)
  assert.equal(v.indicators.emitters, true)
  assert.equal(decode(Buffer.from('0a001a06120442021a00', 'hex')).vehicle.indicators.engines, undefined)
})
test('Changement de modèle et perte de flux verrouillent les commandes et effacent les voyants', async () => {
  let time = 0,
    push
  const s = createSession(
    (_, cb) => {
      push = cb
      return Object.assign(() => {}, { list: async () => [{ name: 'v_deploy_landing_system' }] })
    },
    () => time
  )
  s.start()
  const frame = (sequence, model) =>
    push({
      header: { sequence },
      vehicle: { model, flight: { instruments: {} }, indicators: { weapons: true } }
    })
  frame(1, 'A')
  await s.enable({ api: true })
  assert.ok(s.deck('owner').controls)
  assert.match(await s.trigger('desktop', { circuit: 'engines' }), /verrouillée/)
  frame(2, 'B')
  assert.equal(s.deck('owner').controls, null)
  assert.equal(s.snapshot().indicators.weapons, true)
  time = 2000
  assert.deepEqual(s.snapshot().indicators, {})
  assert.equal(s.snapshot().model, null)
})
test('Alertes : zéro, seuils et mesures manquantes', () => {
  assert.deepEqual(warnings({ health: null, hydrogen: null, shield: null, faces: [null] }), [])
  assert.deepEqual(warnings({ faces: [0.25, 1], hydrogen: 0, quantum: 0.15, health: 0.75 }), [
    'Boucliers',
    'Hydrogène',
    'Quantique',
    'Dégâts'
  ])
  assert.deepEqual(warnings({ shield: 0.26, hydrogen: 0.16, health: 0.76 }), [])
})
test('Grille, placement de 0 à 48 boutons et conservation des HUD masqués', () => {
  for (let n = 0; n <= 48; n++) {
    const boxes = pack(n)
    assert.equal(boxes.length, n + 3)
    assert.ok(boxes.every(validBox))
  }
  const layout = { pages: [[]], details: [{ boxes: pack(0), hidden: [2] }] }
  changeButtons(layout, 0, 0, { label: 'A' })
  assert.deepEqual(layout.details[0].hidden, [3])
  changeButtons(layout, 0, 0)
  assert.deepEqual(layout.details[0].hidden, [2])
  assert.deepEqual(transform({ x: 1, y: 1, w: 20, h: 20 }, 4.4, 6.6, false, true), {
    x: 6,
    y: 8,
    w: 20,
    h: 20
  })
})
test('Fichier partagé : aucune affectation active ou clé, rejet des données invalides', () => {
  const h = { source: 4, color: 'blue', bindings: { reactors: { chord: 'K' } } }
  const layout = {
    pages: [[{ label: 'A', symbol: 'bolt', color: 'blue', gameAction: 'test', chord: 'N', manualKey: 'G' }]],
    details: [{ name: 'Page', hud: [h, h], boxes: pack(1), shieldBindings: { 0: { gameAction: 'shield' } } }]
  }
  const clean = () => portable(layout, { bolt: 'Énergie' }, ['blue'])
  assert.doesNotMatch(JSON.stringify(clean()), /bindings|gameAction|manualKey|chord|shieldBindings/)
  layout.pages[0][0].idleColor = '#789abc'
  layout.pages[0][0].activeColor = '#ff8800'
  layout.details[0].hud[0].brightness = 65
  assert.equal(clean().pages[0][0].activeColor, '#ff8800')
  assert.equal(clean().pages[0][0].idleColor, '#789abc')
  assert.equal(clean().details[0].hud[0].brightness, 65)
  layout.details[0].center = { source: 6, color: 'blue', linkedBubble: true }
  assert.equal(clean().details[0].center.linkedBubble, true)
  layout.details[0].center.linkedBubble = 'true'
  assert.equal(clean().details[0].center.linkedBubble, undefined)
  layout.pages[0][0].activeColor = 'url(example)'
  assert.equal(clean().pages[0][0].activeColor, undefined)
  layout.theme = 'drake'
  assert.equal(clean().theme, 'drake')
  layout.theme = '__proto__'
  assert.equal(clean().theme, 'auto')
  layout.details[0].boxes[0].w = 110
  assert.throws(clean)
  layout.details[0].boxes = pack(1)
  layout.pages[0][0].symbol = '__proto__'
  assert.throws(clean)
})
