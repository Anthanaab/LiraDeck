import { silhouettes } from './attitude.js'
import { demoDrive } from './drive.js'
import { cardPanels } from './cards.js'
import { characterHud } from './character.js'
import {
  shortcuts,
  assignShortcut,
  shortcutRail,
  isInstrument,
  addStation,
  safetyCover,
  timbre,
  clack,
  mfdTools
} from './hardware.js'
import { checkpoint, saveDraft, showHistory } from './revisions.js'
import { attachTools, applySkin } from './tools.js'
import { resizeGroup, rates, studioChannel } from './studio.js'
import {
  uniqueName,
  archiveImages,
  restoreImages,
  fonts,
  allScreens as screenList,
  addScreen,
  removeScreen,
  gridLayout,
  checklist,
  procedures
} from './cockpit.js'
import { bindPanelMenu } from './panel-menu.js'
import { guides, displayGuides, preview } from './workbench.js'
import { approach, landingDemo, landingPanel } from './approach.js'
import { pilotInstrument, otherZone, changeSource, pilotCopies } from './pilot.js'
import { catalog, searchKey } from './catalog.js'
import { catalogMap } from './catalog-view.js'
import { hologram, markImpact } from './hologram.js'
import {
  missileFired,
  demoJournal,
  demoMission,
  demoSystems,
  flightJournal,
  pilotFrame,
  tableauInstrument,
  tableauLayout
} from './tableau.js'
import { adoptScreens, commands as commandModule, flightViews, flightWatch, resetView, showModules } from './modules.js'
import { moduleEditor } from './module-editor.js'
import { actionLabel, commandWheel, demoActions } from './wheel.js'
import { recorder, demoRecorder, engineering, limits, visualLimits } from './engineering.js'
import { trajectory } from './trajectory.js'
import { silhouette } from './ships.js'
import { recentlyOpened } from './boards.js'
import {
  flightSlope,
  conflicts,
  targets,
  explain,
  holdTimes,
  matchProfile,
  shipsOf,
  linkShips
} from './workshop.js'
import { instruments, flightFrame, fuelScale } from './flight.js'
import { themes, themeChoice, identify } from './themes.js'
import { checkedDesign, paintDesign } from './design.js'
import { dressBoard, prepareSkins, trySkin } from './skins.js'
import { setCardSkins } from './skin-file.js'
import { translateText } from '../cockpit/english.js'
import { directions, sectors, redistribute, targetPath } from './shields.js'
import {
  crewLayout,
  fuelHistory,
  autonomy,
  consumption,
  clockText,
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
import {
  maxCards,
  grids,
  setGrid,
  gridDelta,
  pack,
  changeButtons,
  transform,
  moveCluster,
  arrange
} from './layout.js'
import {
  icon,
  paths,
  colors,
  colorNames,
  symbols,
  pages,
  readings,
  upgrade,
  fresh,
  profileStore,
  lastProfilePage,
  sceneProfileIndex,
  identifyControls
} from './profiles.js'
// Les indices 16–18 restent réservés aux décors des profils existants.
const ornament = (n) => n >= 16 && n <= 18
const mfdSources = readings.map((_, i) => i).filter((i) => !ornament(i))
function adjacentSource(source, delta) {
  return mfdSources[(mfdSources.indexOf(source) + delta + mfdSources.length) % mfdSources.length]
}
const studio = window.parent !== window && new URLSearchParams(location.search).has('studio')
// Le Studio ne reçoit que le modèle et les noms des actions. Aucun jeton de commande.
const managed =
  !studio && !!window.liraDeck?.openStudio && !new URLSearchParams(location.search).has('overlay')
let studioContext = {},
  testState = null
// Aperçu d’un tableau fermé (main/starcitizen/boardShots.js) : une image, sans pont,
// sans message aux autres fenêtres et sans rien enregistrer.
const query = new URLSearchParams(location.search)
const still = query.has('apercu')
// Vue immersive retrouvée à l’ouverture (main/starcitizen/places.js).
if (managed && query.has('immersed')) document.body.classList.add('immersed')
const bus = new BroadcastChannel(studioChannel)
let draft = null,
  focusIndex = null,
  engineeringMode = false,
  drawingDirty = true
let cadence = window.liraProjection ? 16 : 10
const requestedSlot = Number(new URLSearchParams(location.search).get('slot'))
const slot = Number.isInteger(requestedSlot) && requestedSlot >= 1 && requestedSlot <= 8 ? requestedSlot : 1
document.title = 'Lira Deck · Cockpit ' + slot
const $ = (id) => document.getElementById(id)
let config,
  page = 0,
  selected = 0,
  editing = false,
  backup
const { bookKey, bookFor, readLocal } = profileStore(slot)
for (const key of Object.keys(localStorage)) {
  if (/^lira-deck-(game|demo)-v1(-layout2-[1-8](-profiles)?)?$/.test(key)) {
    try {
      readLocal(key)
    } catch {}
  }
}
let library = bookFor()
// Rangement des modules sur place, sans passer par le Studio.
let arranging = false
let arrangeBase
// Un tableau ouvert depuis « Mes tableaux » prime aussi sur ce premier rappel.
let pickedInDemo = recentlyOpened(slot)
const readOnlyWarning = 'Profil illisible · sauvegarde désactivée pour protéger tes données'
let storageWarning = library.readOnly ? readOnlyWarning : ''
const profile = () => library.entries[library.active]
function persist() {
  if ((draft && !studio) || testState) return false
  if (studio && $('fleet').open && localStorage.getItem(bookKey) !== initialBook) {
    $('fleetNotice').textContent = 'Ce profil a changé. Ferme et rouvre les profils pour le recharger.'
    return false
  }
  if (arranging && localStorage.getItem(bookKey) !== arrangeBase) {
    moduleTools.say('Ce tableau a changé sur un autre écran. Clique sur « Terminé » pour le recharger.')
    return false
  }
  if (still) return false
  if (!live) pickedInDemo = true
  if (library.readOnly) {
    $('fleetNotice').textContent = $('feedback').textContent = storageWarning
    return false
  }
  try {
    localStorage.setItem(bookKey, JSON.stringify(identifyControls(library)))
    if (arranging) arrangeBase = localStorage.getItem(bookKey)
    if (studio && $('fleet').open) {
      initialBook = localStorage.getItem(bookKey)
      bus.postMessage({ type: 'saved', slot })
    }
    storageWarning = ''
    return true
  } catch {
    storageWarning = 'Stockage plein · modifications pour cette session'
    $('fleetNotice').textContent = $('feedback').textContent = storageWarning
    return false
  }
}
function switchProfile(index) {
  $('fleetNotice').textContent = ''
  library.active = index
  config = profile().layout
  page = lastProfilePage(profile())
  selected = 0
  const saved = persist()
  render()
  return saved
}
let brand = 'lira'
function applyTheme() {
  const setting = themeChoice(config.theme)
  const key = setting === 'auto' ? identify(studio ? studioContext : live ? telemetry : null) : setting
  const [name, accent, secondary, base, style] = themes[key]
  const root = document.documentElement
  brand = key
  const design = checkedDesign(config.design)
  // Avec un design, les formes propres au constructeur s’effacent. Ses sons restent.
  const main = paintDesign(root, design, { themeAccent: customAccent || accent, wallpaper: config.wallpaper })
  root.dataset.theme = design ? 'lira' : key
  root.dataset.finish = design ? 'classic' : style
  root.style.setProperty('--cyan', main || customAccent || accent)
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
  personalCards()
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
  $('quickNight').setAttribute('aria-pressed', level <= 45)
  $('quickNight').title = level <= 45 ? 'Revenir au jour' : 'Mode nuit'
  document.documentElement.toggleAttribute('data-night', level <= 45)
  document.documentElement.style.setProperty('--backlight', level / 100)
  $('brightness').value = level
  $('percent').textContent = level + ' %'
  document.documentElement.style.setProperty('--night', 1 - level / 100)
  try {
    if (!window.liraProjection && !still && (!studio || $('fleet').open)) localStorage.setItem(lightKey, String(level))
  } catch {}
}
try {
  const saved = localStorage.getItem(accentKey)
  if (!window.liraProjection && /^#[a-f0-9]{6}$/i.test(saved)) customAccent = saved
  dim(studio || still ? 100 : localStorage.getItem(lightKey))
  const hz = Number(localStorage.getItem(lightKey + '-hz'))
  if (rates.includes(hz)) cadence = hz
} catch {
  dim(100)
}
$('brightness').oninput = (e) => dim(e.target.value)
let day = 100,
  night = 35
try {
  day = Math.max(46, Math.min(100, Number(localStorage.getItem(lightKey + '-day')) || day))
  night = Math.max(20, Math.min(45, Number(localStorage.getItem(lightKey + '-night')) || night))
} catch {}
function rememberLight() {
  const level = Number($('brightness').value)
  if (level > 45) day = level
  else night = level
  try {
    localStorage.setItem(lightKey + (level > 45 ? '-day' : '-night'), String(level))
  } catch {}
}
$('brightness').onchange = rememberLight
$('quickNight').onclick = $('night').onclick = () => {
  rememberLight()
  dim(Number($('brightness').value) > 45 ? night : day)
}
function chime(flags) {
  if (!sound || sound.state !== 'running' || !$('sounds').checked) return
  const frequencies = {
    'Missile en approche': 1100,
    'Risque de décrochage': 1000,
    'Boost critique': 480,
    Boucliers: 660,
    Hydrogène: 430,
    Quantique: 530,
    Dégâts: 850,
    'Coque critique': 950
  }
  flags.forEach((flag, i) => {
    const at = sound.currentTime + i * 0.42
    const tone = sound.createOscillator(),
      gain = sound.createGain()
    const { ratio, wave } = timbre(brand)
    tone.type = wave
    tone.frequency.value = (frequencies[flag] || 500) * ratio
    tone.frequency.setValueAtTime(tone.frequency.value, at)
    tone.frequency.setValueAtTime(tone.frequency.value * 0.72, at + 0.13)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(wave === 'square' ? 0.035 : 0.08, at + 0.02)
    gain.gain.linearRampToValueAtTime(0, at + 0.32)
    tone.connect(gain).connect(sound.destination)
    tone.start(at)
    tone.stop(at + 0.34)
  })
}
$('sounds').onchange = async (event) => {
  if (studio) localStorage.setItem(roleKey + 'sounds', String($('sounds').checked))
  if (!$('sounds').checked) {
    await sound?.close()
    sound = null
    return
  }
  try {
    sound ??= new AudioContext()
    await sound.resume()
    if (event?.isTrusted) chime(previousFlags.length ? previousFlags : ['Hydrogène'])
  } catch {
    $('sounds').checked = false
    $('fleetNotice').textContent = 'Audio indisponible sur cet écran.'
  }
}
const roleKey = 'lira-role-' + slot
const historyWindow = recorder()
let demoHistory = demoRecorder()
let thresholds = visualLimits()
try {
  thresholds = visualLimits(JSON.parse(localStorage.getItem(roleKey + '-visual')))
} catch {}
for (const key of Object.keys(limits)) {
  const input = $(key + 'Limit')
  input.value = thresholds[key]
  input.nextElementSibling.textContent = thresholds[key] + ' %'
  input.oninput = () => {
    thresholds[key] = Number(input.value)
    input.nextElementSibling.textContent = input.value + ' %'
    try {
      localStorage.setItem(roleKey + '-visual', JSON.stringify(thresholds))
    } catch {}
    refreshInstruments()
  }
}
$('defaultLimits').onclick = () => {
  for (const [key, value] of Object.entries(limits)) {
    const input = $(key + 'Limit')
    input.value = value
    input.oninput()
  }
}
for (const pref of ['effects', 'mechanics', 'followPower', 'rimLight', 'motion']) {
  try {
    const saved = localStorage.getItem(roleKey + pref)
    if (saved !== null) $(pref).checked = saved === 'true'
  } catch {}
  $(pref).onchange = () => {
    try {
      localStorage.setItem(roleKey + pref, String($(pref).checked))
    } catch {}
    if (pref !== 'mechanics') damage()
  }
}
try {
  const value = localStorage.getItem(roleKey + 'intensity')
  if (value !== null) $('intensity').value = value
} catch {}
const strength = () => Number($('intensity').value) / 100
$('effectLevel').textContent = $('intensity').value + ' %'
$('intensity').oninput = () => {
  $('effectLevel').textContent = $('intensity').value + ' %'
  try {
    localStorage.setItem(roleKey + 'intensity', $('intensity').value)
  } catch {}
  damage()
}
try {
  $('role').value = localStorage.getItem(roleKey) || 'Pilote'
} catch {}
$('role').onchange = () => {
  rememberView()
  try {
    localStorage.setItem(roleKey, $('role').value)
  } catch {}
}
$('applyRole').onclick = () => {
  tab('personal')
  const role = $('role').value
  const layout = crewLayout(role, upgrade(fresh()))
  layout.theme = config.theme
  addProfile(role, layout, 'Poste · ' + role)
}
$('publish').hidden = !studio && !window.liraDeck?.publish
$('publish').onclick = async () => {
  if (studio) {
    const value = { name: profile().name, layout: portable(config, symbols, colors) }
    window.parent.postMessage({ type: 'studio-share', role: $('role').value, value }, '*')
    $('fleetNotice').textContent = 'Copie disponible pour ce rôle jusqu’à la fermeture du Studio.'
    return
  }
  const ok = await window.liraDeck.publish({
    role: $('role').value,
    name: profile().name,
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
    if (studio) return window.parent.postMessage({ type: 'studio-share', role }, '*')
    const shared = await window.liraDeck.shared(role)
    if (origin !== epoch || editing || !$('fleet').open) return
    if (!shared) {
      $('fleetNotice').textContent = 'Aucun profil publié pour ce rôle.'
      return
    }
    previewImport(shared.name.slice(0, 24) + ' · PC', portable(shared.layout, symbols, colors), 'Équipage')
  } catch {
    $('fleetNotice').textContent = 'Connecte cet écran au PC avant de récupérer un profil.'
  }
}
$('overlay').hidden = !window.liraDeck?.overlay
function overlayState(on) {
  $('overlay').setAttribute('aria-pressed', on)
  $('overlay').textContent = on ? 'Masquer le HUD transparent' : 'Afficher le HUD transparent'
}
if (managed && query.has('hud')) overlayState(true)
$('overlay').onclick = async () => {
  overlayState(await window.liraDeck.overlay($('overlay').getAttribute('aria-pressed') !== 'true'))
}

function category(id) {
  if (studio) window.parent.postMessage({ type: 'studio-category', id }, '*')
}
function tab(id) {
  discardImport()
  $('fleetNotice').textContent = storageWarning
  for (const el of document.querySelectorAll('#profileTabs button')) {
    const active = el.dataset.tab === id
    el.setAttribute('aria-pressed', active)
    $(el.dataset.tab).hidden = !active
  }
  if (id === 'models') previews()
  else category(id)
  $('fleet').scrollTop = 0
}
function libraryTab(id) {
  if (id === 'brands' || id === 'models') {
    $('modelType').value = id === 'brands' ? 'brand' : 'career'
    $('findShip').value = ''
    tab('models')
  } else if (['personal', 'display', 'transfer'].includes(id)) tab(id)
}
for (const button of $('profileTabs').children) button.onclick = () => tab(button.dataset.tab)
$('fromTemplate').onclick = () => libraryTab('models')
function filterShips() {
  const q = searchKey($('findShip').value)
  let count = 0
  for (const b of $('minis').children) {
    b.hidden = !b.dataset.search.includes(q)
    if (!b.hidden) count++
  }
  $('modelCount').textContent = count + (count > 1 ? ' modèles' : ' modèle')
  $('noModel').hidden = count !== 0
  $('minis').scrollTop = 0
}
$('findShip').oninput = filterShips
$('modelType').onchange = () => {
  $('findShip').value = ''
  discardImport()
  previews()
}
// Un nom choisi par le joueur s’affiche tel quel dans toutes les langues.
function ownOption(text, value) {
  const option = new Option(text, value)
  option.translate = false
  return option
}
// Cartes de la bibliothèque. Le Studio fournit la vraie image des cartes visibles.
// Hors du Studio, ou si l’image est impossible, le dessin de la disposition la remplace.
const pictures = new Map()
const awaited = new Map()
let pictureId = 0
const visiblePictures =
  studio &&
  new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      visiblePictures.unobserve(target)
      const { request } = awaited.get(Number(target.dataset.picture)) || {}
      if (request) window.parent.postMessage(request, '*')
    }
  })
