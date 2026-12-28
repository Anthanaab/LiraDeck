import { inkOn, readable, validSkin } from './design.js'
import { checkedSkin, skinParts } from './skin-file.js'

// Skins de ce PC. Les tableaux n’en gardent que l’identifiant : les images restent ici,
// hors de localStorage, trop petit pour elles.
export const builtinSkins = ['epave', 'nacre', 'abysse']
let database
function open() {
  return (database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('lira-deck-skins', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('skins', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }))
}
async function store(mode, act) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('skins', mode)
    const request = act(tx.objectStore('skins'))
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error)
  })
}
const builtin = async (id) => ({ ...checkedSkin((await import('./skins/' + id + '.js')).default), id, builtin: true })
export async function listSkins() {
  const mine = await store('readonly', (skins) => skins.getAll()).catch(() => [])
  return [...(await Promise.all(builtinSkins.map(builtin))), ...mine.sort((a, b) => a.at - b.at)]
}
// Le même contenu garde le même identifiant : l’importer deux fois ne le double pas.
export async function saveSkin(value) {
  const skin = checkedSkin(value)
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(skin)))
  const id = 's' + [...new Uint8Array(hash, 0, 10)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  const saved = { ...skin, id, at: Date.now() }
  await store('readwrite', (skins) => skins.put(saved))
  return saved
}
export const removeSkin = (id) => store('readwrite', (skins) => skins.delete(id))

// Skins prêts à l’affichage : leurs images en adresses locales et leurs règles CSS.
const ready = new Map()
const waiting = new Map()
let sheet
export function skinRules(id, { design, lit, margin, parts }, urls) {
  const ink = inkOn(design.back)
  const dark = ink === 'dark'
  const accent = readable(design.accent, design.back)
  const scaled = (n) => `clamp(${n / 2}px, ${(n / 12.8).toFixed(3)}vw, ${n * 2}px)`
  const images = skinParts.map((key) => {
    const part = parts[key]
    if (!part) return `--skin-${key}:initial`
    if (key === 'fond') return `--skin-fond:url("${urls[key]}")`
    const cut = Math.max(1, Math.round((Math.min(part.width, part.height) * part.cut) / 100))
    return `--skin-${key}:url("${urls[key]}") ${cut} fill / ${scaled(part.size)}`
  })
  const colors = {
    '--cyan': accent,
    '--hud-lit': accent,
    '--ship': design.ship,
    '--ground': design.back,
    '--accent-panel': readable(design.accent, '#0b1824', 4.5),
    '--on': inkOn(accent) === 'dark' ? '#050b10' : '#ffffff',
    '--txt': dark ? '#10202c' : '#eafaff',
    '--tab-warm': dark ? '#a34d00' : '#ffb752',
    '--tab-ok': dark ? '#0b7a4b' : '#6df0b8',
    '--tab-bad': dark ? '#c3202f' : '#ff5a68'
  }
  return (
    `[data-skin="${id}"]{${images.join(';')};--skin-lit:${lit};--skin-rim:${scaled((parts.carte?.size ?? 0) / 4)};--skin-margin:${scaled(margin)}}` +
    `[data-skin="${id}"][data-own]{${Object.entries(colors)
      .map(([name, value]) => name + ':' + value)
      .join(';')}}`
  )
}
function show(id, skin) {
  for (const url of Object.values(ready.get(id)?.urls ?? {})) URL.revokeObjectURL(url)
  const urls = {}
  for (const [key, { image }] of Object.entries(skin.parts)) {
    const bytes = Uint8Array.from(atob(image.slice(image.indexOf(',') + 1)), (c) => c.charCodeAt(0))
    urls[key] = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))
  }
  ready.set(id, { parts: skin.parts, urls, rules: skinRules(id, skin, urls) })
  if (!sheet) document.adoptedStyleSheets.push((sheet = new CSSStyleSheet()))
  sheet.replaceSync([...ready.values()].map(({ rules }) => rules).join('\n'))
}
function load(id) {
  if (ready.has(id)) return null
  if (!waiting.has(id))
    waiting.set(
      id,
      (builtinSkins.includes(id) ? builtin(id) : store('readonly', (skins) => skins.get(id)))
        .then((skin) => skin && show(id, checkedSkin(skin)))
        // Skin absent ou illisible : le tableau garde ses couleurs, sans images.
        .catch(() => {})
        .finally(() => waiting.delete(id))
    )
  return waiting.get(id)
}
// Skin en cours de création dans l’atelier, montré sans être gardé.
export const trialSkin = 'essai'
export function trySkin(value) {
  try {
    show(trialSkin, checkedSkin(value))
  } catch {}
}
const idsOf = (layout) =>
  [layout.design?.skin, ...Object.values(layout.cardSkins ?? {}), ...layout.pages.flat().map((pad) => pad.skin)].filter(
    (id) => validSkin(id) && id !== noSkin
  )
export async function prepareSkins(layout) {
  const ids = [...new Set(idsOf(layout))]
  await Promise.all(ids.map(load))
  return ids.flatMap((id) => Object.values(ready.get(id)?.urls ?? {}))
}

export const noSkin = 'aucun'
const missing = new Set()
// Marque chaque carte avec son skin et la partie qui l’habille. skin.css fait le reste.
export function dressBoard(board, layout, pads) {
  const root = document.documentElement
  const whole = validSkin(layout.design?.skin) ? layout.design.skin : ''
  const wanted = new Set()
  const has = (id, part) => {
    if (!id || id === noSkin) return false
    if (!ready.has(id)) wanted.add(id)
    return !!ready.get(id)?.parts[part]
  }
  const mark = (node, id, part, own) => {
    const on = has(id, part)
    if (on) {
      node.dataset.skin = id
      node.dataset.part = part
    } else {
      delete node.dataset.skin
      delete node.dataset.part
    }
    node.toggleAttribute('data-own', on && own)
  }
  if (whole && has(whole, 'fond')) root.dataset.skin = whole
  else delete root.dataset.skin
  for (const tile of board.querySelectorAll('#pads > *, #hud > *')) {
    const pad = tile.parentElement.id === 'pads'
    const own = pad ? pads[tile.dataset.panel]?.skin : layout.cardSkins?.[tile.dataset.source]
    const id = own || whole
    if (pad) mark(tile, id, 'touche', !!own)
    else if (tile.classList.contains('ornament') || tile.querySelector('.pilotHolo')) mark(tile, '', '')
    else mark(tile, id, tile.querySelector('.tabWheel') ? 'touche' : tile.querySelector('.tabAlert') ? 'bandeau' : 'carte', !!own)
  }
  // Instruments détaillés, dessinés en clair : l’image fait le tour, un écran sombre reste dessous.
  for (const tile of board.querySelectorAll('#hud > *'))
    tile.toggleAttribute('data-plate', tile.dataset.part === 'carte' && !tile.querySelector('.tabPanel, .procedure'))
  const late = [...wanted].filter((id) => !missing.has(id))
  if (late.length)
    Promise.all(late.map(load)).then(() => {
      for (const id of late) if (!ready.has(id)) forget(id)
      if (late.some((id) => ready.has(id))) dressBoard(board, layout, pads)
    })
}
// Un skin introuvable n’est pas cherché à chaque image, mais il l’est à nouveau plus tard.
function forget(id) {
  missing.add(id)
  setTimeout(() => missing.delete(id), 5000)
}
