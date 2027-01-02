import { finite, node, put } from './cards.js'

// Carte « En attente » : fin du contrat suivi et minuteurs du joueur. Les minuteurs sont
// rangés sur ce PC, communs à tous les cockpits, et continuent quand Lira Deck est fermé.
export const timersKey = 'lira-timers-v1'
export const maxTimers = 6
export const maxMinutes = 48 * 60
const kept = 12 * 3600e3
const minute = 60e3

export function parseTimers(text, now = Date.now()) {
  let rows
  try {
    rows = JSON.parse(text)
  } catch {
    return []
  }
  if (!Array.isArray(rows)) return []
  return rows
    .filter((row) => typeof row?.id === 'string' && finite(row.endsAt))
    .filter(({ endsAt }) => endsAt > now - kept && endsAt <= now + (maxMinutes + 1) * minute)
    .slice(0, maxTimers)
    .map(({ id, name, endsAt }) => ({ id, name: typeof name === 'string' ? name.slice(0, 24) : '', endsAt }))
}
export function readTimers() {
  try {
    return parseTimers(localStorage.getItem(timersKey))
  } catch {
    return []
  }
}
function write(rows) {
  try {
    localStorage.setItem(timersKey, JSON.stringify(rows))
    return true
  } catch {
    return false
  }
}
export function addTimer(name, minutes, now = Date.now()) {
  const rows = readTimers()
  if (rows.length >= maxTimers || !(minutes >= 1 && minutes <= maxMinutes)) return false
  const id = now.toString(36) + Math.random().toString(36).slice(2, 8)
  return write([...rows, { id, name: name.trim().slice(0, 24), endsAt: now + minutes * minute }])
}
export const removeTimer = (id) => write(readTimers().filter((row) => row.id !== id))

const pair = (n) => String(n).padStart(2, '0')
export const lengthText = (minutes) => Math.floor(minutes / 60) + ' h ' + pair(minutes % 60)
export function leftText(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  return (hours ? hours + ':' : '') + pair(Math.floor(total / 60) % 60) + ':' + pair(total % 60)
}

// Contrat et minuteurs, le plus proche de la fin en premier.
export function waitingRows(contract, timers, now) {
  const rows = timers.map(({ id, name, endsAt }) => ({ id, name, left: endsAt - now }))
  if (contract) rows.push({ id: 'contrat', contract: true, name: contract.title, left: contract.endsAt ? contract.endsAt - now : null })
  return rows.sort((a, b) => (a.left ?? Infinity) - (b.left ?? Infinity))
}

const demoTimers = [
  { id: 'a', name: 'Raffinerie', endsAt: 42 * minute + 10e3 },
  { id: 'b', name: 'Hangar', endsAt: 93 * minute + 15e3 }
]
const demoEnd = 36 * minute + 14e3

// Saisie gardée quand le tableau change de vue.
let form = null

export function waitingCard(root, { timers: mode, demo }) {
  root.classList.add('tabWait')
  const state = node('em', 'tabState', root)
  const list = node('div', 'tabList', root)
  const add = node('button', 'waitAdd', root)
  add.type = 'button'
  add.textContent = '+ Minuteur'
  const panel = node('div', 'waitForm', root)
  const name = node('input', '', panel)
  name.type = 'text'
  name.maxLength = 24
  name.placeholder = 'Nom, facultatif'
  name.setAttribute('aria-label', 'Nom du minuteur')
  const length = node('strong', '', panel)
  const keys = node('div', 'waitKeys', panel)
  const own = mode === 'own'
  const button = (parent, text, action) => {
    const el = node('button', '', parent)
    el.type = 'button'
    el.textContent = text
    el.onclick = () => {
      action()
      update(seen)
    }
    return el
  }
  const plus = (minutes) => () => (form.minutes = Math.min(maxMinutes, form.minutes + minutes))
  button(keys, '+1 min', plus(1))
  button(keys, '+10 min', plus(10))
  button(keys, '+1 h', plus(60))
  const clear = button(keys, 'Zéro', () => (form.minutes = 0))
  clear.title = 'Remettre la durée à zéro'
  const ends = node('div', 'waitKeys', panel)
  button(ends, 'Annuler', () => (form = null))
  const start = button(ends, 'Démarrer', () => {
    if (addTimer(form.name, form.minutes)) form = null
    else form.failed = true
  })
  start.className = 'waitStart'
  add.onclick = () => {
    form = { name: '', minutes: 0 }
    name.value = ''
    update(seen)
  }
  name.oninput = () => (form.name = name.value)
  name.onkeydown = (event) => {
    event.stopPropagation()
    if (event.key === 'Enter' && !start.disabled) start.click()
  }
  if (form) name.value = form.name
  let seen
  let drawn
  const lines = new Map()
  function update(data) {
    seen = data
    const now = Date.now()
    const hidden = mode === 'hidden' && !demo
    const contract = hidden ? null : data?.mission?.contract
    const shown = own ? readTimers() : demo ? demoTimers.map((row) => ({ ...row, endsAt: now + row.endsAt })) : []
    const rows = waitingRows(demo && contract ? { ...contract, endsAt: now + demoEnd } : contract, shown, now)
    const timers = rows.filter((row) => !row.contract).length
    const open = own && !!form
    panel.hidden = !open
    list.hidden = open
    add.hidden = open || !own
    add.disabled = timers >= maxTimers
    add.title = add.disabled ? 'Six minuteurs au maximum' : ''
    if (open) {
      put(length, form.failed ? 'Minuteur non enregistré' : lengthText(form.minutes))
      start.disabled = !form.minutes
    }
    const done = rows.filter((row) => row.left !== null && row.left <= 0).length
    root.dataset.done = String(done > 0)
    put(state, done ? (done > 1 ? done + ' terminés' : 'Terminé') : '')
    const key = JSON.stringify([hidden, rows.map((row) => [row.id, row.name])])
    if (key !== drawn) {
      drawn = key
      list.replaceChildren()
      lines.clear()
      if (!rows.length)
        node('span', 'tabEmpty', list).textContent = hidden ? 'Visible sur le PC de jeu' : 'Rien en attente'
      for (const row of rows) {
        const el = node('div', 'waitRow', list)
        const title = node('span', '', el)
        title.textContent = row.name || (row.contract ? 'Contrat suivi' : 'Minuteur')
        title.translate = !row.name
        const left = node('b', '', el)
        if (row.contract) node('small', '', el).textContent = 'Contrat suivi'
        else if (own) {
          const remove = button(el, '×', () => removeTimer(row.id))
          remove.setAttribute('aria-label', 'Retirer le minuteur')
          remove.title = 'Retirer le minuteur'
        }
        lines.set(row.id, { el, left })
      }
    }
    for (const row of rows) {
      const { el, left } = lines.get(row.id)
      const over = row.left !== null && row.left <= 0
      el.dataset.done = String(over)
      el.dataset.soon = String(!over && row.left !== null && row.left <= 5 * minute)
      put(left, row.left === null ? 'Sans limite' : over ? (row.contract ? 'Expiré' : 'Terminé') : leftText(row.left))
    }
  }
  return update
}
