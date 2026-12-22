import { cleanForSpeech } from '../../../shared/cleanForSpeech.js'

export function voiceChoice(settings) {
  const voice = settings.voice
  return {
    engine: voice?.engine === 'windows' ? 'windows' : 'ship',
    ship: voice?.ship,
    rate: Number.isFinite(voice?.windowsRate) ? Math.max(0.75, Math.min(1.25, voice.windowsRate)) : 1,
    name: voice?.windowsVoice || '',
    language: settings.language === 'en' ? 'en-US' : 'fr-FR'
  }
}

// Extrait de la voix du vaisseau, ou null si une ligne n'est pas enregistrée.
export async function shipSpeech(lines, voice) {
  if (voice.engine !== 'ship') return null
  const res = await window.api.tts.speak(lines, voice.ship, voice.language.slice(0, 2))
  return res?.ok ? res.dataUrl : null
}

export function systemVoices() {
  return Array.from(window.speechSynthesis?.getVoices() || []).filter((v) => v.localService === true)
}

export const speechEvents = new EventTarget()
let generation = 0
let localReading = null
let currentAudio = null // lecture ponctuelle en cours

function stopCurrentAudio() {
  if (currentAudio) {
    const audio = currentAudio
    currentAudio = null
    audio.onerror = null
    audio.pause()
    audio.onended?.() // libère la lecture interrompue
    audio.src = ''
  }
}

export function stopSpeech() {
  generation++
  localReading?.cancel()
  stopCurrentAudio()
}

// Une voix système doit être explicitement locale et de la bonne langue.
// Ne jamais laisser le navigateur choisir une voix distante par défaut.
export const speaking = () => !!(localReading || currentAudio)
export async function localVoice(voice, selected = '') {
  if (!window.SpeechSynthesisUtterance) return
  const locale = (voice || 'fr-FR').split('-').slice(0, 2).join('-').toLowerCase()
  const speech = window.speechSynthesis
  if (!speech) return
  if (!speech.getVoices().length && speech.addEventListener) {
    // Sous Windows la première lecture peut précéder le chargement des voix.
    await new Promise((resolve) => {
      const timer = setTimeout(done, 500)
      function done() {
        clearTimeout(timer)
        speech.removeEventListener('voiceschanged', done)
        resolve()
      }
      speech.addEventListener('voiceschanged', done)
    })
  }
  const voices = systemVoices()
  if (selected) return voices.find((v) => (v.voiceURI || v.name) === selected)
  return (
    voices.find((v) => v.lang.toLowerCase() === locale) ||
    voices.find((v) => v.lang.toLowerCase().split('-')[0] === locale.split('-')[0])
  )
}

// Les phrases livrées utilisent la voix choisie. Windows lit les textes du joueur.
export async function prepareSpeech(text, voice) {
  const line = cleanForSpeech(text)
  if (!line) throw Error('Texte vide après nettoyage.')
  const clip = await shipSpeech([line], voice)
  if (clip) return clip
  const local = await localVoice(voice.language, voice.name)
  if (!local) throw Error('Voix Windows indisponible. Choisis une voix installée sur ce PC.')
  return { text: line, voice: local, rate: voice.rate }
}

function playLocal(clip) {
  speechEvents.dispatchEvent(new Event('start'))
  return new Promise((resolve, reject) => {
    localReading?.cancel()
    const speech = window.speechSynthesis
    const utterance = new window.SpeechSynthesisUtterance(clip.text)
    utterance.voice = clip.voice
    utterance.lang = clip.voice.lang
    utterance.rate = clip.rate || 1
    const reading = {
      cancel() {
        finish()
        speech.cancel()
      }
    }
    function finish(error) {
      if (localReading !== reading) return
      localReading = null
      utterance.onend = utterance.onerror = null
      if (error) reject(new Error('Lecture avec la voix locale impossible.'))
      else resolve()
    }
    localReading = reading
    utterance.onend = () => finish()
    utterance.onerror = () => finish(true)
    try {
      speech.speak(utterance)
    } catch {
      finish(true)
    }
  })
}

// Lecture ponctuelle d'un texte complet.
export async function speak(text, voice) {
  stopSpeech()
  const id = generation
  const clip = await prepareSpeech(text, voice)
  if (id !== generation) return
  await playPrepared(clip)
  if (id === generation)
    return typeof clip === 'string'
      ? 'Lecture avec la voix du vaisseau.'
      : 'Lecture locale avec ' + clip.voice.name + '.'
}

export function playPrepared(dataUrl) {
  if (typeof dataUrl === 'object') return playLocal(dataUrl)
  speechEvents.dispatchEvent(new Event('start'))
  const audio = new Audio(dataUrl)
  currentAudio = audio
  return new Promise((resolve, reject) => {
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null
      resolve()
    }
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null
      reject(new Error('Lecture audio impossible.'))
    }
    audio.play().catch(reject)
  })
}
