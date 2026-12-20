import test from 'node:test'
import assert from 'node:assert/strict'
import { profileStore, targets } from '../src/renderer/public/deck/profiles.js'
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
