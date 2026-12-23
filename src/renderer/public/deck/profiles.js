import { pilotReadings } from './pilot.js'
import { tableauReadings, tableauLayout, adoptModules } from './tableau.js'
import { portable } from './systems.js'
import { uniqueName } from './cockpit.js'
import { validBox, prepareLayout, localLayout } from './layout.js'
export { targets } from './workshop.js'

const upgrade = (layout) =>
  prepareLayout(
    layout,
    pages.map((p) => p[1])
  )
const paths = {
  pilot: 'M3 19 12 3l9 16-9-4zM12 15v6',
  edit: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4M4 20h16',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  gear: 'M4 4h16M8 4l4 5 4-5M12 9v6M7 11h10M6 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  lights: 'M13 5Q2 5 2 12t11 7zM16 7l5-2m-5 5 6-1m-6 5 6 1m-6 2 5 2',
  vtol: 'M3 9l9-6 9 6M3 15l9-6 9 6M12 10v11M3 21h4m10 0h4',
  door: 'M3 20V4h18v16M7 20V8h10v12M12 9v11M2 20h20',
  power: 'M12 2v10M7 5a9 9 0 1 0 10 0',
  scan: 'M12 12 19 5M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11v2',
  shield: 'M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM12 7v10M7 12h10',
  target: 'M5 5h4M5 5v4m14-4h-4m4 0v4M5 19h4m-4 0v-4m14 4h-4m4 0v-4M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  nav: 'M3 11 21 3l-8 18-2-8z',
  system: 'M3 7h3m4 0h11M3 17h11m4 0h3M6 4h4v6H6zM14 14h4v6h-4z',
  fuel: 'M3 21V4h11v17M2 21h13M6 7h5v5H6zM14 13h2q1 0 1 2v2a2 2 0 0 0 4 0V9l-4-4M18 7v3h3',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  cargo: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7 5l9 5',
  fan: 'M10 10Q3 0 12 2Q17 3 14 10Q24 4 22 13Q21 17 14 14Q20 24 11 22Q7 21 10 14Q0 20 2 11Q3 7 10 10Z',
  antenna: 'M12 9v12M8 21h8M9 6q-4 4 0 8M15 6q4 4 0 8M6 3q-7 7 0 14M18 3q7 7 0 14',
  anchor: 'M12 7a2.5 2.5 0 1 1 .01 0M12 7v14M7 10h10M3 14q9 14 18 0M3 18v-4h4M17 14h4v4',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  medical: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  orbit: 'M12 19a7 7 0 1 1 .01 0M6 10C-8 26 19 17 22 7Q23 3 16 6',
  wrench: 'M21 5l-5 5-3-3 5-5a6 6 0 0 0-8 8l-8 8 4 4 8-8a6 6 0 0 0 7-9Z',
  microphone: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2zM8 13a4 4 0 1 1 8 0 4 4 0 1 1-8 0',
  beacon: 'M4 20h16M6 17v-5a6 6 0 0 1 12 0v5zM12 1v2M3 4l2 2M21 4l-2 2M9 12l1-2',
  compass: 'M12 3a9 9 0 1 0 .01 0M16 8l-2 6-6 2 2-6zM10 10l4 4',
  battery: 'M2 6h17v12H2zM22 10v4M6 10v4M10 10v4M14 10v4',
  eye: 'M2 12Q12-3 22 12Q12 27 2 12zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  docking: 'M3 3h5v18H3zM16 3h5v18h-5zM8 7h8M8 17h8M12 7v10',
  clock: 'M12 3a9 9 0 1 0 .01 0M12 6v6l4 3',
  ramp: 'M2 18L20 6v12zM11 12v6M16 9v9',
  turbine:
    'M12 3v6l-3 3-6-3M21 12h-6l-3-3 3-6M12 21v-6l3-3 6 3M3 12h6l3 3-3 6M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20',
  radiator: 'M4 5h16v14H4zM8 5v14M12 5v14M16 5v14M2 9h2M20 15h2',
  air: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a2 2 0 1 0-2-2M3 16h10a3 3 0 1 1-3 3',
  waveform: 'M2 12h5l3-9 4 18 3-9h5',
  antennaDish: 'M4 5l15 15M4 5a11 11 0 0 0 15 15M12 12l6-6M16 4h4v4M9 16l-4 5h9',
  horizon: 'M2 12h7l3 3 3-3h7M8 7h8M9 19h6M12 2v3',
  headset: 'M3 15v-4a9 9 0 0 1 18 0v5M3 12h4v6H3zM17 12h4v6h-4zM19 18l-3 3h-5',
  duplicate: 'M8 8h13v13H8zM4 16H3V3h13v1M11 14.5h7m-3.5-3.5v7',
  copy: 'M9 8h12v13H9zM5 16H3V3h12v2',
  paste: 'M8 5H4v16h16V5h-4M9 3h6v4H9zM8 12h8M8 16h6',
  unlock: 'M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0M12 14v3',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  plus: 'M12 4v16M4 12h16',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7'
}
const icon = (name) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>'
const colors = ['blue', 'orange', 'green', 'purple', 'red']
const colorNames = ['Cyan', 'Ambre', 'Menthe', 'Violet', 'Corail']
const symbols = {
  gear: 'Train',
  lights: 'Phares',
  vtol: 'Poussée',
  door: 'Portes',
  power: 'Marche',
  scan: 'Radar',
  shield: 'Bouclier',
  target: 'Cible',
  nav: 'Route',
  bolt: 'Énergie',
  fuel: 'Carburant',
  system: 'Réglages',
  cargo: 'Fret',
  fan: 'Ventilation',
  antenna: 'Radio',
  anchor: 'Amarrage',
  lock: 'Verrou',
  medical: 'Soins',
  orbit: 'Orbite',
  wrench: 'Entretien',
  microphone: 'Micro',
  camera: 'Caméra',
  beacon: 'Balise',
  compass: 'Compas',
  battery: 'Batterie',
  eye: 'Vue',
  docking: 'Sas',
  clock: 'Chrono',
  ramp: 'Rampe',
  headset: 'Intercom',
  turbine: 'Turbine',
  radiator: 'Radiateur',
  air: 'Air',
  waveform: 'Signal',
  antennaDish: 'Parabole',
  horizon: 'Horizon'
}
const pages = [
  ['pilot', 'Vol'],
  ['target', 'Combat'],
  ['nav', 'Navigation'],
  ['system', 'Systèmes']
]
const templates = [
  [
    'Train|gear|blue',
    'Phares|lights|orange',
    'VTOL|vtol|blue',
    'Portes|door|blue',
    'Moteurs|power|green',
    'Ping|scan|blue'
  ],
  [
    'Cible|target|red',
    'Boucliers|shield|blue',
    'Radar|scan|green',
    'Évasion|vtol|orange',
    'Armement|bolt|red',
    'Énergie|power|blue'
  ],
  [
    'Route|nav|blue',
    'Balise|target|orange',
    'Scan|scan|blue',
    'Décollage|vtol|blue',
    'Phares|lights|green',
    'Saut|bolt|purple'
  ],
  [
    'Puissance|power|green',
    'Boucliers|shield|blue',
    'Éclairage|lights|orange',
    'Soute|door|blue',
    'Radar|scan|purple',
    'Boost|bolt|blue'
  ]
]
const readings = [
  ['Hydrogène', 'fuel', 72, 'Réserve boost', '85 %'],
  ['Quantique', 'bolt', 38, 'Altitude', '1 840 m'],
  ['Boucliers', 'shield', 77, 'Intégrité', '98 %'],
  ['Poussée', 'vtol', 61, 'Vitesse', '247 m/s'],
  ['Alimentation', 'bolt', 0, '', ''],
  ['Énergie', 'bolt', 0, '', ''],
  ['Vaisseau', 'shield', 0, '', ''],
  ['Maintenance', 'bolt'],
  ['Autonomie', 'fuel'],
  ['Checklist', 'nav'],
  ['Navigation', 'nav'],
  ['Trajectoire', 'vtol'],
  ['Chronomètre', 'clock'],
  ['Communications', 'microphone'],
  ['Atterrissage', 'gear'],
  ['Diagnostic', 'system'],
  ['Texte', 'nav'],
  ['Séparateur', 'ramp'],
  ['Zone', 'cargo'],
  ['Hologramme 3D', 'orbit'],
  ['Ingénierie', 'system'],
  ['Boîte noire', 'clock'],
  ...pilotReadings,
  ...tableauReadings
]
const fresh = () => ({
  hud: [
    { source: 0, color: 'blue', style: 'Arc' },
    { source: 1, color: 'orange', style: 'Arc' }
  ],
  pages: templates.map((row) =>
    row.map((str) => {
      const [label, symbol, color] = str.split('|')
      return { label, symbol, color, action: Object.keys(symbols).indexOf(symbol) }
    })
  )
})

