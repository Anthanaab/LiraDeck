import { flightSlope, conflicts, targets, explain, presets, matchProfile } from './workshop.js'
import { instruments, flightFrame, fuelScale } from './flight.js'
import { themes, themeChoice, identify } from './themes.js'
import { directions, sectors, redistribute, targetPath } from './shields.js'
import {
  careers,
  crewLayout,
  fuelHistory,
  autonomy,
  careerLayout,
  mechanisms,
  channels,
  energyActions,
  adjustEnergy,
  newWarnings,
  powerNames,
  indicatorNames,
  defaultSignals,
  portable,
  warnings
} from './systems.js'
import { pack, changeButtons, transform, validBox, prepareLayout, localLayout } from './layout.js'
const requestedSlot = Number(new URLSearchParams(location.search).get('slot'))
const slot = Number.isInteger(requestedSlot) && requestedSlot >= 1 && requestedSlot <= 8 ? requestedSlot : 1
document.title = 'Lira Deck · Cockpit ' + slot
const upgrade = (layout) =>
  prepareLayout(
    layout,
    pages.map((p) => p[1])
  )
const $ = (id) => document.getElementById(id)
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
  headset: 'M3 15v-4a9 9 0 0 1 18 0v5M3 12h4v6H3zM17 12h4v6h-4zM19 18l-3 3h-5',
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
  headset: 'Intercom'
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
  ['Diagnostic', 'bolt'],
  ['Autonomie', 'fuel'],
  ['Checklist', 'nav'],
  ['Vol', 'vtol'],
  ['Trajectoire', 'vtol']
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
let config,
  page = 0,
  selected = 0,
  editing = false,
  backup
const legacyName = (real) => (real ? 'lira-deck-game-v1' : 'lira-deck-demo-v1')
const storageName = (real) => legacyName(real) + '-layout2-' + slot
// Nettoyer aussi les profils inactifs et les anciennes clés des huit fenêtres.
function readLocal(key) {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  const value = localLayout(JSON.parse(raw))
  const migrated = JSON.stringify(value)
  if (!window.liraProjection && migrated !== raw) {
    try {
      localStorage.setItem(key, migrated)
    } catch {}
  }
  return value
}
for (const key of Object.keys(localStorage)) {
  if (/^lira-deck-(game|demo)-v1(-layout2-[1-8](-profiles)?)?$/.test(key)) {
    try {
      readLocal(key)
    } catch {}
  }
}
function loadLayout(real) {
  try {
    const saved = upgrade(readLocal(storageName(real)) ?? (slot === 1 && readLocal(legacyName(real))))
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
      return saved
  } catch {}
  return upgrade(fresh())
}
const bookKey = (real) => storageName(real) + '-profiles'
function bookFor(real) {
  try {
    const saved = readLocal(bookKey(real))
    if (saved?.entries?.[saved.active]) return saved
  } catch {}
  const layout = loadLayout(real)
  let last = 0
  try {
    last = Number(localStorage.getItem(storageName(real) + '-page')) || 0
  } catch {}
  return { localActions: 1, active: 0, entries: [{ name: 'Standard', layout, last }] }
}
const books = [bookFor(false), bookFor(true)]
const book = (real) => books[Number(real)]
const profile = (real) => book(real).entries[book(real).active]
function persist() {
  try {
    localStorage.setItem(bookKey(live), JSON.stringify(book(live)))
    return true
  } catch {
    $('fleetNotice').textContent = $('feedback').textContent =
      'Stockage plein · modifications pour cette session'
    return false
  }
}
function switchProfile(index) {
  book(live).active = index
  config = profile(live).layout
  page = currentPage(live)
  selected = 0
  persist()
  render()
}
function applyTheme() {
  const setting = themeChoice(config.theme)
  const key = setting === 'auto' ? identify(live ? telemetry : null) : setting
  const [name, accent, secondary, base, style] = themes[key]
  const root = document.documentElement
  root.dataset.theme = key
  root.dataset.finish = style
  root.style.setProperty('--cyan', customAccent || accent)
  $('accent').value = customAccent || accent
  root.style.setProperty('--secondary', secondary)
  root.style.setProperty('--base', base)
  $('theme').value = setting
  $('themeName').textContent = (setting === 'auto' ? 'Auto · ' : '') + name
  $('themeBadge').textContent = key === 'lira' ? '' : name.split(' · ')[0]
}
$('theme').add(new Option('Automatique · constructeur', 'auto'))
for (const [key, [name]] of Object.entries(themes)) $('theme').add(new Option(name, key))
$('theme').onchange = () => {
  config.theme = themeChoice($('theme').value)
  applyTheme()
  paintHud()
  bootTheme = null
  updateStatus()
  persist()
}

const lightKey = 'lira-display-' + slot
const accentKey = lightKey + '-accent'
let customAccent = ''
function changeAccent(value) {
  customAccent = value
  if (!window.liraProjection)
    try {
      localStorage.setItem(accentKey, value)
    } catch {}
  applyTheme()
  paintHud()
}
$('accent').oninput = (e) => changeAccent(e.target.value)
$('resetAccent').onclick = () => changeAccent('')
let sound,
  previousFlags = []
