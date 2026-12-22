// Les extraits Edge des anciennes versions ne servent plus.
export function forgetOldClips() {
  try {
    window.indexedDB?.deleteDatabase('lira-flight-audio')
  } catch {
    // Stockage indisponible : rien à effacer.
  }
}

// Seule la lecture de cette annonce est annulée. La conversation garde la priorité.
export function playAlert(audio, signal) {
  signal.throwIfAborted()
  return new Promise((resolve, reject) => {
    function finish(error) {
      signal.removeEventListener('abort', cancel)
      audio.onended = audio.onend = audio.onerror = null
      if (error) reject(error)
      else resolve()
    }
    function cancel() {
      finish()
      if (typeof audio.pause === 'function') {
        audio.pause()
        audio.removeAttribute('src')
      } else window.speechSynthesis.cancel()
    }
    signal.addEventListener('abort', cancel, { once: true })
    audio.onerror = () => finish(Error('Lecture audio impossible.'))
    try {
      if (typeof audio.play === 'function') {
        audio.onended = () => finish()
        audio.play().catch(finish)
      } else {
        audio.onend = () => finish()
        window.speechSynthesis.speak(audio)
      }
    } catch (error) {
      finish(error)
    }
  })
}
