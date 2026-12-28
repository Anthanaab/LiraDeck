import { profileStore, identifyControls } from './profiles.js'
import { catalog } from './catalog.js'
import { uniqueName } from './cockpit.js'
import { studioChannel } from './studio.js'
import { themes, themeChoice } from './themes.js'
import { checkedDesign } from './design.js'
import { setCardSkins } from './skin-file.js'
import { showModules } from './modules.js'
import { linkShips, sameShip, shipsOf } from './workshop.js'

// « Mes tableaux » présente en une seule liste les profils des huit cockpits.
// Chaque tableau reste rangé avec son écran : rien n’est déplacé ni converti.
const screens = Array.from({ length: 8 }, (_, i) => i + 1)
export const colorChoices = Object.entries(themes).map(([id, [name]]) => [id, name])

const keysOf = (slot) =>
  Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((key) =>
    new RegExp('^lira-deck-.+-layout2-' + slot + '(-|$)').test(key)
  )
// L’écran 1 existe toujours. Les autres apparaissent une fois enregistrés ou ouverts.
export function usedScreens(opened = []) {
  return screens.filter((slot) => slot === 1 || opened.includes(slot) || keysOf(slot).length)
}
export function freeScreen(opened) {
  const used = usedScreens(opened)
  return screens.find((slot) => !used.includes(slot)) || 0
}
export function listBoards(opened) {
  return usedScreens(opened).flatMap((slot) => {
    const book = profileStore(slot).bookFor()
    return book.entries.map((entry, index) => ({
      id: entry.localId,
      slot,
      index,
      name: entry.name,
      active: index === book.active,
      ships: [...new Set(shipsOf(entry).map(sameShip))],
      theme: themeChoice(entry.layout.theme),
      design: checkedDesign(entry.layout.design),
      layout: entry.layout,
      page: Number.isInteger(entry.last) && entry.layout.pages[entry.last] ? entry.last : 0,
      only: book.entries.length === 1,
      readOnly: !!book.readOnly
    }))
  })
}
// La vue « Véhicule terrestre » appartient à chaque tableau de vol : une entrée par tableau
// de cet écran, avec sa page et une copie de la disposition ouverte sur cette vue.
export function groundBoards(boards, slot) {
  return boards.flatMap((board) => {
    if (board.slot !== slot || board.readOnly) return []
    const { details } = board.layout
    const has = (page) => !!details[page]?.modules?.views.sol
    const page = has(board.page) ? board.page : details.findIndex((_, i) => has(i))
    if (page < 0) return []
    const layout = structuredClone(board.layout)
    showModules(layout.details[page], layout.pages[page].length, 'sol')
    return [{ slot, id: board.id, name: board.name, page, layout, view: 'sol' }]
  })
}
export const boardModels = () => catalog('career').filter(({ name }) => name !== 'Poste pilote')

function change(slot, update) {
  const { bookFor, bookKey } = profileStore(slot)
  const book = bookFor({ strict: true })
  const result = update(book)
  identifyControls(book)
  localStorage.setItem(bookKey, JSON.stringify(book))
  announce(slot)
  return result
}
function announce(slot) {
  const bus = new BroadcastChannel(studioChannel)
  bus.postMessage({ type: 'saved', slot })
  bus.close()
}
function find(book, id) {
  const index = book.entries.findIndex((entry) => entry.localId === id)
  if (index < 0) throw Error('Tableau absent')
  return index
}

export function showBoard({ slot, id }) {
  change(slot, (book) => {
    book.active = find(book, id)
  })
  localStorage.setItem('lira-board-opened-' + slot, String(Date.now()))
}
export function recentlyOpened(slot) {
  const age = Date.now() - Number(localStorage.getItem('lira-board-opened-' + slot))
  return age >= 0 && age < 10000
}
export function editBoard({ slot, id }, { name, theme, ships }) {
  change(slot, (book) => {
    const entry = book.entries[find(book, id)]
    entry.name = uniqueName(
      name,
      book.entries.filter((other) => other !== entry)
    )
    entry.layout.theme = themeChoice(theme)
    linkShips(book.entries, entry, ships)
  })
}
// Sans design, le tableau reprend l’apparence de son constructeur.
export function designBoard({ slot, id }, { design, wallpaper, cards }) {
  change(slot, (book) => {
    const { layout } = book.entries[find(book, id)]
    const checked = checkedDesign(design)
    if (checked) layout.design = checked
    else delete layout.design
    if (wallpaper) layout.wallpaper = wallpaper
    if (cards) setCardSkins(layout, cards)
  })
}
// `fresh` : écran ajouté avec ce tableau, sans garder en plus celui proposé par défaut.
function add(slot, entry, { ships = [], fresh = false } = {}) {
  return change(slot, (book) => {
    if (fresh && !keysOf(slot).length) book.entries = []
    entry.name = uniqueName(entry.name, book.entries)
    book.entries.push(entry)
    book.active = book.entries.length - 1
    linkShips(book.entries, entry, ships)
    identifyControls(book)
    return { slot, id: entry.localId }
  })
}
export function createBoard({ slot, fresh, model, name, theme, ships }) {
  const source = boardModels().find((item) => item.catalogId === model)
  if (!source) throw Error(model)
  const { layout, origin, catalogId } = source
  layout.theme = themeChoice(theme)
  return add(slot, { name, layout, last: 0, origin, catalogId }, { ships, fresh })
}
// La copie garde les actions des boutons, mais aucun vaisseau : il ne peut
// appeler qu’un seul tableau.
export function copyBoard({ slot, id }, { to, fresh, name }) {
  const book = profileStore(slot).bookFor({ strict: true })
  const { layout, last } = structuredClone(book.entries[find(book, id)])
  for (const item of [...layout.details, ...layout.pages.flat()]) delete item.localId
  return add(to, { name, layout, last, origin: 'Personnel' }, { fresh })
}
export function removeBoard({ slot, id }) {
  const { bookFor } = profileStore(slot)
  const book = bookFor({ strict: true })
  const index = find(book, id)
  if (book.entries.length === 1) {
    if (slot === 1) throw Error('Dernier tableau')
    keysOf(slot).forEach((key) => localStorage.removeItem(key))
    return announce(slot)
  }
  change(slot, (next) => {
    next.entries.splice(index, 1)
    if (next.active === index) next.active = 0
    else if (next.active > index) next.active--
  })
}
export { designStyles, designChoices, designRanges, designColors, startDesign } from './design.js'
export { fleet, shipName } from './fleet.js'
export { catalogMap } from './catalog-view.js'
export { designCode, designFile, readDesign } from './design-share.js'
export { readSkin, skinFile, skinDesign, skinFormat, cardSkinsOf } from './skin-file.js'
export { builtinSkins, listSkins, noSkin, saveSkin, removeSkin } from './skins.js'
