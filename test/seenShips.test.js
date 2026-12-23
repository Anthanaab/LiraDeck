import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { seenShips } from '../src/main/starcitizen/seenShips.js'

test('Vaisseau inconnu piloté · gardé après redémarrage, sans simulation ni vaisseau déjà listé', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'lira-ships-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'ships.json')
  const ships = seenShips(path)
  const fly = (model, name, more) => ships.observe({ status: 'Flux actif', simulation: false, model, name, ...more })
  fly('TEST_Demo', 'Essai Démo', { simulation: true })
  fly('TEST_Demo', 'Essai Démo', { status: 'Déconnecté' })
  fly('DRAK_Cutlass_Black', 'Drake Cutlass Black')
  fly(null, null)
  assert.deepEqual(ships.list(), [])
  fly('TEST_Nebula', 'Essai Nebula')
  fly('TEST_Nebula', 'Essai Nebula')
  fly('TEST_Sans_Nom', '')
  assert.deepEqual(ships.list(), ['Essai Nebula', 'TEST_Sans_Nom'])
  assert.deepEqual(seenShips(path).list(), ships.list())
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), ships.list())
  writeFileSync(path, JSON.stringify(['Aegis Gladius', 'Essai Nebula', 4]))
  assert.deepEqual(seenShips(path).list(), ['Essai Nebula'])
  writeFileSync(path, 'illisible')
  assert.deepEqual(seenShips(path).list(), [])
})