export { paths, icon, colors, colorNames, symbols, pages, readings, upgrade, fresh }

// Même ordre initial dans les deux fenêtres, y compris avant le premier enregistrement
// d’un ancien profil. Les identifiants sont locaux et ne figurent pas dans les exports.
export function identifyControls(book) {
  if (!Number.isSafeInteger(book.nextLocalId)) book.nextLocalId = 1
  function identify(item) {
    if (item.localId == null) item.localId = book.nextLocalId++
  }
  for (const entry of book.entries) {
    identify(entry)
    entry.layout.details.forEach(identify)
    for (const buttons of entry.layout.pages) buttons.forEach(identify)
  }
  return book
}

export function lastProfilePage(entry) {
  return Number.isInteger(entry?.last) && entry.layout.pages[entry.last] ? entry.last : 0
}

// Une copie de page ou de profil peut conserver les mêmes identifiants enfants.
// Ne rechercher un élément que dans son parent d’origine.
export function selectionAfterSave(previous, next, { index, page, selected }) {
  const entry = previous?.entries[index]
  const profileIndex = next?.entries.findIndex((p) => p.localId === entry?.localId) ?? -1
  if (profileIndex < 0) return { index: next?.active ?? 0, page: 0, selected: 0, matched: false }

  const before = entry.layout
  const after = next.entries[profileIndex].layout
  const pageIndex = after.details.findIndex((d) => d.localId === before.details[page].localId)
  if (pageIndex < 0)
    return {
      index: profileIndex,
      page: Math.min(page, after.pages.length - 1),
      selected: 0,
      matched: false
    }
  const buttons = after.pages[pageIndex]
  const id = before.pages[page][selected]?.localId
  const position = buttons.findIndex((b) => b.localId === id)
  return {
    index: profileIndex,
    page: pageIndex,
    selected: position >= 0 ? position : Math.max(0, Math.min(selected, buttons.length - 1)),
    matched: position >= 0
  }
}

