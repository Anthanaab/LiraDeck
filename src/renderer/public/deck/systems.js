import { shortcuts } from './hardware.js'
import { pilotReadings } from './pilot.js'
import { tableauReadings } from './tableau.js'
import { checkedModules, showModules } from './modules.js'
import { appearance } from './studio.js'
import { checkedDesign } from './design.js'
import { themeChoice } from './themes.js'
import { validBox, grids, maxCards } from './layout.js'
export const powerNames = {
  reactors: 'Réacteurs',
  engines: 'Moteurs',
  weapons: 'Armes',
  coolers: 'Refroidissement',
  support: 'Survie',
  gravity: 'Gravité',
  sensors: 'Capteurs',
  generators: 'Gén. boucliers',
  emitters: 'Émetteurs'
}
export const indicatorNames = {
  gear: 'Train',
  lights: 'Phares',
  doors: 'Portes',
  vtol: 'VTOL',
  ...powerNames
}
export const defaultSignals = {
  Train: 'gear',
  Phares: 'lights',
  VTOL: 'vtol',
  Portes: 'doors',
  Moteurs: 'engines',
  Boucliers: 'generators',
  Armement: 'weapons',
  Énergie: 'reactors',
  Puissance: 'reactors',
  Éclairage: 'lights'
}
export function warnings(data, thresholds = {}) {
  const messages = []
  if (data?.stalling) messages.push('Risque de décrochage')
  if (data?.systems?.boost?.critical) messages.push('Boost critique')
  const low = (v, limit) => Number.isFinite(v) && v >= 0 && v <= 1 && Math.round(v * 100) <= limit
  if (low(data?.shield, thresholds.shield ?? 25) || data?.faces?.some((v) => low(v, thresholds.shield ?? 25)))
    messages.push('Boucliers')
  if (low(data?.hydrogen, thresholds.hydrogen ?? 15)) messages.push('Hydrogène')
  if (low(data?.quantum, thresholds.quantum ?? 15)) messages.push('Quantique')
  if (low(data?.health, thresholds.health ?? 75)) messages.push('Dégâts')
  return messages
}
// Le fichier partagé ne contient ni commandes ni données de connexion.
const knownSources = 22 + pilotReadings.length + tableauReadings.length
export function portable(layout, symbols, colors) {
  const check = (ok) => {
    if (!ok) throw Error('Disposition invalide')
  }
  const text = (s, n) => {
    check(typeof s === 'string' && s.length <= n)
    return s
  }
  const color = (c) => {
    check(colors.includes(c))
    return c
  }
  check(
    Array.isArray(layout.pages) &&
      layout.pages.length >= 1 &&
      layout.pages.length <= 24 &&
      Array.isArray(layout.details) &&
      layout.details.length === layout.pages.length
  )
  const pages = layout.pages.map((row) => {
    check(Array.isArray(row) && row.length <= maxCards)
    return row.map((b) => {
      check(Object.hasOwn(symbols, b.symbol) && typeof b.symbol === 'string')
      return {
        label: text(b.label, 32),
        ...(Number.isInteger(b.cluster) && b.cluster > 0 && b.cluster <= 8 ? { cluster: b.cluster } : {}),
        steps: [3, 5, 7].includes(b.steps) ? b.steps : 3,
        mechanism:
          typeof b.mechanism === 'string' && Object.hasOwn(mechanisms, b.mechanism) ? b.mechanism : 'key',
        symbol: b.symbol,
        color: color(b.color),
        ...appearance(b),
        signal:
          typeof b.signal === 'string' && Object.hasOwn(indicatorNames, b.signal)
            ? b.signal
            : b.signal === undefined && Object.hasOwn(defaultSignals, b.label)
              ? defaultSignals[b.label]
              : '',
        action: 0
      }
    })
  })
  const details = layout.details.map((d, i) => {
    const extra = d.extra ?? []
    const free = d.screens !== undefined
    if (free)
      check(Array.isArray(d.screens) && d.screens.length <= maxCards && !d.hud && !d.center && !d.extra)
    else {
      check(Array.isArray(extra) && extra.length <= maxCards - 3)
      check(Array.isArray(d.hud) && d.hud.length === 2)
    }
    check(
      Array.isArray(d.boxes) &&
        d.boxes.length === pages[i].length + (free ? d.screens.length : 3 + extra.length) &&
        d.boxes.every(validBox)
    )
    const cleanHud = (h) => {
      check(
        Number.isInteger(h.source) &&
          h.source >= 0 &&
          h.source < knownSources
      )
      return {
        source: h.source,
        ...([1, 2, 3].includes(h.silhouette) ? { silhouette: h.silhouette } : {}),
        ...(h.fixed === true ? { fixed: true } : {}),
        ...(h.mfdKeys ? { mfdKeys: shortcuts(h, 0) } : {}),
        ...(Number.isInteger(h.cluster) && h.cluster >= 1 && h.cluster <= 8 ? { cluster: h.cluster } : {}),
        ...(h.night === true ? { night: true } : {}),
        ...(typeof h.tint === 'string' && /^#[a-f0-9]{6}$/i.test(h.tint) ? { tint: h.tint } : {}),
        ...(['mono', 'sans', 'narrow'].includes(h.font) ? { font: h.font } : {}),
        ...(typeof h.caption === 'string' ? { caption: text(h.caption, 40) } : {}),
        color: color(h.color),
        ...(h.linkedBubble === true ? { linkedBubble: true } : {}),
        ...(Number.isInteger(h.brightness) && h.brightness >= 20 && h.brightness <= 100
          ? { brightness: h.brightness }
          : {}),
        style: h.style === 'Bar' ? 'Bar' : 'Arc'
      }
    }
    const instruments = free
      ? { screens: d.screens.map(cleanHud) }
      : {
          hud: d.hud.map(cleanHud),
          center: d.center ? cleanHud(d.center) : { source: 6, color: 'blue', style: 'Arc' },
          ...(extra.length ? { extra: extra.map(cleanHud) } : {})
        }
    const hidden = d.hidden || []
    check(Array.isArray(hidden) && hidden.every((n) => Number.isInteger(n) && n >= 0 && n < d.boxes.length))
    if (d.modules) {
      // Les cases et les écrans se déduisent de la disposition de la vue.
      check(d.bezel === 'tableau')
      const detail = {
        name: text(d.name, 24),
        bezel: d.bezel,
        modules: checkedModules(d.modules, knownSources, cleanHud)
      }
      showModules(detail, pages[i].length)
      return detail
    }
    return {
      name: text(d.name, 24),
      ...(Number.isInteger(d.grid) && grids[d.grid] ? { grid: d.grid, compact: d.compact === true } : {}),
      ...(['corners', 'double', 'physical', 'pilot', 'tableau'].includes(d.bezel) ? { bezel: d.bezel } : {}),
      ...instruments,
      hidden,
      boxes: d.boxes.map(({ x, y, w, h, locked, z }) => ({
        x,
        y,
        w,
        h,
        ...(Number.isInteger(z) && z > 0 && z <= 192 ? { z } : {}),
        ...(locked === true ? { locked } : {})
      }))
    }
  })
  const design = checkedDesign(layout.design)
  return {
    pages,
    details,
    theme: themeChoice(layout.theme),
    ...(design ? { design } : {}),
    snap: layout.snap !== false
  }
}

export const mechanisms = {
  key: 'Poussoir',
  lever: 'Levier',
  dial: 'Molette − / +',
  guard: 'Capot de sécurité',
  lamp: 'Voyant indépendant',
  selector: 'Sélecteur à crans'
}
export const channels = { weapons: 'Armes', engines: 'Moteurs', generators: 'Boucliers' }
export const energyActions = Object.fromEntries(
  Object.entries(channels).flatMap(([k, v]) => [
    [k + 'Minus', v + ' −'],
    [k + 'Plus', v + ' +']
  ])
)
export function adjustEnergy(levels, channel, step) {
  if (!Object.hasOwn(channels, channel) || ![-1, 1].includes(step)) return levels
  if (step === 1 && Object.values(levels).reduce((a, b) => a + b, 0) >= 12) return levels
  return { ...levels, [channel]: Math.max(0, levels[channel] + step) }
}
export function newWarnings(previous, current) {
  return current.filter((w) => !previous.includes(w))
}

// Les métiers ne préconfigurent aucune commande du jeu.
export const careers = {
  Combat: [
    2,
    5,
    'Cible|target',
    'Leurres|scan',
    'Boucliers|shield',
    'Armement|bolt',
    'Moteurs|power',
    'Éjection|vtol'
  ],
  Minage: [
    0,
    4,
    'Scanner|scan',
    'Laser|bolt',
    'Puissance|power',
    'Extraction|target',
    'Phares|lights',
    'Arrêt laser|shield'
  ],
  Transport: [
    0,
    1,
    'Train|gear',
    'Phares|lights',
    'VTOL|vtol',
    'Soute|door',
    'Moteurs|power',
    'Verrouillage|shield'
  ],
  Récupération: [
    4,
    0,
    'Scanner|scan',
    'Faisceau|bolt',
    'Intensité|power',
    'Tracteur|target',
    'Soute|door',
    'Fracture|shield'
  ],
  Exploration: [
    1,
    2,
    'Carte|nav',
    'Scanner|scan',
    'Portée|target',
    'Balise|lights',
    'Moteurs|power',
    'Saut|bolt'
  ],
  Course: [
    11,
    12,
    'Train|gear',
    'Phares|lights',
    'VTOL|vtol',
    'Chrono|clock',
    'Moteurs|power',
    'Énergie|bolt'
  ]
}
export function careerLayout(name, base) {
  const [left, right, ...entries] = careers[name]
  const layout = structuredClone(base)
  if (name === 'Combat') {
    layout.pages[1] = layout.pages[0]
    layout.details[1] = structuredClone(layout.details[0])
  }
  layout.pages[0] = entries.map((value, i) => {
    const [label, symbol] = value.split('|')
    return {
      label,
      symbol,
      color: ['blue', 'orange', 'blue', 'purple', 'green', 'red'][i],
      mechanism: ['key', 'lever', 'dial', 'key', 'lever', 'guard'][i],
      action: 0
    }
  })
  const first = layout.details[0]
  first.name = name
  first.hud[0].source = left
  first.hud[1].source = right
  return layout
}

// Mesures limitées à la session de vol, avec rupture de série au plein ou à la perte de flux.
export function fuelHistory() {
  let series = [],
    model
  return (data, time) => {
    if (
      !Number.isFinite(data?.hydrogen) ||
      data.hydrogen < 0 ||
      data.hydrogen > 1 ||
      model !== data?.model ||
      time - series.at(-1)?.t > 3500
    )
      series = []
    model = data?.model
    const value = data?.hydrogen
    if (!Number.isFinite(value) || value < 0 || value > 1) return []
    const last = series.at(-1)
    if (last && value > last.value + 0.0001) series = []
    if (!series.length || time - last.t >= 1000) series.push({ t: time, value })
    while (series.length && time - series[0].t > 120000) series.shift()
    return series
  }
}
// Points de réservoir par minute, sur les cinq dernières secondes disponibles.
export function consumption(series) {
  const last = series.at(-1)
  if (!last) return null
  const first = series.find((s) => last.t - s.t <= 5000)
  const elapsed = last.t - first.t
  if (elapsed < 1000 || first.value < last.value) return null
  return ((first.value - last.value) * 6000000) / elapsed
}
export function clockText(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—'
  const seconds = Math.floor(ms / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export function autonomy(series) {
  if (series.length < 2) return null
  const first = series[0],
    last = series.at(-1),
    dt = (last.t - first.t) / 60000,
    used = first.value - last.value
  if (last.value === 0) return 0
  if (dt < 0.5 || used < 0.0001) return null
  return Math.round((last.value * dt) / used)
}
export function crewLayout(role, base) {
  const layout = structuredClone(base)
  const first = layout.details[0]
  first.name = role
  const [l, c, r] = role === 'Ingénieur' ? [4, 20, 5] : role === 'Copilote' ? [8, 9, 10] : [0, 6, 1]
  first.hud[0].source = l
  first.hud[1].source = r
  first.center = { source: c, style: 'Arc', color: 'blue' }
  if (role === 'Ingénieur')
    layout.pages[0] = ['reactors', 'engines', 'weapons', 'coolers', 'generators', 'emitters'].map(
      (signal, i) => ({
        label: signal === 'coolers' ? 'Refroid.' : powerNames[signal],
        symbol: ['bolt', 'power', 'target', 'scan', 'shield', 'shield'][i],
        signal,
        color: 'blue',
        action: 0,
        mechanism: 'lamp'
      })
    )
  return layout
}