function dim(value) {
  const level = Math.min(100, Math.max(20, Number(value) || 100))
  $('brightness').value = level
  $('percent').textContent = level + ' %'
  document.documentElement.style.setProperty('--night', 1 - level / 100)
  try {
    if (!window.liraProjection) localStorage.setItem(lightKey, String(level))
  } catch {}
}
try {
  const saved = localStorage.getItem(accentKey)
  if (!window.liraProjection && /^#[a-f0-9]{6}$/i.test(saved)) customAccent = saved
  dim(window.liraProjection ? 100 : localStorage.getItem(lightKey))
} catch {
  dim(100)
}
$('brightness').oninput = (e) => dim(e.target.value)
$('night').onclick = () => dim(Number($('brightness').value) > 45 ? 35 : 100)
function chime(flags) {
  if (!sound || sound.state !== 'running' || !$('sounds').checked) return
  const frequencies = { Boucliers: 660, Hydrogène: 430, Quantique: 530, Dégâts: 850 }
  flags.forEach((flag, i) => {
    const at = sound.currentTime + i * 0.42
    const tone = sound.createOscillator(),
      gain = sound.createGain()
    tone.frequency.value = frequencies[flag] || 500
    tone.frequency.setValueAtTime(tone.frequency.value, at)
    tone.frequency.setValueAtTime(tone.frequency.value * 0.72, at + 0.13)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(0.08, at + 0.02)
    gain.gain.linearRampToValueAtTime(0, at + 0.32)
    tone.connect(gain).connect(sound.destination)
    tone.start(at)
    tone.stop(at + 0.34)
  })
}
$('sounds').onchange = async () => {
  if (!$('sounds').checked) {
    await sound?.close()
    sound = null
    return
  }
  try {
    sound ??= new AudioContext()
    await sound.resume()
    chime(previousFlags.length ? previousFlags : ['Hydrogène'])
  } catch {
    $('sounds').checked = false
    $('fleetNotice').textContent = 'Audio indisponible sur cet écran.'
  }
}
for (const name of Object.keys(careers)) $('career').add(new Option(name, name))
$('createCareer').onclick = () => {
  const role = $('career').value
  const layout = careerLayout(role, upgrade(fresh()))
  layout.theme = config.theme
  addProfile(role, layout)
  $('fleetNotice').textContent = 'Profil créé · affecte tes commandes en édition.'
}
const roleKey = 'lira-role-' + slot
for (const pref of ['effects', 'mechanics']) {
  try {
    const saved = localStorage.getItem(roleKey + pref)
    if (saved !== null) $(pref).checked = saved === 'true'
  } catch {}
  $(pref).onchange = () => {
    try {
      localStorage.setItem(roleKey + pref, String($(pref).checked))
    } catch {}
    if (pref === 'effects') damage()
  }
}
try {
  $('role').value = localStorage.getItem(roleKey) || 'Pilote'
} catch {}
$('role').onchange = () => {
  try {
    localStorage.setItem(roleKey, $('role').value)
  } catch {}
}
$('applyRole').onclick = () => {
  const role = $('role').value
  const layout = crewLayout(role, upgrade(fresh()))
  layout.theme = config.theme
  addProfile(role, layout)
}
$('publish').hidden = !window.liraDeck?.publish
$('publish').onclick = async () => {
  const ok = await window.liraDeck.publish({
    role: $('role').value,
    name: profile(live).name,
    layout: portable(config, symbols, colors)
  })
  $('fleetNotice').textContent = ok
    ? 'Disposition disponible sur les fenêtres locales · sans affectations ni images.'
    : 'Profil trop volumineux.'
}
$('pull').onclick = async () => {
  const role = $('role').value,
    origin = epoch
  try {
    const shared = await window.liraDeck.shared(role)
    if (origin !== epoch || editing || !$('fleet').open) return
    if (!shared) {
      $('fleetNotice').textContent = 'Aucun profil publié pour ce rôle.'
      return
    }
    addProfile(shared.name.slice(0, 24) + ' · PC', portable(shared.layout, symbols, colors))
    $('fleetNotice').textContent = 'Copie reçue · commandes à associer'
  } catch {
    $('fleetNotice').textContent = 'Connecte cet écran au PC avant de récupérer un profil.'
  }
}
$('overlay').hidden = !window.liraDeck?.overlay
$('overlay').onclick = async () => {
  const on = await window.liraDeck.overlay($('overlay').getAttribute('aria-pressed') !== 'true')
  $('overlay').setAttribute('aria-pressed', on)
  $('overlay').textContent = on ? 'Masquer le HUD transparent' : 'Afficher le HUD transparent'
}

function filterShips() {
  const q = $('findShip').value.toLocaleLowerCase().trim()
  for (const b of $('minis').children) b.hidden = !b.textContent.toLocaleLowerCase().includes(q)
}
$('findShip').oninput = filterShips
function previews() {
  const grid = $('minis')
  grid.replaceChildren()
  function mini(name, layout, action, open, index = 0) {
    const button = document.createElement('button')
    button.type = 'button'
    const title = document.createElement('strong')
    title.textContent = name
    const map = document.createElement('div')
    map.className = 'miniMap'
    const detail = layout.details[index] || layout.details[0]
    const theme = themeChoice(layout.theme)
    map.style.setProperty('--mini', (themes[theme] || themes.lira)[1])
    const keys = layout.pages[index] || layout.pages[0]
    const screens = [...detail.hud, detail.center || { source: 6 }]
    detail.boxes.forEach((box, i) => {
      if (detail.hidden?.includes(i)) return
      const tile = document.createElement('span')
      const hud = screens[i - keys.length]
      if (hud) tile.innerHTML = icon(readings[hud.source][1])
      else tile.className = 'miniPad'
      Object.assign(tile.style, {
        left: box.x + '%',
        top: box.y + '%',
        width: box.w + '%',
        height: box.h + '%'
      })
      map.append(tile)
    })
    const hint = document.createElement('small')
    hint.setAttribute('role', 'status')
    hint.textContent = action
    button.append(title, map, hint)
    button.onclick = open
    grid.append(button)
  }
  book(live).entries.forEach((entry, i) =>
    mini(
      entry.name,
      entry.layout,
      'Ouvrir',
      () => {
        switchProfile(i)
        $('fleet').close()
      },
      entry.last
    )
  )
  for (const [name, theme, career, , [left, right]] of presets) {
    const layout = careerLayout(career, upgrade(fresh()))
    layout.theme = theme
    const first = layout.details[0]
    first.hud[0].source = left
    first.hud[1].source = right
    mini(name, layout, 'Créer · ' + career, () => {
      const entries = book(live).entries
      if (live) for (const p of entries) if (p.autoShip === name) delete p.autoShip
      entries.push({ name, layout, last: 0, ...(live ? { autoShip: name } : {}) })
      switchProfile(entries.length - 1)
      $('fleet').close()
    })
  }
  filterShips()
}
$('hangar').ontoggle = () => {
  if ($('hangar').open) previews()
}
function fleet() {
  applyTheme()
  const entry = profile(live)
  $('choose').replaceChildren(
    ...book(live).entries.map((p, i) => new Option(p.name + (p.model ? ' · ' + p.model : ''), i))
  )
  $('choose').selectedIndex = book(live).active
  $('profileName').value = entry.name
  $('shipInfo').textContent = live
    ? telemetry?.name || 'En attente du vaisseau'
    : 'Simulation · profils indépendants'
  if (telemetry?.device) $('shipInfo').textContent += ' · Écran ' + telemetry.device
  $('deleteProfile').disabled = book(live).entries.length === 1
  $('autoLabel').hidden = !live
  $('autoProfiles').checked = book(true).auto !== false
  $('linkModel').hidden = !live
  if ($('hangar').open && $('fleet').open) previews()
  $('linkModel').disabled = !telemetry?.model && !entry.model && !entry.autoShip
  $('linkModel').textContent =
    entry.model || entry.autoShip ? 'Dissocier ce vaisseau' : 'Associer au vaisseau actuel'
  if (live && entry.autoShip) $('shipInfo').textContent += ' · Rappel automatique pour ' + entry.autoShip
  $('profiles').textContent = 'Profils · ' + entry.name
}
$('profiles').onclick = () => {
  $('fleetNotice').textContent = ''
  fleet()
  if (live) window.liraDeck?.edit(true)
  $('fleet').showModal()
  if ($('hangar').open) previews()
}
$('fleet').onclose = () => {
  if (!editing) wake()
  if (live && !editing) window.liraDeck?.edit(false)
}
$('done').onclick = () => $('fleet').close()
$('choose').onchange = (e) => switchProfile(Number(e.target.value))
$('rename').onclick = () => {
  const name = $('profileName').value.trim()
  if (name) {
    profile(live).name = name
    persist()
    render()
  }
}
function addProfile(name, layout) {
  const entries = book(live).entries
  entries.push({ name: name.slice(0, 36), layout, last: 0 })
  switchProfile(entries.length - 1)
}
$('clone').onclick = () => addProfile(profile(live).name.slice(0, 28) + ' · copie', structuredClone(config))
$('deleteProfile').onclick = () => {
  const b = book(live)
  if (b.entries.length > 1 && confirm('Supprimer le profil « ' + profile(live).name + ' » et ses pages ?')) {
    b.entries.splice(b.active, 1)
    switchProfile(0)
  }
}
$('autoProfiles').onchange = () => {
  if (!live) return
  book(true).auto = $('autoProfiles').checked
  pendingModel = book(true).auto ? telemetry?.model : null
  persist()
}
$('linkModel').onclick = () => {
  const entry = profile(live)
  if (entry.model || entry.autoShip) {
    delete entry.model
    delete entry.autoShip
  } else if (telemetry?.model) {
    for (const p of book(live).entries) if (p.model === telemetry.model) delete p.model
    entry.model = telemetry.model
  }
  persist()
  fleet()
}
$('exportFile').onclick = () => {
  const data = { format: 'lira-deck-1', name: profile(live).name, layout: portable(config, symbols, colors) }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  a.download = 'Lira-Deck-' + data.name.replace(/[^\w-]/g, '-') + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
$('importFile').onclick = () => $('file').click()
$('file').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  e.target.value = ''
  const origin = epoch
  try {
    if (file.size > 512 * 1024) throw Error()
    const data = JSON.parse(await file.text())
    if (data.format !== 'lira-deck-1' || typeof data.name !== 'string') throw Error()
    const layout = portable(data.layout, symbols, colors)
    if (origin !== epoch || editing || !$('fleet').open) return
    $('fleetNotice').textContent = 'Nouveau profil importé · commandes à associer'
    addProfile(data.name.slice(0, 26) + ' · import', layout)
  } catch {
    $('fleetNotice').textContent = 'Fichier invalide ou trop volumineux (512 Ko maximum).'
  }
}
function immersion(enabled) {
  document.body.classList.toggle('immersed', enabled)
}
$('immersive').onclick = () => immersion(true)
$('leave').onclick = () => immersion(false)
$('snap').onclick = () => {
  config.snap = config.snap === false
  render()
}
$('addPad').onclick = () => {
  if (count() >= 48) return
  selected = count()
  changeButtons(config, page, selected, {
    label: 'Bouton ' + (selected + 1),
    symbol: 'bolt',
    color: 'blue',
    action: 0
  })
  render()
}
$('deletePad').onclick = () => {
  if (selected >= count()) return
  changeButtons(config, page, selected)
  selected = Math.min(selected, Math.max(0, count() - 1))
  render()
}
const count = () => config.pages[page].length
config = profile(false).layout
page = currentPage(false)
const states = new WeakSet([config.pages[0][1], config.pages[0][4]].filter(Boolean))
const svg = (d, attrs = '') => '<path d="' + d + '" ' + attrs + '/>'
// Le mode démo reste isolé des commandes du jeu, même après rechargement.
let live = false,
  telemetry = null,
  epoch = 0,
  pending = false
const controls = () => telemetry?.controls
const info = () =>
  !live
    ? 'Aucun envoi au jeu'
    : controls()
      ? 'À définir · touche la tuile pour choisir son action'
      : telemetry?.status === 'Flux actif'
        ? 'Voyants actifs · touche Activer les actions'
        : telemetry?.status || 'Connexion…'
let authorizing = false
function commandStatus() {
  const button = $('commandStatus')
  const ready = live && telemetry?.status === 'Flux actif'
  button.textContent = !live
    ? 'Simulation'
    : !ready
      ? 'Lecture seule'
      : controls()
        ? 'Jeu · actif'
        : 'Activer les actions'
  button.disabled = !ready || editing
  button.dataset.active = String(!!controls())
}
function openCommands(index) {
  if (editing || !live || telemetry?.status !== 'Flux actif') return
  window.liraDeck.edit(true)
  $('commandNotice').textContent = ''
  $('commands').showModal()
  drawCommands(index)
}
function drawCommands(index) {
  const access = controls()
  const offered = access?.actions || []
  const rows = $('actionRows')
  rows.replaceChildren()
  $('authorizeApi').hidden = !!access
  $('authorizeApi').disabled = authorizing
  $('lockCommands').hidden = !access
  $('saveCommands').hidden = true
  if (!access) {
    $('commandHelp').textContent =
      'Les voyants affichent l’état du vaisseau. Dans Star Citizen, active Game Telemetry Actions. Autorise ensuite les actions hors combat pour cette session sur les fenêtres locales de ce PC.'
    return
  }
  if (!offered.length) {
    $('commandHelp').textContent = 'Aucune action disponible. Vérifie Game Telemetry Actions dans le jeu.'
    return
  }
  $('commandHelp').textContent =
    offered.length +
    ' action' +
    (offered.length > 1 ? 's' : '') +
    ' disponible' +
    (offered.length > 1 ? 's' : '') +
    ' · ' +
    config.details[page].name +
    '. Choisis une action par bouton. Enregistrer ne déclenche rien. Les mécanismes complexes se règlent en Édition.'
  const changes = []
  const suggestions = { Train: 'v_deploy_landing_system', Ping: 'v_invoke_ping' }
  const buttons = config.pages[page]
  buttons.forEach((item, i) => {
    if (['lamp', 'dial', 'selector'].includes(item.mechanism)) return
    const label = document.createElement('label')
    label.textContent = item.label || 'Bouton ' + (i + 1)
    const select = document.createElement('select')
    select.add(new Option('À définir', ''))
    const groups = new Map()
    for (const action of offered) {
      if (!groups.has(action.group)) {
        const group = document.createElement('optgroup')
        group.label = action.group
        groups.set(action.group, group)
        select.append(group)
      }
      const suggestion = suggestions[item.label] === action.name
      groups
        .get(action.group)
        .append(new Option((suggestion ? 'Suggestion · ' : '') + action.name, action.name))
    }
    if (item.gameAction && !offered.some((a) => a.name === item.gameAction)) {
      const old = new Option('Indisponible · ' + item.gameAction, '@old')
      old.disabled = true
      select.add(old)
      select.value = '@old'
    } else select.value = item.gameAction || ''
    if (i === index) label.className = 'chosen'
    label.append(select)
    rows.append(label)
    changes.push({ item, select })
  })
  if (!changes.length)
    $('commandNotice').textContent =
      'Cette page ne contient aucun bouton simple disponible. Utilise Édition pour changer une affectation existante.'
  $('saveCommands').hidden = !changes.length
  $('saveCommands').onclick = () => {
    if (!controls() || config.pages[page] !== buttons || !live || editing) return
    for (const { item, select } of changes) {
      if (select.value === '') delete item.gameAction
      else if (controls().actions.some((a) => a.name === select.value)) item.gameAction = select.value
    }
    $('commands').close()
    render()
    if (persist()) $('feedback').textContent = 'Affectations enregistrées · appuie pour commander'
  }
  rows.querySelector('.chosen select')?.focus()
}
$('commandStatus').onclick = () => openCommands()
$('closeCommands').onclick = () => $('commands').close()
$('commands').onclose = () => {
  if (live && !editing) window.liraDeck.edit(false)
}
$('authorizeApi').onclick = async () => {
  if (authorizing || controls()) return
  authorizing = true
  $('commandNotice').textContent = 'Lecture des actions proposées par Star Citizen…'
  try {
    const pending = window.liraDeck.authorizeApi()
    $('authorizeApi').disabled = true
    const message = await pending
    $('commandNotice').textContent = message || ''
  } catch {
    $('commandNotice').textContent = 'Connexion impossible. Vérifie Game Telemetry Actions dans le jeu.'
  } finally {
    authorizing = false
    $('authorizeApi').disabled = false
  }
}
$('lockCommands').onclick = async () => {
  await window.liraDeck.lock()
  $('commands').close()
}
function binding(item) {
  const value = item?.gameAction
  if (!value || !controls()?.actions.some((a) => a.name === value)) return null
  return { kind: 'api', value }
}
function actionSelect(item, title = 'Action proposée par le jeu') {
  const label = document.createElement('label')
  label.textContent = title
  const select = document.createElement('select')
  select.add(new Option('Aucune affectation', ''))
  const groups = new Map()
  function add(group, text, value) {
    if (!groups.has(group)) {
      const options = document.createElement('optgroup')
      options.label = group
      groups.set(group, options)
      select.append(options)
    }
    groups.get(group).append(new Option(text, value))
  }
  for (const a of controls()?.actions || []) add('API · ' + a.group, a.name, a.name)
  const saved = item.gameAction
  select.value = saved || ''
  if (saved && select.selectedIndex < 0) {
    const option = new Option('Indisponible · ' + item.gameAction, 'blocked!')
    option.disabled = true
    select.add(option)
    select.value = option.value
  }
  const hint = document.createElement('small')
  hint.setAttribute('role', 'status')
  function refreshHint() {
    const duplicates = conflicts(config, item)
    hint.hidden = false
    hint.classList.toggle('conflict', duplicates.length > 0)
    hint.textContent =
      explain(item, controls(), telemetry?.status) +
      (duplicates.length ? ' · Doublon avec ' + duplicates.join(', ') : '')
  }
  select.onchange = () => {
    delete item.gameAction
    if (select.value) item.gameAction = select.value
    refreshHint()
    paint()
    if (selected >= count()) inspector()
  }
  label.append(select)
  refreshHint()
  $('fields').append(label, hint)
}
async function request(command) {
  return command ? window.liraDeck.tap(command) : window.liraDeck.read()
}
let lastVoice = 0
function flash(button, result, voice = false) {
  if (!button || button.hidden) return
  const mark = document.createElement('span')
  mark.className = 'answer'
  mark.dataset.kind =
    result === 'Action acceptée' ? 'ok' : /inconnu|absente/.test(result) ? 'unknown' : 'refused'
  if (voice) mark.innerHTML = icon('microphone')
  mark.append({ ok: '✓', refused: '×', unknown: '?' }[mark.dataset.kind])
  mark.setAttribute('aria-hidden', 'true')
  button.querySelector('.answer')?.remove()
  button.append(mark)
  setTimeout(() => mark.remove(), 1050)
}
function voiceFeedback() {
  const event = telemetry?.feedback
  if (!live || editing || !event || event.id === lastVoice) return
  lastVoice = event.id
  const layout = window.liraProjection ? profile(true).layout : config
  layout.pages[page].forEach((item, index) => {
    if (targets(item).some(([, target]) => target?.gameAction === event.action))
      flash($('pads').children[index], event.result, true)
  })
  $('feedback').textContent = 'Micro · ' + event.result
}
async function press(item, button) {
  const action = binding(item)
  if (!action || pending || !controls()?.ticket) return
  const ticket = controls().ticket
  const origin = epoch
  pending = true
  button.classList.add('sending')
  $('feedback').textContent = 'Envoi…'
  try {
    const result = await request({ ...action, ticket })
    if (origin === epoch) {
      $('feedback').textContent = result
      flash(button, result)
    }
  } catch {
    if (origin === epoch) $('feedback').textContent = 'Résultat inconnu · vérifie dans le jeu'
  } finally {
    pending = false
    button.classList.remove('sending')
  }
}
function source(next, reason) {
  epoch++
  sampleFuel(null, performance.now())
  samples = []
  checks.clear()
  if (editing) finish(false)
  $('fleet').close()
  $('commands').close()
  $('screens').close()
  immersion(false)
  live = next
  config = profile(live).layout
  selected = 0
  page = currentPage(live)
  telemetry = null
  $('source').textContent = live ? 'Simulation' : 'Jeu local'
  document.querySelector('.shipname').textContent = live ? 'JEU LOCAL' : 'ARV–07  /  ALTAÏR'
  document.querySelector('.sim').textContent = live ? 'Lecture seule' : 'Simulation'
  window.liraDeck?.edit(!live)
  render()
  if (reason) $('feedback').textContent = reason
  if (live) {
    pendingModel = null
    poll(epoch)
  }
}
let pendingModel = null
async function poll(origin) {
  try {
    const snapshot = await request()
    if (origin !== epoch) return
    // Le profil de jeu reste éditable même si la fenêtre principale simule un vol.
    const data = snapshot.simulation
      ? { status: 'Hors jeu', faces: [], indicators: {}, controls: null }
      : snapshot
    const previous = telemetry
    telemetry = data
    samples = sampleFuel(data, performance.now())
    if (previous?.model !== data.model) {
      checks.clear()
      document.querySelector('.shipname').textContent = data.name || 'JEU LOCAL'
      pendingModel = book(true).auto !== false ? data.model : null
    }
    if ($('commands').open && (data.status !== 'Flux actif' || previous?.model !== data.model))
      $('commands').close()
    if (pendingModel && !editing && !$('fleet').open) {
      const index = matchProfile(book(true).entries, pendingModel)
      pendingModel = null
      if (index >= 0 && index !== book(true).active) switchProfile(index)
    }
    const changed =
      !previous ||
      !!previous.controls !== !!data.controls ||
      previous.status !== data.status ||
      previous.model !== data.model ||
      previous.manufacturer !== data.manufacturer ||
      previous.faceCount !== data.faceCount ||
      previous.faces.map(Number.isFinite).join() !== data.faces.map(Number.isFinite).join() ||
      JSON.stringify(previous.controls?.actions) !== JSON.stringify(data.controls?.actions)
    if (changed) {
      if (
        $('commands').open &&
        JSON.stringify(previous?.controls?.actions) !== JSON.stringify(data.controls?.actions)
      )
        drawCommands()
      render()
    } else if (!editing) refreshInstruments()
    setTimeout(() => poll(origin), 100)
  } catch (error) {
    if (origin !== epoch) return
    if (!editing) return source(false, 'Liaison locale perdue')
    telemetry = null
    $('feedback').textContent = 'Hors jeu · modifications conservées dans l’éditeur'
    setTimeout(() => poll(origin), 1000)
  }
}
$('source').onclick = () => source(!live)
function measured(key, unit) {
  const value = telemetry?.[key]
  return Number.isFinite(value) ? Math.round(unit === '%' ? value * 100 : value) + unit : '—'
}

// Only animate the geometry. Numbers and alarms always use the latest sample.
function setLevel(path, value) {
  path.classList.toggle('smooth', value > 0 && path.hasAttribute('data-known'))
  path.toggleAttribute('data-known', Number.isFinite(value))
  path.setAttribute('visibility', value > 0 ? 'visible' : 'hidden')
  const dash = (value ?? 0) + ' 101'
  if (path.getAttribute('stroke-dasharray') !== dash) path.setAttribute('stroke-dasharray', dash)
}

function updateGauge(tile, h) {
  const metric = ['hydrogen', 'quantum', 'shield', null][h.source]
  const ratio = telemetry?.[metric]
  const value = live ? (Number.isFinite(ratio) ? ratio * 100 : null) : readings[h.source][2]
  setLevel(tile.querySelector('.level'), value)
  tile.querySelector('.number').firstChild.nodeValue = value == null ? '—' : Math.round(value)
  tile.querySelector('.aux b').textContent = live
    ? [
        measured('boost', '%'),
        measured('altitude', ' m'),
        measured('health', '%'),
        measured('speed', ' m/s')
      ][h.source]
    : readings[h.source][4]
  tile
    .querySelectorAll('.tick')
    .forEach((tick, i) =>
      tick.setAttribute(
        'stroke',
        value > 0 && i / 44 <= value / 100 ? 'currentColor' : 'var(--hud-track, #405460)'
      )
    )
}

function gauge(h) {
  const [name, symbol, , aux] = readings[h.source]
  const arc = 'M36 164 A93 93 0 1 1 184 164'
  let marks = ''
  for (let i = 0; i <= 44; i++) {
    const major = i % 4 === 0
    marks +=
      '<path d="M110 27v' +
      (major ? 10 : 4) +
      '" transform="rotate(' +
      (i * 5.7 - 125.4) +
      ' 110 108)" class="tick" stroke-width="' +
      (major ? 2 : 1) +
      '"/>'
  }
  const brand = document.documentElement.dataset.theme
  const dial =
    h.style === 'Arc' && instruments[brand]
      ? fuelScale(brand, 0)
      : h.style === 'Arc'
        ? svg(arc, 'stroke="var(--hud-track, #243947)" stroke-width="8"') +
          svg(arc, 'class="level" stroke="currentColor" stroke-width="8" pathLength="100"') +
          svg(arc, 'class="dialSlots" stroke-width="9" pathLength="100" stroke-dasharray="0.5 3.5"') +
          marks
        : svg('M10 161H210', 'stroke="var(--hud-track, #334651)" stroke-width="18"') +
          svg('M10 161H210', 'class="level" stroke="currentColor" stroke-width="18" pathLength="100"') +
          svg(
            'M10 161H210',
            'stroke="var(--base, #08131e)" stroke-width="19" pathLength="100" stroke-dasharray="1 3"'
          )
  return (
    '<span class="hudLabel">' +
    icon(symbol) +
    name +
    '</span><div class="dial"><svg viewBox="0 0 220 190" fill="none">' +
    dial +
    '</svg><div class="number">—<span>%</span></div></div><div class="aux">' +
    aux +
    '<b></b></div>'
  )
}

// Plan original en symétrie axiale. Le dessin est décoratif.
function airframe() {
  const wing =
    [
      [
        'M0 -116 12 -82 18 -34 39 -5 54 -31 65 -25 66 -4 116 38 123 67 72 49 67 78 46 86 31 63 21 96 0 85Z',
        '#163d51'
      ],
      ['M18 -33 42 3 43 50 21 65 9 16Z', '#225770'],
      ['M65 -4 117 40 122 65 67 42Z', 'var(--hud-hull, #204b61)'],
      ['M71 11 107 41 110 49 71 33Z', 'var(--hud-shadow, #0c2433)'],
      ['M74 43 118 63 102 48 73 37Z', 'var(--hud-hull, #3c7184)'],
      ['M45 -3 53 -34 63 -29 70 -4 69 65 63 78 44 78 39 61Z', 'var(--hud-shadow, #0e293b)'],
      ['M48 1 55 -20 62 0 62 53 48 53Z', '#28566c'],
      ['M47 58H64L62 73H48Z', 'var(--hud-hull, #448499)'],
      ['M0 -116 11 -77 14 -33 24 12 17 75 0 87Z', '#25617a'],
      ['M0 -79 8 -58 12 -29 0 -12Z', 'var(--hud-shadow, #0a1a2e)'],
      ['M0 -6 15 -22 18 18 0 37Z', 'var(--hud-shadow, #113040)'],
      ['M0 40 20 24 18 61 14 75 0 70Z', 'var(--hud-shadow, #0a2233)'],
      ['M24 26 39 13 34 80 20 96Z', 'var(--hud-hull, #2e657a)'],
      [
        'M93 19V-10M90 22V2M100 28V12M50 10H60M50 16H60M50 22H60M50 28H60M50 34H60M50 40H60M3 48H14M3 54H14M3 60H14',
        'none'
      ]
    ]
      .map(([d, c]) => svg(d, 'fill="' + c + '"'))
      .join('') + svg('M47 80H62M3 85H14', 'stroke="var(--hud-lit, #8afbff)" stroke-width="4"')
  return (
    '<g stroke="#86ddf7" stroke-width="1" stroke-linejoin="round">' +
    wing +
    '<g transform="scale(-1 1)">' +
    wing +
    '</g></g>'
  )
}
let demoFaces = [0.94, 0.76, 0.38, 1]
const faceCount = () => (live ? telemetry?.faceCount || 0 : demoFaces.length)
function configureShields(detail) {
  if (!live) {
    row(
      'Simulation · faces du bouclier',
      [
        [1, 'Bulle'],
        [2, '2 faces'],
        [4, '4 faces']
      ],
      faceCount(),
      (n) => {
        demoFaces = n === 1 ? [0.77] : n === 2 ? [0.94, 0.6] : [0.94, 0.76, 0.38, 1]
      }
    )
    $('fields').append('En pilotage, touche un côté pour le renforcer et le centre pour équilibrer.')
    return
  }
  $('fields').append('Boucliers en lecture seule dans le jeu.')
}
function shieldTargets(tile) {
  if (live || editing) return
  const count = faceCount()
  if (count !== 2 && count !== 4) return
  const ns = 'http://www.w3.org/2000/svg'
  const overlay = document.createElementNS(ns, 'svg')
  overlay.setAttribute('viewBox', '-250 -158 500 316')
  overlay.classList.add('shieldTargets')
  for (const { index, angle } of [...sectors(count), { index: 4, angle: 0 }]) {
    const center = index === 4
    const target = document.createElementNS(ns, center ? 'circle' : 'path')
    if (center) target.setAttribute('r', '42')
    else {
      target.setAttribute('d', targetPath(count))
      target.setAttribute('transform', 'rotate(' + angle + ')')
    }
    const name = center ? 'Rééquilibrer les boucliers' : 'Renforcer · ' + directions[index]
    target.dataset.zone = index
    target.setAttribute('aria-label', name)
    target.setAttribute('role', 'button')
    target.onclick = (e) => {
      if (!e.isTrusted || e.detail !== 1 || live || editing) return
      target.animate(
        [
          { fill: 'var(--hud-lit, #72f4ff)', fillOpacity: 0.65 },
          { fill: 'var(--hud-lit, #72f4ff)', fillOpacity: 0.05 }
        ],
        { duration: 420 }
      )
      demoFaces = redistribute(demoFaces, index)
      refreshInstruments()
      $('feedback').textContent = name + ' · simulation'
    }
    overlay.append(target)
  }
  if (!editing) {
    const badge = document.createElementNS(ns, 'g')
    badge.setAttribute('class', 'balanceMark')
    badge.setAttribute('aria-hidden', 'true')
    badge.innerHTML =
      '<circle r="18" fill="var(--hud-shadow, #081826)" stroke="var(--hud-lit, #81e9fc)"/><path d="M-8 -4H8 M-8 4H8" stroke="var(--hud-lit, #adf5ff)" stroke-width="3" stroke-linecap="round"/>'
    overlay.append(badge)
  }
  tile.append(overlay)
}

const demoPower = {
  reactors: true,
  engines: true,
  weapons: false,
  coolers: true,
  support: true,
  gravity: true,
  sensors: false,
  generators: true,
  emitters: true
}
function selectField(title, entries, value, change) {
  const label = document.createElement('label')
  label.textContent = title
  const select = document.createElement('select')
  for (const [key, name] of Object.entries(entries)) select.add(new Option(name, key))
  select.value = value
  select.onchange = () => change(select.value)
  label.append(select)
  $('fields').append(label)
}
let demoLevels = { weapons: 4, engines: 4, generators: 4 }
function configureEnergy() {
  $('fields').append(live ? 'Énergie en lecture seule.' : 'Simulation · 12 unités à répartir.')
}
function energyPanel(tile, h) {
  tile.classList.add('energyPanel')
  tile.innerHTML = '<strong>ÉNERGIE</strong>'
  for (const [key, name] of Object.entries(channels)) {
    const line = document.createElement('div')
    line.dataset.channel = key
    line.innerHTML = '<span>' + name + '</span><b></b>'
    if (!live)
      for (const sign of [-1, 1]) {
        const id = key + (sign > 0 ? 'Plus' : 'Minus')
        const btn = document.createElement(editing ? 'span' : 'button')
        btn.setAttribute('aria-label', energyActions[id])
        btn.textContent = sign > 0 ? '+' : '−'
        btn.dataset.adjust = id
        if (!editing)
          btn.onclick = (e) => {
            if (!e.isTrusted || e.detail !== 1 || editing) return
            if (!live) {
              demoLevels = adjustEnergy(demoLevels, key, sign)
              refreshInstruments()
            }
          }
        line.append(btn)
      }
    tile.append(line)
  }
  tile.append(document.createElement('small'))
  updateEnergy(tile, h)
}
function updateEnergy(tile, h) {
  const free = 12 - Object.values(demoLevels).reduce((a, b) => a + b, 0)
  tile.querySelector('small').textContent = live
    ? 'État des circuits · niveaux non reçus'
    : 'Simulation · réserve ' + free + ' / 12'
  for (const line of tile.querySelectorAll('[data-channel]')) {
    const key = line.dataset.channel
    const on = telemetry?.indicators?.[key]
    line.querySelector('b').textContent = live
      ? typeof on === 'boolean'
        ? on
          ? 'ON'
          : 'OFF'
        : '—'
      : demoLevels[key] + ' / 12'
    if (!live) line.style.setProperty('--level', (demoLevels[key] / 12) * 100 + '%')
    for (const btn of line.querySelectorAll('button')) {
      const id = btn.dataset.adjust
      btn.disabled = id.endsWith('Plus') ? !free : !demoLevels[key]
      btn.title = energyActions[id]
    }
  }
}

function configurePower() {
  $('fields').append(
    live ? 'Circuits en lecture seule.' : 'Touche un circuit pour simuler sa mise sous tension ou son arrêt.'
  )
}
function powerPanel(tile, h) {
  tile.classList.add('powerPanel')
  const title = document.createElement('strong')
  title.innerHTML = icon('bolt') + ' Alimentation'
  tile.append(title)
  for (const [key, name] of Object.entries(powerNames)) {
    const cell = document.createElement(editing ? 'span' : 'button')
    cell.dataset.circuit = key
    cell.innerHTML = '<span>' + name + '</span><b>—</b>'
    if (key === 'coolers') cell.firstElementChild.dataset.short = 'Refroid.'
    if (!editing)
      cell.onclick = (e) => {
        if (!e.isTrusted || e.detail !== 1 || editing) return
        if (!live) {
          demoPower[key] = !demoPower[key]
          updatePower(tile, h)
        }
      }
    tile.append(cell)
  }
  updatePower(tile, h)
}
function updatePower(tile, h) {
  for (const cell of tile.querySelectorAll('[data-circuit]')) {
    const key = cell.dataset.circuit
    const value = live ? telemetry?.indicators?.[key] : demoPower[key]
    cell.dataset.state = String(value)
    cell.querySelector('b').textContent = value === true ? 'ON' : value === false ? 'OFF' : '—'
    cell.disabled = live
    cell.title = powerNames[key] + (live ? ' · Lecture seule' : '')
  }
}
const signalOf = (item) =>
  item.signal ?? (Object.hasOwn(defaultSignals, item.label) ? defaultSignals[item.label] : '')
function updateStatus() {
  voiceFeedback()
  damage()
  const flags = warnings(live ? telemetry : { faces: demoFaces })
  if (!flags.length) for (const effect of $('alerts').getAnimations()) effect.cancel()
  if (live && !editing) {
    const added = newWarnings(previousFlags, flags)
    if (added.length) {
      chime(added)
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        $('alerts').animate(
          [
            { backgroundColor: '#853809', color: '#fff' },
            { backgroundColor: '#361f16', color: '#ffba76' }
          ],
          { duration: 680, iterations: 2 }
        )
    }
  }
  previousFlags = live ? flags : []
  $('alerts').textContent = flags.length ? '⚠ ' + flags.join(' · ') : ''
  $('alerts').hidden = !flags.length
  if (!live) {
    config.pages[page].forEach((item, i) => {
      if (item.mechanism === 'lamp')
        $('pads').children[i].classList.toggle(
          'on',
          !!demoPower[signalOf(item)] || signalOf(item) === 'lights'
        )
    })
    return
  }
  config.pages[page].forEach((item, i) => {
    const pad = $('pads').children[i]
    const key = signalOf(item)
    if (!key) return
    const value = telemetry?.indicators?.[key]
    pad.dataset.state = String(value)
    pad.querySelector('em').textContent = value === true ? 'ON' : value === false ? 'OFF' : '—'
    if (!editing) pad.setAttribute('aria-pressed', value === true)
  })
}

// Garder les cibles tactiles en place entre le début et la fin d'un appui.
const sampleFuel = fuelHistory()
let samples = []
const demoSamples = Array.from({ length: 61 }, (_, i) => ({ t: i * 1000, value: 0.76 - i / 1500 }))
const lists = [
  ['Portes fermées', 'Réacteurs actifs', 'Boucliers actifs', 'Autorisation reçue', 'Zone dégagée'],
  ['Autorisation reçue', 'Vitesse réduite', 'Train sorti', 'Zone dégagée', 'Moteurs coupés']
]
const checks = new Map()
function readout(tile, h) {
  const data = live
    ? telemetry
    : {
        health: 0.98,
        shield: 0.77,
        hydrogen: 0.72,
        quantum: 0.38,
        boost: 0.85,
        speed: 247,
        altitude: 1840,
        verticalSpeed: 6,
        heading: 63,
        indicators: demoPower
      }
  const pct = (v) => (Number.isFinite(v) ? Math.round(v * 100) + ' %' : '—')
  const unit = (v, u) => (Number.isFinite(v) ? Math.round(v) + u : '—')
  const panel = tile.querySelector('.readout')
  if (h.source === 11) {
    const demo = !live || data?.simulation
    const angle = demo ? 8 : flightSlope(data?.speed, data?.verticalSpeed)
    if (!panel.children.length)
      panel.innerHTML = `
    <svg class="horizon" viewBox="-110 -61 220 122" aria-hidden="true">
      <g><path fill="#18374d" d="M-150 -150H150V0H-150Z"/><path fill="#513628" d="M-150 0H150V150H-150Z"/>
      <path stroke="currentColor" fill="none" d="M-140 0H140 M-30 -20H30 M-15 -10H15 M-15 10H15 M-30 20H30"/></g>
      <path stroke="white" fill="none" stroke-width="3" d="M-56 0H-18L-10 6 0 -4 10 6 18 0H56"/>
    </svg><b></b><span></span><span></span>`
    const [svg, title, vv, acc] = panel.children
    svg.firstElementChild.setAttribute(
      'transform',
      'rotate(' + (demo ? -12 : 0) + ') translate(0 ' + (angle ?? 0) * 0.62 + ')'
    )
    svg.firstElementChild.style.visibility = angle === null ? 'hidden' : 'visible'
    title.textContent = (demo ? 'Horizon simulé · ' : 'Pente estimée · ') + unit(angle, '°')
    vv.textContent = 'V. verticale · ' + unit(data?.verticalSpeed, ' m/s')
    const a = demo ? 1.2 : data?.acceleration
    acc.textContent = 'Accél. estimée · ' + (Number.isFinite(a) ? a.toFixed(1) + ' m/s²' : '—')
    return
  }
  if (h.source === 7) {
    const bars = [
      ['Coque', data?.health],
      ['Boucliers', data?.shield],
      ['Boost', data?.boost]
    ]
    if (!panel.children.length)
      panel.innerHTML =
        bars
          .map(
            ([name]) => `<div class="meter"><span>${name}</span><b></b><div class="track"><i></i></div></div>`
          )
          .join('') + '<div class="circuits"></div>'
    bars.forEach(([, value], i) => {
      const meter = panel.children[i]
      meter.querySelector('b').textContent = pct(value)
      const track = meter.querySelector('.track')
      const bar = track.firstChild
      bar.classList.toggle('smooth', value > 0 && !track.hidden)
      track.hidden = !Number.isFinite(value)
      bar.style.transform = 'scaleX(' + (value ?? 0) + ')'
    })
    panel.querySelector('.circuits').innerHTML = Object.entries(powerNames)
      .map(([k, name]) => {
        const state = data?.indicators?.[k]
        return (
          '<span data-live="' +
          state +
          '">' +
          name +
          ' <b>' +
          (typeof state === 'boolean' ? (state ? 'ON' : 'OFF') : '—') +
          '</b></span>'
        )
      })
      .join('')
  } else if (h.source === 8) {
    const series = live ? samples : demoSamples
    const mins = autonomy(series)
    const duration = series.length ? series.at(-1).t - series[0].t : 0
    const max = Math.max(...series.map((s) => s.value), 0),
      min = Math.min(...series.map((s) => s.value), 1)
    const points = series
      .map((s) =>
        [
          ((s.t - series[0].t) * 200) / Math.max(1, duration),
          65 - ((s.value - min) * 58) / Math.max(0.0001, max - min)
        ].join(',')
      )
      .join(' ')
    panel.innerHTML =
      '<small>HYDROGÈNE · ' +
      Math.round(duration / 1000) +
      ' s</small><strong>' +
      pct(data?.hydrogen) +
      '</strong><svg viewBox="0 0 200 72" aria-label="Historique hydrogène"><polyline fill="none" stroke="currentColor" stroke-width="2" points="' +
      points +
      '"/></svg><span>Autonomie estimée</span><b>' +
      (mins === null ? '—' : mins === 0 && data?.hydrogen > 0 ? '&lt; 1 min' : '≈ ' + mins + ' min') +
      '</b><small>Quantique · ' +
      pct(data?.quantum) +
      '</small>'
  } else if (h.source === 10) {
    panel.innerHTML = [
      ['Vitesse', unit(data?.speed, ' m/s')],
      ['Cap', unit(data?.heading, '°')],
      ['Altitude', unit(data?.altitude, ' m')],
      ['V. verticale', unit(data?.verticalSpeed, ' m/s')]
    ]
      .map(([k, v]) => '<div class="flightRow">' + k + '<b>' + v + '</b></div>')
      .join('')
  }
}
function extraPanel(tile, h) {
  tile.classList.add('engineering')
  tile.innerHTML = '<div class="panelName">' + readings[h.source][0] + '</div><div class="readout"></div>'
  if (h.source !== 9) return readout(tile, h)
  const body = tile.querySelector('.readout')
  const key = [slot, live, book(live).active, telemetry?.model, page, tile.dataset.screen].join('/')
  if (!checks.has(key)) checks.set(key, { phase: 0, done: [new Set(), new Set()] })
  const check = checks.get(key)
  function draw() {
    body.replaceChildren()
    const btn = (name, action, active) => {
      const el = document.createElement(editing ? 'span' : 'button')
      el.textContent = name
      el.setAttribute('aria-pressed', active)
      if (!editing)
        el.onclick = () => {
          action()
          draw()
        }
      body.append(el)
    }
    const done = check.done[check.phase]
    btn((check.phase ? 'Atterrissage' : 'Décollage') + ' ⇄', () => (check.phase = 1 - check.phase), false)
    lists[check.phase].forEach((label, i) =>
      btn(
        (done.has(i) ? '✓ ' : '○ ') + label,
        () => {
          if (!done.delete(i)) done.add(i)
        },
        done.has(i)
      )
    )
    btn('Réinitialiser · ' + done.size + '/5', () => done.clear(), false)
  }
  draw()
}
function soundEffect(kind) {
  if (!$('mechanics').checked) return
  try {
    const ctx = (effectsAudio ??= new AudioContext())
    if (ctx.state === 'suspended') ctx.resume()
    const f = { key: 380, lever: 170, dial: 790, guard: 125, selector: 520 }[kind] || 300
    const osc = ctx.createOscillator(),
      v = ctx.createGain(),
      now = ctx.currentTime
    osc.type = kind === 'dial' ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(f, now)
    osc.frequency.exponentialRampToValueAtTime(f * 0.36, now + 0.055)
    v.gain.setValueAtTime(0.09, now)
    v.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)
    osc.connect(v).connect(ctx.destination)
    osc.start()
    osc.stop(now + 0.08)
  } catch {}
}
let effectsAudio,
  bootTheme,
  damageStage = 0
