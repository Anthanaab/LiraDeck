import { checkedDesign, designColors, validSkin } from './design.js'
import { checkedImage, checkVersion, fail } from './design-share.js'

// Un skin habille les cartes avec des images : un fichier à échanger entre joueurs.
// Il vient souvent d’un inconnu : seules des images et des valeurs connues en sortent.
export const skinFormat = 'lira-deck-skin'
const version = 1
const maxText = 12 * 1024 * 1024
export const skinParts = ['fond', 'carte', 'bandeau', 'touche', 'allumee']
// `cut` : bord de l’image gardé sans étirement, en % de son petit côté.
// `size` : largeur de ce bord sur un tableau de 1280 pixels de large.
export const skinRanges = { cut: [0, 45], size: [0, 90], margin: [4, 60] }

const within = (value, [min, max], fallback) =>
  Number.isInteger(value) && value >= min && value <= max ? value : fallback
export const skinName = (value) =>
  (typeof value === 'string' ? value : '')
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')
    .trim()
    .slice(0, 36)

// Forme, touches et fond viennent des images du skin.
export function skinDesign(value) {
  const design = checkedDesign(value)
  if (!design) return null
  delete design.skin
  delete design.auto
  return { ...design, ground: 'uni', frame: 'droit', keys: 'contour', fill: 0, halo: 0 }
}
export function checkedSkin(value) {
  const name = skinName(value?.name)
  const design = skinDesign(value?.design)
  if (!name || !design) fail('invalid')
  const parts = {}
  for (const key of skinParts) {
    const part = value.parts?.[key]
    if (part === undefined) continue
    const size = []
    const image = checkedImage(part?.image, size)
    parts[key] = {
      image,
      width: size[0],
      height: size[1],
      cut: within(part.cut, skinRanges.cut, 15),
      size: within(part.size, skinRanges.size, 40)
    }
  }
  if (!Object.keys(parts).length) fail('invalid')
  return {
    name,
    design,
    margin: within(value.margin, skinRanges.margin, 18),
    lit: typeof value.lit === 'string' && /^#[0-9a-f]{6}$/i.test(value.lit) ? value.lit.toLowerCase() : '#ffffff',
    parts
  }
}
export const skinFile = (skin) => JSON.stringify({ format: skinFormat, version, ...checkedSkin(skin) })
export function readSkin(text) {
  if (typeof text !== 'string' || text.length > maxText) fail('invalid')
  let data
  try {
    data = JSON.parse(text)
  } catch {
    fail('invalid')
  }
  if (data?.format !== skinFormat) fail('invalid')
  checkVersion(data.version, version)
  // Une couleur manquante ou inconnue reprendrait celle d’un autre style : fichier refusé.
  if (designColors.some((key) => !/^#[0-9a-f]{6}$/i.test(data.design?.[key]))) fail('invalid')
  return checkedSkin(data)
}

// Skin d’une seule carte. Un instrument garde le sien dans toutes les vues du tableau,
// une touche le porte elle-même. « aucun » retire celui du cockpit.
const known = (source) => /^\d{1,3}$/.test(source)
export function checkedCardSkins(value) {
  if (!value || typeof value !== 'object') return null
  const clean = Object.fromEntries(Object.entries(value).filter(([source, id]) => known(source) && validSkin(id)))
  return Object.keys(clean).length ? clean : null
}
export function cardSkinsOf(layout) {
  const cards = {}
  for (const [source, id] of Object.entries(checkedCardSkins(layout.cardSkins) ?? {})) cards['card:' + source] = id
  layout.pages.forEach((row, page) =>
    row.forEach((pad, i) => validSkin(pad.skin) && (cards['pad:' + page + ':' + i] = pad.skin))
  )
  return cards
}
export function setCardSkins(layout, cards) {
  const instruments = {}
  for (const pad of layout.pages.flat()) delete pad.skin
  for (const [key, id] of Object.entries(cards)) {
    if (!validSkin(id)) continue
    const [kind, at, index] = key.split(':')
    if (kind === 'card') instruments[at] = id
    else if (kind === 'pad' && layout.pages[at]?.[index]) layout.pages[at][index].skin = id
  }
  const clean = checkedCardSkins(instruments)
  if (clean) layout.cardSkins = clean
  else delete layout.cardSkins
}
