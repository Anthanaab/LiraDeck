import { icon } from './profiles.js'

// La roue ne propose que les actions du catalogue du jeu, déjà sans le combat.
// En démonstration, elle montre des exemples et n’envoie rien.
export const demoActions = [
  ['Vol', 'VTOL'],
  ['Vol', 'Mode de vol'],
  ['Vol', 'Régulateur'],
  ['Atterrissage', 'Train'],
  ['Atterrissage', 'Demande tour'],
  ['Atterrissage', 'Amarrage'],
  ['Énergie', 'Réacteurs'],
  ['Énergie', 'Moteurs'],
  ['Énergie', 'Boucliers'],
  ['Cabine', 'Portes'],
  ['Cabine', 'Verrous'],
  ['Cabine', 'Rampe'],
  ['Éclairage', 'Phares'],
  ['Éclairage', 'Cabine']
].map(([group, name]) => ({ group, name }))

const symbols = [
  [/landing|gear|atterri/i, 'gear'],
  [/light|clairage|phare/i, 'lights'],
  [/power|nergie|r[ée]acteur/i, 'power'],
  [/shield|bouclier/i, 'shield'],
  [/door|ramp|cabin|porte/i, 'door'],
  [/lock|verrou/i, 'lock'],
  [/vtol/i, 'vtol'],
  [/dock|amarr/i, 'anchor'],
  [/atc|comm|tour|hail/i, 'antenna'],
  [/seat|si[èe]ge/i, 'pilot'],
  [/emote|player/i, 'camera'],
  [/quantum|nav/i, 'orbit'],
  [/scan|ping|radar/i, 'scan'],
  [/engine|moteur|thrust/i, 'power'],
  [/flight|ifcs|vol/i, 'nav']
]
export const symbolFor = (text) => symbols.find(([pattern]) => pattern.test(text))?.[1] ?? 'system'

// « v_deploy_landing_system » devient « Deploy landing system ». Le nom exact reste en info-bulle.
export function actionLabel(name) {
  const words = name
    .replace(/^(?:v|pc|pl|ui|foip)_/i, '')
    .replace(/[_.:-]+/g, ' ')
    .trim()
  return words ? words[0].toUpperCase() + words.slice(1) : name
}

export const perPage = 8
// Regroupe les actions et découpe les longues catégories en pages de huit.
export function wheelGroups(actions) {
  const groups = new Map()
  for (const action of actions ?? []) {
    if (!groups.has(action.group)) groups.set(action.group, [])
    groups.get(action.group).push(action)
  }
  return [...groups].map(([name, items]) => ({
    name,
    pages: Array.from({ length: Math.ceil(items.length / perPage) }, (_, i) =>
      items.slice(i * perPage, (i + 1) * perPage)
    )
  }))
}

// Secteur d’anneau en pourcentage du cadre, pour clip-path.
export function wedge(index, count, inner, outer) {
  const width = (2 * Math.PI) / count
  const gap = count > 1 ? 0.012 : 0
  const from = index * width - width / 2 + gap
  const to = from + width - gap * 2
  const at = (radius, angle) =>
    (50 + radius * Math.sin(angle)).toFixed(2) + '% ' + (50 - radius * Math.cos(angle)).toFixed(2) + '%'
  const steps = Math.max(4, Math.ceil((to - from) / 0.08))
  const arc = (radius, a, b) =>
    Array.from({ length: steps + 1 }, (_, i) => at(radius, a + ((b - a) * i) / steps))
  const middle = (from + to) / 2
  const radius = (inner + outer) / 2
  return {
    path: 'polygon(' + [...arc(outer, from, to), ...arc(inner, to, from)].join(',') + ')',
    x: 50 + radius * Math.sin(middle),
    y: 50 - radius * Math.cos(middle)
  }
}

// `run` reçoit le nom de l’action et le secteur touché, dans le geste du joueur.
export function commandWheel({ actions, run }) {
  const dialog = document.createElement('dialog')
  dialog.id = 'wheel'
  dialog.setAttribute('aria-label', 'Roue de commandes')
  const disc = document.createElement('div')
  disc.className = 'wheelDisc'
  const status = document.createElement('output')
  status.setAttribute('aria-live', 'polite')
  dialog.append(disc, status)
  document.body.append(dialog)
  let group = 0,
    page = 0
  function sector(kind, index, count, inner, outer, label, symbol) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'wedge ' + kind
    const { path, x, y } = wedge(index, count, inner, outer)
    button.style.clipPath = path
    const face = document.createElement('span')
    face.style.left = x + '%'
    face.style.top = y + '%'
    face.innerHTML = icon(symbol)
    const text = document.createElement('b')
    text.textContent = label
    face.append(text)
    button.append(face)
    disc.append(button)
    return button
  }
  function draw() {
    const { list, demo } = actions()
    const groups = wheelGroups(list)
    disc.replaceChildren()
    group = Math.min(group, Math.max(0, groups.length - 1))
    const current = groups[group]
    page = current ? page % current.pages.length : 0
    const items = current?.pages[page] ?? []
    items.forEach((action, i) => {
      const label = demo ? action.name : actionLabel(action.name)
      const button = sector('action', i, items.length, 28.5, 49.5, label, symbolFor(action.name))
      button.title = action.name
      button.onclick = (event) => {
        if (!event.isTrusted || event.detail !== 1) return
        run(action.name, button)
      }
    })
    groups.forEach(({ name }, i) => {
      const button = sector('group', i, groups.length, 12, 27.5, name, symbolFor(name))
      button.setAttribute('aria-pressed', String(i === group))
      button.onclick = () => {
        page = i === group ? page + 1 : 0
        group = i
        draw()
      }
    })
    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'wheelClose'
    close.textContent = 'Fermer'
    close.onclick = () => dialog.close()
    disc.append(close)
    status.textContent = !groups.length
      ? 'Active les actions du jeu pour remplir la roue.'
      : current.pages.length > 1
        ? 'Page ' + (page + 1) + ' / ' + current.pages.length + ' · touche encore la catégorie pour la suite'
        : demo
          ? 'Démonstration · aucun envoi au jeu'
          : ''
  }
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close()
  }
  return {
    get open() {
      return dialog.open
    },
    show() {
      if (dialog.open) return
      group = page = 0
      draw()
      dialog.showModal()
    },
    close: () => dialog.open && dialog.close(),
    say: (text) => {
      if (dialog.open) status.textContent = text
    }
  }
}
