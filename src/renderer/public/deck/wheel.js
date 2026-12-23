import { commandThemes } from './commands.js'
import { icon } from './profiles.js'

// La roue ne propose que les actions du catalogue du jeu, déjà sans le combat.
const known = new Map(
  Object.entries(commandThemes).flatMap(([theme, { actions }]) =>
    Object.entries(actions).map(([name, [label, symbol]]) => [name, { theme, label, symbol }])
  )
)
const others = 'Autres'

// En démonstration, elle montre toutes les commandes connues et n’envoie rien.
export const demoActions = [...known.keys()].map((name) => ({ name }))

// Couper le vaisseau ou ses moteurs demande un deuxième appui, comme sur la carte Énergie.
const risky = new Set([
  'v_power_toggle',
  'v_power_set_off',
  'v_power_toggle_thrusters',
  'v_power_set_thrusters_off'
])

// Une action inconnue garde les mots du jeu : « v_deploy_probe » devient « Deploy probe ».
export function actionLabel(name) {
  if (known.has(name)) return known.get(name).label
  const words = name
    .replace(/^(?:v|pc|pl|ui|foip)_/i, '')
    .replace(/[_.:-]+/g, ' ')
    .trim()
  return words ? words[0].toUpperCase() + words.slice(1) : name
}

export const perPage = 8
// Range les actions par thème et découpe les longs thèmes en pages de huit.
export function wheelGroups(actions) {
  const offered = new Set((actions ?? []).map((action) => action.name))
  const themes = Object.entries(commandThemes).map(([name, { symbol, actions }]) => ({
    name,
    symbol,
    items: Object.keys(actions).filter((action) => offered.has(action))
  }))
  themes.push({ name: others, symbol: 'plus', items: [...offered].filter((name) => !known.has(name)) })
  return themes
    .filter(({ items }) => items.length)
    .map(({ name, symbol, items }) => ({
      name,
      symbol,
      pages: Array.from({ length: Math.ceil(items.length / perPage) }, (_, i) =>
        items.slice(i * perPage, (i + 1) * perPage)
      )
    }))
}

// Place d’un point sur un demi-cercle de rayon 1, de haut en bas : x vers l’extérieur, y vers le bas.
// Moitié angle régulier, moitié hauteur régulière : les points des extrémités restent assez écartés.
export function arcPoint(index, count) {
  const reach = 0.94 * Math.min(1, (count - 1) / 5)
  const step = count > 1 ? (2 * index) / (count - 1) - 1 : 0
  const y = (step * reach + Math.sin(step * Math.asin(reach))) / 2
  return { x: Math.sqrt(1 - y * y), y }
}

// `run` reçoit le nom de l’action et le bouton touché, dans le geste du joueur.
export function commandWheel({ actions, run }) {
  const make = (tag, name, parent) => {
    const el = document.createElement(tag)
    el.className = name
    parent.append(el)
    return el
  }
  const dialog = document.createElement('dialog')
  dialog.id = 'wheel'
  dialog.tabIndex = -1
  dialog.setAttribute('aria-label', 'Roue de commandes')
  const stage = make('div', 'wheelStage', dialog)
  const left = make('div', 'wheelSide themes', stage)
  const hub = make('div', 'wheelHub', stage)
  const right = make('div', 'wheelSide commands', stage)
  const face = make('div', 'wheelFace', hub)
  const picture = make('span', 'wheelIcon', face)
  const title = make('strong', '', face)
  const status = make('output', '', face)
  status.setAttribute('aria-live', 'polite')
  const more = make('button', 'wheelMore', hub)
  more.type = 'button'
  const close = make('button', 'wheelClose', hub)
  close.type = 'button'
  close.textContent = 'Fermer'
  document.body.append(dialog)
  let group = 0,
    page = 0,
    armed = null,
    timer
  function release() {
    clearTimeout(timer)
    armed?.removeAttribute('data-armed')
    armed = null
  }
  function show(symbol, label) {
    picture.innerHTML = icon(symbol)
    title.textContent = label
  }
  function item(kind, side, index, count, label, symbol) {
    const button = make('button', 'wheelItem ' + kind, side)
    button.type = 'button'
    const { x, y } = arcPoint(index, count)
    button.style.setProperty('--x', x.toFixed(4))
    button.style.setProperty('--y', y.toFixed(4))
    make('span', 'wheelDot', button).innerHTML = icon(symbol)
    make('b', '', button).textContent = label
    return button
  }
  function draw() {
    release()
    const { list, demo } = actions()
    const groups = wheelGroups(list)
    left.replaceChildren()
    right.replaceChildren()
    group = Math.min(group, Math.max(0, groups.length - 1))
    const current = groups[group]
    page = current ? page % current.pages.length : 0
    const items = current?.pages[page] ?? []
    const rest = () => show(current?.symbol ?? 'system', current?.name ?? 'Roue')
    groups.forEach(({ name, symbol }, i) => {
      const button = item('group', left, i, groups.length, name, symbol)
      button.setAttribute('aria-pressed', String(i === group))
      button.onclick = () => {
        page = i === group ? page + 1 : 0
        group = i
        draw()
        left.children[i]?.focus({ preventScroll: true })
      }
    })
    items.forEach((name, i) => {
      const label = actionLabel(name)
      const symbol = known.get(name)?.symbol ?? 'system'
      const button = item('action', right, i, items.length, label, symbol)
      button.title = name
      button.onpointerenter = button.onfocus = () => show(symbol, label)
      button.onpointerleave = button.onblur = () => {
        if (armed !== button) rest()
      }
      button.onclick = (event) => {
        if (!event.isTrusted || event.detail !== 1) return
        show(symbol, label)
        if (risky.has(name) && armed !== button) {
          release()
          armed = button
          button.dataset.armed = ''
          status.textContent = 'Touche encore pour confirmer'
          timer = setTimeout(() => {
            release()
            status.textContent = ''
          }, 3000)
          return
        }
        release()
        run(name, button)
      }
    })
    rest()
    more.hidden = !current || current.pages.length < 2
    more.textContent = more.hidden ? '' : 'Suite · ' + (page + 1) + ' / ' + current.pages.length
    status.textContent = !groups.length
      ? 'Active les actions du jeu pour remplir la roue.'
      : demo
        ? 'Démonstration · aucun envoi au jeu'
        : ''
  }
  more.onclick = () => {
    page++
    draw()
  }
  close.onclick = () => dialog.close()
  dialog.onclick = (event) => {
    if ([dialog, stage, left, right].includes(event.target)) dialog.close()
  }
  dialog.onclose = release
  return {
    get open() {
      return dialog.open
    },
    show() {
      if (dialog.open) return
      group = page = 0
      draw()
      dialog.showModal()
      dialog.focus({ preventScroll: true })
    },
    close: () => dialog.open && dialog.close(),
    say: (text) => {
      if (dialog.open) status.textContent = text
    }
  }
}
