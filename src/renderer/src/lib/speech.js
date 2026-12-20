// Gestion de la lecture vocale côté renderer.
//
// Deux modes :
//  - speak(text)        : lecture ponctuelle d'un texte complet (replay, test)
//  - startStream(voice) : lecture "au fil de l'eau". On pousse les morceaux de
//    texte au fur et à mesure ; dès qu'une phrase est complète, on lance sa
//    synthèse et on la joue, sans attendre la fin du paragraphe.

let currentAudio = null // lecture ponctuelle en cours
let activeStream = null // SpeechStream en cours

// --- Lip-sync : analyse de l'amplitude de la voix pour animer la bouche ------
// On route chaque audio joué dans un AnalyserNode WebAudio ; lipSyncLevel()
// renvoie le niveau courant (0..1), lu chaque frame par le modèle Live2D.
let lipCtx = null
let lipAnalyser = null
let lipData = null
let lipSmooth = 0

function ensureLipAnalyser() {
  if (lipAnalyser) return lipAnalyser
  try {
    lipCtx = new (window.AudioContext || window.webkitAudioContext)()
    lipAnalyser = lipCtx.createAnalyser()
    lipAnalyser.fftSize = 512
    lipAnalyser.smoothingTimeConstant = 0.5
    lipAnalyser.connect(lipCtx.destination)
    lipData = new Uint8Array(lipAnalyser.fftSize)
  } catch {
    lipAnalyser = null
  }
  return lipAnalyser
}

// Route un élément <audio> dans l'analyseur (et vers les haut-parleurs).
function routeForLipSync(audio) {
  const an = ensureLipAnalyser()
  if (!an) return
  try {
    if (lipCtx.state === 'suspended') lipCtx.resume()
    const src = lipCtx.createMediaElementSource(audio)
    src.connect(an)
  } catch {
    /* déjà routé, ou source non analysable : l'audio joue normalement */
  }
}

// Niveau d'amplitude courant (0..1), lissé. 0 si rien ne joue / pas d'analyseur.
export function lipSyncLevel() {
  if (!lipAnalyser) return 0
  lipAnalyser.getByteTimeDomainData(lipData)
  let sum = 0
  for (let i = 0; i < lipData.length; i++) {
    const v = (lipData[i] - 128) / 128
    sum += v * v
  }
  const rms = Math.sqrt(sum / lipData.length)
  const level = Math.min(1, rms * 3.2) // amplifie (la voix TTS est modérée)
  lipSmooth = lipSmooth * 0.45 + level * 0.55
  return lipSmooth
}

function stopCurrentAudio() {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.src = ''
    currentAudio = null
  }
}

export function stopSpeech() {
  stopCurrentAudio()
  if (activeStream) {
    activeStream.cancel()
    activeStream = null
  }
}

// Lecture ponctuelle d'un texte complet.
export async function speak(text, voice) {
  stopSpeech()
  const res = await window.api.tts.speak(text, voice)
  if (!res.ok) throw new Error(res.error || 'Échec de la synthèse vocale.')

  return playPrepared(res.dataUrl)
}

export function playPrepared(dataUrl) {
  const audio = new Audio(dataUrl)
  currentAudio = audio
  routeForLipSync(audio)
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

// File de lecture phrase par phrase. La synthèse de chaque phrase démarre
// immédiatement (en parallèle), mais la lecture respecte l'ordre d'arrivée.
class SpeechStream {
  constructor(voice) {
    this.voice = voice
    this.buffer = ''
    this.queue = [] // promesses de synthèse, dans l'ordre
    this.draining = false
    this.cancelled = false
    this.current = null
  }

  push(textDelta) {
    if (this.cancelled) return
    this.buffer += textDelta
    // Extrait toutes les phrases complètes du buffer.
    const regex = /[^.!?…\n]*[.!?…\n]+/g
    let match
    let lastIndex = 0
    while ((match = regex.exec(this.buffer))) {
      const sentence = match[0].trim()
      lastIndex = regex.lastIndex
      if (sentence) this._enqueue(sentence)
    }
    this.buffer = this.buffer.slice(lastIndex)
  }

  // À appeler à la fin du stream : envoie le reste non terminé par une ponctuation.
  flush() {
    const rest = this.buffer.trim()
    this.buffer = ''
    if (rest) this._enqueue(rest)
  }

  _enqueue(text) {
    if (this.cancelled) return
    this.queue.push(window.api.tts.speak(text, this.voice))
    this._drain()
  }

  async _drain() {
    if (this.draining) return
    this.draining = true
    while (this.queue.length) {
      const res = await this.queue.shift()
      if (this.cancelled) break
      if (res?.ok) await this._play(res.dataUrl)
    }
    this.draining = false
  }

  _play(dataUrl) {
    return new Promise((resolve) => {
      const audio = new Audio(dataUrl)
      this.current = audio
      routeForLipSync(audio)
      const done = () => {
        if (this.current === audio) this.current = null
        resolve()
      }
      audio.onended = done
      audio.onerror = done
      audio.play().catch(done)
    })
  }

  cancel() {
    this.cancelled = true
    this.queue = []
    if (this.current) {
      this.current.pause()
      this.current.src = ''
      this.current = null
    }
  }
}

export function startStream(voice) {
  stopSpeech()
  activeStream = new SpeechStream(voice)
  return activeStream
}
