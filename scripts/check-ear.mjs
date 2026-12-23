// Vérifie le moteur vocal de Windows sur le programme installé : une voix Windows
// prononce une commande puis une phrase quelconque. Aucun micro, aucun envoi.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEar } from '../src/main/stt-windows.js'
import { readyActions, readyPhrases } from '../src/shared/readyCommands.js'

const dir = mkdtempSync(join(tmpdir(), 'lira-ear-'))
function say(name, text) {
  const file = join(dir, name + '.wav')
  execFileSync('powershell', [
    '-NoProfile',
    '-Command',
    `Add-Type -AssemblyName System.Speech
    $voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $voice.SelectVoiceByHints('NotSet', 'NotSet', 0, [Globalization.CultureInfo]'en-US')
    $format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, 'Sixteen', 'Mono')
    $voice.SetOutputToWaveFile('${file}', $format)
    $voice.Speak('${text}')
    $voice.Dispose()`
  ])
  // L’en-tête de Windows compte deux octets de plus que celui de Lira Deck.
  const wav = readFileSync(file)
  const data = wav.subarray(wav.indexOf('data') + 8)
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + data.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(1, 22)
  head.writeUInt32LE(16000, 24)
  head.writeUInt32LE(32000, 28)
  head.writeUInt16LE(2, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36)
  head.writeUInt32LE(data.length, 40)
  return Buffer.concat([head, data])
}
const ear = createEar('dist/win-unpacked/resources/LiraEcoute.exe', { wait: 20000 })
const phrases = readyActions.flatMap((action) => readyPhrases(action, 'en'))
const options = { language: 'en', wake: 'Lira', phrases }
try {
  for (const text of ['Turn on the lights', 'Lock the doors', 'Landing gear'])
    assert.equal(await ear.hear(say(text.replaceAll(' ', '-'), text), options), text)
  const other = say('other', 'Wait for me, I will be back in two minutes with some food')
  assert.equal(await ear.hear(other, options), '')
  console.log('Moteur vocal Windows : 3 commandes reconnues, phrase quelconque écartée.')
} finally {
  ear.stop()
}