function wake() {
  if ($('fleet').open) return
  const theme = document.documentElement.dataset.theme
  if (bootTheme === theme) return
  bootTheme = theme
  if (!$('effects').checked || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  $('boot')
    .getAnimations()
    .forEach((animation) => animation.cancel())
  $('boot').textContent = themes[theme][0] + '  /  INITIALISATION'
  $('boot').animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }],
    { duration: 1150 }
  )
  const brandIndex = Object.keys(themes).indexOf(theme)
  $('board')
    .getAnimations()
    .forEach((a) => {
      if (a.id === 'deck-start') a.cancel()
    })
  $('board').animate(
    [
      { outline: '2px solid transparent' },
      { outline: '2px solid ' + themes[theme][1], offset: 0.4 },
      { outline: '2px solid transparent' }
    ],
    { id: 'deck-start', duration: 650 + brandIndex * 22 }
  )
  const finish = themes[theme][4]
  const effect = {
    drake: [
      { filter: 'brightness(.2)' },
      { filter: 'brightness(1.35)' },
      { filter: 'brightness(.45)' },
      { filter: 'brightness(1)' }
    ],
    rsi: [{ clipPath: 'inset(48% 49%)' }, { clipPath: 'inset(48% 0)' }, { clipPath: 'inset(0)' }],
    anvil: [{ clipPath: 'inset(0 46%)' }, { clipPath: 'inset(0)' }],
    origin: [
      { opacity: 0, transform: 'scale(.94)' },
      { opacity: 1, transform: 'scale(1)' }
    ],
    aegis: [{ clipPath: 'inset(100% 0 0)' }, { clipPath: 'inset(0)' }]
  }[theme] ||
    {
      industrial: [{ opacity: 0.35 }, { opacity: 0.66 }, { opacity: 0.6 }, { opacity: 1 }],
      technical: [{ clipPath: 'inset(49% 0)' }, { clipPath: 'inset(0)' }],
      luxury: [
        { opacity: 0.3, filter: 'blur(3px)' },
        { opacity: 1, filter: 'blur(0px)' }
      ],
      sport: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }]
    }[finish] || [{ opacity: 0.4 }, { opacity: 1 }]
  Array.from($('hud').children).forEach((el, i) =>
    el.animate(effect, {
      delay: (brandIndex % 2 ? 2 - i : i) * (75 + brandIndex * 4),
      duration: 560 + brandIndex * 12,
      fill: 'backwards',
      easing: 'ease-out'
    })
  )
}
function damage() {
  const hp = live ? telemetry?.health : null
  const level = $('effects').checked && Number.isFinite(hp) ? (hp <= 0.3 ? 2 : hp <= 0.75 ? 1 : 0) : 0
  document.body.dataset.damage = level
  if (level > damageStage && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('hud').animate([{ opacity: 1 }, { opacity: 0.66 }, { opacity: 1 }, { opacity: 0.81 }, { opacity: 1 }], {
      duration: 1150
    })
  damageStage = level
}
function overlayRead() {
  window.liraDeck
    .read()
    .then((data) => {
      const val = (x, m = 1) => (Number.isFinite(x) ? Math.round(x * m) : '—')
      $('glass').textContent =
        (data.simulation ? 'SIMULATION  ·  ' : '') +
        data.status +
        '    /    ' +
        val(data.speed) +
        ' m/s    CAP ' +
        val(data.heading) +
        '°    ALT ' +
        val(data.altitude) +
        ' m    H₂ ' +
        val(data.hydrogen, 100) +
        '%    QT ' +
        val(data.quantum, 100) +
        '%    BOUCLIERS ' +
        val(data.shield, 100) +
        '%'
    })
    .catch(() => ($('glass').textContent = 'Flux indisponible'))
}

function screenList(detail) {
  detail.center ??= { source: 6, color: 'blue', style: 'Arc' }
  return [...detail.hud, detail.center]
}
function refreshInstruments() {
  const tiles = $('hud').children
  for (const tile of tiles) {
    const h = screenList(config.details[page])[Number(tile.dataset.screen)]
    if (h.source === 4) updatePower(tile, h)
    else if (h.source === 5) updateEnergy(tile, h)
    else if (h.source === 6) updateRadar(tile)
    else if (h.source >= 7) readout(tile, h)
    else updateGauge(tile, h)
  }
  updateStatus()
}
function chooseScreen(index) {
  const detail = config.details[page]
  const h = screenList(detail)[index]
  $('sources').replaceChildren()
  readings.forEach(([name, symbol], source) => {
    const option = document.createElement('button')
    option.innerHTML = icon(symbol) + name
    option.setAttribute('aria-pressed', h.source === source)
    option.onclick = () => {
      $('screens').close()
      if (config.details[page] !== detail || editing) return
      h.source = source
      persist()
      render()
    }
    $('sources').append(option)
  })
  $('screens').showModal()
}
$('closeScreens').onclick = () => $('screens').close()

function shieldRing() {
  let ring = ''
  for (const { index: i, angle, arc } of sectors(faceCount())) {
    const [x, y] = [
      [0, -118],
      [0, 118],
      [-128, 0],
      [128, 0]
    ][i]
    ring +=
      `<g data-face="${i}"><g transform="rotate(${angle})" stroke-linecap="round" stroke-width="6">` +
      svg(arc, 'stroke="var(--hud-track, #254051)"') +
      svg(arc, 'class="level" pathLength="100"') +
      `</g><g transform="translate(${x} ${y})"><title></title><rect x="-24" y="-11" width="48" height="22" rx="6" fill="var(--hud-shadow, #061321)"/><text y="5" font-size="15"></text></g></g>`
  }
  return (
    '<g text-anchor="middle" font-family="monospace" font-weight="bold">' +
    ring +
    '<text class="total" x="0" y="153" fill="var(--hud-lit, #adeeff)" font-size="13"></text></g>'
  )
}
function updateRadar(tile) {
  const faces = live ? telemetry?.faces || [] : demoFaces
  for (const { index: i, name } of sectors(faceCount())) {
    const group = tile.querySelector('[data-face="' + i + '"]')
    const value = faces[i]
    const known = Number.isFinite(value)
    const level = known ? Math.round(value * 100) : 0
    const color = !known
      ? 'var(--hud-legend, #91a7b6)'
      : level <= 25
        ? '#ff737e'
        : level <= 50
          ? '#ffb554'
          : 'var(--shield-full, var(--hud-lit, #5eeaff))'
    const label = known ? level + '%' : '—'
    const path = group.querySelector('.level')
    setLevel(path, known ? value * 100 : null)
    path.setAttribute('stroke', color)
    group.querySelector('title').textContent = name + ' · ' + label
    group.querySelector('rect').setAttribute('stroke', color)
    group.querySelector('text').setAttribute('fill', color)
    group.querySelector('text').textContent = label
  }
  tile.querySelector('.total').textContent = 'BOUCLIERS ' + (live ? measured('shield', '%') : '77%')
  tile.querySelector('.speed').textContent = live ? measured('speed', '') : '247'
  tile.querySelector('.heading').textContent = live ? measured('heading', '°') : '063°'
  tile
    .querySelector('.pointer')
    .setAttribute('visibility', !live || Number.isFinite(telemetry?.heading) ? 'visible' : 'hidden')
  const frame = tile.querySelector('.flightFrame')
  if (frame)
    frame.innerHTML = flightFrame(
      document.documentElement.dataset.theme,
      live ? telemetry?.speed : 247,
      live ? telemetry?.heading : 63
    )
}
function radar() {
  const brand = document.documentElement.dataset.theme
  let ticks = ''
  for (let i = 0; i < 80; i++)
    ticks += svg('M0 -128v' + (i % 5 === 0 ? 8 : 3), 'transform="rotate(' + i * 4.5 + ')"')
  return (
    '<span class="unit">' +
    (live ? 'SC' : 'ARV–07') +
    '</span><span class="status">' +
    (live ? (controls() ? 'ACTIF' : 'VERROUILLÉ') : 'NOMINAL') +
    '</span><svg viewBox="-250 -158 500 316" fill="none">' +
    (instruments[brand]
      ? '<g class="flightFrame"></g>'
      : '<g stroke="var(--hud-track, #315568)"><circle r="104" stroke-dasharray="3 6"/><circle r="130"/>' +
        ticks +
        svg('M-205 0H205M0 -150V150', 'stroke-dasharray="4 7"') +
        '</g>' +
        svg(
          'M-145 -68A160 160 0 0 0 -145 68M145 -68A160 160 0 0 1 145 68M-55 -130H-88L-126 -92M55 -130H88L126 -92',
          'stroke="var(--hud-hull, #4a8ba6)"'
        )) +
    svg(
      instruments[brand] ? 'M-6 -139H6L0 -132Z' : 'M-8 -145H8L0 -135Z',
      'class="pointer" fill="var(--hud-lit, #62eaff)"'
    ) +
    '<g transform="scale(.82)">' +
    airframe() +
    '</g>' +
    shieldRing() +
    '<g text-anchor="middle" font-family="monospace"><g fill="var(--hud-legend, #a2c3d6)" font-size="12"><text x="-204" y="-25">VITESSE</text><text x="204" y="-25">CAP</text></g><g fill="var(--hud-digits, #edfaff)" font-size="28"><text class="speed" x="-204" y="12"></text><text class="heading" x="204" y="12"></text></g><g fill="var(--hud-lit, #62eaff)" font-size="13"><text x="-204" y="34">m/s</text><text x="204" y="34">' +
    (live ? '' : 'ENE') +
    '</text></g></g></svg>'
  )
}
function selectItem(i) {
  selected = i
  render()
}
function place(tile, box) {
  for (const [prop, value] of Object.entries({ left: box.x, top: box.y, width: box.w, height: box.h }))
    tile.style[prop] = value + '%'
}
function positionTile(tile, i) {
  const detail = config.details[page]
  const boxes = detail.boxes
  tile.hidden = detail.hidden?.includes(i) === true
  place(tile, boxes[i])
  if (!editing) return
  tile.classList.toggle('selected', selected === i)
  const grip = document.createElement('span')
  grip.className = 'grip'
  grip.title = 'Redimensionner'
  tile.append(grip)
  tile.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return
    const resize = grip.contains(event.target)
    const start = boxes[i]
    const board = $('board').getBoundingClientRect()
    const id = event.pointerId
    selected = i
    $('board').querySelector('.selected')?.classList.remove('selected')
    tile.classList.add('selected')
    inspector()
    tile.setPointerCapture(id)
    tile.onpointermove = (e) => {
      if (e.pointerId !== id) return
      boxes[i] = transform(
        start,
        ((e.clientX - event.clientX) * 100) / board.width,
        ((e.clientY - event.clientY) * 100) / board.height,
        resize,
        config.snap !== false
      )
      place(tile, boxes[i])
      showSize()
    }
    tile.onlostpointercapture = (e) => {
      if (e.pointerId !== id) return
      tile.onpointermove = null
      tile.onlostpointercapture = null
    }
    tile.onpointercancel = () => {
      boxes[i] = start
      place(tile, start)
      showSize()
    }
  })
}
function showSize() {
  const { w, h } = config.details[page].boxes[selected]
  $('type').textContent =
    (selected >= count() ? 'HUD' : 'Bouton') + ' · ' + Math.round(w) + ' × ' + Math.round(h) + ' %'
}
function paintHud() {
  $('hud').replaceChildren()
  for (const i of [0, 2, 1]) {
    const h = screenList(config.details[page])[i]
    const tile = document.createElement(editing ? 'button' : 'div')
    tile.dataset.screen = i
    if (Number.isFinite(h.brightness))
      tile.style.filter = 'brightness(' + Math.max(20, Math.min(100, h.brightness)) + '%)'
    tile.className = 'instrument ' + h.color
    if (h.source === 4) powerPanel(tile, h)
    else if (h.source === 5) energyPanel(tile, h)
    else if (h.source === 6) {
      tile.classList.add('radar')
      tile.innerHTML = '<div class="readings">' + radar() + '</div>'
      updateRadar(tile)
      shieldTargets(tile)
    } else if (h.source >= 7) extraPanel(tile, h)
    else {
      tile.innerHTML = '<div class="gaugeBody">' + gauge(h) + '</div>'
      updateGauge(tile, h)
    }
    if (!editing) {
      const menu = document.createElement('button')
      menu.className = 'mfdMenu'
      menu.textContent = 'MFD ▾'
      menu.setAttribute(
        'aria-label',
        'Changer MFD ' + ['gauche', 'droit', 'central'][i] + ' · ' + readings[h.source][0]
      )
      menu.onclick = () => chooseScreen(i)
      tile.append(menu)
    }
    positionTile(tile, count() + i)
    if (editing)
      tile.onclick = (e) => {
        if (!e.detail) selectItem(count() + i)
      }
    $('hud').append(tile)
  }
}
function paint() {
  $('board').classList.toggle('illustrated', !!config.wallpaper)
  $('board').style.backgroundImage = config.wallpaper
    ? 'linear-gradient(#05090c55,#05090c55),url("' + config.wallpaper + '")'
    : ''
  $('board').classList.toggle('aligned', config.snap !== false)
  paintHud()
  $('pads').replaceChildren()
  config.pages[page].forEach((item, i) => {
    const button = document.createElement('button')
    button.className = 'pad ' + item.color
    for (const [key, css] of [
      ['activeColor', 'active'],
      ['idleColor', 'idle']
    ]) {
      if (/^#[0-9a-f]{6}$/i.test(item[key])) {
        button.style.setProperty('--' + css, item[key])
        button.classList.add('custom-' + css)
      }
    }
    button.classList.toggle('on', !live && states.has(item))
    button.classList.toggle('selected', editing && selected === i)
    button.setAttribute('aria-pressed', editing ? selected === i : !live && states.has(item))
    button.innerHTML = icon(item.symbol) + '<span class="keyname"></span><kbd></kbd><em></em>'
    button.dataset.mechanism = item.mechanism || 'key'
    if (['lever', 'dial', 'guard'].includes(item.mechanism)) {
      const part = document.createElement('i')
      part.className = 'mechanical'
      part.setAttribute('aria-hidden', 'true')
      if (item.mechanism === 'guard') part.textContent = 'SOULEVER'
      if (item.mechanism === 'dial') part.innerHTML = '<b class="plus">+</b>'
      button.prepend(part)
    }
    if (item.picture && ['key', 'lamp'].includes(item.mechanism || 'key')) {
      const img = new Image()
      img.className = 'customIcon'
      img.alt = ''
      img.src = item.picture
      button.querySelector('svg').replaceWith(img)
    }
    button.querySelector('span').textContent = item.label || 'Sans nom'
    const badge = button.querySelector('kbd')
    if (live) {
      const minus = item.mechanism === 'dial' && binding(item.minus || {})
      const assigned = binding(item) || minus
      const configured = item.gameAction || (item.mechanism === 'dial' && item.minus?.gameAction)
      const quick =
        controls()?.actions.length && !configured && !['lamp', 'dial', 'selector'].includes(item.mechanism)
      button.disabled = !editing && !assigned && !quick
      if (quick && !editing) button.classList.add('canAssign')
      badge.textContent = assigned
        ? (minus === assigned ? '− ' : '') + 'Jeu · API'
        : configured
          ? 'Bloqué'
          : 'À définir'
      button.title =
        assigned?.value || (configured ? 'Commande indisponible ou verrouillée' : 'À affecter en édition')
    } else {
      badge.textContent = 'Simulation'
    }
    if (item.mechanism === 'lamp') {
      button.disabled = !editing
      button.setAttribute('role', 'status')
      if (!live) button.classList.toggle('on', !!demoPower[signalOf(item)] || signalOf(item) === 'lights')
      badge.textContent = 'Voyant'
      button.title = 'Voyant en lecture seule'
    }
    if (item.mechanism === 'selector') {
      button.disabled = false
      const n = item.steps || 3
      const ring = document.createElement('i')
      ring.className = 'rotor'
      button.querySelector('svg').replaceWith(ring)
      button.querySelector('kbd').textContent = '−  1 / ' + n + '  +'
      button.dataset.current = '0'
      button.style.setProperty('--angle', '-120deg')
    }
    let guardUntil = 0
    button.onclick = (event) => {
      if (editing) return event.detail ? undefined : selectItem(i)
      if (!event.isTrusted || event.detail !== 1) return
      if (item.mechanism === 'lamp') return
      if (button.classList.contains('canAssign')) return openCommands(i)
      soundEffect(item.mechanism)
      if (item.mechanism === 'selector') {
        const n = item.steps || 3,
          rect = button.getBoundingClientRect()
        const diff = event.clientX < rect.left + rect.width / 2 ? -1 : 1
        const current = Number(button.dataset.current)
        const next = (current + diff + n) % n
        const target = item.positions?.[next] || {}
        button.dataset.current = String(next)
        button.style.setProperty('--angle', (next / (n - 1)) * 240 - 120 + 'deg')
        button.querySelector('kbd').textContent = '−  ' + (next + 1) + ' / ' + n + '  +'
        if (live) {
          if (binding(target)) press(target, button)
          else $('feedback').textContent = 'Cran non affecté · aucun envoi'
        }
        return
      }
      if (item.mechanism === 'guard') {
        if (performance.now() >= guardUntil) {
          guardUntil = performance.now() + 4000
          button.classList.add('openGuard')
          $('feedback').textContent = 'Capot ouvert · confirme sous 4 s'
          setTimeout(() => {
            if (performance.now() >= guardUntil) button.classList.remove('openGuard')
          }, 4050)
          return
        }
        guardUntil = 0
        button.classList.remove('openGuard')
      }
      if (item.mechanism === 'dial') {
        const box = button.getBoundingClientRect()
        const direction = event.clientX < box.left + box.width / 2 ? -1 : 1
        const target = direction < 0 ? item.minus || {} : item
        if (live && !binding(target)) {
          $('feedback').textContent = 'Sens non affecté'
          return
        }
        button.style.setProperty('--turn', direction * 32 + 'deg')
        setTimeout(() => button.style.setProperty('--turn', '0deg'), 260)
        if (live) press(target, button)
        else {
          const level = Math.min(10, Math.max(0, Number(button.dataset.level ?? 5) + direction))
          button.dataset.level = level
          button.querySelector('kbd').textContent = level + ' / 10'
        }
        return
      }
      if (live) {
        press(item, button)
        return
      }
      if (states.has(item)) states.delete(item)
      else states.add(item)
      button.classList.toggle('on', !live && states.has(item))
      button.setAttribute('aria-pressed', states.has(item))
      $('feedback').textContent =
        (item.label || 'Bouton') + ' · ' + (states.has(item) ? 'Activé' : 'Désactivé') + ' en simulation'
    }
    positionTile(button, i)
    $('pads').append(button)
  })
  updateStatus()
}
function row(title, items, value, change) {
  const field = document.createElement('div')
  field.className = 'field'
  field.textContent = title
  const line = document.createElement('div')
  line.className = 'row'
  items.forEach(([id, label, html]) => {
    const button = document.createElement('button')
    button.title = label
    button.setAttribute('aria-label', label)
    button.setAttribute('aria-pressed', id === value)
    if (html) button.innerHTML = html
    else button.textContent = label
    button.onclick = () => {
      change(id)
      render()
    }
    line.append(button)
  })
  field.append(line)
  $('fields').append(field)
}
function input(title, item, prop, options) {
  const label = document.createElement('label')
  label.textContent = title
  const field = document.createElement(options ? 'select' : 'input')
  if (options) options.forEach((v, i) => field.add(new Option(v, i)))
  else field.maxLength = prop === 'label' ? 13 : 10
  field.value = item[prop]
  field.oninput = () => {
    if (prop === 'label') item.signal ??= signalOf(item)
    item[prop] = options ? Number(field.value) : field.value
    if (prop === 'label') $('element').options[selected].textContent = selected + 1 + ' · ' + field.value
    if (prop === 'source') render()
    else paint()
  }
  label.append(field)
  $('fields').append(label)
}
let positionIndex = 0,
  undo = [],
  redo = [],
  lastEdit