// Avant la bibliothèque commune, les deux modes pouvaient attribuer le même
// identifiant à deux profils différents dans une disposition multi-écrans.
export function sceneProfileIndex(book, view) {
  return book.entries.findIndex((entry) => {
    // Sans aucun ancien stockage, les deux fenêtres utilisaient le même Standard implicite.
    if (view.shared || !book.migrated) return entry.localId === view.profile
    if (view.live) return entry.legacyDemoId == null && entry.localId === view.profile
    return entry.legacyDemoId === view.profile
  })
}

function checkedBook(saved) {
  if (
    !Array.isArray(saved?.entries) ||
    !Number.isInteger(saved.active) ||
    !saved.entries[saved.active] ||
    !saved.entries.every(
      ({ name, layout }) =>
        typeof name === 'string' &&
        Array.isArray(layout?.pages) &&
        layout.pages.length &&
        layout.pages.length === layout.details?.length &&
        layout.pages.every(
          (page, i) =>
            Array.isArray(page) &&
            typeof layout.details[i]?.name === 'string' &&
            page.every((b) => b && typeof b === 'object')
        )
    )
  )
    throw Error('Profil illisible')
  for (const { layout } of saved.entries) adoptModules(layout)
  return identifyControls(saved)
}

function standard(layout, last = 0) {
  return identifyControls({ localActions: 1, active: 0, entries: [{ name: 'Standard', layout, last }] })
}
export const standardBook = () => standard(upgrade(fresh()))
// Un écran jamais utilisé s’ouvre sur le tableau de vol.
function firstBoard() {
  const name = 'Tableau de vol'
  const layout = portable(tableauLayout(), symbols, colors)
  return identifyControls({
    localActions: 1,
    active: 0,
    entries: [{ name, layout, last: 0, origin: name, catalogId: 'career/' + name }]
  })
}

