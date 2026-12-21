import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  identifyControls,
  lastProfilePage,
  sceneProfileIndex,
  profileStore,
  selectionAfterSave,
  targets,
  colors,
  symbols
} from '../src/renderer/public/deck/profiles.js'
import { screenView } from '../src/main/starcitizen/scenes.js'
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

test('La bibliothèque commune reste propre au cockpit, indépendamment du poste vocal', (t) => {
  const store = storage(t)
  store.set(slotKey, '1')
  store.set(deckSlotKey, '5')
  assert.equal(readSlot(), 1)
  assert.equal(readDeckSlot(), 5)
  const deck = profileStore(readDeckSlot())
  const book = deck.bookFor({ strict: true })
  book.entries[0].layout.pages[0][0].gameAction = 'v_test'
  store.set(deck.bookKey, JSON.stringify(book))
  const first = (book) => book.entries[0].layout.pages[0][0]
  assert.equal(first(deck.bookFor()).gameAction, 'v_test')
  assert.equal(first(profileStore(1).bookFor()).gameAction, undefined)
})
test('Migration des deux modes, collisions de noms et anciens rappels sur les deux écrans', (t) => {
  const store = storage(t)
  const deck = profileStore(2)
  const game = deck.bookFor()
  game.auto = false
  game.entries[0].model = 'Vulture'
  game.entries[0].layout.pages[0][0].gameAction = 'v_test'
  const demo = deck.bookFor()
  const original = demo.entries[0]
  original.name = 'standard'
  original.origin = 'Métier · Minage'
  original.last = 2
  original.layout.details[2].name = 'Retour station'
  original.layout.pages[2][4].label = 'Essai'
  original.layout.wallpaper = 'fond de test'
  Object.assign(original.layout.pages[2][0], { gameAction: 'v_test', chord: 'A' })
  const gameKey = 'lira-deck-game-v1-layout2-2-profiles'
  const demoKey = 'lira-deck-demo-v1-layout2-2-profiles'
  store.set(gameKey, JSON.stringify(game))
  store.set(demoKey, JSON.stringify(demo))
  window.liraProjection = {}
  const first = deck.bookFor({ strict: true })
  assert.equal(store.get(demoKey), JSON.stringify(demo))
  delete window.liraProjection
  const next = deck.bookFor()
  assert.deepEqual(next, first)
  assert.equal(next.active, 0)
  assert.equal(next.auto, false)
  assert.equal(next.entries.length, 2)
  assert.deepEqual(next.entries[0], JSON.parse(JSON.stringify(game.entries[0])))
  const saved = next.entries[1]
  assert.equal(saved.name, 'standard · Simulation')
  assert.equal(saved.origin, original.origin)
  assert.equal(saved.layout.wallpaper, original.layout.wallpaper)
  assert.equal(saved.layout.details[saved.last].name, 'Retour station')
  assert.equal(saved.layout.pages[2][4].label, 'Essai')
  assert.equal(saved.layout.pages[2][0].gameAction, undefined)
  assert.equal(saved.layout.pages[2][0].chord, undefined)
  assert.notEqual(saved.localId, next.entries[0].localId)
  const view = {
    profile: original.localId,
    page: original.layout.details[2].localId,
    role: 'Pilote',
    live: false
  }
  assert.equal(sceneProfileIndex(next, screenView(view)), 1)
  assert.equal(sceneProfileIndex(next, screenView({ ...view, live: true })), 0)
  for (const live of [true, false]) {
    const shared = screenView({ ...view, shared: true, live, profile: saved.localId })
    assert.equal(sceneProfileIndex(next, shared), 1)
  }
  next.entries.pop()
  store.set(deck.bookKey, JSON.stringify(next))
  assert.equal(deck.bookFor().entries.length, 1)
  assert.equal(sceneProfileIndex(deck.bookFor(), view), -1)
  assert.equal(store.get(gameKey), JSON.stringify(game))
})

test('Un seul ancien profil de simulation suffit, sans Standard supplémentaire ni doublon au rechargement', (t) => {
  const store = storage(t)
  const deck = profileStore(3)
  const original = deck.bookFor()
  original.entries[0].name = 'Chasseur'
  original.entries[0].last = 3
  store.set('lira-deck-demo-v1-layout2-3-profiles', JSON.stringify(original))
  const migrated = deck.bookFor()
  assert.equal(migrated.entries.length, 1)
  assert.equal(migrated.entries[0].name, 'Chasseur')
  assert.equal(migrated.entries[0].last, 3)
  store.set(deck.bookKey, JSON.stringify(migrated))
  assert.deepEqual(deck.bookFor(), migrated)
  assert.equal(profileStore(1).bookFor().entries[0].name, 'Standard')
})