function boardPicture(layout, page = 0, own = false) {
  if (!studio) return catalogMap(layout, page)
  const key = JSON.stringify([page, own && customAccent, layout])
  const holder = document.createElement('span')
  holder.className = 'boardPicture'
  if (pictures.has(key)) {
    showPicture(holder, pictures.get(key))
    return holder
  }
  const id = ++pictureId
  holder.dataset.picture = id
  const request = { type: 'studio-picture', id, layout, page, ...(own ? { slot } : {}) }
  awaited.set(id, { holder, key, request })
  visiblePictures.observe(holder)
  return holder
}
function showPicture(holder, image) {
  const img = document.createElement('img')
  img.alt = ''
  img.src = image
  delete holder.dataset.picture
  holder.replaceChildren(img)
}
function receivePicture({ id, image }) {
  const { holder, key, request } = awaited.get(id) || {}
  if (!holder) return
  awaited.delete(id)
  if (!image) return holder.replaceWith(catalogMap(request.layout, request.page))
  pictures.set(key, image)
  if (pictures.size > 80) pictures.delete(pictures.keys().next().value)
  showPicture(holder, image)
}
// Les cartes remplacées avant leur image ne sont plus attendues.
function forgetPictures() {
  for (const [id, { holder }] of awaited) {
    if (holder.isConnected) continue
    visiblePictures.unobserve(holder)
    awaited.delete(id)
  }
}
function profileCard(name, layout, hint, open, index = 0, own = false) {
  const button = document.createElement('button')
  const title = document.createElement('strong')
  title.textContent = name
  title.translate = false
  const caption = document.createElement('small')
  caption.textContent = hint
  button.append(title, boardPicture(layout, index, own), caption)
  button.onclick = open
  return button
}
function personalCards() {
  const current = library
  $('savedProfiles').replaceChildren(
    ...current.entries.map((entry, i) => {
      const source = (entry.origin || (entry.imported ? 'Importé' : 'Personnel'))
        .replace(/^Métier · /, 'Métier ')
        .replace(/^Vaisseau · /, 'Base ')
      const ship = shipsOf(entry).join(', ')
      const hint =
        (current.active === i ? '✓ Actif' : 'Utiliser') +
        ' · ' +
        entry.layout.pages.length +
        ' p. · ' +
        source +
        (ship ? ' · ' + ship : '')
      const button = profileCard(
        entry.name,
        entry.layout,
        hint,
        () => switchProfile(i),
        lastProfilePage(entry),
        true
      )
      button.setAttribute('aria-pressed', current.active === i)
      return button
    })
  )
  forgetPictures()
}
function previews() {
  const type = $('modelType').value
  category(type === 'brand' ? 'brands' : 'models')
  $('findShip').placeholder = {
    brand: 'Rechercher un constructeur ou un instrument',
    career: 'Rechercher un métier ou un instrument',
    ship: 'Rechercher un vaisseau ou un constructeur',
    example: 'Rechercher un exemple'
  }[type]
  const grid = $('minis')
  grid.replaceChildren()
  for (const { name, layout, origin, ship, hint, catalogId } of catalog(type)) {
    const card = document.createElement('article')
    const words = [name, hint, origin, themes[layout.theme]?.[0]].filter(Boolean)
    // Chercher aussi les noms anglais quand ils sont affichés.
    const translated = words.map((word) => window.liraEnglish?.text(word) ?? word)
    card.dataset.search = searchKey([...new Set([...words, ...translated])].join(' '))
    const preview = profileCard(name, layout, hint, () =>
      previewImport(name, layout, origin, ship, catalogId)
    )
    preview.setAttribute('aria-label', 'Aperçu de ' + name)
    const footer = document.createElement('footer')
    const count = document.createElement('small')
    count.textContent = layout.pages.length + ' pages'
    const install = document.createElement('button')
    install.className = 'installModel'
    const installed = library.entries.find((entry) => entry.catalogId === catalogId)
    install.textContent = installed ? '✓ Installé' : 'Installer'
    install.setAttribute('aria-label', installed ? 'Déjà installé · ' + installed.name : 'Installer ' + name)
    if (installed) install.title = 'Mes cockpits · ' + installed.name
    install.disabled = !!library.readOnly || !!installed
    install.onclick = () => {
      // Un geste répété sur la carte précédente ne doit pas créer une autre copie.
      if ($('models').hidden || library.entries.some((entry) => entry.catalogId === catalogId)) return
      installCopy(uniqueName(name, library.entries), layout, origin, { catalogId })
    }
    footer.append(count, install)
    card.append(preview, footer)
    grid.append(card)
  }
  forgetPictures()
  filterShips()
}
function fleet() {
  applyTheme()
  const entry = profile()
  const ships = shipsOf(entry).join(', ')
  if (!live)
    document.querySelector('.shipname').textContent = hullForProfile()
      ? entry.name.split(' · ')[0]
      : 'ARV–07  /  ALTAÏR'
  $('choose').replaceChildren(
    ...library.entries.map((p, i) => ownOption([p.name, ...shipsOf(p)].join(' · '), i))
  )
  $('choose').selectedIndex = library.active
  $('choose').parentElement.hidden = library.entries.length < 7
  $('profileName').value = entry.name
  $('shipInfo').textContent = live
    ? telemetry?.name || 'En attente du vaisseau'
    : 'Simulation · aucun envoi au jeu'
  if (telemetry?.device) $('shipInfo').textContent += ' · Écran ' + telemetry.device
  $('deleteProfile').disabled = library.entries.length === 1
  $('autoProfiles').checked = library.auto !== false
  $('linkModel').hidden = !live && !ships
  if ($('fleet').open) personalCards()
  $('outgoingName').textContent = 'Profil à exporter · ' + entry.name
  $('profileTitle').textContent = 'COCKPIT ' + slot + '  /  ' + (live ? 'JEU LOCAL' : 'SIMULATION')
  $('linkModel').disabled = !telemetry?.model && !ships
  $('linkModel').textContent =
    ships ? 'Dissocier ce vaisseau' : 'Associer au vaisseau actuel'
  if (ships)
    $('shipInfo').textContent +=
      (library.auto === false ? ' · Rappel désactivé · ' : ' · Rappel pour ') + ships
  if (studio) {
    $('shipInfo').textContent =
      (studioContext.model || (studioContext.connected ? 'Connecté au jeu' : 'Démonstration')) +
      ' · ' +
      entry.name
    $('profileTitle').textContent = 'COCKPIT ' + slot + '  /  BIBLIOTHÈQUE'
    $('linkModel').hidden = !studioContext.model && !ships
    $('linkModel').disabled = $('linkModel').hidden
    if (ships) $('shipInfo').textContent += ' · associé à ' + ships
  }
  $('profiles').textContent = managed ? 'Studio ↗' : 'Profils · ' + entry.name
}
function previewImport(name, layout, origin = 'Importé', ship, catalogId) {
  incoming = { name: name.trim().slice(0, 36) || 'Profil', layout }
  $('incomingName').textContent = incoming.name
  incoming.origin = origin
  incoming.ship = ship
  incoming.catalogId = catalogId
  $('install').textContent =
    catalogId && library.entries.some((entry) => entry.catalogId === catalogId)
      ? 'Installer une autre copie'
      : 'Installer la copie'
  $('copyName').value = uniqueName(incoming.name, library.entries)
  $('linkNewLabel').hidden = !ship
  $('linkNew').checked = false
  $('linkNewText').textContent =
    ship && library.entries.some((p) => shipsOf(p).includes(ship))
      ? 'Remplacer le profil associé à ' + ship
      : 'Rappeler cette copie pour ce modèle de vaisseau'

  $('incomingPages').replaceChildren(
    ...layout.details.map((detail, i) => {
      const item = document.createElement('figure')
      const title = document.createElement('figcaption')
      title.textContent = detail.name + ' · ' + layout.pages[i].length + ' boutons'
      const instruments = document.createElement('small')
      instruments.textContent = screenList(detail)
        .map((h) => readings[h.source][0])
        .join(' · ')
      item.append(boardPicture(layout, i), title, instruments)
      return item
    })
  )
  incoming.section = document.querySelector('#fleet .profileSection:not([hidden])')
  if (incoming.section) incoming.section.hidden = true
  $('fleetNotice').textContent = ''
  $('incoming').hidden = false
  $('fleet').scrollTop = 0
  $('copyName').focus({ preventScroll: true })
}
let incoming = null
function discardImport() {
  if (incoming?.section) incoming.section.hidden = false
  incoming = null
  $('incoming').hidden = true
  $('incomingPages').replaceChildren()
}
$('discard').onclick = discardImport
$('install').onclick = () => {
  if (!incoming || editing || !$('fleet').open) return
  const { layout, origin, ship } = incoming
  const name = $('copyName').value.trim()
  if (!name) return $('copyName').focus()
  if (name !== uniqueName(name, library.entries)) {
    $('fleetNotice').textContent = 'Choisis un nom différent pour cette copie.'
    return $('copyName').select()
  }
  installCopy(name, layout, origin, {
    autoShip: $('linkNew').checked ? ship : undefined,
    catalogId: incoming.catalogId
  })
}
function installCopy(name, layout, origin, options) {
  if (editing || !$('fleet').open) return
  if (!addProfile(name, structuredClone(layout), origin, options)) {
    $('fleetNotice').scrollIntoView({ block: 'nearest' })
    return
  }
  tab('personal')
  $('fleetNotice').textContent = name + ' · installé et actif sur le cockpit ' + slot
  const active = $('savedProfiles').lastElementChild
  active?.scrollIntoView({ block: 'nearest' })
  active?.focus({ preventScroll: true })
}
// Un double-clic peut changer la page sous la souris. Son second clic ne doit pas toucher
// ce qui vient d’apparaître, par exemple un autre cockpit après « Installer ».
let pressed = null
$('fleet').addEventListener(
  'click',
  (event) => {
    const button = event.target.closest('button')
    if (event.detail > 1 && button !== pressed) {
      event.preventDefault()
      event.stopPropagation()
    } else pressed = button
  },
  true
)
function openLibrary() {
  $('withImages').checked = false
  tab('personal')
  fleet()
  window.liraDeck?.edit(true)
  $('fleet').showModal()
  $('fleet').scrollTop = 0
  rememberView()
  personalCards()
}
$('profiles').onclick = () => (managed ? window.liraDeck.openStudio() : openLibrary())
$('fleet').onclose = () => {
  rememberView()
  discardImport()
  if (studio) {
    document.body.classList.remove('libraryOpen')
    dim(100)
    openStudio()
    window.parent.postMessage({ type: 'studio-mode', mode: 'edit' }, '*')
    return
  }
  if (!editing) wake()
  if (!editing) window.liraDeck?.edit(false)
}
$('done').onclick = () => $('fleet').close()
$('newBoard').onclick = () => {
  if (editing || draft || $('fleet').open) return
  const layout = portable(tableauLayout(), symbols, colors)
  if (addProfile('Tableau de vol', layout, 'Tableau de vol', { catalogId: 'career/Tableau de vol' }))
    $('feedback').textContent = 'Tableau de vol installé · ton ancien profil reste dans le Studio'
}
$('choose').onchange = (e) => switchProfile(Number(e.target.value))
$('rename').onclick = () => {
  const name = $('profileName').value.trim()
  if (
    name &&
    name !==
      uniqueName(
        name,
        library.entries.filter((e) => e !== profile())
      )
  ) {
    $('fleetNotice').textContent = 'Un autre profil porte déjà ce nom.'
    return
  }

  if (name) {
    profile().name = name
    $('fleetNotice').textContent = ''
    persist()
    render()
  }
}
function addProfile(name, layout, origin = 'Personnel', { autoShip, last = 0, catalogId } = {}) {
  // Ne modifier ni le profil affiché ni les associations si le stockage
  // a changé depuis l'ouverture du Studio, est illisible ou manque de place.
  const previous = library
  // Le rendu ajoute parfois un MFD central implicite en mémoire. L’installation
  // conserve les profils tels qu’ils ont été enregistrés, même après renommage.
  const base = studio && localStorage.getItem(bookKey) === initialBook ? bookFor() : previous
  const entries = base.entries.map((entry) => {
    // Les autres tableaux restent ceux de `previous` tant que rien n’est enregistré.
    return { ...entry }
  })
  entries.push({
    name: uniqueName(name, entries),
    layout,
    last,
    origin,
    catalogId,
    imported: origin === 'Importé'
  })
  if (autoShip) linkShips(entries, entries.at(-1), [autoShip])
  library = { ...base, entries, active: entries.length - 1 }
  if (!persist()) {
    library = previous
    return false
  }
  config = profile().layout
  page = lastProfilePage(profile())
  selected = 0
  $('fleetNotice').textContent = ''
  render()
  return true
}
$('clone').onclick = () =>
  addProfile(profile().name.slice(0, 28) + ' · copie', structuredClone(config), 'Personnel', { last: page })
$('deleteProfile').onclick = () => {
  const b = library
  if (b.entries.length > 1 && confirm('Supprimer le profil « ' + profile().name + ' » et ses pages ?')) {
    b.entries.splice(b.active, 1)
    switchProfile(0)
  }
}
$('autoProfiles').onchange = () => {
  library.auto = $('autoProfiles').checked
  pendingModel = library.auto ? telemetry?.model : null
  persist()
  fleet()
}
$('linkModel').onclick = () => {
  const entry = profile()
  const model = studio ? studioContext.model : live && telemetry?.model
  if (shipsOf(entry).length) linkShips(library.entries, entry, [])
  else if (model) linkShips(library.entries, entry, [model])
  persist()
  fleet()
}
$('exportFile').onclick = () => {
  const layout = portable(config, symbols, colors)
  const extended = layout.details.some(
    (detail) => detail.extra?.length || screenList(detail).some((item) => item.source >= 15)
  )
  const data = { format: extended ? 'lira-deck-2' : 'lira-deck-1', name: profile().name, layout }
  if ($('withImages').checked) {
    data.images = archiveImages(config)
    data.format = 'lira-deck-2'
  }
  if (layout.details.some((detail) => detail.screens)) data.format = 'lira-deck-3'
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
  if (blob.size > 4 * 1024 * 1024) {
    $('fleetNotice').textContent = 'Profil supérieur à 4 Mo. Exporte sans les images.'
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Lira-Deck-' + data.name.replace(/[^\w-]/g, '-') + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
$('importFile').onclick = () => $('file').click()
$('file').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  discardImport()
  e.target.value = ''
  const origin = epoch
  try {
    if (file.size > 4 * 1024 * 1024) throw Error()
    const data = JSON.parse(await file.text())
    if (!['lira-deck-1', 'lira-deck-2', 'lira-deck-3'].includes(data.format) || typeof data.name !== 'string')
      throw Error()
    const layout = portable(data.layout, symbols, colors)
    if (origin !== epoch || editing || !$('fleet').open) return
    if (data.format !== 'lira-deck-1') restoreImages(layout, data.images)
    previewImport(data.name, layout)
  } catch {
    $('fleetNotice').textContent = 'Fichier invalide ou trop volumineux (4 Mo maximum).'
  }
}
function immersion(enabled) {
  document.body.classList.toggle('immersed', enabled)
  rememberView()
}
$('immersive').onclick = () => immersion(true)
$('leave').onclick = () => immersion(false)
$('snap').onclick = () => {
  config.snap = config.snap === false
  render()
}
$('addPad').onclick = () => {
  if (count() >= maxCards) return
  const index = count()
  if (
    !changeButtons(config, page, index, {
      label: 'Bouton ' + (index + 1),
      symbol: 'bolt',
      color: 'blue',
      action: 0
    })
  )
    return gridFull()
  selected = index
  render()
}
function gridFull() {
  $('heading').textContent = 'Grille pleine · active « Une case par carte » ou agrandis la grille'
}
function deleteSelected() {
  const detail = config.details[page]
  if (!editing || !detail.boxes[selected] || detail.boxes[selected].locked) return
  const button = selected < count()
  if (button) changeButtons(config, page, selected)
  else if (!removeScreen(detail, selected)) return
  selected = Math.max(0, Math.min(selected, (button ? count() : detail.boxes.length) - 1))
  render()
  trackEdit()
  $('heading').textContent = 'Élément supprimé · ↶ Annuler pour le retrouver'
}
$('deletePad').onclick = deleteSelected
const count = () => config.pages[page].length
config = profile().layout
page = lastProfilePage(profile())
const states = new WeakSet([config.pages[0][1], config.pages[0][4]].filter(Boolean))
const svg = (d, attrs = '') => '<path d="' + d + '" ' + attrs + '/>'
// Le mode démo reste isolé des commandes du jeu, même après rechargement.
let live = false,
  telemetry = null,
  epoch = 0,
  pending = false
const controls = () =>
  !draft &&
  !studio &&
  !engineeringMode &&
  live &&
  !telemetry?.simulation &&
  telemetry?.status === 'Flux actif'
    ? telemetry.controls
    : null
const info = () =>
  !live
    ? 'Aucun envoi au jeu'
    : telemetry?.studioBusy
      ? 'Modification dans le Studio · commandes suspendues'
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
    ? managed
      ? 'Démonstration'
      : 'Simulation'
    : telemetry?.studioBusy
      ? 'Studio · en pause'
      : !ready
        ? 'Lecture seule'
        : controls()
          ? 'Jeu · actif'
          : 'Activer les actions'
  button.disabled = !ready || editing || !!telemetry?.studioBusy
  button.dataset.active = String(!!controls())
}
function openCommands(index) {
  if (managed && Number.isInteger(index)) return window.liraDeck.openStudio({ page, index })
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
  if (managed) {
    $('commandHelp').textContent = offered.length + ' actions disponibles. Règle les boutons dans le Studio.'
    const open = document.createElement('button')
    open.textContent = 'Ouvrir le Studio'
    open.onclick = () => {
      $('commands').close()
      window.liraDeck.openStudio()
    }
    rows.append(open)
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
    const name = document.createElement('span')
    name.translate = false
    name.textContent = item.label || 'Bouton ' + (i + 1)
    label.append(name)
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
      if (select.value !== '@old' && select.value !== (item.gameAction || '')) delete item.hold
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
  if (!editing) window.liraDeck.edit(false)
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
  const action = value && controls()?.actions.find((a) => a.name === value)
  if (!action) return null
  return { kind: 'api', value, ...(action.holdable && holdTimes.includes(item.hold) ? { hold: item.hold } : {}) }
}
function actionSelect(item, title = 'Action proposée par le jeu', attach) {
  function assign(value) {
    if (value !== item.gameAction) delete item.hold
    if (value) {
      item.gameAction = value
      attach?.(item)
    } else delete item.gameAction
    if (copy) copy.disabled = !value
    paint()
  }
  let copy
  function offerCopy() {
    if (!studio || config.pages[page][selected] !== item) return
    const peers = pilotCopies(config, page, selected)
    if (!peers.length) return
    copy = document.createElement('button')
    copy.textContent = 'Copier l’action vers ' + peers.map((p) => p.name).join(' · ')
    copy.disabled = !item.gameAction
    copy.onclick = () => {
      if (!editing || !item.gameAction || config.pages[page][selected] !== item) return
      const targets = pilotCopies(config, page, selected)
      if (targets.length !== peers.length || targets.some((p, i) => p.dest !== peers[i].dest))
        return inspector()
      for (const { dest } of targets) {
        dest.gameAction = item.gameAction
        if (item.hold) dest.hold = item.hold
      }
      trackEdit()
      inspector()
    }
    $('fields').append(copy)
  }
  const label = document.createElement('label')
  label.textContent = title
  const catalog = studio ? studioContext.actions : controls()?.actions
  if (studio && !catalog) {
    const field = document.createElement('input')
    field.type = 'text'
    field.maxLength = 160
    field.placeholder = 'Identifiant API facultatif'
    field.value = item.gameAction || ''
    const hint = document.createElement('small')
    hint.textContent = 'Hors connexion ou commandes verrouillées · identifiant à vérifier en jeu.'
    field.oninput = () => {
      const name = field.value.trim()
      if (name && !/^[a-z0-9_][a-z0-9_.:-]{0,159}$/i.test(name)) {
        if (copy) copy.disabled = true
        hint.textContent = 'Identifiant invalide · affectation précédente conservée'
        return
      }
      assign(name)
      hint.textContent = name ? 'À vérifier avec le catalogue du jeu' : 'Sans affectation'
    }
    label.append(field)
    $('fields').append(label, hint)
    offerCopy()
    return
  }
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
  for (const a of catalog || []) add('API · ' + a.group, a.name, a.name)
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
      explain(item, studio ? { actions: catalog } : controls(), studio ? 'Flux actif' : telemetry?.status) +
      (duplicates.length ? ' · Doublon avec ' + duplicates.join(', ') : '')
  }
  // Durée d’appui, seulement pour les actions que le jeu laisse maintenir.
  const holdLabel = document.createElement('label')
  holdLabel.textContent = 'Durée d’appui'
  const holdSelect = document.createElement('select')
  holdSelect.add(new Option('Appui bref', ''))
  for (const time of holdTimes) holdSelect.add(new Option(String(time / 1000).replace('.', ',') + ' s', time))
  holdSelect.onchange = () => {
    if (holdSelect.value) item.hold = Number(holdSelect.value)
    else delete item.hold
    paint()
  }
  holdLabel.append(holdSelect)
  function refreshHold() {
    holdLabel.hidden = !catalog?.find((a) => a.name === item.gameAction)?.holdable
    holdSelect.value = holdTimes.includes(item.hold) ? item.hold : ''
  }
  select.onchange = () => {
    assign(select.value)
    refreshHint()
    refreshHold()
    if (selected >= count()) inspector()
  }
  label.append(select)
  refreshHint()
  refreshHold()
  $('fields').append(label, hint, holdLabel)
  offerCopy()
}
async function request(command) {
  if (command && (studio || draft || engineeringMode)) return 'Commandes suspendues'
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
  if (draft || !live || editing || !event || event.id === lastVoice) return
  lastVoice = event.id
  const layout = window.liraProjection ? profile().layout : config
  layout.pages[page].forEach((item, index) => {
    if (targets(item).some(([, target]) => target?.gameAction === event.action))
      flash($('pads').children[index], event.result, true)
  })
  $('feedback').textContent = 'Micro · ' + event.result
}
async function press(item, button) {
  if (!live || editing || arranging || window.liraProjection || !alertData()) return false
  const action = binding(item)
  if (!action || pending || !controls()?.ticket) return false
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
  return true
}
const showCharacter = managed ? characterHud(slot) : null
function source(next, reason) {
  showCharacter?.(null)
  if (studio) return
  if (draft) stopPreview()
  closeFocus()
  // Le choix explicite fait en simulation prime sur le premier rappel du vaisseau.
  ignoreFirstModel = next && pickedInDemo
  pickedInDemo = false
  epoch++
  historyWindow.clear()
  journal.clear()
  wheel.close()
  demoHistory = demoRecorder()
  demoHit = null
  sampleFuel(null, performance.now())
  samples = []
  checks.clear()
  if (editing) finish(false)
  $('fleet').close()
  $('commands').close()
  $('screens').close()
  $('panelMenu').close()
  // Une fenêtre du PC garde la vue choisie quand le jeu se connecte ou s’arrête.
  if (!managed) immersion(false)
  live = next
  config = profile().layout
  selected = 0
  page = lastProfilePage(profile())
  telemetry = null
  $('source').textContent = live ? 'Simulation' : 'Jeu local'
  document.querySelector('.shipname').textContent = live ? 'JEU LOCAL' : 'ARV–07  /  ALTAÏR'
  document.querySelector('.sim').textContent = live ? 'Lecture seule' : 'Simulation'
  window.liraDeck?.edit(false)
  render()
  if (reason) $('feedback').textContent = reason
  if (live || managed) {
    pendingModel = null
    poll(epoch)
  }
}
let ignoreFirstModel = false
let pendingModel = null
async function poll(origin) {
  try {
    const snapshot = await request()
    if (origin !== epoch) return
    if (managed) {
      // Une interruption transitoire reste en lecture seule. La démo reprend
      // uniquement quand la connexion a été arrêtée ou qu’elle est simulée.
      const connected =
        !snapshot.simulation &&
        (snapshot.active || snapshot.retryIn != null || snapshot.status === 'Flux actif')
      if (live !== connected && !draft) {
        if (!connected) return source(false)
        live = true
        telemetry = null
        pendingModel = null
        ignoreFirstModel = false
        checks.clear()
        historyWindow.clear()
        sampleFuel(null, performance.now())
        samples = []
        closeFocus()
        $('screens').close()
        $('panelMenu').close()
      }
      if (!live) {
        showCharacter(snapshot, editing || !!draft || snapshot.studioBusy)
        setTimeout(() => poll(origin), 350)
        return
      }
    }
    // La simulation de la fenêtre principale ne fournit jamais de commandes au Deck.
    const data = snapshot.simulation
      ? { status: 'Hors jeu', faces: [], indicators: {}, controls: null }
      : snapshot
    const previous = telemetry
    telemetry = data
    historyWindow.push(data, performance.now())
    journal.push(data)
    samples = sampleFuel(data, performance.now())
    if (!previous || previous.model !== data.model) {
      checks.clear()
      document.querySelector('.shipname').textContent = data.name || 'STAR CITIZEN'
      pendingModel = !data.rigActive && !ignoreFirstModel && library.auto !== false ? data.model : null
      ignoreFirstModel = false
    }
    if (
      $('commands').open &&
      (data.studioBusy || data.status !== 'Flux actif' || previous?.model !== data.model)
    )
      $('commands').close()
    if (pendingModel && !draft && !editing && !arranging && !$('fleet').open && !$('panelMenu').open) {
      const index = matchProfile(library.entries, pendingModel, data.name)
      pendingModel = null
      if (index >= 0 && index !== library.active) switchProfile(index)
    }
    const changed =
      !previous ||
      !!previous.controls !== !!data.controls ||
      previous.studioBusy !== data.studioBusy ||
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
    showCharacter?.(snapshot, editing || !!draft || snapshot.studioBusy)
    setTimeout(() => poll(origin), document.hidden ? 500 : 1000 / cadence)
  } catch (error) {
    if (origin !== epoch) return
    if (managed) {
      showCharacter(null)
      telemetry = null
      $('commands').close()
      render()
      $('feedback').textContent = 'Liaison indisponible · commandes suspendues'
      setTimeout(() => poll(origin), 800)
      return
    }
    if (!editing) return source(false, 'Liaison locale perdue')
    telemetry = null
    historyWindow.clear()
    damage()
    $('feedback').textContent = 'Hors jeu · modifications conservées dans l’éditeur'
    setTimeout(() => poll(origin), 1000)
  }
}
$('source').onclick = () => {
  if (!managed) source(!live)
}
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

