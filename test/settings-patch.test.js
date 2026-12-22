import test from 'node:test'
import assert from 'node:assert/strict'
import { settingsDiff, applySettingsPatch } from '../src/shared/settingsPatch.js'

const base = { model: 'a', spotify: { clientId: '', refreshToken: 'ancien' }, personas: [{ id: 'lira' }] }

test('Seules les valeurs changées partent à l’enregistrement', () => {
  assert.equal(settingsDiff(base, structuredClone(base)), null)
  const draft = structuredClone(base)
  draft.spotify.clientId = 'mon-id'
  assert.deepEqual(settingsDiff(base, draft), { spotify: { clientId: 'mon-id' } })
})

test('Un écran resté ouvert n’écrase pas un jeton renouvelé entre-temps', () => {
  const current = { ...base, spotify: { clientId: '', refreshToken: 'nouveau' } }
  assert.deepEqual(applySettingsPatch(current, { spotify: { clientId: 'mon-id' } }).spotify, {
    clientId: 'mon-id',
    refreshToken: 'nouveau'
  })
  assert.equal(base.spotify.refreshToken, 'ancien')
})

test('Les listes sont remplacées en entier et une valeur peut être vidée', () => {
  const draft = { ...base, model: '', personas: [] }
  const patch = settingsDiff(base, draft)
  assert.deepEqual(patch, { model: '', personas: [] })
  assert.deepEqual(applySettingsPatch(base, patch), draft)
})

test('Une clé spéciale est ignorée', () => {
  applySettingsPatch({}, JSON.parse('{"__proto__":{"touche":1}}'))
  assert.equal({}.touche, undefined)
})
