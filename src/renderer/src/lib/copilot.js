import { cleanRows, chooseLine, standard, effective } from '../../../shared/copilot.js'
import { prepareSpeech, playPrepared, stopSpeech } from './speech.js'

export const profileKey = 'lira-voice-profiles-v2'
export const slotKey = 'lira-voice-slot'
export const deckSlotKey = 'lira-deck-selected-slot'
export function readDeckSlot() {
  return readSlot(deckSlotKey)
}
export function readSlot(key = slotKey) {
  const slot = Number(localStorage.getItem(key))
  return Number.isInteger(slot) && slot >= 1 && slot <= 8 ? slot : 1
}
export function readProfiles() {
  try {
    const saved = localStorage.getItem(profileKey)
    if (saved) {
      const profiles = JSON.parse(saved).map(({ slot, model, rows }) => ({
        slot,
        model,
        rows: cleanRows(rows)
      }))
      for (const p of profiles) effective(profiles, p.slot, p.model)
      return profiles
    }
    const legacy = JSON.parse(localStorage.getItem('lira-deck-voice-v1') || '[]')
    return [{ slot: 0, model: '', rows: cleanRows(legacy) }]
  } catch {
    return []
  }
}
// Phrases proposées d’office : acceptées une fois, puis retirées une à une au besoin.
// `extra` garde les commandes ajoutées depuis la liste.
const readyKey = 'lira-voice-ready'
export function readReady() {
  try {
    const { on, off, extra } = JSON.parse(localStorage.getItem(readyKey))
    const names = (value) => (Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [])
    return { on: on === true, off: names(off), extra: names(extra) }
  } catch {
    return { on: false, off: [], extra: [] }
  }
}
export function saveReady(value) {
  localStorage.setItem(readyKey, JSON.stringify(value))
  return value
}
export const wakeStorage = 'lira-voice-wake-lira'
export function readWake() {
  return localStorage.getItem(wakeStorage) || localStorage.getItem('lira-deck-chat-wake-v1') || 'Lira'
}
const audioKey = 'lira-voice-audio-lira'
export function audioPreference() {
  return localStorage.getItem(audioKey) !== 'off'
}
export function saveAudio(enabled) {
  localStorage.setItem(audioKey, enabled ? 'on' : 'off')
}
export function phrasesOnly(rows) {
  return rows.map(({ phrase, aliases, action }) => ({ phrase, aliases, action }))
}

// Les sons sont préparés avant toute action, dans un ordre indépendant des demandes.
export function prepareReplies(rows, voice) {
  const clips = new Map(),
    last = new Map()
  let disposed = false,
    stamp = 0,
    playing = false
  const queue = [...new Set([...standard, ...rows.flatMap((row) => [...row.accepted, ...row.refused])])]
  // Limite la préparation à trois lectures parallèles. Un essai précoce peut
  // attendre sa variante même si elle est encore en file d’attente.
  const workers = Array.from({ length: 3 }, () => Promise.resolve())
  queue.forEach((line, index) => {
    const lane = index % workers.length
    const request = workers[lane]
      .then(async () => {
        if (disposed) return null
        return prepareSpeech(line, voice)
      })
      .catch(() => null)
    clips.set(line, request)
    workers[lane] = request
  })
  function stop() {
    ++stamp
    if (playing) stopSpeech()
    playing = false
  }
  return {
    stop,
    dispose() {
      disposed = true
      stop()
      clips.clear()
    },
    async say(action, result, unavailable, waitForEnd = false) {
      if (disposed) return
      const line = chooseLine(
        rows.find((row) => row.action === action),
        result,
        last
      )
      const id = ++stamp
      const fallback = chooseLine(null, result, last)
      let timer
      const wait = new Promise((resolve) => {
        timer = setTimeout(resolve, 2000)
      })
      const preferred = clips.get(line).then((value) => value || clips.get(fallback))
      const clip = await Promise.race([wait, preferred])
      clearTimeout(timer)
      if (id !== stamp) return
      if (!clip) {
        unavailable()
        return
      }
      playing = true
      stopSpeech()
      const playback = playPrepared(clip)
        .catch(() => {
          if (id === stamp) unavailable()
        })
        .finally(() => {
          if (id === stamp) playing = false
        })
      if (waitForEnd) {
        // Ne pas laisser un périphérique audio bloqué immobiliser le micro.
        let timeout
        try {
          await Promise.race([
            playback,
            new Promise((resolve) => {
              timeout = setTimeout(() => {
                if (id === stamp) stop()
                resolve()
              }, 12000)
            })
          ])
        } finally {
          clearTimeout(timeout)
        }
      }
    }
  }
}
