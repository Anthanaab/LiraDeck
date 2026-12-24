import { readFileSync, writeFileSync, renameSync } from 'node:fs'

// Dernière place de chaque fenêtre du Deck (0 pour les jauges, 1 à 8 pour les cockpits),
// et cockpits à ouvrir ensemble. Aucune donnée du jeu, touche ou autorisation dans le fichier.
const slots = [0, 1, 2, 3, 4, 5, 6, 7, 8]
const cockpit = (slot) => Number.isInteger(slot) && slot >= 1 && slot <= 8
const numbers = (value, keys) => keys.every((key) => Number.isSafeInteger(value?.[key]))
const box = ['x', 'y', 'width', 'height']

function cleanPlace(value) {
  if (!numbers(value, box) || value.width < 1 || value.height < 1) return null
  const { x, y, width, height, monitor } = value
  if (!numbers(monitor, ['id', ...box, 'areaWidth', 'areaHeight']) || typeof monitor.label !== 'string') return null
  return {
    x,
    y,
    width,
    height,
    full: value.full === true,
    max: value.max === true,
    monitor: Object.fromEntries(
      ['id', 'label', ...box, 'areaWidth', 'areaHeight'].map((key) => [key, monitor[key]])
    )
  }
}
const cleanLook = (value) => ({ immersed: value?.immersed === true, overlay: value?.overlay === true })
const cleanGroup = (value) => (Array.isArray(value) ? slots.filter((slot) => slot && value.includes(slot)) : [])

function describe({ id, label, bounds, workArea }) {
  const { x, y, width, height } = bounds
  return { id, label: label || '', x, y, width, height, areaWidth: workArea.width, areaHeight: workArea.height }
}

// Windows peut donner un autre numéro au même moniteur après un rebranchement : on le
// reconnaît alors à son nom et sa taille, puis à sa position. `taken` évite de prendre
// un moniteur identique déjà connu pour un autre cockpit.
export function findMonitor(monitor, displays, taken = []) {
  const same = displays.find((d) => d.id === monitor.id)
  if (same) return same
  const free = displays.filter(
    ({ id, bounds }) =>
      !taken.includes(id) && bounds.width === monitor.width && bounds.height === monitor.height
  )
  const named = free.filter((d) => monitor.label && d.label === monitor.label)
  if (named.length === 1) return named[0]
  return (
    (named.length ? named : free).find(({ bounds }) => bounds.x === monitor.x && bounds.y === monitor.y) ?? null
  )
}

// Même place exacte si le moniteur n’a pas changé de taille, sinon la fenêtre y reste entière.
export function fit(place, area) {
  const { monitor } = place
  if (monitor.areaWidth === area.width && monitor.areaHeight === area.height)
    return { x: area.x + place.x, y: area.y + place.y, width: place.width, height: place.height }
  const width = Math.min(area.width, place.width),
    height = Math.min(area.height, place.height)
  return {
    x: area.x + Math.max(0, Math.min(place.x, area.width - width)),
    y: area.y + Math.max(0, Math.min(place.y, area.height - height)),
    width,
    height
  }
}
const sameBox = (a, b) => box.every((key) => a[key] === b[key])

