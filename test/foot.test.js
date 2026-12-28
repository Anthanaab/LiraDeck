import test from 'node:test'
import assert from 'node:assert/strict'
import {
  footCards,
  footGroups,
  footModules,
  footOrigin,
  footSample,
  footViews,
  readFoot,
  writeFoot
} from '../src/renderer/public/deck/foot.js'
import { characterView, demoCharacter } from '../src/main/starcitizen/character.js'
import { addModule, cellBox, moveModule, pinModule, removeModule, resetModules, resetView } from '../src/renderer/public/deck/modules.js'

const names = Object.keys(footViews)

test('À pied · chaque carte a sa place d’origine et figure une fois dans la liste d’ajout', () => {
  const ids = Object.keys(footCards).sort()
  assert.deepEqual(Object.values(footGroups).flat().sort(), ids)
  assert.deepEqual(Object.keys(footOrigin().pied).sort(), ids)
  // En EVA, la carte des émotes s’ajoute à la demande.
  assert.deepEqual(Object.keys(footOrigin().eva).sort(), ids.filter((id) => id !== 'emotes'))
  // Sans retouche, rien n’est enregistré et l’écran garde sa disposition d’origine.
  assert.equal(writeFoot(footModules()), null)
  const bottom = cellBox(footOrigin().pied.radiation, 0)
  assert(Math.abs(bottom.y + bottom.h - 100) < 0.01 && Math.abs(bottom.x + bottom.w - 100) < 0.01)
})

test('À pied · déplacer, retirer, remettre et retrouver après enregistrement', () => {
  let modules = footModules()
  let seed = 11
  const random = (n) => (seed = (seed * 16807) % 2147483647) % n
  for (let i = 0; i < 300; i++) {
    const view = names[random(2)]
    const ids = Object.keys(modules.views[view])
    const id = ids[random(ids.length)]
    const want = { x: random(12), y: random(8), w: 1 + random(6), h: 1 + random(5) }
    const missing = Object.keys(footCards).find((card) => !modules.views[view][card])
    const step =
      i % 30 === 7 ? pinModule(modules, view, id)
      : i % 10 === 3 ? removeModule(modules, view, id)
      : i % 10 === 5 && missing ? addModule(modules, view, missing)
      : moveModule(modules, view, id, want)
    if (step.full) continue
    modules = step
    // La lecture refuse toute carte superposée, trop petite ou hors de l’écran.
    const saved = writeFoot(modules)
    if (saved) assert.deepEqual(readFoot(saved).views, modules.views)
  }
  assert.deepEqual(resetView({ ...modules, pins: [] }, 'eva', footOrigin()).views.eva, footOrigin().eva)
  assert.equal(writeFoot(resetModules(modules, footOrigin())), null)
})

test('À pied · échanger une carte contre les émotes en EVA s’enregistre', () => {
  const swapped = addModule(removeModule(footModules(), 'eva', 'intoxication'), 'eva', 'emotes')
  assert.ok(readFoot(writeFoot(swapped)).views.eva.emotes)
})

test('À pied · une carte épinglée bouge dans les deux vues, une autre dans la sienne', () => {
  const free = moveModule(footModules(), 'pied', 'pulse', { x: 8, y: 1, w: 4, h: 2 })
  assert.equal(free.views.pied.pulse.x, 8)
  assert.equal(free.views.eva.pulse.x, 0)
  const pinned = pinModule(free, 'pied', 'pulse')
  assert.deepEqual(pinned.views.eva.pulse, pinned.views.pied.pulse)
  assert.deepEqual(readFoot(writeFoot(pinned)).pins, ['pulse'])
})

test('À pied · une disposition abîmée rend celle d’origine', () => {
  const broken = footOrigin()
  broken.pied.pulse.x = 1
  for (const text of [null, '', '{', '{}', '[]', JSON.stringify({ views: broken }), JSON.stringify({ views: { pied: {} } })])
    assert.equal(readFoot(text), null)
  const strange = footOrigin()
  strange.eva['33'] = { x: 0, y: 0, w: 2, h: 2 }
  assert.equal(readFoot(JSON.stringify({ views: strange })), null)
})

test('À pied · le Studio montre les mêmes valeurs que la démonstration', () => {
  assert.deepEqual(footSample('pied'), characterView(demoCharacter('À pied')))
  assert.deepEqual(footSample('eva'), characterView(demoCharacter('EVA')))
})
