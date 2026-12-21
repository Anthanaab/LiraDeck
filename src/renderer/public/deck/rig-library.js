import { profileStore, identifyControls, lastProfilePage, symbols, colors } from './profiles.js'
import { portable } from './systems.js'
import { uniqueName } from './cockpit.js'
import { rates, studioChannel } from './studio.js'

export const slots = Array.from({ length: 8 }, (_, i) => i + 1)
export function snapshot(slot) {
  const { bookFor, bookKey } = profileStore(slot)
  const book = bookFor(),
    entry = book.entries[book.active]
  const page = lastProfilePage(entry)
  const light = 'lira-display-' + slot
  const brightness = Math.max(20, Math.min(100, Number(localStorage.getItem(light)) || 100))
  const rate = Number(localStorage.getItem(light + '-hz'))
  return { bookKey, book, entry, page, slot, light, brightness, hz: rates.includes(rate) ? rate : 0 }
}
export function captureViews() {
  return slots.map((slot) => {
    const { book, entry, page, brightness, hz } = snapshot(slot)
    if (book.readOnly) throw Error('Profil illisible')
    return { profile: entry.localId, page: entry.layout.details[page].localId, brightness, hz }
  })
}
function resolved(views) {
  if (views?.length !== 8) throw Error('Configuration incomplète')
  return slots.map((slot) => {
    const state = snapshot(slot),
      v = views[slot - 1]
    const index = state.book.entries.findIndex((e) => e.localId === v.profile)
    const entry = state.book.entries[index]
    const page = entry?.layout.details.findIndex((d) => d.localId === v.page)
    if (
      state.book.readOnly ||
      !entry ||
      page < 0 ||
      ![0, ...rates].includes(v.hz) ||
      !Number.isInteger(v.brightness) ||
      v.brightness < 20 ||
      v.brightness > 100
    )
      throw Error('Profil ou page introuvable')
    return { ...state, index, entry, page, brightness: v.brightness, hz: v.hz }
  })
}
function commit(writes) {
  const old = new Map()
  function rollback() {
    for (const [key, value] of old)
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
  }
  try {
    for (const [key, value] of writes) {
      old.set(key, localStorage.getItem(key))
      localStorage.setItem(key, value)
    }
  } catch (err) {
    rollback()
    throw err
  }
  return rollback
}
export function applyViews(views) {
  const writes = []
  for (const { book, entry, index, page, bookKey, light, brightness, hz } of resolved(views)) {
    book.active = index
    entry.last = page
    writes.push([bookKey, JSON.stringify(book)], [light, String(brightness)], [light + '-hz', String(hz)])
  }
  commit(writes)
  // Une scène contient déjà ses valeurs de luminosité. Une ancienne commande
  // « jour » ne doit pas écraser le nouveau profil du vaisseau.
  localStorage.removeItem('lira-studio-night')
  const bus = new BroadcastChannel(studioChannel)
  for (const slot of slots) bus.postMessage({ type: 'saved', slot })
  bus.close()
}
export function archive(rig) {
  const posts = resolved(rig.views).map(({ entry, page, brightness, hz }) => ({
    layout: portable(entry.layout, symbols, colors),
    page,
    brightness,
    hz
  }))
  const placement = {
    windows: rig.placement.windows.map(
      ({ monitor, slot, x, y, width, height, full, max, role, immersed }) => ({
        monitor,
        slot,
        x,
        y,
        width,
        height,
        full,
        max,
        role,
        immersed
      })
    ),
    clients: rig.placement.clients.map(({ slot, format, quality, fps, page, pin }) => ({
      slot,
      format,
      quality,
      fps,
      page,
      pin
    }))
  }
  return JSON.stringify({ format: 'lira-simulator-1', posts, placement })
}
export function unpack(text) {
  if (text.length > 8 * 1024 * 1024) throw Error()
  const file = JSON.parse(text)
  if (
    file?.format !== 'lira-simulator-1' ||
    !Array.isArray(file.posts) ||
    file.posts.length !== 8 ||
    !Array.isArray(file.placement?.windows) ||
    !Array.isArray(file.placement?.clients)
  )
    throw Error()
  const posts = file.posts.map(({ layout, page, brightness, hz }) => {
    const clean = portable(layout, symbols, colors)
    if (
      !Number.isInteger(page) ||
      !clean.details[page] ||
      !Number.isInteger(brightness) ||
      brightness < 20 ||
      brightness > 100 ||
      ![0, ...rates].includes(hz)
    )
      throw Error()
    return { layout: clean, page, brightness, hz }
  })
  return { posts, placement: file.placement }
}
// Une copie est indépendante des huit profils d'origine. Les actions ne sont
// conservées que lors d'une copie locale, jamais à l'import.
export function makeCopy(name, source, imported = false) {
  const posts = imported
    ? source.posts
    : resolved(source.views).map(({ entry, page, brightness, hz }) => ({
        layout: structuredClone(entry.layout),
        page,
        brightness,
        hz
      }))
  const writes = []
  const views = slots.map((slot) => {
    const { book, bookKey } = snapshot(slot)
    if (book.readOnly) throw Error()
    const { layout, page, brightness, hz } = posts[slot - 1]
    // Les références dupliquées ne doivent jamais désigner les cartes d’origine.
    for (const detail of layout.details) delete detail.localId
    for (const button of layout.pages.flat()) delete button.localId
    const entry = {
      layout,
      last: page,
      name: uniqueName(name.slice(0, 30), book.entries),
      origin: imported ? 'Importé' : 'Personnel'
    }
    book.entries.push(entry)
    identifyControls(book)
    writes.push([bookKey, JSON.stringify(book)])
    return { profile: entry.localId, page: layout.details[page].localId, brightness, hz }
  })
  const rollback = commit(writes)
  return { views, rollback }
}
