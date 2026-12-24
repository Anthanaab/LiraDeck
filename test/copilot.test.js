import test from 'node:test'
import assert from 'node:assert/strict'
import { dictionary, phraseKey, chatIntent } from '../src/shared/deckVoice.js'
import { chooseLine, effective, replaceProfile, exported, imported, standard } from '../src/shared/copilot.js'
import { createVoice } from '../src/main/starcitizen/voice.js'
import {
  readProfiles,
  readWake,
  wakeStorage,
  phrasesOnly,
  prepareReplies
} from '../src/renderer/src/lib/copilot.js'
import { micShortcut } from '../src/main/microphone.js'
const row = {
  action: 'v_lights',
  phrase: 'Phares',
  aliases: ['Active les feux', 'Éclairage'],
  accepted: ['Reçu.', 'Bien reçu.'],
  refused: ['Refus du jeu.']
}
const gear = { action: 'v_gear', phrase: 'Sors le train' }
const words = (profiles) => dictionary(effective(profiles, 2, 'DRK'))
test('Variantes complètes, héritage par action et contrôle des doublons après fusion', () => {
  let profiles = replaceProfile([], 0, '', [row, gear])
  assert.equal(words(profiles).get(phraseKey('Active les feux !')), row.action)
  assert.deepEqual(chatIntent(words(profiles), 'Nova', 'Nova, Éclairage.'), { action: row.action })
  assert.equal(chatIntent(words(profiles), 'Nova', 'Nova active les feux si possible').action, null)
  assert.throws(() => replaceProfile(profiles, 2, '', [{ ...gear, aliases: ['éclairage'] }]))
  profiles = replaceProfile(profiles, 2, '', [{ ...gear, phrase: 'Train bas' }])
  profiles = replaceProfile(profiles, 2, 'DRK', [{ action: row.action, phrase: 'Projecteur' }])
  assert.equal(words(profiles).get('train bas'), gear.action)
  assert.equal(words(profiles).get('phares'), undefined)
  assert.equal(words(profiles).get('projecteur'), row.action)
  assert.equal(effective(profiles, 1, 'DRK')[1].phrase, gear.phrase)
  assert.equal(effective(profiles, 2, 'AUTRE')[0].phrase, row.phrase)
  assert.throws(() => replaceProfile(profiles, 2, '', [{ ...gear, phrase: 'Projecteur' }]))
  assert.equal(words(replaceProfile(profiles, 2, 'DRK', [])).get('phares'), row.action)
})
test('Import limité aux textes et identifiants, sans droits, scripts, touches ou jetons', () => {
  const unsafe = { ...row, script: 'forbidden', enabled: true, chord: 'X', token: 'private' }
  const output = exported([unsafe])
  assert.deepEqual(imported(output), [row])
  assert.deepEqual(imported(JSON.stringify({ format: 'lira-voice-1', rows: [unsafe] })), [row])
  assert.deepEqual(phrasesOnly([row]), [{ action: row.action, phrase: row.phrase, aliases: row.aliases }])
  for (const obj of [
    { aliases: ['PHARES'] },
    { phrase: '  ' },
    { action: 'a b' },
    { aliases: [23] },
    { accepted: ['<speak>'] },
    { refused: Array(7).fill('non') }
  ])
    assert.throws(() => imported(JSON.stringify({ format: 'lira-voice-1', rows: [{ ...row, ...obj }] })))
  assert.throws(() => imported('{}'))
  assert.throws(() => imported(' '.repeat(512001)))
})
test('0.1.48 vers 0.1.49, profil commun et mot d’appel', () => {
  const store = new Map([
    ['lira-deck-voice-v1', JSON.stringify([gear])],
    ['lira-deck-chat-wake-v1', 'Nova']
  ])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => store.get(k) ?? null }
  })
  assert.equal(words(readProfiles()).get('sors le train'), gear.action)
  assert.equal(readWake(), 'Nova')
  store.set(wakeStorage, 'Mira')
  assert.equal(readWake(), 'Mira')
})
test('Réponses alternées et refus explicite uniquement, aucun succès présumé', () => {
  const state = new Map()
  for (const value of ['Reçu.', 'Bien reçu.', 'Reçu.'])
    assert.equal(chooseLine(row, 'Action acceptée', state), value)
  assert.equal(chooseLine(row, 'Action bloquée par le jeu', state), row.refused[0])
  assert.equal(chooseLine(row, 'Commande verrouillée', state), standard[1])
  for (const result of ['Résultat inconnu', 'Réponse absente ou action refusée'])
    assert.equal(chooseLine(row, result, state), standard[2])
})
test('La synthèse prépare le texte avant la prise, sans transmettre le résultat du jeu', async () => {
  const requests = []
  globalThis.window = {
    api: {
      tts: {
        speak: async (lines) => {
          requests.push(...lines)
          return { ok: false }
        }
      }
    }
  }
  const speaker = prepareReplies([row], { engine: 'ship', ship: 'doux', language: 'fr-FR' })
  await new Promise((resolve) => setImmediate(resolve))
  const expected = [...standard, ...row.accepted, ...row.refused]
  assert.deepEqual(requests, expected)
  let failed = 0
  await speaker.say(row.action, 'Action bloquée par le jeu', () => failed++)
  assert.equal(failed, 1)
  assert.deepEqual(requests, expected)
  speaker.dispose()
})
test('Une seule demande pour une variante, retour visuel lié à la session', async () => {
  let time = 0,
    sendCount = 0,
    resolve,
    session
  const reports = []
  const voice = createVoice(
    () => session,
    () => time,
    (...args) => reports.push(args)
  )
  for (const locked of [false, true]) {
    session = {
      allows: (a) => a === row.action,
      send: () => {
        sendCount++
        return new Promise((ok) => (resolve = ok))
      }
    }
    assert(voice.arm([row], 'Nova'))
    const id = voice.begin()
    time += 600
    assert(voice.finish(id))
    const req = { id, text: 'Nova, active les feux' }
    const pending = voice.submit(req)
    assert.equal(await voice.submit(req), 'Commande verrouillée')
    if (locked) session = null
    resolve('Action acceptée')
    assert.equal(await pending, locked ? 'Commande verrouillée' : 'Action acceptée')
  }
  assert.equal(sendCount, 2)
  assert.deepEqual(reports, [[row.action, 'Action acceptée']])
})
test('Maintien micro limité à la touche choisie, répétitions ignorées et annulation', () => {
  const edges = [],
    keys = []
  let tick,
    pressed = false
  const timers = {
    setInterval: (fn) => {
      tick = fn
      return 1
    },
    clearInterval: () => (tick = null)
  }
  const hook = micShortcut(
    'Control+Shift+F8',
    true,
    (edge) => edges.push(edge),
    (key) => {
      keys.push(key)
      return pressed
    },
    timers
  )
  pressed = true
  hook.press()
  hook.press()
  tick()
  assert.deepEqual(edges, ['down'])
  pressed = false
  tick()
  assert.deepEqual(edges, ['down', 'up'])
  hook.press()
  pressed = true
  hook.press()
  hook.dispose()
  assert.equal(tick, null)
  assert.deepEqual(edges, ['down', 'up', 'down', 'cancel'])
  // F8, Ctrl et Majuscule : aucune autre touche n’est lue.
  assert.deepEqual([...new Set(keys)].sort(), [119, 16, 17])
  assert.throws(() =>
    micShortcut(
      'Unknown',
      true,
      () => {},
      () => true,
      timers
    )
  )
  // Sous Windows la vraie lecture démarre : l’arrêter, sinon les tests ne se terminent pas.
  const global = micShortcut('F8', false, (e) => edges.push(e))
  global.press()
  global.dispose()
  assert.equal(edges.at(-1), 'toggle')
})
