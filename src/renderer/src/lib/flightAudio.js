// Les fichiers audio ne partagent pas le quota localStorage des dispositions.
// Un remplacement est atomique. Aucune lecture d'une banque incomplète.
export async function flightCache(id, pack) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('lira-flight-audio', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('personas')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('personas', pack === undefined ? 'readonly' : 'readwrite')
      const store = tx.objectStore('personas')
      const request =
        pack === undefined ? store.get(id) : pack === null ? store.delete(id) : store.put(pack, id)
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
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
