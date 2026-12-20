import test from 'node:test'
import assert from 'node:assert/strict'
import {
  identifyControls,
  profileStore,
  selectionAfterSave,
  targets,
  colors,
  symbols
} from '../src/renderer/public/deck/profiles.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { deckSlotKey, slotKey, readSlot, readDeckSlot } from '../src/renderer/src/lib/copilot.js'

function storage(t) {
  const store = new Map()
  for (const [key, value] of Object.entries({
    window: {},
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else delete globalThis[key]
    })
  }
  return store
}

test('Modifier le cockpit affiché conserve le poste vocal et le profil de simulation', (t) => {
  const store = storage(t)
  store.set(slotKey, '1')
  store.set(deckSlotKey, '5')
  assert.equal(readSlot(), 1)
  assert.equal(readDeckSlot(), 5)
  const deck = profileStore(readDeckSlot())
  const book = deck.bookFor(true, { strict: true })
  book.entries[0].layout.pages[0][0].gameAction = 'v_test'
  store.set(deck.bookKey(true), JSON.stringify(book))
  const first = (book) => book.entries[0].layout.pages[0][0]
  assert.equal(first(deck.bookFor(true)).gameAction, 'v_test')
  assert.equal(first(deck.bookFor(false)).gameAction, undefined)
  assert.equal(first(profileStore(1).bookFor(true)).gameAction, undefined)
})
test('Le centre de commandes refuse un profil illisible sans le remplacer', (t) => {
  const store = storage(t)
  const deck = profileStore(1)
  for (const raw of [
    '{',
    JSON.stringify({ localActions: 1, active: 0, entries: [{ layout: { pages: [] } }] })
  ]) {
    store.set(deck.bookKey(true), raw)
    assert.throws(() => deck.bookFor(true, { strict: true }))
    assert.equal(store.get(deck.bookKey(true)), raw)
  }
})
test('Les deux éditeurs utilisent les mêmes cibles pour les crans, molettes et voyants', () => {
  const minus = { gameAction: 'v_down' }
  const dial = { mechanism: 'dial', minus, gameAction: 'v_up' }
  assert.deepEqual(targets(dial), [
    ['−', minus],
    ['+', dial]
  ])
  assert.deepEqual(targets({ mechanism: 'lamp' }), [])
  const positions = [{ gameAction: 'v_one' }, { gameAction: 'v_two' }]
  const steps = targets({ mechanism: 'selector', steps: 5, positions })
  assert.equal(steps.length, 5)
  assert.equal(steps[1][1], positions[1])
  assert.equal(steps[4][1], undefined)
})

test('Le même bouton reste suivi entre fenêtres, même avec des noms identiques et des suppressions', (t) => {
  const store = storage(t)
  const deck = profileStore(1)
  const legacy = deck.bookFor(true)
  legacy.entries.push(structuredClone(legacy.entries[0]))
  delete legacy.nextLocalId
  for (const { layout } of legacy.entries) {
    for (const detail of layout.details) delete detail.localId
    for (const button of layout.pages.flat()) delete button.localId
  }
  for (const entry of legacy.entries) delete entry.localId
  const raw = JSON.stringify(legacy)
  store.set(deck.bookKey(true), raw)
  const previous = deck.bookFor(true, { strict: true })
  const next = deck.bookFor(true)
  assert.equal(store.get(deck.bookKey(true)), raw)
  const selection = { index: 1, page: 2, selected: 3 }
  assert.deepEqual(selectionAfterSave(previous, next, selection), { ...selection, matched: true })
  next.entries.shift()
  const { layout } = next.entries[0]
  layout.details.shift()
  layout.pages.shift()
  layout.details[1].name = 'Nouvelle page'
  layout.pages[1].shift()
  layout.pages[1].forEach((b) => (b.label = 'Commande'))
  assert.deepEqual(selectionAfterSave(previous, next, selection), {
    index: 0,
    page: 1,
    selected: 2,
    matched: true
  })
  assert.doesNotMatch(JSON.stringify(portable(previous.entries[1].layout, symbols, colors)), /localId/)
})

test('Un bouton remplacé ou supprimé, une page vide et un profil absent ont un repli valide', (t) => {
  storage(t)
  const previous = profileStore(3).bookFor(true)
  const next = structuredClone(previous)
  const { layout } = next.entries[0]
  const pos = { index: 0, page: 3, selected: 5 }
  const replace = structuredClone(layout.pages[3].pop())
  delete replace.localId
  layout.pages[3].push(replace)
  identifyControls(next)
  assert.deepEqual(selectionAfterSave(previous, next, pos), { ...pos, matched: false })
  layout.pages[3].pop()
  assert.deepEqual(selectionAfterSave(previous, next, pos), {
    index: 0,
    page: 3,
    selected: 4,
    matched: false
  })
  layout.pages[3] = []
  assert.deepEqual(selectionAfterSave(previous, next, pos), {
    index: 0,
    page: 3,
    selected: 0,
    matched: false
  })
  layout.pages.pop()
  layout.details.pop()
  assert.deepEqual(selectionAfterSave(previous, next, pos), {
    index: 0,
    page: 2,
    selected: 0,
    matched: false
  })
  delete next.entries[0].localId
  identifyControls(next)
  assert.deepEqual(selectionAfterSave(previous, next, pos), {
    index: 0,
    page: 0,
    selected: 0,
    matched: false
  })
  assert.equal(selectionAfterSave(previous, null, pos).matched, false)
})