export function createPlaces(path, { screen, wait = 500, calm = 1500 }) {
  let places = {},
    looks = {},
    group = [],
    launch = false
  try {
    const saved = JSON.parse(readFileSync(path, 'utf8'))
    for (const slot of slots) {
      const place = cleanPlace(saved?.places?.[slot])
      if (place) places[slot] = place
      if (slot && saved?.looks?.[slot]) looks[slot] = cleanLook(saved.looks[slot])
    }
    group = cleanGroup(saved?.group)
    launch = saved?.launch === true
  } catch {
    /* Premier lancement ou fichier illisible : les cockpits s’ouvrent à leur place habituelle. */
  }
  const watched = new Map()
  let settling = null

  function persist() {
    try {
      writeFileSync(path + '.new', JSON.stringify({ places, looks, group, launch }), { mode: 0o600 })
      renameSync(path + '.new', path)
      return true
    } catch (error) {
      console.error('[cockpit] place des fenêtres non enregistrée :', error)
      return false
    }
  }
  function monitorOf(slot) {
    const taken = Object.entries(places)
      .filter(([other]) => Number(other) !== slot)
      .map(([, place]) => place.monitor.id)
    return places[slot] ? findMonitor(places[slot].monitor, screen.getAllDisplays(), taken) : null
  }
  function save(slot) {
    const entry = watched.get(slot)
    if (!entry) return
    clearTimeout(entry.timer)
    entry.timer = null
    const { panel, htmlFull } = entry
    if (panel.isDestroyed() || panel.isMinimized() || !panel.isVisible()) return
    // Moniteur éteint ou débranché : Windows déplace la fenêtre, sa vraie place reste mémorisée.
    if (places[slot] && !entry.chosen && !monitorOf(slot)) return
    entry.chosen = false
    const display = screen.getDisplayMatching(panel.getBounds())
    const normal = panel.getNormalBounds()
    const next = {
      x: normal.x - display.workArea.x,
      y: normal.y - display.workArea.y,
      width: normal.width,
      height: normal.height,
      full: panel.isFullScreen() || !!htmlFull(),
      max: panel.isMaximized(),
      monitor: describe(display)
    }
    if (JSON.stringify(next) === JSON.stringify(places[slot])) return
    places = { ...places, [slot]: next }
    persist()
  }
  function apply(slot) {
    const entry = watched.get(slot)
    const display = monitorOf(slot)
    if (!entry || !display || entry.panel.isDestroyed()) return
    const { panel } = entry
    const place = places[slot]
    const target = fit(place, display.workArea)
    const full = panel.isFullScreen() || !!entry.htmlFull()
    if (
      screen.getDisplayMatching(panel.getBounds()).id === display.id &&
      full === place.full &&
      panel.isMaximized() === place.max &&
      (full || place.max || sameBox(panel.getBounds(), target))
    )
      return
    if (panel.isFullScreen()) panel.setFullScreen(false)
    if (panel.isMaximized()) panel.unmaximize()
    panel.setBounds(target)
    // Entre deux moniteurs d’échelles différentes, la première taille peut être convertie.
    if (!sameBox(panel.getBounds(), target)) panel.setBounds(target)
    if (place.full) panel.setFullScreen(true)
    else if (place.max) panel.maximize()
  }
  // Un moniteur arrive, part ou change : on attend le calme, puis chacun reprend sa place.
  function settle() {
    for (const entry of watched.values()) {
      clearTimeout(entry.timer)
      entry.timer = null
    }
    clearTimeout(settling)
    settling = setTimeout(() => {
      settling = null
      for (const [slot, { panel }] of watched) if (!panel.isDestroyed() && !panel.isMinimized()) apply(slot)
    }, calm)
  }
  const signals = ['display-added', 'display-removed', 'display-metrics-changed']
  for (const signal of signals) screen.on(signal, settle)

  return {
    // Place à donner à une fenêtre qui s’ouvre, ou null si son moniteur est absent.
    bounds(slot) {
      const display = monitorOf(slot)
      return display && fit(places[slot], display.workArea)
    },
    look: (slot) => looks[slot] ?? cleanLook(),
    watch(slot, panel, { htmlFull = () => false, chosen = false } = {}) {
      const entry = { panel, htmlFull, chosen, timer: null }
      watched.set(slot, entry)
      const later = () => {
        if (settling) return
        clearTimeout(entry.timer)
        entry.timer = setTimeout(() => save(slot), wait)
      }
      for (const name of [
        'move',
        'resize',
        'maximize',
        'unmaximize',
        'enter-full-screen',
        'leave-full-screen',
        'enter-html-full-screen',
        'leave-html-full-screen'
      ])
        panel.on(name, later)
      for (const name of ['will-move', 'will-resize'])
        panel.on(name, () => {
          entry.chosen = true
        })
      panel.on('close', () => {
        if (!settling) save(slot)
      })
      panel.once('closed', () => {
        clearTimeout(entry.timer)
        if (watched.get(slot) === entry) watched.delete(slot)
      })
      later()
    },
    apply,
    // Moniteur choisi par le joueur dans Lira Deck ou par un rappel de configuration.
    choose(slot) {
      const entry = watched.get(slot)
      if (entry) entry.chosen = true
    },
    note(slot, change) {
      if (!cockpit(slot)) return
      const before = looks[slot] ?? cleanLook()
      const next = cleanLook({ ...before, ...change })
      if (JSON.stringify(before) === JSON.stringify(next)) return
      looks = { ...looks, [slot]: next }
      persist()
    },
    group(change) {
      if (change) {
        const before = { group, launch }
        if (Array.isArray(change.slots)) group = cleanGroup(change.slots)
        if (typeof change.launch === 'boolean') launch = change.launch
        if (!persist()) ({ group, launch } = before)
      }
      return { slots: [...group], launch }
    },
    flush() {
      if (!settling) for (const slot of watched.keys()) save(slot)
    },
    dispose() {
      clearTimeout(settling)
      for (const signal of signals) screen.off(signal, settle)
      for (const { timer } of watched.values()) clearTimeout(timer)
      watched.clear()
    }
  }
}
