import { spawn } from 'node:child_process'
import { phraseKey } from '../shared/deckVoice.js'

// Reconnaissance des commandes par Windows, sur ce PC. Un petit programme livré avec
// Lira Deck reçoit la liste des phrases et le son du micro ; rien ne part en ligne.
const pack = (text) => Buffer.from(text).toString('base64')
const unpack = (text) => Buffer.from(text, 'base64').toString()

export const missingSpeech = {
  fr: 'La reconnaissance vocale en français manque dans Windows. Ajoute-la depuis Réglages → Micro.',
  en: 'La reconnaissance vocale en anglais manque dans Windows. Ajoute-la depuis Réglages → Micro.'
}
const noEngine = 'Le moteur vocal de Windows ne répond pas. Relance Lira Deck ou choisis un service en ligne.'

// Durée de la voix dans un WAV mono 16 bits, silences et bruit de fond exclus.
export function spokenSeconds(wav, rate = 16000) {
  const step = Math.round(rate / 50)
  const levels = []
  for (let at = 44; at + step * 2 <= wav.length; at += step * 2) {
    let sum = 0
    for (let i = 0; i < step; i++) sum += (wav.readInt16LE(at + i * 2) / 32768) ** 2
    levels.push(Math.sqrt(sum / step))
  }
  if (!levels.length) return 0
  const sorted = [...levels].sort((a, b) => a - b)
  const floor = Math.max(sorted[Math.floor(levels.length * 0.1)] * 2.5, sorted[Math.floor(levels.length * 0.95)] * 0.12)
  return levels.filter((level) => level > floor).length / 50
}

// Sans leurre, le moteur rapproche tout son d’une commande. Une confiance trop basse
// ou une voix bien plus longue que la commande reconnue vaut « rien entendu ».
export const minConfidence = 0.25
export const minCover = 0.8
export const trusted = (confidence, seconds, spoken) =>
  confidence >= minConfidence && seconds >= spoken * minCover

export function createEar(file, { start = spawn, wait = 6000 } = {}) {
  let engine = null
  let queue = Promise.resolve()

  function stop() {
    const { child } = engine ?? {}
    engine = null
    child?.kill()
  }

  function open(language) {
    if (engine?.language === language) return engine
    stop()
    const child = start(file, [language], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })
    const own = { child, language, loaded: null, lines: [], waiting: null }
    engine = own
    let rest = ''
    const give = (line) => {
      const take = own.waiting
      own.waiting = null
      if (take) take(line)
      else own.lines.push(line)
    }
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (text) => {
      const lines = (rest + text).split('\n')
      rest = lines.pop()
      for (const line of lines) give(line.split('\t'))
    })
    const lost = () => {
      if (engine === own) engine = null
      give(null)
    }
    child.on('error', lost)
    child.on('close', lost)
    child.stdin.on('error', () => {})
    own.next = () =>
      new Promise((resolve) => {
        if (own.lines.length) return resolve(own.lines.shift())
        const timer = setTimeout(() => {
          own.waiting = null
          resolve(null)
          if (engine === own) stop()
        }, wait)
        own.waiting = (line) => {
          clearTimeout(timer)
          resolve(line)
        }
      })
    own.ready = own.next()
    return own
  }

  async function ready(language) {
    const own = open(language)
    const answer = await own.ready
    if (answer?.[0] === 'missing') {
      if (engine === own) stop()
      throw Error(missingSpeech[language])
    }
    if (answer?.[0] !== 'ready') throw Error(noEngine)
    return own
  }

  async function listen(wav, { language, wake = '', phrases }) {
    const own = await ready(language)
    const list = pack(wake) + '\t' + pack(phrases.join('\n'))
    if (own.loaded !== list) {
      own.child.stdin.write('phrases\t' + list + '\n')
      if ((await own.next())?.[0] !== 'phrases') {
        if (engine === own) stop()
        throw Error(noEngine)
      }
      own.loaded = list
    }
    own.child.stdin.write('wav\t1\t' + wav.toString('base64') + '\n')
    const [kind, , confidence, seconds, text] = (await own.next()) ?? []
    if (kind === 'none') return ''
    if (kind !== 'heard') throw Error(noEngine)
    return trusted(Number(confidence), Number(seconds), spokenSeconds(wav)) ? unpack(text) : ''
  }

  // Une prise à la fois : le programme répond dans l’ordre des demandes.
  function enqueue(job) {
    const result = queue.then(job)
    queue = result.catch(() => {})
    return result
  }

  return {
    check: (language) => enqueue(() => ready(language).then(() => true)),
    hear: (wav, options) => enqueue(() => listen(wav, options)),
    stop
  }
}

// La fenêtre envoie ses phrases ; tout ce qui n’en est pas une est écarté.
export function heardOptions(settings, { phrases, wake } = {}) {
  const list = (Array.isArray(phrases) ? phrases : [])
    .filter((phrase) => phraseKey(phrase))
    .map((phrase) => phrase.trim().replace(/\s+/gu, ' '))
  if (!list.length) throw Error('Aucune phrase à reconnaître. Ajoute une commande dans « Boutons et voix ».')
  return {
    language: settings.language === 'en' ? 'en' : 'fr',
    wake: phraseKey(wake) ? wake.trim() : '',
    phrases: [...new Set(list)].slice(0, 4096)
  }
}
