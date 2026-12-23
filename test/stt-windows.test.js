import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { createEar, heardOptions, missingSpeech, spokenSeconds, trusted } from '../src/main/stt-windows.js'
import { questionPhrases, displayIntent, reportIntent } from '../src/shared/flightReports.js'

const wav = (voiced, silent = 1) => {
  const count = Math.round((voiced + silent) * 16000)
  const sound = Buffer.alloc(44 + count * 2)
  for (let i = 0; i < voiced * 16000; i++) sound.writeInt16LE(Math.round(9000 * Math.sin(i / 8)), 44 + i * 2)
  return sound
}
// Faux programme : répond ligne par ligne comme LiraEcoute.exe.
function fake(answers) {
  const calls = []
  const start = (file, args) => {
    const child = new EventEmitter()
    child.stdin = new PassThrough()
    child.stdout = new PassThrough()
    child.kill = () => calls.push('arrêt')
    calls.push(args[0])
    let rest = ''
    child.stdin.on('data', (text) => {
      const lines = (rest + text).split('\n')
      rest = lines.pop()
      for (const line of lines) {
        const [kind, wake, phrases] = line.split('\t')
        calls.push(kind)
        if (kind === 'phrases') {
          calls.push(Buffer.from(wake, 'base64').toString(), Buffer.from(phrases, 'base64').toString())
          child.stdout.write('phrases\t1\n')
        } else child.stdout.write(answers.wav + '\n')
      }
    })
    child.stdout.write(answers.start + '\n')
    return child
  }
  return { start, calls }
}
const heard = (confidence, seconds, text) =>
  ['heard', '1', confidence, seconds, Buffer.from(text).toString('base64')].join('\t')
const options = { language: 'fr', wake: 'Lira', phrases: ['Allume les phares'] }

test('Windows · une seule liste envoyée, texte rendu avec ses accents', async () => {
  const { start, calls } = fake({ start: 'ready\tfr-FR', wav: heard('0.6', '1', 'Éteins les phares') })
  const ear = createEar('ear', { start })
  assert.equal(await ear.hear(wav(1), options), 'Éteins les phares')
  assert.equal(await ear.hear(wav(1), options), 'Éteins les phares')
  assert.deepEqual(calls, ['fr', 'phrases', 'Lira', 'Allume les phares', 'wav', 'wav'])
  await ear.hear(wav(1), { ...options, language: 'en' })
  assert.deepEqual(calls.slice(6, 8), ['arrêt', 'en'])
  ear.stop()
})

test('Windows · doute, silence et module absent ne donnent jamais une commande', async () => {
  const say = (line, sound = wav(1)) =>
    createEar('ear', { start: fake({ start: 'ready\tfr-FR', wav: line }).start }).hear(sound, options)
  assert.equal(await say(heard('0.1', '1', 'Phares')), '')
  assert.equal(await say(heard('0.6', '0.5', 'Phares'), wav(3)), '')
  assert.equal(await say('none\t1'), '')
  await assert.rejects(say('error\t1\t'), /ne répond pas/)
  const missing = createEar('ear', { start: fake({ start: 'missing\tfr' }).start })
  await assert.rejects(missing.hear(wav(1), options), { message: missingSpeech.fr })
  const silent = createEar('ear', { start: fake({ start: '' }).start, wait: 20 })
  await assert.rejects(silent.check('fr'), /ne répond pas/)
  // Programme introuvable : message clair, sans arrêt de l’application.
  await assert.rejects(createEar('/introuvable/LiraEcoute.exe').check('fr'), /ne répond pas/)
})

test('Windows · durée de voix mesurée sans les silences', () => {
  assert(Math.abs(spokenSeconds(wav(1.5, 2)) - 1.5) < 0.1)
  assert.equal(spokenSeconds(Buffer.alloc(44)), 0)
  assert(trusted(0.5, 1, 1.2))
  assert(!trusted(NaN, 1, 1))
})

test('Windows · seules des phrases valides partent au moteur', () => {
  assert.deepEqual(
    heardOptions({ language: 'fr' }, { phrases: ['Phares ', 'Phares', '', 4, 'a\tb<'], wake: 'Lira\n' }),
    { language: 'fr', wake: 'Lira', phrases: ['Phares'] }
  )
  assert.throws(() => heardOptions({}, {}), /Aucune phrase/)
})

test('Windows · chaque question annoncée est comprise par le copilote', () => {
  for (const line of questionPhrases) assert(displayIntent('Lira', line) || reportIntent('Lira', line), line)
})