function demoApproach() {
  if (
    live ||
    !screenList(config.details[page]).some(
      (h, i) => h.source === 14 && !config.details[page].hidden?.includes(count() + i)
    )
  )
    return null
  if (pilotFrame(config.details[page])) {
    return {
      altitude: 1250,
      radarAltitude: 12,
      gearState: pilotDemo().gear ? 3 : 1,
      landed: false,
      verticalSpeed: -3.2,
      speed: 18
    }
  }
  return landingDemo(performance.now())
}
function updateGauge(tile, h) {
  if (h.source === 2) {
    updateShields(tile)
    tile.querySelector('.aux b').textContent = live ? measured('health', '%') : readings[2][4]
    return
  }
  const metric = ['hydrogen', 'quantum', null, null][h.source]
  const ratio = telemetry?.[metric]
  const demo = demoApproach()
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
    : demo && h.source === 1
      ? demo.altitude.toLocaleString('fr-FR') + ' m'
      : demo && h.source === 3
        ? demo.speed + ' m/s'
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
  if (h.source === 2)
    return (
      '<span class="hudLabel">' +
      icon(symbol) +
      name +
      '</span>' +
      '<div class="shieldDial"><svg viewBox="-164 -150 328 300" fill="none">' +
      shieldDisplay(h.style === 'Bar' ? 'Bar' : 'Arc') +
      '</svg></div><div class="aux">' +
      aux +
      '<b></b></div>'
    )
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
function hullForProfile() {
  return silhouette(live ? telemetry?.model : shipsOf(profile())[0], live ? telemetry?.name : profile().name)
}
function airframe() {
  const shape = hullForProfile()
  if (shape) {
    const half =
      svg(shape.hull, 'fill="var(--hud-hull,#204b61)"') +
      svg(shape.panels, 'fill="var(--hud-shadow,#0c2433)"') +
      svg(
        'M0 -44 9 -32 11 -11 0 4Z M0 12 9 5 8 39 0 51Z',
        'fill="var(--hud-lit,#8afbff)" fill-opacity=".4"'
      ) +
      svg('M1 56H8M1 61H8M1 66H8M1 71H8', 'stroke-width="2"')
    return (
      '<g data-hull="' +
      shape.kind +
      '" stroke="var(--hud-lit,#86ddf7)" stroke-linejoin="round" stroke-width="1.25">' +
      half +
      '<g transform="scale(-1 1)">' +
      half +
      '</g></g>'
    )
  }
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
function chooseDemoFaces(n) {
  demoFaces = n === 1 ? [0.77] : n === 2 ? [0.94, 0.6] : [0.94, 0.76, 0.38, 1]
}
const faceCount = () => (live ? telemetry?.faceCount || 0 : demoFaces.length)
function configureShields(item) {
  row(
    'Affichage d’une bulle unique',
    [
      [false, 'Anneau'],
      [true, '4 arcs liés']
    ],
    item.linkedBubble === true,
    (linked) => (item.linkedBubble = linked)
  )
  const help = document.createElement('small')
  help.textContent = 'Les quatre arcs liés suivent la même valeur. Les vraies faces restent séparées.'
  $('fields').append(help)
  if (!live) {
    row(
      'Simulation · faces du bouclier',
      [
        [1, 'Bulle'],
        [2, '2 faces'],
        [4, '4 faces']
      ],
      faceCount(),
      chooseDemoFaces
    )
    $('fields').append(
      faceCount() === 1
        ? 'Bulle unique · aucune répartition possible.'
        : 'En pilotage, touche un côté pour le renforcer et le centre pour équilibrer.'
    )
    return
  }
  const layout = {
    1: 'Bulle unique · aucune répartition possible.',
    2: '2 faces · avant et arrière.',
    4: '4 faces · avant, arrière, gauche et droite.'
  }
  $('fields').append((layout[faceCount()] || 'Répartition inconnue.') + ' Lecture seule en jeu.')
}
function shieldTargets(tile) {
  if (live || editing) return
  const count = faceCount()
  if (count !== 2 && count !== 4) return
  const ns = 'http://www.w3.org/2000/svg'
  const overlay = document.createElementNS(ns, 'svg')
  overlay.setAttribute('viewBox', '-266 -171 532 342')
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
          refreshInstruments()
        }
      }
    tile.append(cell)
  }
  updatePower(tile, h)
}
function updatePower(tile, h) {
  for (const cell of tile.querySelectorAll('[data-circuit]')) {
    const key = cell.dataset.circuit
    const value = live ? alertData()?.indicators?.[key] : demoPower[key]
    cell.dataset.state = String(value)
    cell.querySelector('b').textContent = value === true ? 'ON' : value === false ? 'OFF' : '—'
    cell.disabled = live
    cell.title = powerNames[key] + (live ? ' · Lecture seule' : '')
  }
}
const signalOf = (item) =>
  item.signal ?? (Object.hasOwn(defaultSignals, item.label) ? defaultSignals[item.label] : '')
