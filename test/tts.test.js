import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { shipReader } from '../src/main/tts.js'
import { voiceChoice, prepareSpeech, speak, stopSpeech } from '../src/renderer/src/lib/speech.js'
import { prepareReplies } from '../src/renderer/src/lib/copilot.js'
import { makeT } from '../src/renderer/src/lib/i18n.js'
import { alertSettings } from '../src/shared/flightAlerts.js'
import { flightReport } from '../src/shared/flightReports.js'
import { shipLines, shipVoices } from '../src/shared/shipVoice.js'

const read = shipReader('resources/voices')

test('Chaque voix livrée contient toutes les phrases, dans les deux langues', () => {
  for (const voice of Object.keys(shipVoices))
    for (const language of ['fr', 'en']) {
      const path = 'resources/voices/' + voice + '-' + language
      const index = JSON.parse(readFileSync(path + '.json', 'utf8'))
      const sound = readFileSync(path + '.mp3s')
      assert.deepEqual(Object.keys(index).sort(), [...shipLines(makeT(language), language).keys()].sort())
      let end = 0
      for (const [id, [start, length]] of Object.entries(index)) {
        assert.equal(start, end, id)
        // Trame MP3 : les extraits se lisent bout à bout.
        assert.equal(sound.readUInt16BE(start) & 0xffe0, 0xffe0)
        assert(length > 1500, id)
        end += length
      }
      assert.equal(end, sound.length)
    }
})

test('Les pourcentages sont lus à l’unité près, un texte du joueur ne l’est jamais à moitié', () => {
  const size = (lines, language = 'fr') => read(lines, 'ordinateur', language)?.length
  assert(size(['Train rentré, bonne route.', '17 %.']) > size(['Train rentré, bonne route.']))
  assert.equal(size(['Bouclier gauche à 17 %.']), size(['Bouclier gauche 17 %']))
  assert.equal(size(['Bouclier gauche à 17 %.', 'Train rentré, bonne route.']), size(['Bouclier gauche à 17 %.']) + size(['Train rentré, bonne route.']))
  for (let level = 0; level <= 100; level++) {
    for (const [language, t] of [['fr', makeT('fr')], ['en', makeT('en')]])
      for (const { text } of Object.values(alertSettings()).filter((row) => row.text?.includes('{niveau}')))
        assert(size([t(text).replace('{niveau}', level).replace('{face}', t('avant'))], language), text)
  }
  assert.equal(read(['Train rentré, bonne route.', 'Salut pilote.'], 'ordinateur', 'fr'), null)
  assert.equal(read(['Salut pilote. Train rentré, bonne route.'], 'ordinateur', 'fr'), null)
  assert.equal(read(['Hydrogène à 101 %.'], 'ordinateur', 'fr'), null)
  assert.equal(read([], 'ordinateur', 'fr'), null)
  assert.deepEqual(read(['Train rentré, bonne route.'], '../../package', 'fr'), read(['Train rentré, bonne route.'], 'ordinateur', 'fr'))
})

test('Le copilote lit ses bilans avec la voix du vaisseau', () => {
  const data = { status: 'Flux actif', hydrogen: 0.72, quantum: 0.38, health: 0.98, shield: null, faceCount: 4, faces: [1, 0.9, 0, 0.5] }
  for (const kind of ['status', 'fuel', 'shields'])
    for (const simulation of [false, true])
      assert(read([flightReport(kind, { ...data, simulation })], 'doux', 'fr'), flightReport(kind, data))
  assert(read([flightReport('status', null)], 'doux', 'fr'))
})

function mockSpeech(t) {
  const previous = globalThis.window
  const lines = [],
    voices = [
      { name: 'Cloud', localService: false, lang: 'fr-FR' },
      { name: 'Local EN', localService: true, lang: 'en-US' }
    ]
  globalThis.window = {
    api: {
      tts: {
        speak: async (lines, voice, language) => {
          const sound = read(lines, voice, language)
          return sound ? { ok: true, dataUrl: 'data:audio/mpeg;base64,' + sound.toString('base64') } : { ok: false }
        }
      }
    },
    speechSynthesis: {
      getVoices: () => voices,
      speak(utterance) {
        lines.push([utterance.voice.name, utterance.text])
        queueMicrotask(() => utterance.onend?.())
      },
      cancel() {}
    },
    SpeechSynthesisUtterance: class {
      constructor(text) {
        this.text = text
      }
    }
  }
  t.after(() => {
    stopSpeech()
    globalThis.window = previous
  })
  return { lines, voices }
}
const settings = (voice, language = 'fr') => ({ language, voice: { engine: 'ship', ship: 'intercom', ...voice } })

test('La voix du vaisseau lit les phrases livrées, Windows lit les textes du joueur', async (t) => {
  const { lines, voices } = mockSpeech(t)
  const voice = voiceChoice(settings())
  assert.match(await prepareSpeech('Train rentré, bonne route.', voice), /^data:audio\/mpeg/)
  await assert.rejects(prepareSpeech('Salut pilote.', voice), /Windows indisponible/)
  voices.push({ localService: true, lang: 'fr-FR', name: 'Local FR' })
  assert.match(await speak('Salut pilote.', voice), /Local FR/)
  assert.deepEqual(lines, [['Local FR', 'Salut pilote.']])
  const delayed = speak('Trop tard', voice)
  stopSpeech()
  await delayed
  assert.equal(lines.length, 1)
})

test('Une lecture interrompue se termine sans erreur', async (t) => {
  mockSpeech(t)
  const previous = globalThis.Audio
  t.after(() => (globalThis.Audio = previous))
  globalThis.Audio = class {
    async play() {}
    pause() {}
    set src(_) {
      this.onerror?.()
    }
  }
  const reading = speak('Train rentré, bonne route.', voiceChoice(settings()))
  await new Promise((resolve) => setImmediate(resolve))
  stopSpeech()
  assert.equal(await reading, undefined)
})

test('Windows reste local pour les lectures et les confirmations, même si la voix choisie disparaît', async (t) => {
  const { lines, voices } = mockSpeech(t)
  window.api.tts.speak = () => assert.fail('voix du vaisseau appelée')
  voices.push({ localService: true, lang: 'fr-FR', name: 'Locale' })
  const voice = voiceChoice(settings({ engine: 'windows', windowsVoice: 'Locale', windowsRate: 0.9 }))
  assert.equal((await prepareSpeech('Texte', voice)).rate, 0.9)
  await speak('**Lecture** locale.', voice)
  const replies = prepareReplies([{ action: 'v_lights', accepted: ['Reçu.'], refused: [] }], voice)
  await replies.say('v_lights', 'Action acceptée', () => assert.fail())
  replies.dispose()
  assert.deepEqual(lines, [
    ['Locale', 'Lecture locale.'],
    ['Locale', 'Reçu.']
  ])
  voices.pop()
  await assert.rejects(speak('Privé.', voice), /Windows indisponible/)
  await assert.rejects(speak('Privé.', { ...voice, name: 'Cloud' }), /Windows indisponible/)
})
