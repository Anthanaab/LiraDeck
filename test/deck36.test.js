import test from 'node:test'
import assert from 'node:assert/strict'
import {
  careers,
  careerLayout,
  adjustEnergy,
  newWarnings,
  warnings,
  portable
} from '../src/renderer/public/deck/systems.js'
import { pack } from '../src/renderer/public/deck/layout.js'

test('Réserve simulée · unités conservées, limites et canaux autorisés', () => {
  const full = { weapons: 4, engines: 4, generators: 4 }
  assert.deepEqual(adjustEnergy(full, 'engines', 1), full)
  assert.deepEqual(adjustEnergy(full, 'reactors', -1), full)
  assert.deepEqual(adjustEnergy(full, 'weapons', -3), full)
  const free = adjustEnergy(full, 'weapons', -1)
  assert.deepEqual(adjustEnergy(free, 'generators', 1), { weapons: 3, engines: 4, generators: 5 })
  assert.equal(adjustEnergy({ ...full, weapons: 0 }, 'weapons', -1).weapons, 0)
})
test('Alertes sonores · seuil franchi une seule fois et réarmement après récupération', () => {
  const low = warnings({ hydrogen: 0, quantum: 0.1, health: 0.5, shield: 0.2 })
  assert.deepEqual(newWarnings([], low), ['Boucliers', 'Hydrogène', 'Quantique', 'Dégâts'])
  assert.deepEqual(newWarnings(low, low), [])
  assert.deepEqual(newWarnings(low, warnings(null)), [])
  assert.deepEqual(newWarnings(warnings({ shield: 0.7 }), warnings({ shield: 0 })), ['Boucliers'])
})
test('Chaque métier crée une page indépendante avec quatre mécanismes et sans commandes actives', () => {
  const base = {
    pages: [[], []],
    details: ['Vol', 'Combat'].map((name) => ({ name, hud: [{ source: 0 }, { source: 1 }] }))
  }
  assert.equal(Object.keys(careers).length, 6)
  for (const name of Object.keys(careers)) {
    const layout = careerLayout(name, base)
    assert.equal(layout.details[0].name, name)
    assert.notEqual(layout.details[1].name, name)
    assert.equal(new Set(layout.pages[0].map((b) => b.mechanism)).size, 4)
    assert.ok(layout.pages[0].every((b) => !b.chord && !b.gameAction))
  }
  assert.equal(base.details[0].name, 'Vol')
})
test('Portabilité MFD · conserve les mécanismes, exclut toutes les affectations et les préférences locales', () => {
  const h = { source: 5, color: 'blue', energy: { enginesPlus: { gameAction: 'test' } } }
  const layout = {
    pages: [[{ mechanism: 'dial', label: 'Test', symbol: 'bolt', color: 'blue', minus: { chord: 'K' } }]],
    details: [{ name: 'Test', boxes: pack(1), hud: [h, { source: 6, color: 'blue' }], center: h }],
    brightness: 25
  }
  const out = portable(layout, { bolt: 'Énergie' }, ['blue'])
  assert.equal(out.details[0].center.source, 5)
  assert.equal(out.details[0].hud[1].source, 6)
  assert.equal(out.pages[0][0].mechanism, 'dial')
  assert.doesNotMatch(JSON.stringify(out), /brightness|energy|minus|gameAction|chord/)
  delete layout.details[0].center
  assert.equal(portable(layout, { bolt: 'Énergie' }, ['blue']).details[0].center.source, 6)
  h.source = 13
  assert.doesNotThrow(() => portable(layout, { bolt: 'Énergie' }, ['blue']))
  h.source = 21
  assert.doesNotThrow(() => portable(layout, { bolt: 'Énergie' }, ['blue']))
  h.source = 25
  assert.throws(() => portable(layout, { bolt: 'Énergie' }, ['blue']))
})