// Les états simulés suivent le profil entre ses pages, jamais la télémétrie.
const pilotStates = new WeakMap()
const pilotSwitch = (item) => ['key', 'lever', 'guard'].includes(item.mechanism || 'key')
function pilotDemo() {
  if (!pilotStates.has(config))
    pilotStates.set(config, { lights: true, gear: false, vtol: false, doors: false, lock: true })
  return pilotStates.get(config)
}
function pilotSignal(item) {
  return signalOf(item) || (item.symbol === 'lock' ? 'lock' : '')
}
function pilotLights() {
  config.pages[page].forEach((item, i) => {
    if (!pilotSwitch(item)) return
    const pad = $('pads').children[i]
    const key = pilotSignal(item)
    const source = Object.hasOwn(demoPower, key) ? demoPower : pilotDemo()
    const active = Object.hasOwn(source, key) ? source[key] : states.has(item)
    pad.classList.toggle('on', active)
    pad.querySelector('em').textContent = active ? 'ON' : 'OFF'
    if (!editing) pad.setAttribute('aria-pressed', active)
  })
}
let alertsShown = true
let shownFlags = []
function updateStatus() {
  voiceFeedback()
  damage()
  const sourceData = alertData()
  if (live && (!sourceData || !controls())) disarm()
  const flags = warnings(sourceData, thresholds)
  if (sourceData?.impact) flags.unshift('Impact')
  const mission = pilotFrame(config.details[page]) && (live ? sourceData?.mission : demoMission)
  $('place').hidden = !mission?.place
  $('place').textContent = mission?.place ?? ''
  $('place').classList.toggle('armistice', !!mission?.armistice)
  $('place').title = mission?.armistice ? 'Zone d’armistice' : ''
  if (missileAlert(sourceData)) flags.unshift('Missile en approche')
  if (live && !controls()) wheel.close()
  if (Number.isFinite(sourceData?.health) && sourceData.health <= 0.3) {
    if (flags.includes('Dégâts')) flags.splice(flags.indexOf('Dégâts'), 1)
    flags.unshift('Coque critique')
  }
  // Cette lecture oblige à recalculer les styles : seulement quand une alerte s’éteint.
  if (!flags.length && alertsShown) for (const effect of $('alerts').getAnimations()) effect.cancel()
  alertsShown = flags.length > 0
  if (live && !editing) {
    const added = newWarnings(previousFlags, flags).filter((flag) => flag !== 'Impact')
    if (added.length) {
      chime(added)
      if (impactEffects())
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
  shownFlags = flags
  $('alerts').textContent = flags.length ? '⚠ ' + flags.join(' · ') : ''
  // Le tableau à modules a déjà sa ligne d’alerte.
  $('alerts').hidden = !flags.length || !!config.details[page].modules
  if (!live) {
    if (pilotFrame(config.details[page])) pilotLights()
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
    const value = sourceData?.indicators?.[key]
    pad.dataset.state = String(value)
    pad.querySelector('em').textContent = value === true ? 'ON' : value === false ? 'OFF' : '—'
    if (!editing) pad.setAttribute('aria-pressed', value === true)
  })
}

// Garder les cibles tactiles en place entre le début et la fin d'un appui.
const sampleFuel = fuelHistory()
let samples = []
const journal = flightJournal()
let missileTest = false,
  missileTimer
function testMissile() {
  if (live || editing) return
  missileTest = true
  refreshInstruments()
  clearTimeout(missileTimer)
  missileTimer = setTimeout(() => {
    missileTest = false
    if (!live) refreshInstruments()
  }, 4000)
}
function missileAlert(data) {
  const incoming = !editing && (live ? missileFired(data?.systems?.signals) : missileTest)
  $('missileCall').hidden = !incoming
  document.body.classList.toggle('underMissile', incoming && $('rimLight').checked)
  document.body.classList.toggle('missilePulse', incoming && impactEffects())
  return incoming
}
const wheel = commandWheel({
  actions: () => (live ? { list: controls()?.actions, demo: false } : { list: demoActions, demo: true }),
  run: async (name, button) => {
    soundEffect('key')
    if (!live) return wheel.say(actionLabel(name) + ' · Démonstration')
    if (await press({ gameAction: name }, button)) wheel.say($('feedback').textContent)
    else wheel.say('Commande indisponible')
  }
})
function openWheel() {
  if (editing || arranging || draft || (live && telemetry?.studioBusy)) return
  if (live && !controls()) return openCommands()
  soundEffect('key')
  wheel.show()
}
// Lu seulement quand la carte est affichée. Le PC garde la réponse cinq minutes.
let starFleet = window.liraProjection ? 'hidden' : window.liraDeck?.starFleet ? null : 'demo'
let starFleetAt = -Infinity
function readStarFleet() {
  if (typeof starFleet !== 'string' && performance.now() - starFleetAt > 10000) {
    starFleetAt = performance.now()
    window.liraDeck.starFleet().then(
      (data) => {
        // Garder le même objet évite de redessiner la liste pendant sa lecture.
        if (!data || JSON.stringify(data) === JSON.stringify(starFleet)) return
        starFleet = data
        if (!editing) refreshInstruments()
      },
      () => {}
    )
  }
  // Hors jeu, la vraie flotte reste affichée si le compte est connecté.
  if (starFleet === 'hidden') return live ? 'hidden' : 'demo'
  return !live && !starFleet?.connected ? 'demo' : starFleet
}
const demoSamples = Array.from({ length: 61 }, (_, i) => ({ t: i * 1000, value: 0.76 - i / 1500 }))
const checks = new Map()
function readout(tile, h) {
  const pilot = pilotFrame(config.details[page])
  const data = live
    ? pilot || h.source >= 22
      ? alertData()
      : telemetry
    : {
        health: 0.98,
        faces: demoFaces,
        faceCount: demoFaces.length,
        acceleration: 1.2,
        shield: 0.77,
        hydrogen: 0.72,
        quantum: 0.38,
        boost: 0.85,
        speed: 247,
        altitude: 1840,
        verticalSpeed: 6,
        heading: 63,
        indicators: { ...demoPower, ...pilotDemo() },
        approach: {
          radar: demoApproach()?.radarAltitude ?? 312,
          landed: false
        },
        systems: demoSystems,
        mission: demoMission,
        ...demoApproach(),
        ...(config.details[page].modules?.view === 'sol' ? demoDrive : {}),
        ...(pilot &&
          demoHit && {
            health: demoHit.health,
            shield: demoHit.shield,
            faces: demoHit.faces,
            faceCount: demoHit.faceCount,
            impact: demoHit.impact
          })
      }
  const pct = (v) => (Number.isFinite(v) ? Math.round(v * 100) + ' %' : '—')
  const unit = (v, u) => (Number.isFinite(v) ? Math.round(v) + u : '—')
  const panel = tile.querySelector('.readout')
  if (h.source >= 25 || isCard(h.source)) {
    panel.update ??= tableauInstrument(panel, h.source, {
      icon,
      demo: !live,
      hull: airframe,
      fuel: () => (live ? samples : demoSamples),
      clock: () =>
        live
          ? { moving: telemetry?.movingMs, total: telemetry?.sessionMs }
          : { moving: performance.now(), total: performance.now() },
      power: editing || draft || window.liraProjection ? null : powerSwitch,
      journal: () => (live ? journal.entries : demoJournal),
      starFleet: readStarFleet,
      // Un écran réseau ne voit pas les minuteurs, un aperçu en montre d’exemple.
      timers: window.liraProjection ? 'hidden' : still || editing || draft ? 'demo' : 'own',
      flags: () => shownFlags,
      onWheel: editing || draft || window.liraProjection ? null : openWheel,
      onTest: live || still || editing || window.liraProjection ? null : testMissile
    })
    if (!live && missileTest)
      data.systems = {
        ...data.systems,
        signals: { ...data.systems.signals, missile: 'major' }
      }
    panel.update(data)
    return
  }
  if (h.source >= 22 || (pilot && h.source === 14)) {
    panel.update ??= pilotInstrument(panel, h.source)
    panel.update(!live && h.source === 14 ? { ...data, approach: approach(data) } : data)
    return
  }
  if (h.source === 20 || h.source === 21) {
    panel.update ??= engineering(
      panel,
      live ? historyWindow : demoHistory,
      h.source === 21,
      !editing && !window.liraProjection,
      !live || data?.simulation
    )
    return panel.update(thresholds)
  }
  if (h.source === 9) {
    panel.update(
      live
        ? data?.status === 'Flux actif'
          ? data
          : null
        : { ...data, approach: demoApproach() ? approach(data) : { gear: 'rentré', landed: false } }
    )
    return
  }
  if (h.source === 15) {
    const percent = (n) => (Number.isFinite(n) ? Math.round(n * 100) + ' %' : '—')
    if (!panel.children.length) {
      panel.classList.add('diagnostic')
      panel.innerHTML =
        '<div><span>Coque <b></b></span><span>Boucliers <b></b></span></div><svg viewBox="-110 -101 220 202" aria-hidden="true">' +
        airframe() +
        '</svg><div class="diagCells"></div>'
      for (const key of ['reactors', 'engines', 'coolers', 'support', 'generators', 'sensors']) {
        const cell = document.createElement('span')
        cell.dataset.part = key
        cell.title = powerNames[key]
        panel.lastChild.append(cell)
      }
    }
    const [health, shield] = panel.querySelectorAll('b')
    health.textContent = percent(data?.health)
    shield.textContent = percent(data?.shield)
    for (const cell of panel.lastChild.children) {
      const on = data?.indicators?.[cell.dataset.part]
      cell.dataset.ok = on === true
      cell.textContent =
        shortSystem(cell.dataset.part) + ' ' + (on === true ? 'ON' : on === false ? 'OFF' : '—')
    }
    return
  }

  if (h.source === 14) {
    if (live) return landingPanel(panel, data?.status === 'Flux actif' ? data : null)
    return landingPanel(panel, { ...data, approach: approach(data) })
  }
  if (h.source === 11 || h.source === 19) {
    panel.update ??=
      h.source === 11
        ? trajectory(panel)
        : hologram(panel, {
            pilot,
            variant: h.silhouette,
            fixed: h.fixed,
            // La démonstration est toujours en saut : le tunnel y suit la vue affichée.
            jumps: () => live || config.details[page]?.modules?.view === 'saut',
            interactive: !editing && !window.liraProjection,
            demo: !live,
            onImpact: previewImpact,
            animate: impactEffects
          })
    panel.update(live && data?.status !== 'Flux actif' ? null : data)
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
      .map(([k]) => {
        const state = data?.indicators?.[k]
        return (
          '<span title="' +
          powerNames[k] +
          '" data-live="' +
          state +
          '">' +
          shortSystem(k) +
          ' <b>' +
          (typeof state === 'boolean' ? (state ? 'ON' : 'OFF') : '—') +
          '</b></span>'
        )
      })
      .join('')
  } else if (h.source === 8) {
    const series = live ? samples : demoSamples
    const mins = autonomy(series)
    const rate = consumption(series)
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
      ' "/></svg><span>Débit H₂ · ' +
      (rate === null ? '—' : rate.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %/min') +
      '</span><span>Autonomie estimée</span><b>' +
      (mins === null ? '—' : mins === 0 && data?.hydrogen > 0 ? '&lt; 1 min' : '≈ ' + mins + ' min') +
      '</b><small>Quantique · ' +
      pct(data?.quantum) +
      '</small>'
  } else if (h.source === 12) {
    if (!panel.children.length)
      panel.innerHTML =
        '<small>EN MOUVEMENT</small><strong></strong><small>SESSION</small><b></b><small>Vitesse &gt; 1 m/s</small>'
    panel.children[1].textContent = clockText(live ? data?.movingMs : performance.now())
    panel.children[3].textContent = clockText(live ? data?.sessionMs : performance.now())
  } else if (h.source === 13) {
    if (!panel.children.length)
      panel.innerHTML =
        '<small>MICRO</small><strong></strong><b></b><small>DERNIÈRE RÉPONSE API</small><span></span>'
    panel.children[1].textContent = !live
      ? 'Démo'
      : data?.mic
        ? 'Écoute'
        : data?.mic === false
          ? 'Repos'
          : '—'
    panel.children[2].textContent = 'Deck vocal · ' + (data?.voiceActive ? 'Actif' : 'Inactif')
    panel.children[4].textContent = data?.lastConfirmation || '—'
  } else if (h.source === 10) {
    panel.innerHTML = [
      ['Vitesse', unit(data?.speed, ' m/s')],
      ['Cap', unit(data?.heading, '°')],
      ['Altitude', unit(data?.altitude, ' m')],
      ['V. verticale', unit(data?.verticalSpeed, ' m/s')],
      ['Pente estimée', unit(flightSlope(data?.speed, data?.verticalSpeed), '°')]
    ]
      .map(([k, v]) => '<div class="flightRow">' + k + '<b>' + v + '</b></div>')
      .join('')
  }
}
// Dans un tableau de vol, les anciens écrans prennent la forme des modules (cards.js).
const isCard = (source) => config.details[page].bezel === 'tableau' && Object.hasOwn(cardPanels, source)
// Mêmes contrôles que la roue : catalogue du jeu, accord en cours et appui réel.
const powerSwitch = {
  get demo() {
    return !live
  },
  can: (action) => !arranging && (!live || !!binding({ gameAction: action })),
  toggle(key) {
    const states = [pilotDemo(), demoPower].find((group) => Object.hasOwn(group, key))
    if (!states) return
    states[key] = !states[key]
    refreshInstruments()
  },
  press(key, action, button) {
    if (arranging) return
    soundEffect('key')
    if (live) press({ gameAction: action }, button)
    else powerSwitch.toggle(key)
  }
}
function extraPanel(tile, h) {
  tile.classList.add('engineering')
  tile.innerHTML = '<div class="panelName">' + readings[h.source][0] + '</div><div class="readout"></div>'
  if (h.source !== 9) return readout(tile, h)
  const body = tile.querySelector('.readout')
  const key = [
    slot,
    live,
    profile().localId,
    telemetry?.model,
    config.details[page].localId ?? page,
    tile.dataset.screen
  ].join('/')
  if (!checks.has(key)) checks.set(key, { phase: 0, done: procedures.map(() => new Set()) })
  checklist(body, checks.get(key), !editing && !window.liraProjection)
  readout(tile, h)
}
function soundEffect(kind, item = {}, preview = false) {
  if (item.sound === 'mute' || (!preview && (!$('mechanics').checked || !strength()))) return
  const volume = (item.volume ?? 100) / 100
  if (!volume) return
  try {
    const ctx = (effectsAudio ??= new AudioContext())
    if (ctx.state === 'suspended') ctx.resume()
    const tone = timbre(brand).ratio
    if ((!item.sound || item.sound === 'relay') && kind !== 'boot')
      clack(ctx, kind, brand, volume * (preview ? 1 : strength()))
    const f =
      { soft: 420, relay: 145, digital: 960 }[item.sound] ||
      tone * ({ key: 380, lever: 170, dial: 790, guard: 125, selector: 520, boot: 1320 }[kind] || 300)
    const osc = ctx.createOscillator(),
      v = ctx.createGain(),
      now = ctx.currentTime
    osc.type =
      { soft: 'sine', relay: 'square', digital: 'triangle' }[item.sound] ||
      (kind === 'dial' ? 'sine' : 'triangle')
    osc.frequency.setValueAtTime(f, now)
    osc.frequency.exponentialRampToValueAtTime(f * 0.36, now + 0.055)
    v.gain.setValueAtTime((item.sound === 'relay' ? 0.04 : 0.09) * volume * (preview ? 1 : strength()), now)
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
  if (still || $('fleet').open) return
  const theme = document.documentElement.dataset.theme
  if (bootTheme === theme) return
  bootTheme = theme
  if (!$('effects').checked || !strength() || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  $('boot')
    .getAnimations()
    .forEach((animation) => animation.cancel())
  const system = {
    industrial: 'BUS DE PUISSANCE',
    technical: 'AUTOTEST',
    luxury: 'BIENVENUE',
    sport: 'TÉLÉMÉTRIE'
  }
  $('boot').textContent = themes[theme][0] + '  /  ' + (system[themes[theme][4]] || 'INITIALISATION')
  soundEffect('boot')
  $('boot').animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }],
    { duration: 400 + strength() * 750 }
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
    misc: [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0)' }],
    mirai: [
      { opacity: 0.15, transform: 'translateX(-8%)' },
      { opacity: 1, transform: 'translateX(0)' }
    ],
    crusader: [{ clipPath: 'inset(49% 0)' }, { clipPath: 'inset(0)' }],
    argo: [
      { filter: 'brightness(.3)' },
      { filter: 'brightness(.8)' },
      { filter: 'brightness(.65)' },
      { filter: 'brightness(1)' }
    ],
    co: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }],
    esperia: [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(72% at 50% 50%)' }],
    banu: [
      { opacity: 0.3, filter: 'blur(3px)' },
      { opacity: 1, filter: 'blur(0px)' }
    ],
    gatac: [
      { clipPath: 'polygon(50% 0,50% 50%,50% 100%,50% 50%)' },
      { clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)' }
    ],
    tumbril: [{ clipPath: 'inset(0 0 100%)' }, { clipPath: 'inset(0)' }],
    kruger: [{ clipPath: 'inset(0 48%)' }, { clipPath: 'inset(20% 5%)' }, { clipPath: 'inset(0)' }],
    aopoa: [
      { opacity: 0.2, transform: 'scale(1.05)' },
      { opacity: 1, transform: 'scale(1)' }
    ],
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
      delay: (brandIndex % 2 ? 2 - (i % 3) : i % 3) * (75 + brandIndex * 4),
      duration: strength() * (560 + brandIndex * 12),
      fill: 'backwards',
      easing: 'ease-out'
    })
  )
}
$('resumeDemo').onclick = () => {
  if (!live) {
    demoPower.reactors = true
    refreshInstruments()
  }
}
let demoHit = null
let demoSerial = 0
function previewImpact(sample) {
  if (live || editing || window.liraProjection || demoHit) return
  const baseline = demoHistory.current
  const event = { ...sample.impact, id: 'demo-' + ++demoSerial }
  demoHit = { ...sample, impact: event }
  demoHistory.push({ ...sample, status: 'Flux actif', simulation: true, impact: event }, baseline.t + 500)
  refreshInstruments()
  setTimeout(() => {
    if (demoHit?.impact !== event) return
    demoHit = null
    if (live) return
    demoHistory.push(
      { ...baseline, status: 'Flux actif', simulation: true, faceCount: demoFaces.length },
      baseline.t + 1900
    )
    refreshInstruments()
  }, 1400)
}
function alertData() {
  if (!live) return demoHit ?? { faces: demoFaces, health: 0.98, hydrogen: 0.72, quantum: 0.38, shield: 0.77 }
  return telemetry?.status === 'Flux actif' && !(telemetry.frameAge >= 2000) ? telemetry : null
}
// Une impulsion par événement HIT. Une rafale prolonge le contour sans stroboscope.
let lastHit,
  pulse,
  lastPulse = -Infinity
function impactBorder(hit, animate) {
  const edge = $('impactEdge')
  edge.hidden = !hit
  if (!hit || !animate) pulse?.cancel()
  if (!hit) return
  edge.dataset.face = ['front', 'rear', 'left', 'right'][hit.face] || ''
  if (lastHit === hit.id) return
  lastHit = hit.id
  const age = hit.age || 0
  const now = performance.now()
  if (!animate || age >= 950 || now - lastPulse < 800) return
  lastPulse = now
  pulse?.cancel()
  pulse = edge.animate(
    [
      { opacity: 1 },
      { opacity: 0.95, offset: 0.21 },
      { opacity: 0.47, offset: 0.5 },
      { opacity: 0.76, offset: 0.68 },
      { opacity: 0.44 }
    ],
    { duration: 1050, delay: -age, easing: 'ease-out' }
  )
}
function damage() {
  const powered = live
    ? telemetry?.status === 'Flux actif'
      ? telemetry.indicators?.reactors
      : null
    : demoPower.reactors
  const standby = !editing && $('followPower').checked && powered === false
  $('hud').classList.toggle('standby', standby)
  $('hud').inert = standby
  $('resumeDemo').hidden = live || !standby
  const sourceData = alertData()
  const hp = live ? sourceData?.health : null
  const rim = $('rim')
  const enabled = !editing && !standby && $('rimLight').checked && strength() > 0
  const critical = Number.isFinite(hp) && hp <= 0.3
  const low = warnings(sourceData, thresholds).includes('Boucliers')
  rim.dataset.kind = !enabled ? '' : critical ? 'critical' : sourceData?.impact ? 'hit' : low ? 'low' : ''
  rim.style.setProperty('--intensity', strength())
  rim.classList.toggle('pulse', impactEffects())
  impactBorder(enabled ? sourceData?.impact : null, impactEffects())
  const level =
    $('effects').checked && strength() && Number.isFinite(hp)
      ? critical
        ? 2
        : Math.round(hp * 100) <= thresholds.health
          ? 1
          : 0
      : 0
  document.body.dataset.damage = level
  if (!window.liraProjection && level > damageStage && !standby && impactEffects()) {
    const offset = (level * strength() * 3).toFixed(1) + 'px'
    $('hud').animate(
      [
        { opacity: 1 },
        { opacity: 1 - strength() * 0.34, transform: 'translateX(' + offset + ')' },
        { opacity: 1 },
        { opacity: 1 - strength() * 0.2, transform: 'translateX(-' + offset + ')' },
        { opacity: 1 }
      ],
      { duration: 250 + strength() * 600 }
    )
  }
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

function refreshInstruments() {
  if (engineeringMode) {
    updateStatus()
    const tile = $('hud').querySelector('.focusTile')
    if (tile) readout(tile, { source: 20 })
    return
  }
  const tiles = $('hud').children
  const screens = screenList(config.details[page])
  for (const tile of tiles) {
    if (tile.hidden || (focusIndex !== null && focusIndex !== Number(tile.dataset.screen))) continue
    const h = screens[Number(tile.dataset.screen)]
    if (ornament(h.source)) continue
    if (isCard(h.source)) readout(tile, h)
    else if (h.source === 4) updatePower(tile, h)
    else if (h.source === 5) updateEnergy(tile, h)
    else if (h.source === 6) updateRadar(tile)
    else if (h.source >= 7) readout(tile, h)
    else updateGauge(tile, h)
  }
  updateStatus()
  followFlight()
}
function compose() {
  if (!editing || document.querySelector('dialog[open]')) return
  const detail = config.details[page]
  const screens = screenList(detail)
  $('mfdTools').hidden = true
  $('screensTitle').textContent = 'Composer · ' + detail.name
  $('sources').replaceChildren()
  const zones = screens
    .map((h, i) => ({ h, i, box: detail.boxes[count() + i] }))
    .filter(({ h, i }) => !ornament(h.source) && !detail.hidden?.includes(count() + i))
    .sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x)
  for (const [j, { h, i }] of zones.entries()) {
    const button = document.createElement('button')
    button.innerHTML = icon(readings[h.source][1]) + (j + 1) + ' · ' + readings[h.source][0]
    button.onclick = () => {
      $('screens').close()
      if (detail !== config.details[page] || !editing) return
      selectItem(count() + i)
      chooseScreen(i)
    }
    $('sources').append(button)
  }
  const add = document.createElement('button')
  add.textContent = '+ Ajouter un panneau'
  add.onclick = () => {
    $('screens').close()
    chooseScreen(null, true)
  }
  $('sources').append(add)
  for (const [kind, name] of [
    ['console', '+ Page Console'],
    ['blank', '+ Page libre']
  ]) {
    const button = document.createElement('button')
    button.textContent = name
    button.disabled = config.pages.length >= 24
    button.onclick = () => {
      $('screens').close()
      if (!editing || detail !== config.details[page] || !addStation(config, kind)) return
      tools.clear()
      selected = 0
      page = config.pages.length - 1
      render()
      trackEdit()
    }
    $('sources').append(button)
  }
  $('closeScreens').textContent = 'Annuler'
  $('screens').boundPage = detail
  $('screens').showModal()
}
function chooseScreen(index, adding = false) {
  const detail = config.details[page]
  const screens = screenList(detail)
  const h = screens[index]
  $('sources').replaceChildren()
  const draft = editing
  $('screensTitle').textContent = adding
    ? 'Ajouter un panneau'
    : draft
      ? 'Changer de panneau'
      : 'Écran multifonction'
  const panel = $('mfdTools')
  panel.hidden = draft || adding || !pilotFrame(detail)
  if (!panel.hidden) {
    $('screensTitle').textContent =
      'MFD ' + String(index + 1).padStart(2, '0') + ' · ' + readings[h.source][0]
    mfdTools(panel, h, (preview) => {
      if (editing || detail !== config.details[page] || !$('screens').open) return
      const tile = $('hud').querySelector('[data-screen="' + index + '"]')
      if (tile) instrumentLight(tile, h)
      if (!preview) {
        soundEffect('dial')
        if (detail.modules) adoptScreens(detail)
        persist()
      }
    })
  }
  const priority = pilotFrame(detail) ? [25, 30, 31, 26, 27, 28, 29, 32, 22, 19, 23, 14, 4, 24] : []
  const order = [...new Set([...priority, ...readings.keys()])]
  order.forEach((source) => {
    const [name, symbol] = readings[source]
    if (!draft && ornament(source)) return
    const option = document.createElement('button')
    const swap = !adding && otherZone(detail, screens, index, source) !== -1
    option.innerHTML = icon(symbol) + name + (swap ? ' ⇄' : '')
    if (swap) option.title = 'Échanger avec ' + readings[h.source][0]
    option.setAttribute('aria-pressed', h?.source === source)
    option.onclick = () => {
      $('screens').close()
      if (config.details[page] !== detail || editing !== draft) return
      if (adding) return insertScreen({ source, style: 'Arc', color: 'blue' })
      changeSource(detail, screens, index, source)
      if (!draft) persist()
      render()
      if (draft) trackEdit()
    }
    $('sources').append(option)
  })
  $('closeScreens').textContent = $('mfdTools').hidden ? 'Annuler' : 'Fermer'
  $('screens').boundPage = detail
  $('screens').showModal()
}
$('closeScreens').onclick = () => $('screens').close()

