import test from 'node:test'
import assert from 'node:assert/strict'
import { profileKeys } from '../src/renderer/src/deckKeys.js'
import { shortcutGroups } from '../src/renderer/public/deck/chords.js'
import { parseChord } from '../src/main/starcitizen/keyboard.js'

test('Les choix hors jeu sont uniques et valides pour le pilote clavier', () => {
  const keys = shortcutGroups.flatMap((group) => group.names)
  assert.equal(keys.length, new Set(keys).size)
  for (const key of keys) assert.equal(parseChord(key)?.name, key)
  for (const key of ['G', 'CTRL+G', 'SHIFT+F12', 'ALT+N', 'CTRL+SHIFT+TAB']) assert.ok(keys.includes(key))
  for (const key of ['ALT+F4', 'ALT+TAB', 'G,N']) assert.ok(!keys.includes(key))
})

test('Suggestion limitée au profil de jeu enregistré du cockpit choisi', () => {
  const pages = [
    [{ manualKey: 'G' }, { manualKey: 'G' }, { mechanism: 'lamp', manualKey: 'X' }],
    [
      { mechanism: 'dial', manualKey: 'L', minus: { manualKey: 'CTRL+L' } },
      { mechanism: 'selector', steps: 3, positions: { 1: { manualKey: 'N' }, 4: { manualKey: 'O' } } },
      { gameAction: 'lights', manualKey: 'K' },
      { chord: 'U' }
    ]
  ]
  const book = {
    active: 1,
    localActions: 1,
    entries: [{ layout: { pages: [[{ manualKey: 'P' }]] } }, { layout: { pages } }]
  }
  const storage = {
    getItem: (key) => (key === 'lira-deck-game-v1-layout2-2-profiles' ? JSON.stringify(book) : null)
  }
  assert.deepEqual(profileKeys(storage, 2), ['G', 'L', 'CTRL+L', 'N'])
  assert.deepEqual(profileKeys(storage, 1), [])
  delete book.localActions
  assert.deepEqual(profileKeys(storage, 2), [])
  assert.deepEqual(profileKeys({ getItem: () => '{invalid' }, 2), [])
})
