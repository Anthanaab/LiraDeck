import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, searchKey } from '../src/renderer/public/deck/catalog.js'
import { themes } from '../src/renderer/public/deck/themes.js'
import { careers, portable } from '../src/renderer/public/deck/systems.js'
import { overlaps } from '../src/renderer/public/deck/studio.js'
import { colors, symbols, readings } from '../src/renderer/public/deck/profiles.js'
import { addStation, isInstrument } from '../src/renderer/public/deck/hardware.js'
import { pilotLayout } from '../src/renderer/public/deck/pilot.js'

test('Les 16 constructeurs incluent la console Drake et gardent les commandes fixes', () => {
  const brands = catalog('brand')
  assert.deepEqual(
    new Set(brands.map((b) => b.layout.theme)),
    new Set(Object.keys(themes).filter((k) => k !== 'lira'))
  )
  const drake = pilotLayout('drake')
  addStation(drake, 'console')
  assert.deepEqual(brands.find((b) => b.name === 'Drake · Console').layout, portable(drake, symbols, colors))
  for (const { layout } of brands) {
    assert.deepEqual(
      layout.details.map((d) => d.name),
      ['Vol', 'Approche', 'Systèmes', 'Console']
    )
    for (const i of [1, 2]) {
      assert.deepEqual(layout.pages[i], layout.pages[0])
      assert.deepEqual(layout.details[i].boxes.slice(0, 6), layout.details[0].boxes.slice(0, 6))
    }
  }
})
test('Chaque métier ouvre ses propres instruments et ses six commandes personnalisables', () => {
  const posts = catalog('career')
  for (const [name, [, , ...buttons]] of Object.entries(careers)) {
    const { layout } = posts.find((post) => post.name === name)
    assert.deepEqual(
      layout.details.map((d) => d.name),
      [name, 'Vol', 'Approche', 'Systèmes', 'Console']
    )
    assert.deepEqual(
      layout.pages[0].map((b) => b.label + '|' + b.symbol),
      buttons
    )
  }
  assert.equal(searchKey(' RÉCUPÉRATION  '), 'recuperation')
  assert.equal(catalog('ship').length, 13)
  assert.equal(catalog('example').length, 4)
})
test('Copies locales autonomes et réexportables, sans permission ni chevauchement', () => {
  for (const type of ['career', 'brand', 'ship', 'example']) {
    const items = catalog(type)
    assert.equal(new Set(items.map((item) => item.catalogId)).size, items.length)
    for (const { layout, name } of items) {
      assert.deepEqual(portable(layout, symbols, colors), layout)
      assert.doesNotMatch(JSON.stringify(layout), /gameAction|manualKey|autoShip|localId|ticket|passphrase/)
      for (const detail of layout.details) {
        if (!detail.screens) continue
        assert.equal(overlaps(detail).size, 0, name)
        assert.equal(new Set(detail.screens.map((s) => s.source)).size, detail.screens.length)
        // Une page à modules n’a pas de raccourcis de panneau.
        if (detail.modules) continue
        for (const screen of detail.screens) {
          assert(readings[screen.source])
          assert.equal(new Set(screen.mfdKeys).size, 3)
          assert(screen.mfdKeys.every(isInstrument))
          assert.equal(screen.mfdKeys[0], screen.source)
        }
      }
    }
    const a = items[0].layout
    a.pages[0][0].gameAction = 'v_test'
    a.details[0].boxes[0].locked = true
    assert.notDeepEqual(catalog(type)[0].layout, a)
    assert(!items[1].layout.pages[0][0].gameAction)
  }
})
