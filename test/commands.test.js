import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanSettings, canOpenPath, isShortcut } from '../src/main/commands.js'

test('migration et réimport des profils', () => {
  const commands = ['key', 'text', 'app', 'tool', 'url'].map(type => ({ action: { type } }))
  const profile = { license: '', licensed: true, commands: [...commands, { action: { type: 'script', detached: true } }] }
  assert.deepEqual(cleanSettings(profile), { commands })
  assert.deepEqual(cleanSettings(profile), { commands })
})
test('un seul raccourci', () => {
  for (const key of ['^+{F5}', '%a', '{ENTER}', '{+}']) assert.ok(isShortcut(key))
  for (const key of ['texte', 'a{ENTER}', '{TAB 5}', '']) assert.ok(!isShortcut(key))
})
test('refus des fichiers de scripts et des raccourcis indirects', () => {
  for (const ext of ['ps1', 'BAT', 'cmd', 'js', 'vbs', 'lnk', 'py']) assert.ok(!canOpenPath('a.' + ext))
  for (const ext of ['exe', 'PDF', 'txt']) assert.ok(canOpenPath('a.' + ext))
})