test('Les anciennes dispositions sans bibliothèque migrent avec la dernière page du bon cockpit', (t) => {
  const store = storage(t)
  const demo = fresh()
  demo.pages[1][1].label = 'Essai ancien'
  store.set('lira-deck-demo-v1', JSON.stringify(demo))
  store.set('lira-deck-demo-v1-layout2-1-page', '1')
  store.set('lira-deck-game-v1-layout2-1', JSON.stringify(fresh()))
  store.set('lira-deck-game-v1-layout2-1-page', '2')
  const book = profileStore(1).bookFor({ strict: true })
  assert.deepEqual(book.entries.map(lastProfilePage), [2, 1])
  assert.equal(book.entries[1].layout.pages[1][1].label, 'Essai ancien')
  assert.equal(profileStore(2).bookFor().entries.length, 1)
  assert.equal(lastProfilePage(profileStore(2).bookFor().entries[0]), 0)
})

test('Un suffixe déjà pris et des identifiants sans compteur restent distincts', (t) => {
  const store = storage(t)
  const deck = profileStore(1)
  const game = deck.bookFor()
  const demo = deck.bookFor()
  game.entries.push({ ...structuredClone(game.entries[0]), localId: 250, name: 'Standard · Simulation' })
  delete game.nextLocalId
  delete demo.nextLocalId
  store.set('lira-deck-game-v1-layout2-1-profiles', JSON.stringify(game))
  store.set('lira-deck-demo-v1-layout2-1-profiles', JSON.stringify(demo))
  const merged = deck.bookFor({ strict: true })
  assert.equal(merged.entries[2].name, 'Standard · Simulation (2)')
  assert.equal(new Set(merged.entries.map((e) => e.localId)).size, 3)
  assert.ok(merged.nextLocalId > 250)
})

test('Une ancienne bibliothèque endommagée ne provoque aucune sauvegarde de remplacement', (t) => {
  const store = storage(t)
  const deck = profileStore(1)
  const raw = JSON.stringify(deck.bookFor())
  store.set('lira-deck-game-v1-layout2-1-profiles', raw)
  store.set('lira-deck-demo-v1-layout2-1-profiles', '{')
  assert.equal(deck.bookFor().readOnly, true)
  assert.throws(() => deck.bookFor({ strict: true }))
  assert.equal(store.has(deck.bookKey), false)
  assert.equal(store.get('lira-deck-game-v1-layout2-1-profiles'), raw)
})

test('Les anciens écrans sans profil sauvegardé retrouvent Standard dans les deux modes', (t) => {
  storage(t)
  const book = profileStore(1).bookFor()
  const entry = book.entries[0]
  for (const live of [false, true]) assert.equal(sceneProfileIndex(book, { live, profile: entry.localId }), 0)
  assert.equal(lastProfilePage(entry), 0)
  entry.last = 3
  assert.equal(lastProfilePage(entry), 3)
  entry.last = 99
  assert.equal(lastProfilePage(entry), 0)
  assert.equal(lastProfilePage(undefined), 0)
})

test('Le centre de commandes refuse un profil illisible sans le remplacer', (t) => {
  const store = storage(t)
  const deck = profileStore(1)
  for (const raw of [
    '{',
    JSON.stringify({ localActions: 1, active: 0, entries: [{ layout: { pages: [] } }] })
  ]) {
    store.set(deck.bookKey, raw)
    assert.throws(() => deck.bookFor({ strict: true }))
    assert.equal(store.get(deck.bookKey), raw)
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
  const legacy = deck.bookFor()
  legacy.entries.push(structuredClone(legacy.entries[0]))
  delete legacy.nextLocalId
  for (const { layout } of legacy.entries) {
    for (const detail of layout.details) delete detail.localId
    for (const button of layout.pages.flat()) delete button.localId
  }
  for (const entry of legacy.entries) delete entry.localId
  const raw = JSON.stringify(legacy)
  store.set(deck.bookKey, raw)
  const previous = deck.bookFor({ strict: true })
  const next = deck.bookFor()
  assert.equal(store.get(deck.bookKey), raw)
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
  const previous = profileStore(3).bookFor()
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
