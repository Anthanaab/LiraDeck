import test from 'node:test'
import assert from 'node:assert/strict'
import { allScreens, addScreen, removeScreen, gridLayout } from '../src/renderer/public/deck/cockpit.js'
import { changeButtons, validBox } from '../src/renderer/public/deck/layout.js'
import { fresh, upgrade, colors, symbols } from '../src/renderer/public/deck/profiles.js'
import { portable } from '../src/renderer/public/deck/systems.js'

test('Suppression d’un MFD d’origine sans déplacer les autres ni changer leurs associations', () => {
  for (const index of [6, 7, 8]) {
    const layout = upgrade(fresh())
    const detail = layout.details[0]
    const before = structuredClone(layout.details[1])
    layout.pages[0][0].gameAction = 'v_test'
    assert(addScreen(detail, { source: 18, caption: 'Zone', color: 'blue' }))
    detail.hidden = [1, index, 9]
    detail.boxes[9].locked = true
    const screens = structuredClone(allScreens(detail))
    const boxes = structuredClone(detail.boxes)
    assert.equal(removeScreen(detail, 0), false)
    assert.equal(removeScreen(detail, 9), false)
    assert(removeScreen(detail, index))
    assert.deepEqual(allScreens(detail), screens.toSpliced(index - 6, 1))
    assert.deepEqual(detail.boxes, boxes.toSpliced(index, 1))
    assert.deepEqual(detail.hidden, [1, 8])
    assert.equal(layout.pages[0][0].gameAction, 'v_test')
    assert.deepEqual(layout.details[1], before)
    assert.equal(removeScreen(detail, 8), false)
    changeButtons(layout, 0, 1)
    assert.deepEqual(detail.hidden, [7])
    assert.deepEqual(detail.boxes, boxes.toSpliced(index, 1).toSpliced(1, 1))
    assert.equal(portable(layout, symbols, colors).details[0].screens[2].caption, 'Zone')
  }
})

test('Une page sans panneau ni bouton se recharge et accepte à nouveau des éléments', () => {
  const layout = upgrade(fresh())
  const detail = layout.details[0]
  while (layout.pages[0].length) changeButtons(layout, 0, 0)
  for (let n = 2; n >= 0; n--) assert(removeScreen(detail, n))
  assert.equal(removeScreen(detail, 0), false)
  const copy = portable(JSON.parse(JSON.stringify(layout)), symbols, colors)
  const page = copy.details[0]
  assert.deepEqual(allScreens(page), [])
  assert.deepEqual(page.boxes, [])
  assert.deepEqual(gridLayout(0, 0), [])
  changeButtons(copy, 0, 0, { label: 'A', symbol: 'bolt', color: 'blue' })
  assert(addScreen(page, { source: 15, color: 'blue', gameAction: 'v_test' }))
  assert(page.boxes.every(validBox))
  assert.equal(page.boxes.length, 2)
  const exported = portable(copy, symbols, colors)
  assert.equal(exported.details[0].screens[0].source, 15)
  assert(!JSON.stringify(exported).includes('v_test'))
})

test('Le transfert refuse les listes de panneaux incohérentes, ambiguës ou hors limite', () => {
  const layout = upgrade(fresh())
  const page = layout.details[0]
  assert(removeScreen(page, 8))
  for (const invalid of [
    { screens: null },
    { screens: [] },
    { center: {} },
    { hud: [] },
    { extra: [] },
    { screens: [{}, {}] }
  ]) {
    const malformed = structuredClone(layout)
    Object.assign(malformed.details[0], invalid)
    assert.throws(() => portable(malformed, symbols, colors))
  }
  page.screens = Array.from({ length: 96 }, () => ({ source: 0, color: 'blue' }))
  page.boxes = gridLayout(6, 102)
  assert(!addScreen(page, { source: 0, color: 'blue' }))
  assert.equal(portable(layout, symbols, colors).details[0].screens.length, 96)
  page.screens.push({ source: 0, color: 'blue' })
  page.boxes = gridLayout(6, 103)
  assert.throws(() => portable(layout, symbols, colors))
})
