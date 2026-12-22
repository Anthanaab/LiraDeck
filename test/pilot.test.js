import {
  addStation,
  shortcuts,
  assignShortcut,
  isInstrument,
  timbre
} from '../src/renderer/public/deck/hardware.js'
import { localLayout } from '../src/renderer/public/deck/layout.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { airspeed, pilotLayout, changeSource, pilotCopies } from '../src/renderer/public/deck/pilot.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { colors, symbols, readings } from '../src/renderer/public/deck/profiles.js'
import { overlaps } from '../src/renderer/public/deck/studio.js'
import { themes } from '../src/renderer/public/deck/themes.js'

test('Poste pilote · trois vues, six commandes indépendantes et aucune affectation implicite', () => {
  for (const brand of Object.keys(themes)) {
    const source = pilotLayout(brand)
    const clean = portable(source, symbols, colors)
    assert.equal(clean.theme, brand)
    assert.deepEqual(
      clean.details.map((d) => d.name),
      ['Vol', 'Approche', 'Systèmes']
    )
    for (const d of clean.details) {
      assert.deepEqual(d.boxes.slice(0, 6), clean.details[0].boxes.slice(0, 6))
      assert.equal(overlaps(d).size, 0)
      assert.equal(d.bezel, 'pilot')
      assert.equal(d.screens.length, 3)
      assert(d.screens.every((h) => readings[h.source]))
    }
    assert.doesNotMatch(JSON.stringify(source), /gameAction|ticket/)
    source.pages[0][0].gameAction = 'example'
    assert.equal(source.pages[1][0].gameAction, undefined)
    assert.deepEqual(portable(source, symbols, colors), clean)
  }
})
test('Composer échange deux sources, sans déplacer leur cadre ni remplacer un écran protégé', () => {
  const layout = pilotLayout()
  const d = layout.details[0],
    screens = d.screens
  const boxes = structuredClone(d.boxes)
  screens[1].brightness = 35
  changeSource(d, screens, 1, 23)
  assert.deepEqual(
    screens.map((h) => h.source),
    [22, 23, 19]
  )
  assert.equal(screens[1].brightness, 35)
  assert.deepEqual(d.boxes, boxes)
  assert.deepEqual(
    layout.details[1].screens.map((h) => h.source),
    [22, 14, 19]
  )
  for (const flags of [
    { hidden: [8] },
    { bezel: 'standard' },
    { boxes: boxes.map((b, i) => ({ ...b, locked: i === 8 })) }
  ]) {
    const copy = structuredClone(screens)
    changeSource({ ...d, ...flags }, copy, 1, 19)
    assert.deepEqual(
      copy.map((h) => h.source),
      [22, 19, 19]
    )
  }
})
test('Les actions ne se copient que sur les poussoirs identiques, visibles, libres et non verrouillés', () => {
  const layout = portable(pilotLayout(), symbols, colors)
  layout.pages[0][0].gameAction = 'test'
  const peers = () => pilotCopies(layout, 0, 0).map((p) => p.name)
  assert.deepEqual(peers(), ['Approche', 'Systèmes'])
  layout.pages[1][0].gameAction = 'autre'
  assert.deepEqual(peers(), ['Systèmes'])
  const d = layout.details[2]
  d.boxes[0].locked = true
  assert.deepEqual(peers(), [])
  delete d.boxes[0].locked
  d.hidden = [0]
  assert.deepEqual(peers(), [])
  d.hidden = []
  layout.pages[2][0].label = 'Autre'
  assert.deepEqual(peers(), [])
  layout.pages[2][0].label = 'Train'
  d.boxes[0].x += 1
  assert.deepEqual(peers(), [])
})
test('Vitesse · zéro, donnée absente, passage à la grande échelle et valeur hors cadran', () => {
  assert.equal(airspeed(0).fraction, 0)
  for (const invalid of [null, undefined, -1, NaN, Infinity]) assert.equal(airspeed(invalid).fraction, null)
  assert.equal(airspeed(400).fraction, 1)
  assert.equal(airspeed(1000).fraction, 0.5)
  assert.equal(airspeed(2500).fraction, 1)
  assert.equal(airspeed(2500).value.replace(/\s/g, ''), '2500')
})

