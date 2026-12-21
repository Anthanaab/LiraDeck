// Les brouillons et les versions sont privés à ce PC. Aucun accès depuis la
// projection réseau. Une transaction par profil évite de perdre une sauvegarde.
let database
function open() {
  return (database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('lira-deck-revisions', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('posts')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }))
}
async function record(key, change) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('posts', change ? 'readwrite' : 'readonly')
    const store = tx.objectStore('posts')
    const req = store.get(key)
    let state
    req.onsuccess = () => {
      state = req.result || { versions: [] }
      if (change) {
        change(state)
        store.put(state, key)
      }
    }
    tx.oncomplete = () => resolve(state)
    tx.onabort = () => reject(tx.error)
  })
}
export function saveDraft(key, layout, page) {
  const value = layout ? { layout: structuredClone(layout), page, at: Date.now() } : null
  return record(key, (s) => (s.draft = value))
}
export function checkpoint(key, layout, page) {
  const previous = { layout: structuredClone(layout), page, at: Date.now() }
  return record(key, (s) => {
    if (
      JSON.stringify(previous.layout) !== JSON.stringify(s.versions[0]?.layout) ||
      page !== s.versions[0]?.page
    ) {
      s.versions.unshift(previous)
      s.versions.length = Math.min(8, s.versions.length)
    }
    s.draft = null
  })
}
export async function showHistory(key, apply) {
  const group = document.getElementById('historyList')
  const status = document.getElementById('historyStatus')
  const state = await record(key)
  if (group.dataset.key !== key) return
  group.replaceChildren()
  const date = (at) => new Date(at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })
  function add(label, item) {
    const b = document.createElement('button')
    b.textContent = label + ' · ' + date(item.at)
    b.onclick = () => {
      if (group.dataset.key === key) apply(structuredClone(item))
    }
    group.append(b)
  }
  if (state.draft) add('Reprendre', state.draft)
  for (const item of state.versions) add('Restaurer', item)
  status.textContent = state.draft
    ? 'Brouillon local disponible'
    : state.versions.length
      ? 'Versions précédentes'
      : 'Aucune version précédente'
}
