import { themeChoice } from './themes.js'
import { validBox } from './layout.js'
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
export function warnings(data) {
  const messages = []
  const low = (v, limit) => Number.isFinite(v) && Math.round(v * 100) <= limit * 100
  if (low(data?.shield, 0.25) || data?.faces?.some((v) => low(v, 0.25))) messages.push('Boucliers')
  if (low(data?.hydrogen, 0.15)) messages.push('Hydrogène')
  if (low(data?.quantum, 0.15)) messages.push('Quantique')
  if (low(data?.health, 0.75)) messages.push('Dégâts')
  return messages
}
// Le fichier partagé ne contient ni commandes ni données de connexion.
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
    check(Array.isArray(row) && row.length <= 48)
    return row.map((b) => {
      check(Object.hasOwn(symbols, b.symbol) && typeof b.symbol === 'string')
      return {
        label: text(b.label, 32),
        symbol: b.symbol,
        color: color(b.color),
        signal: Object.hasOwn(indicatorNames, b.signal)
          ? b.signal
          : b.signal === undefined && Object.hasOwn(defaultSignals, b.label)
            ? defaultSignals[b.label]
            : '',
        mode: 'Clavier',
        key: '',
        action: 0
      }
    })
  })
  const details = layout.details.map((d, i) => {
    check(Array.isArray(d.boxes) && d.boxes.length === pages[i].length + 3 && d.boxes.every(validBox))
    check(Array.isArray(d.hud) && d.hud.length === 2)
    const hud = d.hud.map((h) => {
      check(Number.isInteger(h.source) && h.source >= 0 && h.source <= 4)
      return { source: h.source, color: color(h.color), style: h.style === 'Bar' ? 'Bar' : 'Arc' }
    })
    const hidden = d.hidden || []
    check(Array.isArray(hidden) && hidden.every((n) => Number.isInteger(n) && n >= 0 && n < d.boxes.length))
    return { name: text(d.name, 24), hud, hidden, boxes: d.boxes.map(({ x, y, w, h }) => ({ x, y, w, h })) }
  })
  return { pages, details, theme: themeChoice(layout.theme), snap: layout.snap !== false }
}
