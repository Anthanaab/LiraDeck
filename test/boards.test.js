import test from 'node:test'
import assert from 'node:assert/strict'
import { profileStore, standardBook } from '../src/renderer/public/deck/profiles.js'
import { matchProfile } from '../src/renderer/public/deck/workshop.js'
import * as boards from '../src/renderer/public/deck/boards.js'

function storage(t) {
  const store = new Map()
  const localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
    key: (i) => [...store.keys()][i] ?? null,
    get length() {
      return store.size
    }
  }
  for (const [key, value] of Object.entries({ window: {}, localStorage })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => (old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]))
  }
  return store
}
const names = (opened) => boards.listBoards(opened).map(({ slot, name }) => slot + ' ' + name)

test('Au premier lancement, un seul écran avec le tableau de vol, sans rien écrire', (t) => {
  const store = storage(t)
  assert.deepEqual(names(), ['1 Tableau de vol'])
  assert.deepEqual(names([3]), ['1 Tableau de vol', '3 Tableau de vol'])
  assert.equal(boards.freeScreen([2]), 3)
  assert.equal(store.size, 0)
})

test('Les anciens profils apparaissent tels quels, écran par écran', (t) => {
  const store = storage(t)
  store.set('lira-deck-game-v1-layout2-4-profiles', JSON.stringify(standardBook()))
  assert.deepEqual(names(), ['1 Tableau de vol', '4 Standard'])
})

test('Créer, associer, copier et supprimer sans toucher aux autres tableaux', (t) => {
  const store = storage(t)
  store.set(profileStore(1).bookKey, JSON.stringify(standardBook()))
  const models = boards.boardModels()
  const minage = models.find(({ name }) => name === 'Minage').catalogId
  const made = boards.createBoard({ slot: 1, model: minage, name: 'Mine', theme: 'drake', ships: ['Argo MOLE', 'MISC Prospector'] })
  let list = boards.listBoards()
  assert.deepEqual(list.map((b) => [b.name, b.active, b.theme]), [
    ['Standard', false, 'auto'],
    ['Mine', true, 'drake']
  ])
  const book = () => profileStore(1).bookFor()
  assert.equal(matchProfile(book().entries, 'ARGO_MOLE'), 1)
  assert.equal(matchProfile(book().entries, 'Prospector'), 1)
  assert.equal(matchProfile(book().entries, 'Gladius'), -1)

  // Un vaisseau passe d’un tableau à l’autre, jamais aux deux.
  boards.editBoard(list[0], { name: 'Mine', theme: 'inconnu', ships: ['Argo MOLE'] })
  list = boards.listBoards()
  assert.deepEqual(list.map((b) => [b.name, b.ships.join(), b.theme]), [
    ['Mine (2)', 'Argo MOLE', 'auto'],
    ['Mine', 'MISC Prospector', 'drake']
  ])

  const source = book()
  source.entries[1].layout.pages[0][0].gameAction = 'v_test'
  store.set(profileStore(1).bookKey, JSON.stringify(source))
  const copy = boards.copyBoard(made, { to: 2, fresh: true, name: 'Mine · copie' })
  assert.deepEqual(names(), ['1 Mine (2)', '1 Mine', '2 Mine · copie'])
  const [copied] = profileStore(2).bookFor().entries
  assert.equal(copied.layout.pages[0][0].gameAction, 'v_test')
  assert.equal(copied.ships, undefined)

  assert.throws(() => boards.removeBoard({ slot: 1, id: 9999 }))
  boards.removeBoard(copy)
  assert.deepEqual(boards.usedScreens(), [1])
  boards.removeBoard(made)
  list = boards.listBoards()
  assert.deepEqual(list.map((b) => [b.name, b.active, b.only]), [['Mine (2)', true, true]])
  assert.throws(() => boards.removeBoard(list[0]))
})

test('Une ancienne association unique reste valable, puis rejoint la nouvelle liste', (t) => {
  const store = storage(t)
  const book = standardBook()
  book.entries[0].model = 'Vulture'
  store.set(profileStore(1).bookKey, JSON.stringify(book))
  const [board] = boards.listBoards()
  assert.deepEqual(board.ships, ['Drake Vulture'])
  boards.editBoard(board, { name: board.name, theme: board.theme, ships: ['Vulture', 'Aegis Gladius'] })
  const [entry] = profileStore(1).bookFor().entries
  assert.equal(entry.model, undefined)
  assert.deepEqual(entry.ships, ['Vulture', 'Aegis Gladius'])
})

test('Ouvrir un tableau le garde affiché malgré le rappel du vaisseau en vol', (t) => {
  storage(t)
  const [board] = boards.listBoards()
  assert.equal(boards.recentlyOpened(1), false)
  boards.showBoard(board)
  assert.equal(boards.recentlyOpened(1), true)
  assert.equal(boards.recentlyOpened(2), false)
})
