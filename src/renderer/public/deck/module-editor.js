import { icon } from './profiles.js'
import {
  addModule,
  cellBox,
  cellsMoved,
  commands,
  flightViews,
  moduleGroups,
  moveModule,
  pinModule,
  removeModule,
  resetModules,
  resetView
} from './modules.js'

const button = (parent, text, run) => {
  const el = document.createElement('button')
  el.type = 'button'
  el.textContent = text
  el.onclick = run
  parent.append(el)
  return el
}

// Déplacer, agrandir, épingler, ajouter et retirer les modules d’une page. Sert dans le
// cockpit, dans le Studio et sur l’écran à pied : `host` dit quoi modifier et comment
// l’enregistrer. Le Studio a ses propres boutons pour enregistrer : `saves` y est faux, et
// `undo` garde « Annuler » là où il n’en offre pas. Les options suivantes ne servent qu’à l’écran à pied.
export function moduleEditor({
  board,
  bar,
  readings,
  host,
  names = flightViews,
  groups = { Touches: [commands], ...moduleGroups },
  origin,
  top,
  symbol = icon
}) {
  const layer = document.createElement('div')
  layer.className = 'modLayer'
  layer.hidden = true
  board.append(layer)

  const tabs = document.createElement('div')
  tabs.className = 'modViews'
  tabs.setAttribute('role', 'group')
  tabs.setAttribute('aria-label', 'Vue à modifier')
  const tools = document.createElement('div')
  tools.className = 'modTools'
  const palette = document.createElement('div')
  palette.className = 'modPalette'
  palette.hidden = true
  const note = document.createElement('p')
  note.setAttribute('role', 'status')
  bar.append(tabs, tools, palette, note)

  const say = (text = '') => {
    note.textContent = text
  }
  const nameOf = (id) => (id === commands ? 'Commandes' : readings[id][0])
  let past = []
  let picked = null
  let drag = null
  const now = () => host.modules()
  const view = () => now().view
  const full = (next, id) => {
    if (!next.full) return false
    say(
      next.full === view()
        ? 'Pas assez de place ici. Réduis ou retire un module.'
        : 'Pas assez de place dans une autre vue. Libère ce module pour le déplacer ici seulement.'
    )
    return true
  }
  function commit(next, before = now()) {
    past.push(structuredClone(before))
    if (past.length > 40) past.shift()
    host.apply(next, true)
    draw()
  }

  for (const [name, title] of Object.entries(names)) {
    button(tabs, title, () => {
      picked = null
      say()
      host.apply({ ...now(), view: name }, false)
      draw()
    }).dataset.view = name
  }
  const add = button(tools, '+ Ajouter un module', () => {
    palette.hidden = !palette.hidden
    draw()
  })
  const undo = button(tools, host.saves ? 'Annuler' : '↶ Annuler', () => {
    const before = past.pop()
    if (!before) return
    host.apply({ ...before, view: view() }, true)
    say('Dernier changement annulé.')
    draw()
  })
  button(tools, 'Disposition d’origine', () => {
    commit(resetView(now(), view(), origin?.()))
    say('Cette vue a retrouvé sa disposition d’origine. Les modules épinglés restent en place.')
  })
  button(tools, 'Tout remettre à zéro', () => {
    commit(resetModules(now(), origin?.()))
    say('Toutes les vues ont retrouvé leur disposition d’origine.')
  })
  const done = button(tools, 'Terminé', () => host.done())
  done.className = 'modDone'

  function put(id) {
    const next = addModule(now(), view(), id)
    if (next.full) return say('Plus de place dans cette vue. Réduis ou retire un module.')
    picked = id
    commit(next)
    say('Module ajouté.')
  }
  function toggle(id) {
    const next = pinModule(now(), view(), id)
    if (full(next, id)) return
    commit(next)
    say(
      next.pins.includes(id)
        ? 'Module épinglé : il garde la même place dans toutes les vues.'
        : 'Module libéré : sa place est de nouveau propre à chaque vue.'
    )
  }
  function drop(id) {
    commit(removeModule(now(), view(), id))
    say('Module retiré. Tu peux le remettre avec « Ajouter un module ».')
  }
  function shift(id, want, from = now()) {
    const next = moveModule(from, view(), id, want)
    if (full(next, id)) return null
    say()
    return next
  }

  function frame(id) {
    const el = document.createElement('div')
    el.className = 'modFrame'
    el.dataset.module = id
    el.tabIndex = 0
    el.setAttribute('role', 'group')
    const bubble = document.createElement('div')
    bubble.className = 'modActions'
    button(bubble, '', () => toggle(id))
    if (host.change && id !== commands) button(bubble, 'Changer', () => host.change(Number(id)))
    button(bubble, 'Retirer', () => drop(id))
    const corner = document.createElement('i')
    corner.className = 'modGrip'
    el.append(bubble, corner)
    el.onfocus = () => pick(id)
    el.onpointerdown = (event) => {
      if (event.button !== 0 || !event.isPrimary || event.target.closest('button')) return
      event.preventDefault()
      el.focus({ preventScroll: true })
      pick(id)
      el.setPointerCapture(event.pointerId)
      el.classList.add('moving')
      drag = {
        id,
        pointer: event.pointerId,
        size: event.target === corner,
        x: event.clientX,
        y: event.clientY,
        from: structuredClone(now()),
        changed: false
      }
    }
    el.onpointermove = (event) => {
      if (drag?.pointer !== event.pointerId) return
      const area = board.getBoundingClientRect()
      const [dx, dy] = cellsMoved(
        ((event.clientX - drag.x) * 100) / area.width,
        ((event.clientY - drag.y) * 100) / area.height,
        top
      )
      const start = drag.from.views[drag.from.view][id]
      const want = drag.size
        ? { ...start, w: Math.min(12 - start.x, start.w + dx), h: Math.min(8 - start.y, start.h + dy) }
        : { ...start, x: start.x + dx, y: start.y + dy }
      const key = [dx, dy].join()
      if (key === drag.key || (!drag.key && key === '0,0')) return
      drag.key = key
      const next = shift(id, want, drag.from)
      if (!next) return
      drag.changed = true
      host.apply(next, false)
      place()
    }
    const end = (event, keep) => {
      if (drag?.pointer !== event.pointerId) return
      const { from, changed } = drag
      drag = null
      el.classList.remove('moving')
      if (!keep) {
        host.apply(from, false)
        draw()
      } else if (changed) commit(now(), from)
      else host.pick?.(id, event)
    }
    el.onpointerup = (event) => end(event, true)
    el.onpointercancel = (event) => end(event, false)
    el.onkeydown = (event) => {
      if (event.target !== el) return
      if (event.key === 'Delete') {
        event.stopPropagation()
        return drop(id)
      }
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
      if (!step) return
      event.preventDefault()
      const at = now().views[view()][id]
      const next = shift(
        id,
        event.shiftKey
          ? { ...at, w: Math.min(12 - at.x, at.w + step[0]), h: Math.min(8 - at.y, at.h + step[1]) }
          : { ...at, x: at.x + step[0], y: at.y + step[1] }
      )
      if (next) commit(next)
    }
    return el
  }
  function pick(id) {
    picked = id
    for (const el of layer.children) el.classList.toggle('picked', el.dataset.module === picked)
  }
  function place() {
    const cells = now().views[view()]
    for (const el of layer.children) {
      const cell = cells[el.dataset.module]
      if (!cell) continue
      const { x, y, w, h } = cellBox(cell, top)
      Object.assign(el.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' })
    }
  }
  function draw() {
    const on = host.active()
    layer.hidden = bar.hidden = !on
    if (!on) {
      past = []
      picked = drag = null
      palette.hidden = true
      layer.replaceChildren()
      say()
      return
    }
    const { views, pins } = now()
    const cells = views[view()]
    for (const el of [...layer.children]) if (!cells[el.dataset.module]) el.remove()
    for (const id of Object.keys(cells)) {
      let el = [...layer.children].find((other) => other.dataset.module === id)
      if (!el) layer.append((el = frame(id)))
      const pinned = pins.includes(id)
      el.classList.toggle('pinned', pinned)
      el.setAttribute('aria-label', nameOf(id))
      const toggleButton = el.querySelector('button')
      const text = pinned ? 'Libérer' : 'Épingler'
      if (toggleButton.dataset.text !== text) toggleButton.textContent = toggleButton.dataset.text = text
    }
    place()
    pick(picked)
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.dataset.view === view()))
    undo.disabled = !past.length
    undo.hidden = !host.saves && !host.undo
    done.hidden = !host.saves
    add.setAttribute('aria-expanded', String(!palette.hidden))
    palette.replaceChildren()
    if (palette.hidden) return
    const group = (title, ids) => {
      if (!ids.length) return
      const box = document.createElement('div')
      const label = document.createElement('small')
      label.textContent = title
      box.append(label)
      for (const id of ids) {
        const el = button(box, '', () => put(String(id)))
        el.innerHTML = symbol(id === commands ? 'system' : readings[id][1])
        el.append(nameOf(id))
      }
      palette.append(box)
    }
    for (const [title, ids] of Object.entries(groups)) group(title, ids.filter((id) => !cells[id]))
    if (!palette.children.length) {
      const empty = document.createElement('small')
      empty.textContent = 'Tous les modules sont déjà dans cette vue.'
      palette.append(empty)
    }
  }
  return { draw, say }
}