// Chaque face est liée à son indice dans la trame, même à niveau global constant.
function shieldDisplay(style, linkedBubble = false) {
  const hud = style === 'Vaisseau'
  const bars = style === 'Bar'
  const count = faceCount()
  const linked = hud && count === 1 && linkedBubble === true
  let content = ''
  for (const { index: i, name, angle, arc } of sectors(count)) {
    const [x, y] = [
      [0, -117],
      [0, 117],
      [-125, 0],
      [125, 0]
    ][i]
    const row = 46 + (i - (count - 1) / 2) * 51
    const path = bars ? 'M-139 12H139' : linked ? sectors(4)[0].arc : arc
    const track =
      svg(path, 'stroke="var(--hud-track, #254051)"') +
      svg(path, 'class="level" pathLength="100"') +
      (bars ? svg(path, 'stroke="var(--base, #08131e)" pathLength="100" stroke-dasharray=".8 3.2"') : '') +
      svg(path, 'class="impactRing"')
    const curve = (rotation) =>
      `<g transform="rotate(${rotation})" stroke-linecap="round" stroke-width="${hud ? 7 : 10}">${track}</g>`
    content +=
      `<g data-face="${i}"><title></title>` +
      (bars
        ? `<g transform="translate(0 ${row})"><g stroke-width="12">${track}</g>
        <text x="-139" y="-6" font-size="19" text-anchor="start" fill="var(--hud-legend, #a5bcca)">${name}</text>
        <text class="ratio" x="139" y="-6" font-size="21" text-anchor="end"></text></g>`
        : (linked ? [0, 90, 180, 270].map(curve).join('') : curve(angle)) +
          `<g transform="translate(${x} ${y})"><rect x="-37" y="-12" width="74" height="24" rx="5" fill="var(--hud-shadow, #061321)"/>
        <text class="ratio" y="5" font-size="15"></text></g>`) +
      '</g>'
  }
  const top = bars && count ? -105 : 0
  return (
    '<g text-anchor="middle" font-family="monospace" font-weight="bold">' +
    (bars
      ? '<rect class="impactRing" x="-142" y="-57" width="284" height="201" rx="8"/>'
      : '<circle class="impactRing" r="135"/>') +
    content +
    (hud
      ? '<text class="total" y="153" fill="var(--hud-lit, #adeeff)" font-size="13"></text>'
      : `<text class="total" y="${top + 8}" fill="var(--hud-digits, #eff9ff)" font-size="44"></text>
      <text class="layout" y="${top + 34}" fill="var(--hud-legend, #a5bcca)" font-size="16"></text>`) +
    '</g>'
  )
}
function impactEffects() {
  return (
    !editing &&
    $('effects').checked &&
    $('motion').checked &&
    strength() > 0 &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
function shortSystem(key) {
  return { coolers: 'Refroid.', generators: 'Gén. B.', emitters: 'Émett.' }[key] ?? powerNames[key]
}
function updateShields(tile) {
  const count = faceCount()
  const faces = live ? telemetry?.faces || [] : demoFaces
  const caption = tile.querySelector('.layout')
  const impact = alertData()?.impact
  markImpact(tile, impact, impactEffects())
  for (const { index: i, name, short } of sectors(count)) {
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
          : caption
            ? 'currentColor'
            : 'var(--shield-full, var(--hud-lit, #5eeaff))'
    const label = known ? level + '%' : '—'
    for (const path of group.querySelectorAll('.level')) {
      setLevel(path, known ? value * 100 : null)
      path.setAttribute('stroke', color)
    }
    group.querySelector('title').textContent = name + ' · ' + label
    const box = group.querySelector('rect')
    box?.setAttribute('stroke', color)
    const text = group.querySelector('.ratio')
    text.setAttribute('fill', color)
    text.textContent = box && short ? short + ' ' + label : label
  }
  const level = live ? measured('shield', '%') : '77%'
  const layout = count === 1 ? 'BULLE COMMUNE' : count ? count + ' FACES' : level === '—' ? '' : 'TOTAL SEUL'
  const notice = impact
    ? impact.face == null
      ? 'IMPACT'
      : 'IMPACT · ' + directions[impact.face].toUpperCase() + ' ?'
    : null
  if (caption) caption.textContent = notice || layout || 'INDISPONIBLE'
  tile.querySelector('.total').textContent = caption
    ? level
    : notice || 'BOUCLIERS ' + level + (layout ? ' · ' + layout : '')
}
function updateRadar(tile) {
  updateShields(tile)
  const demoSpeed = demoApproach()?.speed ?? 247
  tile.querySelector('.speed').textContent = live ? measured('speed', '') : demoSpeed
  tile.querySelector('.heading').textContent = live ? measured('heading', '°') : '063°'
  tile
    .querySelector('.pointer')
    .setAttribute('visibility', !live || Number.isFinite(telemetry?.heading) ? 'visible' : 'hidden')
  const frame = tile.querySelector('.flightFrame')
  if (frame)
    frame.innerHTML = flightFrame(
      document.documentElement.dataset.theme,
      live ? telemetry?.speed : demoSpeed,
      live ? telemetry?.heading : 63
    )
}
function radar(item) {
  const brand = document.documentElement.dataset.theme
  let ticks = ''
  for (let i = 0; i < 80; i++)
    ticks += svg('M0 -128v' + (i % 5 === 0 ? 8 : 3), 'transform="rotate(' + i * 4.5 + ')"')
  return (
    '<span class="unit">' +
    (live ? 'SC' : hullForProfile() ? 'SIM' : 'ARV–07') +
    '</span><span class="status">' +
    (live ? (controls() ? 'ACTIF' : 'VERROUILLÉ') : 'NOMINAL') +
    '</span><svg viewBox="-266 -171 532 342" fill="none">' +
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
    shieldDisplay('Vaisseau', item.linkedBubble) +
    '<g text-anchor="middle" font-family="monospace"><g fill="var(--hud-legend, #a2c3d6)" font-size="12"><text x="-204" y="-25">VITESSE</text><text x="204" y="-25">CAP</text></g><g fill="var(--hud-digits, #edfaff)" font-size="28"><text class="speed" x="-204" y="12"></text><text class="heading" x="204" y="12"></text></g><g fill="var(--hud-lit, #62eaff)" font-size="13"><text x="-204" y="34">m/s</text><text x="204" y="34">' +
    (live ? '' : 'ENE') +
    '</text></g></g></svg>'
  )
}
const tools = attachTools({
  detail: () => config.details[page],
  items: elements,
  selected: () => selected,
  editing: () => editing,
  choose: (i) => {
    selected = i
  },
  soundEffect,
  render,
  paint
})
function selectItem(i) {
  tools.clear()
  selected = i
  render()
}
function place(tile, box) {
  tile.style.zIndex = Number.isInteger(box.z) && box.z > 0 && box.z <= 192 ? String(box.z) : ''
  for (const [prop, value] of Object.entries({ left: box.x, top: box.y, width: box.w, height: box.h }))
    tile.style[prop] = value + '%'
  // Les écrans du poste pilote se touchent : un design les écarte pour poser ses cadres.
  if (config.design && config.details[page].bezel === 'pilot')
    for (const side of ['width', 'height']) tile.style[side] = 'calc(' + tile.style[side] + ' - var(--gap, 0px))'
}
function elements() {
  return config.pages[page].concat(screenList(config.details[page]))
}
function elementTile(i) {
  return i < count() ? $('pads').children[i] : $('hud').querySelector('[data-screen="' + (i - count()) + '"]')
}
function highlightCluster() {
  const items = elements()
  const group = items[selected]?.cluster
  items.forEach((item, i) =>
    elementTile(i)?.classList.toggle('linked', !!group && item.cluster === group && i !== selected)
  )
}
function positionTile(tile, i) {
  tile.dataset.panel = i
  const detail = config.details[page]
  const boxes = detail.boxes
  tile.hidden = detail.hidden?.includes(i) === true
  place(tile, boxes[i])
  if (!editing) return
  tile.classList.toggle('selected', selected === i)
  // Les modules se déplacent avec leur propre éditeur.
  if (detail.modules) return
  const grip = document.createElement('span')
  grip.className = 'grip'
  grip.title = 'Redimensionner'
  if (boxes[i].locked) tile.classList.add('fixedTile')
  else tile.append(grip)
  tile.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return
    const resize = grip.contains(event.target)
    const initial = boxes.slice()
    const start = initial[i]
    const group = elements()[i]?.cluster
    const choice = tools.members(i, event)
    if (choice.select != null) {
      selected = choice.select
      render()
      return
    }
    const members =
      choice.indices ||
      (!resize && group ? elements().flatMap((b, j) => (b.cluster === group ? [j] : [])) : [i])
    function apply(next) {
      members.forEach((j, k) => {
        boxes[j] = next[k]
        place(elementTile(j), boxes[j])
      })
      showSize()
      if (studio) queuePreview()
    }
    const board = $('board').getBoundingClientRect()
    const id = event.pointerId
    selected = i
    $('board').querySelector('.selected')?.classList.remove('selected')
    tile.classList.add('selected')
    inspector()
    if (members.some((j) => initial[j].locked)) {
      $('heading').textContent =
        'Position verrouillée · déverrouille l’élément ou son groupe pour le déplacer'
      return
    }
    tile.setPointerCapture(id)
    tile.onpointermove = (e) => {
      if (e.pointerId !== id) return
      let dx = ((e.clientX - event.clientX) * 100) / board.width
      let dy = ((e.clientY - event.clientY) * 100) / board.height
      const snap = config.snap !== false && !detail.grid
      if (detail.grid && config.snap !== false) {
        ;[dx, dy] = gridDelta(detail, start, resize, dx, dy)
      }
      apply(
        resize
          ? members.length > 1
            ? resizeGroup(initial, members, dx, dy)
            : [{ ...start, ...transform(start, dx, dy, true, snap) }]
          : moveCluster(initial, members, detail.hidden, dx, dy, snap)
      )
      if (snap) displayGuides($('board'), guides(boxes, members, detail.hidden))
    }
    tile.onlostpointercapture = (e) => {
      if (e.pointerId !== id) return
      displayGuides($('board'))
      inspector()
      tile.onpointermove = null
      tile.onlostpointercapture = null
    }
    tile.onpointercancel = () => {
      apply(members.map((j) => initial[j]))
    }
  })
}
function showSize() {
  const { w, h } = config.details[page].boxes[selected]
  $('type').textContent =
    (selected >= count() ? 'HUD' : 'Bouton') + ' · ' + Math.round(w) + ' × ' + Math.round(h) + ' %'
}
function softKeys(tile, item) {
  const rail = document.createElement('div')
  rail.className = 'softKeys'
  function key(label, title, onClick) {
    const el = document.createElement('button')
    el.textContent = label
    el.setAttribute('aria-label', title)
    el.title = title
    el.onclick = () => {
      soundEffect('key')
      onClick()
      persist()
      render()
    }
    rail.append(el)
  }
  key('◀', 'MFD précédent', () => (item.source = adjacentSource(item.source, -1)))
  key('−', 'Diminuer la luminosité', () => (item.brightness = Math.max(20, (item.brightness ?? 100) - 10)))
  key(item.night ? 'JOUR' : 'NUIT', 'Jour ou nuit', () => (item.night = !item.night))
  key('+', 'Augmenter la luminosité', () => (item.brightness = Math.min(100, (item.brightness ?? 100) + 10)))
  key('▶', 'MFD suivant', () => (item.source = adjacentSource(item.source, 1)))
  tile.append(rail)
}
function instrumentLight(tile, h) {
  const brightness = Math.max(20, Math.min(100, h.brightness ?? 100)) * (h.night ? 0.4 : 1)
  tile.style.filter = brightness === 100 ? '' : 'brightness(' + brightness + '%)'
}
// Mesure le cadre extérieur pour ne pas osciller quand la rangée réduit l'écran.
const railSize = new ResizeObserver((entries) => {
  for (const {
    target,
    borderBoxSize: [{ inlineSize: w, blockSize: h }]
  } of entries)
    target.classList.toggle('withRail', w >= 170 && h >= 245)
})
function paintHud(reuse = false) {
  railSize.disconnect()
  const detail = config.details[page]
  // Un changement de vue garde les instruments communs, dont l’hologramme.
  const kept = new Map(reuse ? [...$('hud').children].map((tile) => [tile.dataset.look, tile]) : [])
  $('hud').replaceChildren()
  const screens = screenList(detail)
  const order = detail.screens ? screens.keys() : [0, 2, 1, ...screens.slice(3).map((_, j) => 3 + j)]
  for (const i of order) {
    const h = screens[i]
    const look = JSON.stringify(h)
    const same = kept.get(look)
    if (same) {
      same.dataset.screen = i
      positionTile(same, count() + i)
      $('hud').append(same)
      // Hors jeu, rien d’autre ne redessine l’hologramme dans la vue choisie.
      if (!live && !editing && !draft && h.source === 19) readout(same, h)
      continue
    }
    const tile = document.createElement(editing ? 'button' : 'div')
    tile.dataset.look = look
    tile.dataset.screen = i
    tile.dataset.source = h.source
    instrumentLight(tile, h)
    tile.className = 'instrument ' + h.color
    if (h.tint)
      for (const property of ['--cyan', '--hud-lit', '--hud-digits', 'color'])
        tile.style.setProperty(property, h.tint)
    tile.dataset.font = h.font || 'theme'
    if (!editing && detail.hidden?.includes(count() + i)) {
      positionTile(tile, count() + i)
      $('hud').append(tile)
      continue
    }
    if (ornament(h.source)) {
      tile.classList.add('ornament')
      tile.dataset.kind = h.source
      if (h.source !== 17) {
        const caption = document.createElement('span')
        caption.className = 'ornamentText'
        caption.textContent = h.caption || readings[h.source][0]
        caption.translate = !h.caption
        tile.append(caption)
      }
    } else if (isCard(h.source)) extraPanel(tile, h)
    else if (h.source === 4) powerPanel(tile, h)
    else if (h.source === 5) energyPanel(tile, h)
    else if (h.source === 6) {
      tile.classList.add('radar')
      tile.innerHTML =
        (detail.bezel === 'tableau' ? '<div class="panelName">' + readings[6][0] + '</div>' : '') +
        '<div class="readings">' +
        radar(h) +
        '</div>'
      updateRadar(tile)
      shieldTargets(tile)
    } else if (h.source >= 7) extraPanel(tile, h)
    else {
      tile.innerHTML = '<div class="gaugeBody">' + gauge(h) + '</div>'
      updateGauge(tile, h)
    }
    if (!editing && !draft && !ornament(h.source) && !window.liraProjection) {
      if (detail.bezel === 'physical') softKeys(tile, h)
      if (detail.bezel === 'pilot') {
        railSize.observe(tile, { box: 'border-box' })
        tile.append(
          shortcutRail(h, i, readings, (id) => {
            if (editing || draft || detail !== config.details[page] || !tile.isConnected || id === h.source)
              return
            soundEffect('key')
            changeSource(detail, screens, i, id)
            persist()
            paintHud()
            showFocus()
            rememberView()
          })
        )
      }
      const menu = document.createElement('button')
      menu.className = 'mfdMenu'
      menu.textContent = detail.bezel === 'tableau' ? '⋯' : 'MFD ▾'
      menu.setAttribute(
        'aria-label',
        'Changer MFD ' +
          ((!detail.screens && ['gauche', 'droit', 'central'][i]) || String(i + 1)) +
          ' · ' +
          readings[h.source][0]
      )
      menu.onclick = () => chooseScreen(i)
      if (!detail.modules && h.source !== 25 && h.source !== 32) tile.append(menu)
    }
    positionTile(tile, count() + i)
    if (editing)
      tile.onclick = (e) => {
        if (!e.detail) selectItem(count() + Number(tile.dataset.screen))
      }
    $('hud').append(tile)
  }
  dress()
}
// Skins importés : images posées sur les cartes, sans toucher à leur contenu.
function dress() {
  dressBoard($('board'), config, config.pages[page])
}
function disarm() {
  $('pads')
    .querySelectorAll('.openGuard')
    .forEach((button) => button.dispatchEvent(new Event('closeguard')))
}
window.addEventListener('blur', disarm)
document.addEventListener('visibilitychange', disarm)
function paint() {
  const bezel = config.details[page].bezel || 'standard'
  const wallpaper = !config.design && config.wallpaper
  // Le tableau garde les commandes du poste pilote. Seul son habillage change.
  $('board').dataset.bezel = bezel === 'tableau' ? 'pilot' : bezel
  $('board').toggleAttribute('data-tableau', bezel === 'tableau')
  $('board').toggleAttribute('data-modules', !!config.details[page].modules)
  $('board').classList.toggle('illustrated', !!wallpaper)
  $('board').style.backgroundImage = wallpaper
    ? 'linear-gradient(#05090c55,#05090c55),url("' + wallpaper + '")'
    : ''
  $('board').classList.toggle('aligned', config.snap !== false)
  const cols = config.details[page].grid
  $('board').classList.toggle('slotted', !!cols)
  if (cols) $('board').style.setProperty('--cells', 100 / cols + '% ' + 100 / grids[cols] + '%')
  paintHud()
  $('pads').replaceChildren()
  config.pages[page].forEach((item, i) => {
    const button = document.createElement('button')
    button.className = 'pad ' + item.color
    applySkin(button, item)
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
    button.innerHTML = icon(item.symbol) + '<span class="keyname" translate="no"></span><kbd></kbd><em></em>'
    button.toggleAttribute('data-long', item.label?.length > 8)
    button.dataset.mechanism = item.mechanism || 'key'
    button.classList.toggle('pilotControl', pilotSwitch(item) || item.mechanism === 'dial')
    if (['lever', 'dial', 'guard'].includes(item.mechanism)) {
      const part = document.createElement('i')
      part.className = 'mechanical'
      part.setAttribute('aria-hidden', 'true')
      if (item.mechanism === 'guard') {
        if (pilotFrame(config.details[page])) {
          part.innerHTML = '<b>OK</b><i>Lever</i>'
        } else part.textContent = 'SOULEVER'
      }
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
      const plus = binding(item)
      const assigned = plus || minus
      const configured = item.gameAction || (item.mechanism === 'dial' && item.minus?.gameAction)
      const quick =
        controls()?.actions.length && !configured && !['lamp', 'dial', 'selector'].includes(item.mechanism)
      button.disabled = !editing && !assigned && !quick
      if (quick && !editing) button.classList.add('canAssign')
      badge.textContent = assigned
        ? item.mechanism === 'dial'
          ? (minus && plus ? '− / +' : minus ? '−' : '+') + ' API'
          : 'Jeu · API'
        : configured
          ? 'Bloqué'
          : 'À définir'
      button.title =
        assigned?.value || (configured ? 'Commande indisponible ou verrouillée' : 'À affecter en édition')
    } else {
      badge.textContent = testState
        ? 'Test'
        : studio
          ? item.gameAction
            ? 'API'
            : 'À définir'
          : managed
            ? 'Démo'
            : 'Simulation'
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
    const confirmGuard = item.mechanism === 'guard' ? safetyCover(button, $('feedback')) : null
    button.onclick = (event) => {
      if (editing) return event.detail ? undefined : selectItem(i)
      if (!event.isTrusted || event.detail !== 1) return
      if (item.mechanism === 'lamp') return
      if (button.classList.contains('canAssign')) return openCommands(i)
      soundEffect(item.mechanism, item)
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
      if (confirmGuard && ((live && !alertData()) || !confirmGuard())) return
      if (item.mechanism === 'dial') {
        const box = button.getBoundingClientRect()
        const direction = event.clientX < box.left + box.width / 2 ? -1 : 1
        const target = direction < 0 ? item.minus || {} : item
        if (live && !binding(target)) {
          $('feedback').textContent = 'Sens non affecté'
          return
        }
        if (live) {
          button.style.setProperty('--turn', direction * 32 + 'deg')
          setTimeout(() => button.style.setProperty('--turn', '0deg'), 260)
          press(target, button)
        } else {
          const level = Math.min(10, Math.max(0, Number(button.dataset.level ?? 5) + direction))
          button.style.setProperty('--turn', (level - 5) * 24 + 'deg')
          button.dataset.level = level
          button.querySelector('kbd').textContent = level + ' / 10'
        }
        return
      }
      if (live) {
        press(item, button)
        return
      }
      if (pilotFrame(config.details[page]) && pilotSwitch(item)) {
        const key = pilotSignal(item)
        const source = Object.hasOwn(demoPower, key) ? demoPower : pilotDemo()
        if (Object.hasOwn(source, key)) {
          source[key] = !source[key]
          refreshInstruments()
          $('feedback').textContent = item.label + (source[key] ? ' · ON' : ' · OFF') + ' · Simulation'
          return
        }
      }
      if (states.has(item)) states.delete(item)
      else states.add(item)
      button.classList.toggle('on', !live && states.has(item))
      button.setAttribute('aria-pressed', states.has(item))
      if (pilotFrame(config.details[page])) pilotLights()
      $('feedback').textContent =
        (item.label || 'Bouton') + ' · ' + (states.has(item) ? 'Activé' : 'Désactivé') + ' en simulation'
    }
    positionTile(button, i)
    $('pads').append(button)
  })
  updateStatus()
  dress()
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
  field.value = item[prop] ?? (prop === 'silhouette' ? 0 : '')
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
const revisionKey = () => slot + ':' + profile().localId
function historyError() {
  $('historyStatus').textContent = 'Historique indisponible · vérifie le stockage'
}
function refreshHistory() {
  const key = revisionKey()
  $('historyList').dataset.key = key
  $('historyList').replaceChildren()
  showHistory(key, (entry) => {
    if (!editing || revisionKey() !== key) return
    tools.clear()
    config = entry.layout
    page = entry.page
    selected = 0
    render()
    trackEdit()
    $('heading').textContent = 'Aperçu restauré · enregistre pour appliquer'
  }).catch(historyError)
}
function keepDraft() {
  const key = revisionKey()
  saveDraft(key, config, page)
    .then(() => {
      if (editing && revisionKey() === key)
        $('historyStatus').textContent = 'Brouillon enregistré · historique'
    })
    .catch(historyError)
}
function snapshotEdit() {
  return { layout: JSON.stringify(config), page, selected }
}
function trackEdit() {
  if (!editing) return
  const next = snapshotEdit()
  if (studio && (!lastEdit || lastEdit.layout !== next.layout || lastEdit.page !== next.page)) queuePreview()
  if (lastEdit && (lastEdit.layout !== next.layout || lastEdit.page !== next.page)) keepDraft()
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
  selected = Math.max(0, Math.min(next.selected, config.details[page].boxes.length - 1))
  lastEdit = null
  render()
  trackEdit()
  keepDraft()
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
  if (!editing || count() >= maxCards) return
  const index = count()
  const d = config.details[page]
  const boxes = structuredClone(d.boxes)
  if (
    !changeButtons(config, page, index, {
      label: mechanisms[kind],
      mechanism: kind,
      symbol: kind === 'lamp' ? 'lights' : 'bolt',
      color: 'blue',
      signal: kind === 'lamp' ? 'lights' : '',
      action: 0
    })
  )
    return gridFull()
  if (point && !d.grid) {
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
function insertScreen(item, point) {
  if (!editing) return
  const detail = config.details[page]
  if (!addScreen(detail, item)) {
    if (detail.grid) return gridFull()
    $('heading').textContent = 'Libère de la place ou déverrouille une position'
    return
  }
  selected = detail.boxes.length - 1
  if (point && !detail.grid) {
    const r = $('board').getBoundingClientRect(),
      b = detail.boxes[selected]
    b.x = Math.min(100 - b.w, Math.max(0, (100 * (point.x - r.left)) / r.width - b.w / 2))
    b.y = Math.min(100 - b.h, Math.max(0, (100 * (point.y - r.top)) / r.height - b.h / 2))
  }
  render()
  trackEdit()
}
$('addScreen').onclick = () =>
  insertScreen({ source: Number($('screenKind').value), style: 'Arc', color: 'blue' })
readings.forEach(([name], i) => $('screenKind').add(new Option(name, i)))
$('screenKind').value = '15'
function putInstrument(source, point) {
  if (!editing) return
  const detail = config.details[page]
  let index = selected >= count() ? selected - count() : detail.screens ? -1 : 2
  if (point) {
    const target = [...$('hud').children].reverse().find((tile) => {
      const r = tile.getBoundingClientRect()
      return (
        !tile.hidden && point.x >= r.left && point.x <= r.right && point.y >= r.top && point.y <= r.bottom
      )
    })
    if (!target) return insertScreen({ source, style: 'Arc', color: 'blue' }, point)
    index = Number(target.dataset.screen)
  }
  if (!screenList(detail)[index]) return insertScreen({ source, style: 'Arc', color: 'blue' })
  selected = count() + index
  screenList(detail)[index].source = source
  detail.hidden = detail.hidden?.filter((n) => n !== selected)
  render()
  trackEdit()
}
function libraryButton(container, kind, name, insert) {
  const part = document.createElement('button')
  part.textContent = name
  part.dataset.part = kind
  part.onclick = (e) => {
    if (!e.detail) insert(kind)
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
        insert(kind, { x: ev.clientX, y: ev.clientY })
      else if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 8) insert(kind)
    }
  }
  $(container).append(part)
}
for (const [kind, name] of Object.entries(mechanisms)) libraryButton('parts', kind, name, insertPart)
readings.forEach(([name], i) => libraryButton('instruments', i, name, putInstrument))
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
  if (!editing || !item || count() >= maxCards) return
  const copy = structuredClone(item)
  delete copy.localId
  if (!changeButtons(config, page, count(), copy)) return gridFull()
  selected = count() - 1
  render()
  trackEdit()
}
function copyInstrument(item, origin = -1) {
  const detail = config.details[page]
  const choices = $('targetChoices')
  choices.replaceChildren()
  screenList(detail).forEach((target, i) => {
    const button = document.createElement('button')
    button.textContent =
      ((!detail.screens && ['Gauche', 'Droite', 'Centre'][i]) || 'MFD ' + (i + 1)) +
      ' · ' +
      readings[target.source][0]
    button.disabled = i === origin
    button.onclick = () => {
      $('instrumentTarget').close()
      if (!editing || detail !== config.details[page]) return
      if (detail.screens) detail.screens[i] = structuredClone(item)
      else if (i === 2) detail.center = structuredClone(item)
      else if (i >= 3) detail.extra[i - 3] = structuredClone(item)
      else detail.hud[i] = structuredClone(item)
      selected = count() + i
      detail.hidden = detail.hidden?.filter((n) => n !== selected)
      render()
      trackEdit()
    }
    choices.append(button)
  })
  const add = document.createElement('button')
  add.textContent = 'Ajouter sans remplacer'
  add.onclick = () => {
    $('instrumentTarget').close()
    insertScreen(item)
  }
  choices.append(add)
  $('instrumentTarget').showModal()
}
$('cancelTarget').onclick = () => $('instrumentTarget').close()
$('previewPage').onclick = () => preview($('board'), $('resolution'))
$('closeResolution').onclick = () => $('resolution').close()
$('positionLock').onclick = () => {
  const box = config.details[page].boxes[selected]
  if (box.locked) delete box.locked
  else box.locked = true
  render()
}
function selectedCopy() {
  const hud = selected >= count()
  const item = hud ? screenList(config.details[page])[selected - count()] : config.pages[page][selected]
  return { live, hud, item: structuredClone(item) }
}
$('copyPad').onclick = () => {
  clipboardPad = selectedCopy()
  if (studio) {
    const safe = portable(config, symbols, colors)
    const item = clipboardPad.hud
      ? screenList(safe.details[page])[selected - count()]
      : safe.pages[page][selected]
    window.parent.postMessage(
      { type: 'studio-copy', value: { live: false, hud: clipboardPad.hud, item } },
      '*'
    )
  }
  inspector()
  $('heading').textContent =
    (clipboardPad.hud ? 'MFD' : 'Bouton') + ' copié · colle-le sur la page de ton choix'
}
$('pastePad').onclick = () => {
  if (clipboardPad?.live !== live) return
  if (clipboardPad.hud) copyInstrument(clipboardPad.item)
  else duplicate(clipboardPad.item)
}
$('duplicatePad').onclick = () => {
  const { hud, item } = selectedCopy()
  if (hud) copyInstrument(item, selected - count())
  else duplicate(item)
}
document.addEventListener('keydown', (e) => {
  if (
    !editing ||
    e.repeat ||
    !(e.ctrlKey || e.metaKey) ||
    e.altKey ||
    document.querySelector('dialog[open]') ||
    e.target.matches('input,textarea,select,[contenteditable]')
  )
    return
  const key = { c: 'copyPad', v: 'pastePad', d: 'duplicatePad' }[e.key.toLowerCase()]
  if (key) {
    e.preventDefault()
    $(key).click()
  }
})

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
    name.translate = false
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
  if (!live && !studio) return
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
  const index = positionIndex
  actionSelect(item.positions?.[index] || {}, 'Action proposée par le jeu', (step) => {
    item.positions ??= {}
    item.positions[index] = step
  })
}