function snapshotEdit() {
  return { layout: JSON.stringify(config), page, selected }
}
function trackEdit() {
  if (!editing) return
  const next = snapshotEdit()
  if (lastEdit && lastEdit.layout !== next.layout) {
    undo.push(lastEdit)
    if (undo.length > 24) undo.shift()
    redo = []
  }
  lastEdit = next
  $('undo').disabled = !undo.length
  $('redo').disabled = !redo.length
}
function restore(from, to) {
  if (!editing || !from.length) return
  to.push(snapshotEdit())
  const next = from.pop()
  config = JSON.parse(next.layout)
  page = next.page
  selected = Math.min(next.selected, count() + 2)
  lastEdit = null
  render()
  trackEdit()
}
$('undo').onclick = () => restore(undo, redo)
$('redo').onclick = () => restore(redo, undo)
document.addEventListener('keydown', (e) => {
  if (
    !editing ||
    !(e.ctrlKey || e.metaKey) ||
    !['z', 'y'].includes(e.key.toLowerCase()) ||
    e.target.matches('input,textarea')
  )
    return
  e.preventDefault()
  $(e.shiftKey || e.key.toLowerCase() === 'y' ? 'redo' : 'undo').click()
})
for (const type of ['click', 'input', 'change', 'lostpointercapture'])
  document.addEventListener(type, () => queueMicrotask(trackEdit))
