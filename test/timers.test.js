import test from 'node:test'
import assert from 'node:assert/strict'
import { alertSettings, flightAlerts, missionAlerts } from '../src/shared/flightAlerts.js'
import { addTimer, leftText, lengthText, maxTimers, parseTimers, readTimers, removeTimer, timersKey, waitingRows } from '../src/renderer/public/deck/timers.js'

const on = () => {
  const options = { ...alertSettings(), enabled: true }
  for (const key of ['armistice', 'armisticeEnd']) options[key].on = true
  return options
}
const keys = (lines) => lines.map((line) => line.key)
const minute = 60000

test('Annonces · arrivée du saut une minute avant, une seule fois, jamais pour un saut plus court', () => {
  const say = flightAlerts()
  const jump = (state, eta, time, model = 'A') =>
    keys(say({ status: 'Flux actif', model, systems: { quantum: { state, eta } } }, on(), time))
  assert.deepEqual(jump('travel', 134, 0), [])
  assert.deepEqual(jump('travel', 61, 1000), [])
  assert.deepEqual(jump('travel', 60, 2000), ['arrival'])
  assert.deepEqual(jump('travel', 20, 60000), [])
  assert.deepEqual(jump('cooldown', null, 90000), [])
  assert.deepEqual(jump('travel', 40, 100000), [])
  assert.deepEqual(jump('travel', null, 101000), [])
  // Un autre vaisseau repart de zéro.
  assert.deepEqual(jump('travel', 90, 200000), [])
  assert.deepEqual(jump('travel', 50, 201000, 'B'), [])
})

test('Annonces · zone d’armistice au changement, contrat cinq minutes avant la fin', () => {
  const say = missionAlerts()
  const at = (cues, now, options = on(), present = true) => keys(say({ present, cues }, options, now))
  const zone = (armistice) => ({ endsAt: null, armistice })
  assert.deepEqual(at(zone(true), 0), [])
  assert.deepEqual(at(zone(null), 1), [])
  assert.deepEqual(at(zone(true), 2), [])
  assert.deepEqual(at(zone(false), 3), ['armisticeEnd'])
  assert.deepEqual(at(null, 4), [])
  assert.deepEqual(at(zone(true), 5, on(), false), [])
  assert.deepEqual(at(zone(true), 6), ['armistice'])
  const ends = (endsAt) => ({ endsAt, armistice: null })
  assert.deepEqual(at(ends(10 * minute), 4 * minute), [])
  assert.deepEqual(at(ends(10 * minute), 5 * minute), ['contract'])
  assert.deepEqual(at(ends(10 * minute), 6 * minute), [])
  assert.deepEqual(at(ends(9 * minute), 9 * minute), [])
  assert.deepEqual(at(ends(12 * minute), 9 * minute), ['contract'])
  // La zone d’armistice est au choix, rien ne sort si les annonces sont coupées.
  const plain = { ...alertSettings(), enabled: true }
  assert.deepEqual([plain.arrival.on, plain.contract.on, plain.timer.on, plain.armistice.on, plain.armisticeEnd.on], [true, true, true, false, false])
  assert.deepEqual(at(ends(20 * minute), 19 * minute, alertSettings()), [])
})

test('Annonces · minuteur dit une fois, même sans le jeu, jamais au lancement', () => {
  const say = missionAlerts()
  const timers = [{ id: 'a', name: 'Raffinerie', endsAt: 1000 }, { id: 'b', name: '', endsAt: 5000 }]
  const at = (now) => keys(say({ present: false, cues: null, timers }, on(), now))
  assert.deepEqual(at(2000), [])
  assert.deepEqual(at(4999), [])
  assert.deepEqual(at(5200), ['timer'])
  assert.deepEqual(at(5600), [])
})

test('Minuteurs · ajout, retrait, limites et contenu abîmé', (t) => {
  const box = new Map()
  const before = globalThis.localStorage
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: { getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value) }
  })
  t.after(() => (globalThis.localStorage = before))
  assert.deepEqual(readTimers(), [])
  assert.equal(addTimer('Nom', 0), false)
  assert.equal(addTimer('Nom', 1e6), false)
  assert.equal(addTimer('  Raffinerie  ', 93), true)
  assert.equal(readTimers()[0].name, 'Raffinerie')
  for (let i = 1; i < maxTimers; i++) assert.equal(addTimer('', i), true)
  assert.equal(addTimer('De trop', 5), false)
  removeTimer(readTimers()[0].id)
  assert.equal(readTimers().length, maxTimers - 1)
  for (const wrong of ['', 'null', '{}', '[null,{"id":1,"endsAt":2},{"id":"a","endsAt":"x"},{"id":"a","endsAt":1}]']) {
    box.set(timersKey, wrong)
    assert.deepEqual(readTimers(), [])
  }
  const now = Date.now()
  assert.deepEqual(parseTimers(JSON.stringify([{ id: 'a', name: 4, endsAt: now + 1, autre: 1 }]), now), [{ id: 'a', name: '', endsAt: now + 1 }])
})

test('En attente · la fin la plus proche d’abord, un contrat sans limite en dernier', () => {
  const timers = [{ id: 'a', name: 'A', endsAt: 9000 }, { id: 'b', name: 'B', endsAt: 500 }]
  const order = (contract) => waitingRows(contract, timers, 1000).map((row) => row.id)
  assert.deepEqual(order(null), ['b', 'a'])
  assert.deepEqual(order({ title: 'C', endsAt: 4000 }), ['b', 'contrat', 'a'])
  assert.deepEqual(order({ title: 'C', endsAt: null }), ['b', 'a', 'contrat'])
  assert.equal(leftText(3 * 3600e3 + 61e3), '3:01:01')
  assert.equal(leftText(59001), '01:00')
  assert.equal(leftText(-5), '00:00')
  assert.equal(lengthText(95), '1 h 35')
})
