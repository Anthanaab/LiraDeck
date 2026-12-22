import { transferable } from '../../../shared/transfer.js'

function current() {
  return Object.fromEntries(
    Object.keys(localStorage)
      .filter(transferable)
      .map((key) => [key, localStorage.getItem(key)])
  )
}

function replace(storage) {
  for (const key of Object.keys(localStorage)) if (transferable(key)) localStorage.removeItem(key)
  for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value)
}

// Versions précédentes des cockpits (Studio → Historique).
function saveRevisions(rows) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('lira-deck-revisions', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('posts')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('posts', 'readwrite')
      for (const [key, value] of rows) tx.objectStore('posts').put(value, key)
      tx.oncomplete = () => resolve(db.close())
      tx.onabort = () => reject(tx.error)
    }
  })
}

// Le processus principal ferme ensuite les fenêtres et rouvre Lira Deck.
export async function importTransfer() {
  const { storage, revisions } = await window.api.transfer.load()
  const previous = current()
  try {
    replace(storage)
    await saveRevisions(revisions)
    await window.api.transfer.finish(previous)
  } catch (error) {
    replace(previous)
    throw error
  }
}
