import test from 'node:test'
import assert from 'node:assert/strict'
import { cardPanels, powerKeys } from '../src/renderer/public/deck/cards.js'
import { isModule, moduleGroups, originalModules } from '../src/renderer/public/deck/modules.js'
import { readings } from '../src/renderer/public/deck/profiles.js'
import { powerNames } from '../src/renderer/public/deck/systems.js'
import { readyActions } from '../src/shared/readyCommands.js'

test('Cartes · chaque écran se trouve une seule fois dans la liste d’ajout', () => {
  const listed = Object.values(moduleGroups).flat()
  const known = [...readings.keys()].filter(isModule)
  assert.deepEqual([...listed].sort((a, b) => a - b), known)
})

test('Cartes · l’énergie est la première de la liste et visible en combat', () => {
  assert.equal(readings[moduleGroups['Énergie et carburant'][0]][0], 'Énergie')
  assert(originalModules().views.combat[5])
})

test('Cartes · les touches d’énergie visent de vrais circuits et de vraies actions', () => {
  assert(cardPanels[5])
  for (const [circuit, [, , action]] of Object.entries(powerKeys)) {
    assert(Object.hasOwn(powerNames, circuit))
    assert(readyActions.includes(action), action)
  }
})
