// Écran à pied : deux vues, chacune avec sa disposition libre sur la même grille que le
// tableau de vol. Sans retouche du joueur, rien n’est enregistré et l’écran garde sa
// disposition d’origine, qui s’adapte à la forme de la fenêtre.
import { checkedViews } from './modules.js'

export const footViews = { pied: 'Vue à pied', eva: 'Vue EVA' }
export const footCards = {
  pulse: ['Pouls', 'pulse'],
  health: ['Santé', 'health'],
  oxygen: ['O₂ sanguin', 'oxygen'],
  water: ['Hydratation', 'water'],
  food: ['Nutrition', 'food'],
  temperature: ['Temp. corporelle', 'temperature'],
  intoxication: ['Intoxication', 'intoxication'],
  figure: ['Silhouette', 'walk'],
  emotes: ['Émotes', 'emotes'],
  mission: ['Lieu et contrat', 'mission'],
  breathable: ['Atmosphère', 'breathable'],
  outside: ['Extérieur', 'temperature'],
  pressure: ['Pression', 'pressure'],
  gravity: ['Gravité', 'gravity'],
  radiation: ['Rayonnement', 'radiation']
}
// Liste d’ajout, par thème. Une carte absente d’ici serait introuvable : un test le vérifie.
export const footGroups = {
  Personnage: ['pulse', 'health', 'oxygen', 'water', 'food', 'temperature', 'intoxication', 'figure', 'emotes'],
  Environnement: ['breathable', 'outside', 'pressure', 'gravity', 'radiation'],
  Mission: ['mission']
}

const box = (x, y, w, h) => ({ x, y, w, h })
export function footOrigin() {
  const view = {
    mission: box(0, 0, 12, 1),
    pulse: box(0, 1, 4, 2),
    health: box(0, 3, 4, 2),
    oxygen: box(0, 5, 4, 2),
    figure: box(4, 1, 4, 6),
    water: box(8, 1, 2, 2),
    food: box(10, 1, 2, 2),
    temperature: box(8, 3, 4, 2),
    intoxication: box(8, 5, 4, 2),
    breathable: box(0, 7, 3, 1),
    outside: box(3, 7, 2, 1),
    pressure: box(5, 7, 2, 1),
    gravity: box(7, 7, 2, 1),
    radiation: box(9, 7, 3, 1)
  }
  // Les émotes se jouent debout : en EVA, la silhouette garde toute la hauteur.
  const pied = { ...view, figure: box(4, 1, 4, 4), emotes: box(4, 5, 4, 2) }
  return structuredClone({ pied, eva: view })
}
export const footModules = () => ({ view: 'pied', pins: [], views: footOrigin() })

// Disposition enregistrée sur ce poste, ou rien si elle manque ou n’est pas valable.
export function readFoot(text) {
  try {
    const value = JSON.parse(text)
    const views = checkedViews(value?.views, Object.keys(footViews), new Set(Object.keys(footCards)))
    const pins = Object.keys(footCards).filter((id) => value.pins?.includes?.(id) && views.pied[id] && views.eva[id])
    return { view: 'pied', pins, views }
  } catch {
    return null
  }
}
// Rien à enregistrer quand tout est revenu à l’origine.
export function writeFoot({ pins, views }) {
  const origin = footOrigin()
  const same = Object.keys(footViews).every(
    (name) =>
      Object.keys(views[name]).length === Object.keys(origin[name]).length &&
      Object.entries(views[name]).every(([id, b]) => ['x', 'y', 'w', 'h'].every((key) => b[key] === origin[name][id]?.[key]))
  )
  return same && !pins.length ? null : JSON.stringify({ pins, views })
}

// Valeurs d’exemple du Studio, les mêmes que la démonstration du jeu : un test les compare.
export function footSample(view) {
  const eva = view === 'eva'
  return {
    mode: eva ? 'EVA' : 'À pied',
    health: 94,
    oxygen: eva ? 95 : 98,
    food: 72,
    water: 63,
    temperature: 36.8,
    pulse: eva ? 92 : 76,
    gravity: eva ? 0 : 0.96,
    pressure: eva ? 0 : 1.01,
    intoxication: 0,
    outside: eva ? -84 : 18.4,
    radiation: 0,
    breathable: !eva
  }
}