test('Façades · trois instruments par zone, choix conservés sans réactiver de liaison clavier', () => {
  const layout = pilotLayout()
  const item = layout.details[0].screens[1]
  assert.deepEqual(shortcuts(item, 1), [19, 20, 6])
  assignShortcut(item, 1, 1, 19)
  assert.deepEqual(item.mfdKeys, [20, 19, 6])
  assignShortcut(item, 1, 2, 14)
  for (const id of [null, '1', -1, 16, 17, 18, 25, {}, '@key:F4']) assignShortcut(item, 1, 2, id)
  item.shortcuts = ['@key:F4']
  localLayout(layout)
  assert.equal(item.shortcuts, undefined)
  assert.deepEqual(item.mfdKeys, [20, 19, 14])
  assert.deepEqual(portable(layout, symbols, colors).details[0].screens[1].mfdKeys, item.mfdKeys)
  for (const id of readings.keys()) assert.equal(isInstrument(id), ![16, 17, 18].includes(id))
  for (const mfdKeys of [[2, 2, 2], [13, 1], ['@key:F4', {}, null], { gameAction: 'test' }]) {
    item.mfdKeys = mfdKeys
    assert.deepEqual(shortcuts(item, 1), [19, 20, 6])
    assert.doesNotMatch(JSON.stringify(portable(layout, symbols, colors)), /gameAction|@key/)
  }
})
test('Composer · ajouter des consoles et des pages libres sans écraser les autres pages', () => {
  const layout = pilotLayout()
  layout.pages[1][0].gameAction = 'exemple'
  const original = structuredClone(layout)
  assert(!addStation(layout, 'other'))
  assert(addStation(layout, 'console'))
  assert(addStation(layout, 'blank'))
  assert(addStation(layout, 'console'))
  assert.deepEqual(layout.pages.slice(0, 3), original.pages)
  assert.deepEqual(layout.details.slice(0, 3), original.details)
  assert.deepEqual(
    layout.details.slice(3).map((d) => d.name),
    ['Console', 'Page libre', 'Console 2']
  )
  const clean = portable(layout, symbols, colors)
  assert.deepEqual(clean.details[3].screens[0].mfdKeys, [4, 20, 24])
  assert.equal(clean.pages[3].length, 8)
  for (const d of clean.details) assert.equal(overlaps(d).size, 0)
  assert.doesNotMatch(JSON.stringify(layout.pages.slice(3)), /gameAction|ticket/)
  while (layout.pages.length < 24) assert(addStation(layout, 'blank'))
  assert(!addStation(layout, 'console'))
  assert.equal(layout.pages.length, 24)
})
test('Copie des commandes · garder des mécanismes identiques et ne jamais remplir une molette', () => {
  const layout = pilotLayout()
  layout.pages[0][0].gameAction = 'exemple'
  assert.equal(layout.pages[0][0].mechanism, 'lever')
  layout.pages[1][0].mechanism = 'guard'
  layout.pages[2][0].mechanism = 'dial'
  assert.deepEqual(pilotCopies(layout, 0, 0), [])
  layout.pages[0][0].mechanism = 'guard'
  assert.equal(pilotCopies(layout, 0, 0)[0].name, 'Approche')
  layout.pages[0][0].mechanism = 'dial'
  assert.deepEqual(pilotCopies(layout, 0, 0), [])
})
test('Chaque constructeur a une signature sonore locale distincte', () => {
  const all = Object.keys(themes).map((theme) => JSON.stringify(timbre(theme)))
  assert.equal(new Set(all).size, all.length)
  assert.deepEqual(timbre('autre'), timbre('lira'))
})
