import test from 'node:test'
import assert from 'node:assert/strict'
import { receiveFuel, fuelView } from '../src/shared/fuel.js'

function frame(sequence, instruments) {
  return { header: { sequence }, vehicle: { flight: { instruments } } }
}

test('zéro explicite, zéro proto3 et absence du bloc', () => {
  const zero = receiveFuel(null, frame(0, { hydrogen_fuel: 0, quantum_fuel: 0 }), 0)
  assert.deepEqual(fuelView(zero, 0), { status: 'Flux actif', hydrogen: 0, quantum: 0 })
  const noQuantum = receiveFuel(zero, frame(1, {}), 10)
  assert.equal(noQuantum.quantum, null)
  assert.equal(noQuantum.hydrogen, 0)
  const missing = receiveFuel(noQuantum, frame(2), 20)
  assert.deepEqual(fuelView(missing, 20), { status: 'Sans données', hydrogen: null, quantum: null })
})

test('flux figé, reprise et déconnexion', () => {
  const sample = receiveFuel(null, frame(10, { hydrogen_fuel: 0.5 }), 100)
  assert.equal(receiveFuel(sample, frame(10), 2000), sample)
  assert.equal(receiveFuel(sample, frame(9), 2050), sample)
  assert.equal(fuelView(sample, 2099).hydrogen, 0.5)
  assert.deepEqual(fuelView(sample, 2100), { status: 'Données périmées', hydrogen: null, quantum: null })
  assert.equal(fuelView(receiveFuel(sample, frame(11, { quantum_fuel: 1 }), 2200), 2200).quantum, 1)
  assert.deepEqual(fuelView(null, 2300), { status: 'Déconnecté', hydrogen: null, quantum: null })
})

test('valeurs invalides', () => {
  const sample = receiveFuel(null, frame(1, { hydrogen_fuel: NaN, quantum_fuel: 2 }), 0)
  assert.equal(fuelView(sample, 0).status, 'Sans données')
})