for (let n = 1; n <= 8; n++) $('cluster').add(new Option('Groupe ' + n, n))
$('cluster').onchange = () => {
  const item = elements()[selected]
  if (!editing || !item) return
  if (Number($('cluster').value)) item.cluster = Number($('cluster').value)
  else delete item.cluster
  highlightCluster()
}
$('bezel').onchange = () => {
  const detail = config.details[page]
  detail.bezel = $('bezel').value
  // Hors du tableau, la page garde ses places et redevient une page libre.
  if (detail.modules && detail.bezel !== 'tableau') {
    delete detail.modules
    return render()
  }
  paint()
  highlightCluster()
}
for (const [cols, rows] of Object.entries(grids))
  $('gridSize').add(new Option(cols + ' × ' + rows + ' · ' + cols * rows + ' cases', cols))
$('applyGrid').onclick = () => {
  const detail = config.details[page]
  if (!setGrid(detail, count(), Number($('gridSize').value), $('compactGrid').checked)) {
    $('gridHint').textContent = detail.boxes.some((b) => b.locked)
      ? 'Déverrouille les positions avant de réorganiser.'
      : 'Choisis une grille plus grande pour cette page.'
    return
  }
  render()
}
for (const format of ['wide', 'portrait'])
  $(format).onclick = () => {
    const detail = config.details[page]
    setGrid(detail, count(), 0)
    detail.boxes =
      detail.screens || detail.extra?.length
        ? gridLayout(count(), detail.boxes.length, format)
        : arrange(count(), format)
    render()
  }
