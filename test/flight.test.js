import test from 'node:test'
import assert from 'node:assert/strict'
import { instruments, flightFrame, fuelScale } from '../src/renderer/public/deck/flight.js'
import { themes } from '../src/renderer/public/deck/themes.js'

test('Chaque constructeur ajouté possède son cadre et sa jauge', () => {
  const brands = Object.keys(themes).filter((x) => !['lira', 'drake'].includes(x))
  assert.deepEqual(Object.keys(instruments), brands)
  assert.equal(new Set(brands.map((b) => flightFrame(b, 0, 0))).size, brands.length)
  assert.equal(new Set(brands.map((b) => fuelScale(b, 100))).size, brands.length)
  for (const b of brands) {
    assert.match(fuelScale(b, 0), /dasharray="0 101"/)
    assert.match(fuelScale(b, 20.125), /class="level".*dasharray="20\.125 101"/)
    assert.doesNotMatch(fuelScale(b, null), /NaN|undefined|null/)
  }
})
test('Cap circulaire, vitesse à zéro et mesures absentes', () => {
  assert.match(flightFrame('rsi', null, 359), />0<\/text>/)
  assert.match(flightFrame('rsi', null, 0), />340<\/text>/)
  assert.match(flightFrame('rsi', 0, null), />0<\/text>/)
  assert.doesNotMatch(flightFrame('rsi', null, null), /<text|NaN|undefined/)
})