// Fusion déterministe, y compris si le centre de commandes ou la projection
// ouvre le stockage en premier. La première sauvegarde fige la migration.
function mergeBooks(game, demo) {
  if (!game && !demo) return firstBoard()
  if (game) game.migrated = true
  else demo.migrated = true
  if (!demo) return game
  for (const entry of demo.entries) entry.legacyDemoId = entry.localId
  if (!game) return demo
  game.nextLocalId = Math.max(game.nextLocalId, demo.nextLocalId)
  for (const entry of [...game.entries, ...demo.entries]) {
    game.nextLocalId = Math.max(game.nextLocalId, entry.localId + 1)
  }
  for (const entry of demo.entries) {
    // Les identifiants de pages et de boutons sont privés à chaque profil.
    if (game.entries.some((other) => other.localId === entry.localId)) entry.localId = game.nextLocalId++
    const name = entry.name.trim()
    if (uniqueName(name, game.entries) !== name)
      entry.name = uniqueName(name.slice(0, 23).trimEnd() + ' · Simulation', game.entries)
    game.entries.push(entry)
  }
  return game
}

// Les deux éditeurs utilisent les mêmes profils, y compris les migrations hors jeu.
export function profileStore(slot) {
  const legacyName = (real) => (real ? 'lira-deck-game-v1' : 'lira-deck-demo-v1')
  const storageName = (real) => legacyName(real) + '-layout2-' + slot
  // Nettoyer aussi les profils inactifs et les anciennes clés des huit fenêtres.
  function readLocal(key) {
    const raw = localStorage.getItem(key)
    if (raw === null) return null
    const value = localLayout(JSON.parse(raw))
    if (!value || typeof value !== 'object') throw Error('Profil illisible')
    const migrated = JSON.stringify(value)
    if (!window.liraProjection && migrated !== raw) {
      try {
        localStorage.setItem(key, migrated)
      } catch {}
    }
    return value
  }
  const bookKey = 'lira-deck-shared-v1-layout2-' + slot + '-profiles'
  function legacyBook(real) {
    const key = storageName(real)
    const previous = readLocal(key + '-profiles')
    if (previous) return checkedBook(previous)
    const layout = readLocal(key) ?? (slot === 1 ? readLocal(legacyName(real)) : null)
    if (!layout) return null
    const saved = upgrade(layout)
    if (
      saved.pages.length > 0 &&
      saved.pages.length <= 24 &&
      saved.pages.every(
        (row) =>
          row.length === 6 &&
          row.every(
            (b) => Object.hasOwn(symbols, b.symbol) && colors.includes(b.color) && typeof b.label === 'string'
          )
      ) &&
      saved.details.length === saved.pages.length &&
      saved.details.every(
        (d) =>
          typeof d.name === 'string' &&
          (!d.hidden || Array.isArray(d.hidden)) &&
          d.boxes.length === 9 &&
          d.boxes.every(validBox) &&
          d.hud.length === 2 &&
          d.hud.every((h) => Number.isInteger(h.source) && readings[h.source] && colors.includes(h.color))
      )
    )
      return standard(saved, Number(localStorage.getItem(key + '-page')) || 0)
    throw Error('Ancienne disposition illisible')
  }
  function bookFor({ strict = false } = {}) {
    let game
    try {
      const shared = readLocal(bookKey)
      if (shared) return checkedBook(shared)
      game = legacyBook(true)
      return mergeBooks(game, legacyBook(false))
    } catch (error) {
      // Ne jamais écraser une bibliothèque illisible par les valeurs par défaut.
      if (strict) throw error
      return { ...(game ?? firstBoard()), readOnly: true }
    }
  }

  return { bookKey, bookFor, readLocal }
}