function inspector() {
  const isHud = selected >= count()
  const detail = config.details[page]
  $('cluster').value = elements()[selected]?.cluster || 0
  $('bezel').value = detail.bezel || 'standard'
  highlightCluster()
  tools.inspect(isHud)
  $('iconTools').hidden = isHud || !['key', 'lamp'].includes(config.pages[page][selected]?.mechanism || 'key')
  const items = isHud ? screenList(detail) : config.pages[page]
  const index = isHud ? selected - count() : selected
  const item = items[index]
  const empty = !item
  for (const id of ['element', 'positionLock', 'visibility', 'copyPad', 'cluster']) $(id).disabled = empty
  if (empty) $('type').textContent = 'Page vide'
  else showSize()
  $('visibility').textContent = detail.hidden?.includes(selected)
    ? 'Afficher cet élément'
    : 'Masquer cet élément'
  $('pageName').value = detail.name
  $('copyPage').disabled = config.pages.length >= 24
  const locked = !!detail.boxes[selected]?.locked
  $('positionLock').textContent = locked ? 'Déverrouiller la position' : 'Verrouiller la position'
  $('positionLock').setAttribute('aria-pressed', locked)
  for (const id of ['reset', 'wide', 'portrait']) {
    $(id).disabled = detail.boxes.some((b) => b.locked)
    $(id).title = $(id).disabled ? 'Déverrouille toutes les positions pour réorganiser la page' : ''
  }
  $('deletePad').disabled = empty || locked
  // Une page à modules se range avec sa propre barre.
  $('geometry').hidden = $('snap').hidden = $('visibility').hidden = $('positionLock').hidden = !!detail.modules
  for (const id of ['applyGrid', 'gridSize', 'compactGrid', 'wide', 'portrait', 'cluster'])
    $(id).disabled ||= !!detail.modules
  $('applyGrid').disabled = $('gridSize').disabled = $('compactGrid').disabled = !!detail.modules
  $('gridSize').value = String(detail.grid || 0)
  $('compactGrid').checked = detail.compact === true
  $('snap').textContent = detail.grid ? 'Aimantation' : 'Grille 2 %'
  $('gridHint').textContent =
    count() + '/' + maxCards + ' boutons · ' + screenList(detail).length + '/' + maxCards + ' panneaux'
  $('addScreen').disabled = screenList(detail).length >= maxCards
  $('addPad').disabled = count() >= maxCards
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
  $('duplicatePad').textContent = isHud ? 'Dupliquer le MFD…' : 'Dupliquer le bouton'
  $('duplicatePad').disabled = empty || (!isHud && count() >= maxCards)
  $('pastePad').textContent = clipboardPad?.hud ? 'Coller le MFD…' : 'Coller'
  $('pastePad').disabled = clipboardPad?.live !== live || (!clipboardPad?.hud && count() >= maxCards)
  if (empty) {
    $('fields').textContent = 'Ajoute un bouton ou un panneau avec un clic droit sur la page vide.'
    return
  }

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
    if (detail.bezel === 'pilot' && !ornament(item.source)) {
      const keys = shortcuts(item, index)
      const choices = Object.fromEntries(
        readings.flatMap(([label], id) => (isInstrument(id) ? [[id, label]] : []))
      )
      const group = document.createElement('details')
      group.className = 'quickSlots'
      group.innerHTML = '<summary>Raccourcis du MFD</summary>'
      $('fields').append(group)
      const fields = keys.map((id, k) => {
        selectField('Touche ' + (k + 1), choices, String(id), (next) => {
          assignShortcut(item, index, k, +next)
          shortcuts(item, index).forEach((value, i) => (fields[i].value = String(value)))
          trackEdit()
        })
        const label = $('fields').lastElementChild
        group.append(label)
        return label.querySelector('select')
      })
    }
    const tint = document.createElement('label')
    tint.textContent = 'Teinte de l’instrument'
    const picker = document.createElement('input')
    picker.type = 'color'
    picker.value = item.tint || $('accent').value
    picker.oninput = () => {
      item.tint = picker.value
      paintHud()
    }
    tint.append(picker)
    const reset = document.createElement('button')
    reset.textContent = 'Reprendre la teinte du thème'
    reset.onclick = () => {
      delete item.tint
      render()
    }
    $('fields').append(tint, reset)
    selectField('Police', fonts, item.font || 'theme', (value) => {
      item.font = value
      paintHud()
    })
    if (ornament(item.source) && item.source !== 17) {
      input('Texte', item, 'caption')
      $('fields').lastChild.querySelector('input').maxLength = 40
    }

    input(
      'Donnée affichée',
      item,
      'source',
      readings.map((r) => r[0])
    )
    if (item.source === 20 || item.source === 21) {
      $('fields').append(
        item.source === 20
          ? 'Charge, carburants et autonomie estimée après 30 s de mesures. Les seuils se règlent dans Studio → Écran → Régler.'
          : 'Relecture de la dernière minute en mémoire. En pilotage, fais glisser le curseur pour remonter le temps.'
      )
      return
    }
    if (item.source === 19) {
      input('Silhouette 3D', item, 'silhouette', silhouettes)
      row('Inclinaison', [[false, 'Estimée'], [true, 'Fixe']], !!item.fixed, (v) => (item.fixed = v))
      $('fields').append(
        'Le cap et les vitesses donnent une inclinaison illustrative. Glisse pour passer en vue libre. Reviens en 3D pour reprendre le suivi. Le ? indique une face probable.'
      )
      if (!live)
        row(
          'Simulation · boucliers',
          [
            [1, 'Bulle'],
            [2, '2 faces'],
            [4, '4 faces']
          ],
          faceCount(),
          chooseDemoFaces
        )
      return
    }
    if (item.source >= 7) return
    if (item.source === 6) return configureShields(item)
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
    if ((live || studio) && !['selector', 'lamp'].includes(item.mechanism))
      actionSelect(item, item.mechanism === 'dial' ? 'Rotation +' : 'Action du jeu')
    if (!live && !studio && item.mechanism !== 'lamp') {
      const note = document.createElement('small')
      const actions = targets(item)
        .map(([, target]) => target?.gameAction)
        .filter(Boolean)
      note.textContent = actions.length
        ? 'Jeu local · ' + actions.join(', ') + ' · aucun envoi en simulation'
        : 'Pour affecter une action, ouvre Boutons et voix → Boutons du cockpit dans Lira Deck.'
      $('fields').append(note)
    }
    input('Nom du bouton', item, 'label')
    selectField('Mécanisme', mechanisms, item.mechanism || 'key', (v) => {
      item.mechanism = v
      render()
    })
    if (item.mechanism === 'guard')
      $('fields').append('Deux appuis distincts en local. Le capot se referme après 4 s.')
    if (item.mechanism === 'dial' || item.mechanism === 'guard')
      $('fields').append('Sur le réseau, ce mécanisme est en lecture seule.')
    if (item.mechanism === 'dial' && (live || studio)) {
      actionSelect(item.minus || {}, 'Rotation −', (minus) => {
        item.minus = minus
      })
    }
    selectField('Voyant en jeu', { '': 'Aucun', ...indicatorNames }, signalOf(item), (v) => {
      item.signal = v
      paint()
    })
    const palette = document.createElement('div')
    palette.className = 'palette'
    for (const [prop, title, initial] of [
      ['idleColor', 'Au repos', '#59e5ff'],
      ['activeColor', 'Actif', '#78ffd1'],
      ['blockedColor', 'Indisponible', '#a8b5c5']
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
      delete item.blockedColor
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
  if (studio) return false
  profile().last = page
  return persist()
}
function tabs() {
  $('pages').replaceChildren()
  config.details.forEach(({ name }, i) => {
    const tab = document.createElement('button')
    const symbol =
      pilotFrame(config.details[i]) &&
      {
        Vol: 'pilot',
        Approche: 'gear',
        Systèmes: 'system',
        Console: 'system',
        Minage: 'scan',
        Transport: 'cargo',
        Combat: 'shield',
        Exploration: 'nav',
        Course: 'clock',
        Récupération: 'wrench'
      }[name]
    tab.innerHTML = icon(typeof symbol === 'string' ? symbol : pages[i]?.[0] || 'pilot')
    tab.translate = false
    tab.append(name || 'Page ' + (i + 1))
    tab.setAttribute('aria-pressed', page === i)
    tab.onclick = () => {
      if (draft && !studio) return
      const fade =
        page !== i &&
        !editing &&
        $('effects').checked &&
        strength() &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      closeFocus()
      tools.clear()
      page = i
      selected = 0
      if (!editing) rememberPage()
      render()
      if (fade) $('board').animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 160 })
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
  delete detail.localId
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
function rememberView() {
  if (studio || draft || !window.liraDeck?.view || !config) return
  identifyControls(library)
  window.liraDeck.view({
    live,
    shared: true,
    editing: editing || $('fleet').open,
    accent: customAccent,
    brightness: Number($('brightness').value),
    intensity: Number($('intensity').value),
    role: $('role').value,
    profile: profile().localId,
    page: config.details[page].localId ?? profile().layout.details[0].localId,
    immersed: document.body.classList.contains('immersed')
  })
}
function restoreDeck(view) {
  if (draft || editing || $('fleet').open) return
  library = bookFor()
  const index = sceneProfileIndex(library, view)
  const layout = library.entries[index]?.layout
  const dest = layout?.details.findIndex((detail) => detail.localId === view.page)
  if (!layout || dest < 0) {
    $('feedback').textContent = 'Profil ou page supprimé · disposition ignorée'
    return
  }
  library.active = index
  profile().last = dest
  source(managed ? live : view.live)
  ignoreFirstModel = live
  if (view.brightness != null) dim(view.brightness)
  if (view.accent != null) changeAccent(view.accent)
  if (view.intensity != null) {
    $('intensity').value = view.intensity
    $('intensity').oninput()
  }
  $('role').value = view.role
  $('role').onchange()
  overlayState(view.overlay)
  immersion(view.immersed)
  persist()
}
// Noms choisis par le joueur, à ne pas confondre avec les textes de l’interface.
function ownNames() {
  const names = library.entries.flatMap(({ name, layout }) => [
    name,
    ...layout.details.flatMap((d) => [d.name, ...screenList(d).map((h) => h.caption)]),
    ...layout.pages.flat().map((b) => b.label)
  ])
  for (const b of config.pages[page]) names.push(b.label)
  names.push(config.details[page].name)
  return names.filter(Boolean)
}
function render() {
  window.liraEnglish?.keep(ownNames())
  if ($('screens').open && $('screens').boundPage !== config.details[page]) $('screens').close()
  if ($('panelMenu').open) $('panelMenu').close()
  const { modules } = config.details[page]
  if (modules) {
    adoptScreens(config.details[page])
    showModules(config.details[page], count(), wantedView())
  } else arranging = false
  document.body.classList.toggle('editing', editing)
  document.querySelector('aside').hidden = !editing
  $('edit').setAttribute('aria-pressed', editing)
  $('pilot').setAttribute('aria-pressed', !editing)
  $('heading').textContent = editing
    ? live && !controls()
      ? 'Disposition et voyants · active les actions en pilotage'
      : 'Glisse pour déplacer · clic droit ou appui long pour les options'
    : (testState ? 'TEST · AUCUN ENVOI / ' : managed && !live ? 'DÉMONSTRATION · ' : '') +
      'Cockpit ' +
      slot +
      ' / ' +
      (config.details[page].name || 'Page ' + (page + 1))
  $('feedback').textContent = storageWarning || info()
  commandStatus()
  $('source').disabled = editing
  $('profiles').disabled = $('immersive').disabled = editing
  fleet()
  $('newBoard').hidden =
    studio ||
    editing ||
    !!draft ||
    !!window.liraProjection ||
    library.readOnly ||
    library.entries.some(({ layout }) => layout.details.some((d) => d.bezel === 'tableau'))
  const flightDeck = (managed || still) && pilotFrame(config.details[page])
  document.body.classList.toggle('pilotDeck', flightDeck)
  if (flightDeck) {
    $('profiles').textContent = 'Studio'
    $('commandStatus').before($('pages'))
  } else if ($('pages').parentElement !== $('board').parentElement) $('board').after($('pages'))
  tabs()
  paint()
  drawViews()
  showFocus()
  if (editing) {
    inspector()
    if (!lastEdit) trackEdit()
  } else wake()
  rememberView()
}
function finish(save) {
  if (!editing) return
  if (studio) return completeStudio(save)
  if (save && localStorage.getItem(bookKey) !== editBase) {
    $('heading').textContent = 'Profil modifié sur un autre écran · annule pour le recharger'
    return
  }
  tools.clear()
  $('zoomLevel').value = '1'
  $('zoomLevel').onchange()
  $('bench').close()
  if (!save) {
    saveDraft(revisionKey(), null).catch(historyError)
    if (localStorage.getItem(bookKey) !== editBase) {
      library = bookFor()
      config = profile().layout
    } else config = backup
    selected = 0
    page = lastProfilePage(profile())
  }
  editing = false
  window.liraDeck?.edit(false)
  render()
  if (save) {
    profile().layout = config
    const previousPage = backup.details[profile().last] ? profile().last : 0
    if (rememberPage()) {
      checkpoint(revisionKey(), backup, previousPage).catch(historyError)
      $('feedback').textContent = 'Disposition enregistrée'
    }
    rememberView()
  }
  window.scrollTo(0, 0)
}
$('edit').innerHTML = icon('edit') + 'Édition'
$('edit').title = 'Clic droit ou appui long sur un panneau pour ouvrir ses options'
$('pilot').innerHTML = icon('pilot') + 'Pilotage'
$('full').innerHTML = icon('full')
document.addEventListener('keydown', (event) => {
  if (
    event.key === 'Escape' &&
    !document.querySelector('dialog[open]') &&
    document.body.classList.contains('immersed')
  ) {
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
    else if (!(await window.liraDeck?.exitFull())) await document.documentElement.requestFullscreen()
  } catch {
    $('feedback').textContent = 'Plein écran indisponible'
  }
}
$('edit').onclick = () => beginEditing()
let editBase
function beginEditing(index = selected) {
  if (managed || testState) return
  if (draft && !studio) return
  closeFocus()
  if (!editing) {
    if (document.body.classList.contains('immersed')) immersion(false)
    selected = index
    editBase = localStorage.getItem(bookKey)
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
    window.liraDeck?.edit(true)
    render()
    refreshHistory()
  } else if (index !== selected) {
    if (tools.contains(index)) {
      selected = index
      render()
    } else selectItem(index)
  }
}
$('cancel').onclick = () => finish(false)
$('pilot').onclick = $('save').onclick = () => finish(true)
$('reset').onclick = () => {
  const detail = config.details[page]
  if (detail.modules) {
    applyModules(resetView(detail.modules, detail.modules.view))
    return render()
  }
  setGrid(detail, count(), 0)
  detail.boxes =
    detail.screens || detail.extra?.length ? gridLayout(count(), detail.boxes.length) : pack(count())
  render()
}
function panelActions(index) {
  if (managed)
    return {
      title: 'Cockpit ' + slot,
      kind: 'Pilotage',
      actions: [
        {
          label: 'Modifier dans le Studio',
          icon: icon('edit'),
          run: () => window.liraDeck.openStudio({ page, index: index ?? 0 })
        }
      ]
    }
  if (testState) return
  const detail = config.details[page]
  const item = index == null ? null : elements()[index]
  if (index != null && !item) return
  const screen = index != null && index >= count()
  const locked = !!detail.boxes[index]?.locked
  const hidden = detail.hidden?.includes(index)
  const actions = []
  function add(label, symbol, work, disabled = false, danger = false) {
    actions.push({
      label,
      icon: icon(symbol),
      disabled,
      danger,
      run: () => {
        if (detail !== config.details[page]) return
        beginEditing(index ?? selected)
        trackEdit()
        work()
      }
    })
  }
  if (item) {
    add('Modifier', 'edit', () => {
      const field = $('fields').querySelector(screen ? 'input[type="range"]' : 'input:not([type="range"])')
      $('fields').scrollIntoView({ block: 'nearest' })
      field?.focus()
      if (field?.type === 'text') field.select()
    })
    if (screen) add('Changer de panneau…', 'system', () => chooseScreen(index - count()))
    add(
      'Dupliquer',
      'duplicate',
      () => (screen ? insertScreen(item) : duplicate(item)),
      screen ? screenList(detail).length >= maxCards : count() >= maxCards
    )
    add('Copier', 'copy', () => $('copyPad').click())
    if (editing && tools.contains(index) && tools.indices().length > 1)
      add('Grouper la sélection', 'plus', tools.group)
    if (item.cluster)
      add('Dissocier du groupe', 'unlock', () => {
        delete elements()[index].cluster
        render()
      })
  } else {
    add('Ajouter un panneau…', 'system', () => chooseScreen(-1, true), screenList(detail).length >= maxCards)
    add('Ajouter un bouton', 'plus', () => $('addPad').click(), count() >= maxCards)
    if (detail.hidden?.length)
      add('Afficher les éléments masqués', 'eye', () => {
        config.details[page].hidden = []
        render()
      })
  }
  if (clipboardPad?.live === live)
    add(
      clipboardPad.hud ? 'Coller le panneau…' : 'Coller le bouton',
      'paste',
      () => $('pastePad').click(),
      !clipboardPad.hud && count() >= maxCards
    )
  if (item && !detail.modules) {
    add(locked ? 'Déverrouiller la position' : 'Verrouiller la position', locked ? 'unlock' : 'lock', () =>
      $('positionLock').click()
    )
    add(hidden ? 'Afficher' : 'Masquer', 'eye', () => $('visibility').click())
  }
  if (item) add('Supprimer', 'trash', deleteSelected, locked, true)
  return {
    title: !item ? detail.name : screen ? item.caption || readings[item.source][0] : item.label || 'Sans nom',
    kind: !item
      ? 'Page'
      : screen
        ? ornament(item.source)
          ? 'Décor'
          : 'Panneau MFD'
        : mechanisms[item.mechanism || 'key'],
    actions
  }
}
if (!window.liraProjection && !new URLSearchParams(location.search).has('overlay')) {
  const openMenu = bindPanelMenu($('board'), $('panelMenu'), panelActions)
  $('panelOptions').onclick = () => {
    const r = $('panelOptions').getBoundingClientRect()
    openMenu(elements()[selected] ? selected : null, r.left, r.bottom)
  }
}

// The editor lives in an unprivileged frame of the host. A preview is volatile:
// only the portable layout crosses windows; no binding, file or API credential.
let initialBook, previewTimer, lastPreview, expire, identifyTimer, engineeringTimer
function state(notice = '', preview = null) {
  window.parent.postMessage({ type: 'studio-state', notice, draft: preview, shown: library.active }, '*')
}
function queuePreview() {
  if (!studio || previewTimer) return
  previewTimer = setTimeout(() => {
    previewTimer = null
    if (!editing) return
    if (
      page === lastProfilePage(profile()) &&
      library.active === initialActive &&
      JSON.stringify(config) === JSON.stringify(backup)
    ) {
      if (lastPreview) {
        endPreview()
        state()
      }
      return
    }
    try {
      lastPreview = {
        type: 'preview',
        slot,
        active: library.active,
        page,
        layout: portable(config, symbols, colors)
      }
      bus.postMessage(lastPreview)
      state('', lastPreview)
    } catch {
      state('Aperçu impossible. Vérifie la disposition.', lastPreview)
    }
  }, 70)
}
// Tableau demandé depuis « Mes tableaux », qui n’est pas forcément celui affiché.
let requestedBoard = 0
// Vue à ouvrir avec ce tableau, par exemple « Véhicule terrestre » : { page, view, before }.
let requestedView = null
let initialActive
function openStudio() {
  library = bookFor()
  initialBook = localStorage.getItem(bookKey)
  const wanted = library.entries.findIndex((entry) => entry.localId === requestedBoard)
  initialActive = wanted < 0 ? library.active : wanted
  editProfile(initialActive)
}
function editProfile(index) {
  if (!library.entries[index]) return
  library.active = index
  page = lastProfilePage(profile())
  config = profile().layout
  const { modules } = config.details[requestedView?.page] ?? {}
  if (modules?.views[requestedView.view]) {
    page = profile().last = requestedView.page
    requestedView.before = modules.view
  } else requestedView = null
  // Materialize the legacy center before taking the snapshot: rendering it lazily
  // must not mark an untouched editor dirty.
  config.details.forEach((detail, i) => {
    screenList(detail)
    if (!detail.modules) return
    adoptScreens(detail)
    showModules(detail, config.pages[i].length, requestedView?.page === i ? requestedView.view : undefined)
  })
  tools.clear()
  editing = false
  beginEditing(0)
  queuePreview()
}
function endPreview(type = 'cancel') {
  clearTimeout(previewTimer)
  previewTimer = lastPreview = null
  bus.postMessage({ type, slot })
}
function completeStudio(save) {
  const previousPage = lastProfilePage(profile())
  $('bench').close()
  // La page ou la vue a changé pendant la modification : ne pas y revenir.
  if (requestedView && (page !== requestedView.page || config.details[page].modules?.view !== requestedView.view))
    requestedView = null
  if (save) {
    if (library.readOnly || localStorage.getItem(bookKey) !== initialBook)
      return state('Le profil a changé ailleurs. Annule pour recharger la dernière version.', lastPreview)
    // Le tableau garde sa vue habituelle : celle-ci n’a été ouverte que pour la modifier.
    if (requestedView) {
      adoptScreens(config.details[page])
      showModules(config.details[page], count(), requestedView.before)
    }
    profile().layout = config
    profile().last = page
    if (!persist()) return state('Impossible d’enregistrer. Vérifie le stockage.', lastPreview)
  }
  if (save) requestedBoard = 0
  if (save) checkpoint(revisionKey(), backup, previousPage).catch(historyError)
  else saveDraft(revisionKey(), null).catch(historyError)
  endPreview(save ? 'saved' : 'cancel')
  openStudio()
  state(save ? 'Disposition enregistrée sur le poste ' + slot : 'Disposition précédente rétablie')
}
function stopPreview(saved = false) {
  clearTimeout(expire)
  if (!draft && !saved) return
  draft = null
  $('studioNotice').hidden = true
  $('workspace').inert = false
  document.querySelector('header').inert = false
  drawingDirty = true
  if (window.liraProjection) return
  library = bookFor()
  config = profile().layout
  page = lastProfilePage(profile())
  selected = 0
  if (window.liraDeck) window.liraDeck.edit(false)
  render()
}
function showFocus() {
  if (engineeringMode) {
    const tile = document.createElement('div')
    tile.className = 'instrument focusTile blue'
    extraPanel(tile, { source: 20 })
    $('hud').append(tile)
  } else if (focusIndex !== null) {
    const tile = $('hud').querySelector('[data-screen="' + focusIndex + '"]')
    if (!tile || tile.hidden) focusIndex = null
    else tile.classList.add('focusTile')
  }
  const enabled = engineeringMode || focusIndex !== null
  document.body.classList.toggle('focused', enabled)
  $('closeFocus').hidden = !enabled || !!window.liraProjection
}
function closeFocus() {
  clearTimeout(engineeringTimer)
  if (!engineeringMode && focusIndex === null) return
  if (engineeringMode) $('hud').querySelector('.focusTile')?.remove()
  else $('hud').querySelector('.focusTile')?.classList.remove('focusTile')
  focusIndex = null
  engineeringMode = false
  drawingDirty = true
  showFocus()
}
function resetFocus() {
  closeFocus()
  if (!window.liraProjection) render()
}
$('closeFocus').onclick = resetFocus
// Vues qui suivent le vol. Seul l’affichage change, jamais une commande.
const watchFlight = flightWatch()
let touching = false
function wantedView() {
  const { modules } = config.details[page]
  if (editing || draft || arranging) return modules.view
  if (modules.lock) return modules.lock
  if (live) return watchFlight(alertData())
  return missileTest || demoHit ? 'combat' : demoApproach() ? 'approche' : 'vol'
}
let settling
function applyModules(modules) {
  const detail = config.details[page]
  const before = detail.boxes.slice(0, count())
  detail.modules = modules
  showModules(detail, count())
  // Une commande qui vient de changer de place n’est pas touchée par erreur.
  if (JSON.stringify(before) !== JSON.stringify(detail.boxes.slice(0, count()))) {
    $('pads').classList.add('settling')
    clearTimeout(settling)
    settling = setTimeout(() => $('pads').classList.remove('settling'), 500)
  }
  ;[...$('pads').children].forEach((pad, i) => positionTile(pad, i))
  paintHud(true)
  updateStatus()
  drawViews()
}
function followFlight() {
  const { modules } = config.details[page]
  if (!modules || editing || arranging || draft || touching || focusIndex !== null || engineeringMode) return
  const view = wantedView()
  if (view !== modules.view) applyModules({ ...modules, view })
}
document.addEventListener('pointerdown', () => (touching = true), true)
for (const type of ['pointerup', 'pointercancel', 'blur'])
  window.addEventListener(type, () => (touching = false), true)

const moduleTools = moduleEditor({
  board: $('board'),
  bar: $('modBar'),
  readings,
  host: {
    saves: !studio,
    active: () => !!config.details[page].modules && (editing || arranging),
    modules() {
      // Reprend une couleur ou un écran changé entre-temps.
      adoptScreens(config.details[page])
      return config.details[page].modules
    },
    apply(modules, save) {
      applyModules(modules)
      if (!save) return
      if (studio) {
        selected = Math.min(selected, elements().length - 1)
        inspector()
        trackEdit()
      } else persist()
    },
    change(source) {
      const index = screenList(config.details[page]).findIndex((h) => h.source === source)
      if (index >= 0) chooseScreen(index)
    },
    // Dans le Studio, un simple appui choisit la touche ou l’écran à régler.
    pick(id, event) {
      if (!editing) return
      const pad = document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((el) => el.closest('#pads .pad'))
        ?.closest('.pad')
      const screen = screenList(config.details[page]).findIndex((h) => String(h.source) === id)
      if (pad) selectItem([...$('pads').children].indexOf(pad))
      else if (id !== commandModule && screen >= 0) selectItem(count() + screen)
    },
    done: stopArranging
  }
})
function startArranging() {
  if (studio || editing || draft || arranging || library.readOnly || !config.details[page].modules) return
  closeFocus()
  wheel.close()
  disarm()
  arranging = true
  arrangeBase = localStorage.getItem(bookKey)
  window.liraDeck?.edit(true)
  render()
  moduleTools.say('Glisse un module pour le déplacer, tire son coin pour l’agrandir.')
}
function stopArranging() {
  if (!arranging) return
  arranging = false
  window.liraDeck?.edit(false)
  if (localStorage.getItem(bookKey) !== arrangeBase) {
    library = bookFor()
    config = profile().layout
    page = lastProfilePage(profile())
    return render()
  }
  bus.postMessage({ type: 'saved', slot })
  render()
  $('feedback').textContent = 'Disposition enregistrée'
}
const viewMenu = $('viewMenu')
function drawViews() {
  const { modules } = config.details[page]
  const shown = !!modules && !editing && !arranging && !draft && !window.liraProjection
  $('viewChip').hidden = !shown
  document.body.classList.toggle('arranging', arranging)
  $('pads').inert = arranging
  moduleTools.draw()
  if (!shown) {
    if (viewMenu.matches(':popover-open')) viewMenu.hidePopover()
    return
  }
  $('viewChip').firstChild.textContent = modules.lock ? 'Vue bloquée' : 'Auto'
  $('viewChip').lastChild.textContent = flightViews[modules.view]
  $('viewChip').title = 'Choisir la vue ou déplacer les modules'
}
function chooseView(lock) {
  const { modules } = config.details[page]
  modules.lock = lock
  viewMenu.hidePopover()
  persist()
  applyModules({ ...modules, view: wantedView() })
}
$('viewChip').onclick = () => {
  if (viewMenu.matches(':popover-open')) return viewMenu.hidePopover()
  const { lock } = config.details[page].modules
  viewMenu.replaceChildren()
  const entry = (text, run, checked) => {
    const item = document.createElement('button')
    item.setAttribute('role', checked == null ? 'menuitem' : 'menuitemradio')
    if (checked != null) item.setAttribute('aria-checked', String(checked))
    item.textContent = text
    item.onclick = run
    viewMenu.append(item)
  }
  const title = (text) => {
    const label = document.createElement('small')
    label.textContent = text
    viewMenu.append(label)
  }
  entry('Suivre le vol', () => chooseView(null), !lock)
  title('Bloquer une vue')
  for (const [name, text] of Object.entries(flightViews)) entry(text, () => chooseView(name), lock === name)
  if (!library.readOnly) {
    title('Disposition')
    entry('Modifier la disposition', () => {
      viewMenu.hidePopover()
      startArranging()
    })
  }
  viewMenu.showPopover()
  const at = $('viewChip').getBoundingClientRect()
  viewMenu.style.top = at.bottom + 6 + 'px'
  viewMenu.style.left = Math.max(8, Math.min(at.left, innerWidth - viewMenu.offsetWidth - 8)) + 'px'
  viewMenu.querySelector('button').focus()
}
viewMenu.ontoggle = (event) => $('viewChip').setAttribute('aria-expanded', String(event.newState === 'open'))
let tapStart, lastTap
$('board').addEventListener(
  'pointerdown',
  (e) => {
    if (
      editing ||
      draft ||
      window.liraProjection ||
      !e.isPrimary ||
      e.button !== 0 ||
      e.target.closest('button,input,select,[data-zone]')
    )
      return
    const tile = e.target.closest('.instrument:not(.ornament)')
    if (tile) tapStart = { tile, x: e.clientX, y: e.clientY, id: e.pointerId, time: performance.now() }
  },
  true
)
$('board').addEventListener(
  'pointerup',
  (e) => {
    const tap = tapStart
    tapStart = null
    if (
      !tap ||
      editing ||
      draft ||
      tap.id !== e.pointerId ||
      performance.now() - tap.time > 350 ||
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12
    )
      return
    if (
      lastTap?.tile === tap.tile &&
      tap.time - lastTap.time < 420 &&
      Math.hypot(lastTap.x - tap.x, lastTap.y - tap.y) < 32
    ) {
      lastTap = null
      if (focusIndex !== null || engineeringMode) return resetFocus()
      focusIndex = Number(tap.tile.dataset.screen)
      showFocus()
    } else lastTap = tap
  },
  true
)
document.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape' && (focusIndex !== null || engineeringMode)) {
      e.stopImmediatePropagation()
      e.preventDefault()
      resetFocus()
    }
  },
  true
)
function displayMessage({ data: m }) {
  if (!m || m.slot !== slot) return
  if (studio) {
    if (m.type === 'hello' && lastPreview) bus.postMessage(lastPreview)
    return
  }
  if (m.type === 'identify') {
    $('identifyDeck').textContent = 'COCKPIT 0' + slot
    $('identifyDeck').hidden = false
    clearTimeout(identifyTimer)
    identifyTimer = setTimeout(() => ($('identifyDeck').hidden = true), 2400)
    return
  }
  if (managed && ['preview', 'saved'].includes(m.type)) {
    $('commands').close()
    $('screens').close()
    $('panelMenu').close()
  }
  if (editing || arranging || document.querySelector('dialog[open]')) return
  if (m.type === 'saved' || m.type === 'cancel') {
    if (m.type === 'cancel' && !draft) return
    closeFocus()
    stopPreview(m.type === 'saved')
  } else if (m.type === 'engineering' && !draft) {
    closeFocus()
    engineeringMode = true
    drawingDirty = true
    if (!window.liraProjection) render()
    engineeringTimer = setTimeout(resetFocus, 30000)
  } else if (m.type === 'preview' && Number.isInteger(m.page) && m.layout?.pages?.[m.page]) {
    closeFocus()
    const layout = portable(m.layout, symbols, colors)
    if (!draft) window.liraDeck?.edit(true)
    draft = { layout, page: m.page }
    $('studioNotice').hidden = false
    $('studioNotice').textContent = 'STUDIO · APERÇU 0' + slot + ' · LECTURE SEULE'
    $('workspace').inert = true
    document.querySelector('header').inert = true
    drawingDirty = true
    if (!window.liraProjection) {
      config = layout
      page = m.page
      render()
    }
  } else if (m.type === 'heartbeat' && !draft) {
    bus.postMessage({ slot, type: 'hello' })
  }
  if (draft && ['heartbeat', 'preview'].includes(m.type)) {
    clearTimeout(expire)
    expire = setTimeout(() => stopPreview(), 4500)
  }
}
if (!still && !new URLSearchParams(location.search).has('overlay')) {
  bus.onmessage = displayMessage
  if (!studio) {
    bus.postMessage({ type: 'hello', slot })
    window.addEventListener('storage', (e) => {
      if (e.key === accentKey) {
        customAccent = /^#[a-f0-9]{6}$/i.test(e.newValue) ? e.newValue : ''
        applyTheme()
        paintHud()
        rememberView()
      }
      if (e.key === roleKey + '-visual') {
        try {
          thresholds = visualLimits(JSON.parse(e.newValue))
        } catch {}
      }
      if ((managed || window.liraProjection) && e.key?.startsWith(roleKey)) {
        const pref = e.key.slice(roleKey.length)
        if (['effects', 'mechanics', 'followPower', 'rimLight', 'motion', 'sounds'].includes(pref)) {
          $(pref).checked = e.newValue === 'true'
          if (managed && pref === 'sounds') $('sounds').onchange()
        }
        if (pref === 'intensity') $('intensity').value = e.newValue
        if (!pref) $('role').value = e.newValue
        rememberView()
      }
      if (e.key === lightKey) dim(e.newValue)
      if (e.key === lightKey + '-hz')
        cadence = rates.includes(+e.newValue) ? +e.newValue : window.liraProjection ? 16 : 10
    })
  }
}
if (studio) {
  document.body.classList.add('studio')
  $('sounds').checked = localStorage.getItem(roleKey + 'sounds') === 'true'
  window.addEventListener('message', ({ source, data }) => {
    if (source !== window.parent || data?.type !== 'studio') return
    if (data.command === 'context') {
      const changed = JSON.stringify(studioContext.actions) !== JSON.stringify(data.actions)
      studioContext = data
      applyTheme()
      if ($('fleet').open) {
        const input = $('profileName').value
        fleet()
        $('profileName').value = input
      } else if (changed && editing && !$('fields').contains(document.activeElement)) inspector()
      return
    }
    if (data.command === 'picture') return receivePicture(data)
    if (data.command === 'shared' && $('fleet').open) {
      if (!data.value) $('fleetNotice').textContent = 'Aucune copie pour ce rôle dans le Studio.'
      else
        previewImport(
          data.value.name.slice(0, 24) + ' · PC',
          portable(data.value.layout, symbols, colors),
          'Équipage'
        )
      return
    }
    if (data.command === 'back') {
      if ($('fleet').open) $('fleet').close()
      else if (testState) {
        for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
        closeFocus()
        ;({ config, page, selected } = testState)
        testState = null
        editing = true
        render()
        window.parent.postMessage({ type: 'studio-mode', mode: 'edit' }, '*')
        if (!lastPreview && localStorage.getItem(bookKey) !== initialBook) openStudio()
        else queuePreview()
      }
      return
    }
    if (testState) return
    if ($('fleet').open) {
      if (data.command === 'library') libraryTab(data.tab)
      return
    }
    if (data.command === 'compose') return compose()
    if (data.command === 'library') {
      if (document.querySelector('dialog[open]'))
        return state('Ferme le panneau ouvert avant de gérer les profils.', lastPreview)
      if (
        lastPreview ||
        library.active !== initialActive ||
        page !== lastProfilePage(profile()) ||
        JSON.stringify(config) !== JSON.stringify(backup)
      ) {
        state('Enregistre ou annule la disposition avant de gérer les profils.', lastPreview)
        return
      }
      // L'éditeur matérialise les cadrans centraux des anciens profils.
      // Repartir des données enregistrées pour laisser ces profils intacts.
      editing = false
      library = bookFor()
      initialBook = localStorage.getItem(bookKey)
      config = profile().layout
      page = lastProfilePage(profile())
      document.body.classList.add('libraryOpen')
      openLibrary()
      libraryTab(data.tab)
      window.parent.postMessage({ type: 'studio-mode', mode: 'profiles' }, '*')
      return
    }
    if (data.command === 'test') {
      if (document.querySelector('dialog[open]')) return
      testState = { config, page, selected }
      config = structuredClone(config)
      editing = false
      render()
      window.parent.postMessage({ type: 'studio-mode', mode: 'test' }, '*')
      return
    }
    if (data.command === 'select' && config.details[data.page]?.boxes?.[data.index]) {
      page = data.page
      selected = data.index
      render()
      trackEdit()
      $('fields').scrollIntoView({ block: 'nearest' })
    }
    if (data.command === 'size') {
      const dropdown = $('resolution').querySelector('select')
      dropdown.querySelector('[data-custom]')?.remove()
      if (/^\d{2,5}x\d{2,5}$/.test(data.viewport)) {
        const option = new Option('Écran · ' + data.viewport.replace('x', ' × '), data.viewport)
        option.dataset.custom = '1'
        dropdown.prepend(option)
        dropdown.selectedIndex = 0
      }
      preview($('board'), $('resolution'))
    }
    if (data.command === 'pasteReady' && data.value?.item) {
      clipboardPad = data.value
      inspector()
    }
    if (data.command === 'save') completeStudio(true)
    if (data.command === 'cancel') completeStudio(false)
    if (data.command === 'discard') endPreview()
    if (data.command === 'board') {
      requestedBoard = data.id
      requestedView = data.view && Number.isInteger(data.page) ? { page: data.page, view: data.view } : null
      openStudio()
      state()
    }
    if (data.command === 'profile' && Number.isInteger(data.index)) {
      requestedView = null
      editProfile(data.index)
    }
    if (data.command === 'identify') bus.postMessage({ type: 'identify', slot })
  })
  window.addEventListener('pagehide', () => endPreview())
  setInterval(() => {
    if (lastPreview) bus.postMessage({ type: 'heartbeat', slot })
  }, 1000)
  window.addEventListener('storage', (event) => {
    if (event.key === bookKey && editing && !lastPreview && !previewTimer) openStudio()
  })
  openStudio()
} else if (still) {
  document.body.classList.add('projection', 'immersed')
  // Fenêtre cachée de boardShots.js : chaque disposition reçue remplace la précédente.
  if (query.has('image')) {
    document.body.classList.add('picture')
    let first = true
    window.liraDraw = async (layout, index, accent) => {
      config = layout
      page = index
      customAccent = accent
      draft = { layout, page }
      const skins = await prepareSkins(config)
      render()
      // Polices, images et vaisseau en place avant la capture.
      const sources = [config.wallpaper, ...skins, ...[...document.images].map((img) => img.src)].filter(Boolean)
      await Promise.all(
        sources.map((src) => Object.assign(new Image(), { src }).decode().catch(() => {}))
      )
      await document.fonts.ready
      await new Promise((done) => setTimeout(done, first ? 700 : 250))
      first = false
    }
  } else {
    const found = library.entries.findIndex((entry) => String(entry.localId) === query.get('id'))
    const entry = library.entries[found < 0 ? Number(query.get('index')) : found]
    config = entry && portable(entry.layout, symbols, colors)
    if (entry?.layout.wallpaper) config.wallpaper = entry.layout.wallpaper
  }
  page = config?.pages[Number(query.get('page'))] ? Number(query.get('page')) : 0
  if (config) {
    draft = { layout: config, page }
    render()
  }
  // Places des cartes affichées, pour choisir celle qui reçoit un skin dans l’atelier.
  const showCards = () => {
    const say = (text) => (document.documentElement.lang === 'en' ? translateText(text) : text)
    const cards = [...$('pads').children, ...$('hud').children].flatMap((tile) => {
      const { x, y, width: w, height: h } = tile.getBoundingClientRect()
      if (tile.hidden || !w || !h || tile.classList.contains('ornament') || tile.querySelector('.pilotHolo')) return []
      const i = Number(tile.dataset.panel)
      const pad = i < count()
      return {
        key: pad ? 'pad:' + page + ':' + i : 'card:' + tile.dataset.source,
        name: pad ? config.pages[page][i].label : say(readings[tile.dataset.source][0]),
        box: [x / innerWidth, y / innerHeight, w / innerWidth, h / innerHeight]
      }
    })
    const views = config.details[page].modules
      ? Object.entries(flightViews).map(([id, name]) => [id, say(name)])
      : []
    window.parent.postMessage({ type: 'cards', cards, views }, '*')
  }
  // L’atelier de design montre chaque retouche dans cet aperçu, sans rien enregistrer.
  window.addEventListener('message', ({ source, data }) => {
    if (!config || source !== window.parent || source === window || data?.type !== 'design') return
    config.design = checkedDesign(data.design)
    config.wallpaper = data.wallpaper
    if (data.trial) trySkin(data.trial)
    if (data.cards) setCardSkins(config, data.cards)
    const { modules } = config.details[page]
    if (modules && Object.hasOwn(flightViews, data.view)) showModules(config.details[page], count(), data.view)
    missileTest = data.alarm === true
    render()
    showCards()
  })
} else if (window.liraProjection) {
  document.body.classList.add('projection', 'immersed')
  $('sounds').checked = false
  live = true
  let dirty = true,
    targets = [],
    panels = []
  window.addEventListener('storage', (event) => {
    if (event.key === bookKey || event.key === null) dirty = true
  })
  window.liraProjection.onFrame((requested, data) => {
    const previous = telemetry
    telemetry = data
    historyWindow.push(data, performance.now())
    journal.push(data)
    samples = sampleFuel(data, performance.now())
    if (
      dirty ||
      drawingDirty ||
      page !== (draft ? draft.page : requested <= config.pages.length ? requested - 1 : 0) ||
      previous?.model !== data.model ||
      previous?.simulation !== data.simulation ||
      previous?.faceCount !== data.faceCount ||
      previous?.manufacturer !== data.manufacturer
    ) {
      const active = library.active
      library = bookFor()
      if (!dirty && library.entries[active]) library.active = active
      if (!data.rigActive && previous?.model !== data.model && library.auto !== false && !data.simulation) {
        const index = matchProfile(library.entries, data.model, data.name)
        if (index >= 0) library.active = index
      }
      config = draft?.layout || portable(profile().layout, symbols, colors)
      page = draft ? draft.page : requested <= config.pages.length ? requested - 1 : 0
      render()
      // Keep bindings on the host. Exclude covered controls and multi-step mechanisms.
      const pads = [...$('pads').children]
      const tiles = [...pads, ...$('hud').children].filter((el) => !el.hidden)
      targets = []
      panels =
        draft || engineeringMode
          ? []
          : [...$('hud').children].flatMap((tile) => {
              if (tile.hidden || tile.classList.contains('ornament')) return []
              const r = tile.getBoundingClientRect()
              return r.width && r.height
                ? [
                    [r.x / innerWidth, r.y / innerHeight, r.width / innerWidth, r.height / innerHeight].map(
                      (n) => Math.round(n * 10000)
                    )
                  ]
                : []
            })
      if (!draft && !engineeringMode)
        profile().layout.pages[page].forEach((item, i) => {
          const el = pads[i]
          if (
            data.simulation ||
            !item.gameAction ||
            el.hidden ||
            !['key', 'lever'].includes(item.mechanism || 'key')
          )
            return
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
      dirty = drawingDirty = false
    } else refreshInstruments()
    $('feedback').textContent = data.simulation ? 'Simulation · Lecture seule' : 'Écran réseau'
    return {
      count: profile().layout.pages.length,
      targets,
      panels,
      cadence,
      preview: !!draft || engineeringMode
    }
  })
} else if (window.liraDeck && new URLSearchParams(location.search).has('overlay')) {
  document.documentElement.classList.add('glassMode')
  $('glass').hidden = false
  overlayRead()
  setInterval(overlayRead, 400)
} else {
  // Un changement de liaison depuis Lira ne déclenche jamais une commande.
  window.addEventListener('storage', (event) => {
    if (event.key !== bookKey || !event.newValue) return
    if (draft || editing || $('commands').open || $('fleet').open) return
    library = bookFor()
    storageWarning = library.readOnly ? readOnlyWarning : ''
    config = profile().layout
    if (!config.pages[page]) page = lastProfilePage(profile())
    selected = 0
    render()
    $('feedback').textContent = storageWarning || 'Affectations mises à jour'
  })
  setInterval(() => {
    if (live || editing || document.hidden || engineeringMode) return
    if (demoApproach()) return refreshInstruments()
    for (const tile of $('hud').querySelectorAll('.instrument')) {
      if (tile.hidden || (focusIndex !== null && focusIndex !== +tile.dataset.screen)) continue
      const h = screenList(config.details[page])[Number(tile.dataset.screen)]
      if (h?.source === 12 || h?.source === 14 || h?.source === 9 || h?.source === 44 || h?.source === 47 || h?.source === 48) readout(tile, h)
    }
  }, 1000)
  window.liraDeck?.onRestore(restoreDeck)
  if (managed) {
    $('source').hidden = true
    document.querySelector('header .switch').hidden = true
    $('profiles').title = 'Modifier ce poste dans le Studio'
    $('sounds').checked = localStorage.getItem(roleKey + 'sounds') === 'true'
    if ($('sounds').checked) $('sounds').onchange()
    poll(epoch)
  }
  render()
}