function insertPart(kind, point) {
  if (!editing || count() >= 48) return
  const index = count()
  const d = config.details[page]
  const boxes = structuredClone(d.boxes)
  changeButtons(config, page, index, {
    label: mechanisms[kind],
    mechanism: kind,
    symbol: kind === 'lamp' ? 'lights' : 'bolt',
    color: 'blue',
    signal: kind === 'lamp' ? 'lights' : '',
    action: 0
  })
  if (point) {
    const b = { x: 0, y: 0, w: 16, h: kind === 'lamp' ? 14 : 22 }
    const r = $('board').getBoundingClientRect()
    boxes.splice(
      index,
      0,
      transform(
        b,
        ((point.x - r.left) / r.width) * 100 - b.w / 2,
        ((point.y - r.top) / r.height) * 100 - b.h / 2,
        false,
        config.snap !== false
      )
    )
    d.boxes = boxes
  }
  selected = index
  render()
  trackEdit()
}
for (const [kind, name] of Object.entries(mechanisms)) {
  const part = document.createElement('button')
  part.textContent = name
  part.dataset.part = kind
  part.onclick = (e) => {
    if (!e.detail) insertPart(kind)
  }
  part.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    part.setPointerCapture(e.pointerId)
    const ghost = $('ghost')
    ghost.textContent = name
    function move(ev) {
      ghost.hidden = false
      ghost.style.left = ev.clientX + 'px'
      ghost.style.top = ev.clientY + 'px'
    }
    part.onpointermove = move
    part.onpointercancel = () => {
      ghost.hidden = true
      part.onpointermove = null
    }
    part.onpointerup = (ev) => {
      part.onpointercancel()
      const r = $('board').getBoundingClientRect()
      if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom)
        insertPart(kind, { x: ev.clientX, y: ev.clientY })
      else if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 8) insertPart(kind)
    }
  }
  $('parts').append(part)
}
async function loadPicture(input, background) {
  const file = input.files[0],
    target = background ? config : config.pages[page][selected],
    draft = config
  input.value = ''
  if (!file || !target || !editing) return
  try {
    if (file.size > 5 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
      throw Error()
    const image = await createImageBitmap(file)
    const canvas = document.createElement('canvas'),
      scale = Math.min(1, (background ? 1280 : 128) / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    image.close()
    if (!editing || config !== draft) return
    target[background ? 'wallpaper' : 'picture'] = canvas.toDataURL('image/webp', 0.8)
    render()
    trackEdit()
  } catch {
    $('feedback').textContent = 'Image PNG, JPEG ou WebP · 5 Mo maximum'
  }
}
$('wallpaper').onchange = (e) => loadPicture(e.target, true)
$('picture').onchange = (e) => loadPicture(e.target, false)
$('clearWall').onclick = () => {
  delete config.wallpaper
  render()
}
$('clearPicture').onclick = () => {
  delete config.pages[page][selected].picture
  render()
}
let clipboardPad
function duplicate(item) {
  if (!editing || !item || count() >= 48) return
  selected = count()
  changeButtons(config, page, selected, structuredClone(item))
  render()
  trackEdit()
}
$('copyPad').onclick = () => {
  clipboardPad = { live, item: structuredClone(config.pages[page][selected]) }
  $('pastePad').disabled = count() >= 48
  $('heading').textContent = 'Bouton copié · colle-le sur la page de ton choix'
}
$('pastePad').onclick = () => {
  if (clipboardPad?.live === live) duplicate(clipboardPad.item)
}
$('duplicatePad').onclick = () => duplicate(config.pages[page][selected])

// Le banc d’essai vit hors de #pads. Seuls des libellés et des états locaux y sont modifiés.
$('tryPage').onclick = () => {
  if (!editing) return
  $('trials').replaceChildren()
  if (!config.pages[page].length) $('trials').textContent = 'Ajoute un bouton à cette page pour commencer.'
  $('result').textContent = 'Page · ' + config.details[page].name
  for (const item of config.pages[page]) {
    const card = document.createElement('article')
    const name = document.createElement('strong')
    name.textContent = item.label
    card.append(name)
    for (const [side, target] of targets(item)) {
      const sample = document.createElement('button')
      sample.textContent = side || 'Essayer'
      const note = document.createElement('small')
      note.textContent = explain(target, controls(), telemetry?.status)
      if (conflicts(config, target).length) note.textContent += ' · Doublon'
      sample.onclick = () => {
        const action = target?.gameAction || 'Sans affectation'
        $('result').textContent = [item.label, side, action, 'Aucun envoi'].filter(Boolean).join(' · ')
      }
      card.append(sample, note)
    }
    const lamp = document.createElement('button')
    let state = 0
    lamp.textContent = 'Voyant · —'
    lamp.onclick = () => {
      state = (state + 1) % 3
      lamp.textContent = 'Voyant · ' + ['—', 'ON', 'OFF'][state]
      lamp.classList.toggle('glow', state === 1)
      lamp.style.setProperty(
        '--lamp',
        state === 1 ? item.activeColor || 'var(--cyan)' : item.idleColor || '#9cb0c1'
      )
      $('result').textContent = item.label + ' · ' + lamp.textContent + ' · Simulation'
    }
    card.append(lamp)
    $('trials').append(card)
  }
  $('bench').showModal()
  $('bench').scrollTop = 0
}
$('leaveBench').onclick = () => $('bench').close()
function configureSelector(item) {
  const n = item.steps || 3
  selectField('Nombre de crans', { 3: '3', 5: '5', 7: '7' }, n, (v) => {
    item.steps = Number(v)
    positionIndex = 0
    render()
  })
  if (!live) return
  positionIndex = Math.min(n - 1, positionIndex)
  selectField(
    'Cran à affecter',
    Object.fromEntries(Array.from({ length: n }, (_, i) => [i, 'Position ' + (i + 1)])),
    positionIndex,
    (v) => {
      positionIndex = Number(v)
      inspector()
    }
  )
  const step = ((item.positions ??= {})[positionIndex] ??= {})
  actionSelect(step)
}

function inspector() {
  const isHud = selected >= count()
  const detail = config.details[page]
  $('iconTools').hidden = isHud || !['key', 'lamp'].includes(config.pages[page][selected]?.mechanism || 'key')
  const items = isHud ? screenList(detail) : config.pages[page]
  const index = isHud ? selected - count() : selected
  const item = items[index]
  showSize()
  $('visibility').textContent = detail.hidden?.includes(selected)
    ? 'Afficher cet élément'
    : 'Masquer cet élément'
  $('pageName').value = detail.name
  $('copyPage').disabled = config.pages.length >= 24
  $('deletePad').disabled = isHud
  $('addPad').disabled = count() >= 48
  $('snap').setAttribute('aria-pressed', config.snap !== false)
  $('removePage').disabled = config.pages.length === 1
  $('element').replaceChildren(
    ...[
      ...config.pages[page].map((b) => b.label),
      ...screenList(detail).map((h) => readings[h.source][0])
    ].map((n, i) => new Option(i + 1 + ' · ' + n + (detail.hidden?.includes(i) ? ' (masqué)' : ''), i))
  )
  $('element').value = selected
  $('fields').replaceChildren()
  $('copyPad').disabled = isHud
  $('duplicatePad').disabled = isHud || count() >= 48
  $('pastePad').disabled = !clipboardPad || clipboardPad.live !== live || count() >= 48

  if (isHud) {
    const light = document.createElement('label')
    const level = document.createElement('span')
    const slider = document.createElement('input')
    slider.type = 'range'
    slider.min = 20
    slider.max = 100
    slider.value = item.brightness ?? 100
    slider.setAttribute('aria-label', 'Luminosité de cet instrument')
    level.textContent = 'Luminosité · ' + slider.value + ' %'
    slider.oninput = () => {
      item.brightness = Number(slider.value)
      level.textContent = 'Luminosité · ' + slider.value + ' %'
      paintHud()
    }
    light.append(level, slider)
    $('fields').append(light)
    input(
      'Donnée affichée',
      item,
      'source',
      readings.map((r) => r[0])
    )
    if (item.source >= 7) return
    if (item.source === 6) return configureShields(detail)
    if (item.source === 5) return configureEnergy(item)
    if (item.source === 4) {
      configurePower(item)
      return
    }
    row(
      'Indicateur',
      [
        ['Arc', 'Cadran'],
        ['Bar', 'Segments']
      ],
      item.style,
      (v) => (item.style = v)
    )
  } else {
    if (live && !['selector', 'lamp'].includes(item.mechanism))
      actionSelect(item, item.mechanism === 'dial' ? 'Rotation +' : 'Action du jeu')
    input('Nom du bouton', item, 'label')
    selectField('Mécanisme', mechanisms, item.mechanism || 'key', (v) => {
      item.mechanism = v
      render()
    })
    if (item.mechanism === 'dial' && live) {
      const minus = (item.minus ??= {})
      actionSelect(minus, 'Rotation −')
    }
    selectField('Voyant en jeu', { '': 'Aucun', ...indicatorNames }, signalOf(item), (v) => {
      item.signal = v
      paint()
    })
    const palette = document.createElement('div')
    palette.className = 'palette'
    for (const [prop, title, initial] of [
      ['idleColor', 'Au repos', '#59e5ff'],
      ['activeColor', 'Actif', '#78ffd1']
    ]) {
      const label = document.createElement('label')
      label.textContent = title
      const picker = document.createElement('input')
      picker.type = 'color'
      picker.value = item[prop] || initial
      picker.oninput = () => {
        item[prop] = picker.value
        paint()
      }
      label.append(picker)
      palette.append(label)
    }
    const reset = document.createElement('button')
    reset.textContent = 'Couleurs du thème'
    reset.onclick = () => {
      delete item.activeColor
      delete item.idleColor
      render()
    }
    palette.append(reset)
    $('fields').append(palette)
    if (item.mechanism === 'selector') return configureSelector(item)
    if (item.mechanism === 'lamp') return
    const symbolsList = Object.entries(symbols).map(([id, name]) => [id, name, icon(id)])
    row('Icône', symbolsList, item.symbol, (v) => (item.symbol = v))
    $('fields').lastChild.lastChild.classList.add('symbols')
  }
  row(
    'Couleur',
    colors.map((c, i) => [c, colorNames[i], '<span class="swatch ' + c + '"></span>']),
    item.color,
    (v) => (item.color = v)
  )
}
function rememberPage() {
  profile(live).last = page
  return persist()
}
function currentPage(real) {
  const n = profile(real).last
  return Number.isInteger(n) && config.pages[n] ? n : 0
}
function tabs() {
  $('pages').replaceChildren()
  config.details.forEach(({ name }, i) => {
    const tab = document.createElement('button')
    tab.innerHTML = icon(pages[i]?.[0] || 'pilot')
    tab.append(name || 'Page ' + (i + 1))
    tab.setAttribute('aria-pressed', page === i)
    tab.onclick = () => {
      page = i
      selected = 0
      if (!editing) rememberPage()
      render()
    }
    $('pages').append(tab)
  })
  const active = $('pages').children[page]
  if (
    active.offsetLeft < $('pages').scrollLeft ||
    active.offsetLeft + active.offsetWidth > $('pages').scrollLeft + $('pages').clientWidth
  )
    $('pages').scrollLeft = active.offsetLeft
}
$('visibility').onclick = () => {
  const detail = config.details[page]
  const hidden = new Set(detail.hidden)
  if (!hidden.delete(selected)) hidden.add(selected)
  detail.hidden = [...hidden]
  render()
}
$('pageName').oninput = (e) => {
  config.details[page].name = e.target.value
  tabs()
}
$('copyPage').onclick = () => {
  config.pages.push(structuredClone(config.pages[page]))
  const detail = structuredClone(config.details[page])
  detail.name = 'Page ' + config.pages.length
  config.details.push(detail)
  page = config.pages.length - 1
  render()
  $('pageName').select()
}
$('removePage').onclick = () => {
  if (config.pages.length === 1) return
  selected = 0
  config.pages.splice(page, 1)
  config.details.splice(page, 1)
  page = Math.min(page, config.pages.length - 1)
  render()
}
$('element').onchange = (e) => selectItem(Number(e.target.value))
function render() {
  document.body.classList.toggle('editing', editing)
  document.querySelector('aside').hidden = !editing
  $('edit').setAttribute('aria-pressed', editing)
  $('pilot').setAttribute('aria-pressed', !editing)
  $('heading').textContent = editing
    ? live && !controls()
      ? 'Disposition et voyants · active les actions en pilotage'
      : 'Glisse un élément · tire le coin pour le redimensionner'
    : 'Cockpit ' + slot + ' / ' + (config.details[page].name || 'Page ' + (page + 1))
  $('feedback').textContent = info()
  commandStatus()
  $('source').disabled = editing
  $('profiles').disabled = $('immersive').disabled = editing
  fleet()
  tabs()
  paint()
  if (editing) {
    inspector()
    if (!lastEdit) trackEdit()
  } else wake()
}
function finish(save) {
  if (!editing) return
  $('bench').close()
  if (!save) {
    config = backup
    page = currentPage(live)
  }
  editing = false
  if (live) window.liraDeck?.edit(false)
  render()
  if (save) {
    profile(live).layout = config
    if (rememberPage()) $('feedback').textContent = 'Disposition enregistrée'
  }
  window.scrollTo(0, 0)
}
$('edit').innerHTML = icon('edit') + 'Édition'
$('pilot').innerHTML = icon('pilot') + 'Pilotage'
$('full').innerHTML = icon('full')
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('immersed')) {
    immersion(false)
    event.preventDefault()
    return
  }
  if (event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  if (
    event.key === 'F11' ||
    (event.key === 'Escape' && document.fullscreenElement && !document.querySelector('dialog[open]'))
  ) {
    event.preventDefault()
    $('full').click()
  }
})
document.onfullscreenchange = () => {
  const label = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran'
  $('full').title = label
  $('full').setAttribute('aria-label', label)
  $('full').setAttribute('aria-pressed', !!document.fullscreenElement)
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('feedback').textContent = 'Plein écran indisponible'
  }
}
$('edit').onclick = () => {
  if (!editing) {
    backup = config
    config = structuredClone(config)
    const copied = config.pages.flat()
    backup.pages.flat().forEach((b, i) => {
      if (states.has(b)) states.add(copied[i])
    })
    undo = []
    redo = []
    lastEdit = null
    editing = true
    $('boot')
      .getAnimations()
      .forEach((animation) => animation.cancel())
    if (live) window.liraDeck?.edit(true)
    render()
  }
}
$('cancel').onclick = () => finish(false)
$('pilot').onclick = $('save').onclick = () => finish(true)
$('reset').onclick = () => {
  config.details[page].boxes = pack(count())
  render()
}
function configureActions() {
  if (editing && !live) {
    $('heading').textContent = 'Enregistre ou annule la simulation avant de choisir Jeu local.'
    return
  }
  if (!live) source(true)
  if (!editing) $('edit').click()
}
if (window.liraProjection) {
  document.body.classList.add('projection', 'immersed')
  $('effects').checked = $('sounds').checked = false
  live = true
  let dirty = true,
    targets = []
  window.addEventListener('storage', (event) => {
    if (event.key === bookKey(true) || event.key === null) dirty = true
  })
  window.liraProjection.onFrame((requested, data) => {
    const previous = telemetry
    telemetry = data
    samples = sampleFuel(data, performance.now())
    if (
      dirty ||
      page !== (requested <= config.pages.length ? requested - 1 : 0) ||
      previous?.model !== data.model ||
      previous?.faceCount !== data.faceCount ||
      previous?.manufacturer !== data.manufacturer
    ) {
      const active = books[1].active
      books[1] = bookFor(true)
      if (!dirty && books[1].entries[active]) books[1].active = active
      if (previous?.model !== data.model && books[1].auto !== false && !data.simulation) {
        const index = matchProfile(books[1].entries, data.model)
        if (index >= 0) books[1].active = index
      }
      config = portable(profile(true).layout, symbols, colors)
      page = requested <= config.pages.length ? requested - 1 : 0
      render()
      // Keep bindings on the host. Exclude covered controls and multi-step mechanisms.
      const pads = [...$('pads').children]
      const tiles = [...pads, ...$('hud').children].filter((el) => !el.hidden)
      targets = []
      profile(true).layout.pages[page].forEach((item, i) => {
        const el = pads[i]
        if (!item.gameAction || el.hidden || !['key', 'lever'].includes(item.mechanism || 'key')) return
        const r = el.getBoundingClientRect()
        if (
          !r.width ||
          !r.height ||
          tiles.some((other) => {
            if (other === el) return false
            const b = other.getBoundingClientRect()
            return b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top
          })
        )
          return
        const box = [r.x / innerWidth, r.y / innerHeight, r.width / innerWidth, r.height / innerHeight].map(
          (n) => Math.round(n * 10000)
        )
        targets.push({ action: item.gameAction, box })
      })
      dirty = false
    } else refreshInstruments()
    $('feedback').textContent = data.simulation ? 'Simulation · Lecture seule' : 'Écran réseau'
    return { count: config.pages.length, targets }
  })
} else if (window.liraDeck && new URLSearchParams(location.search).has('overlay')) {
  document.documentElement.classList.add('glassMode')
  $('glass').hidden = false
  overlayRead()
  setInterval(overlayRead, 400)
} else {
  window.liraDeck?.onConfigureActions(configureActions)
  if (new URLSearchParams(location.search).get('configure') === '1') configureActions()
  else render()
}
