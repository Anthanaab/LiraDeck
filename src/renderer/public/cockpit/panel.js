const byId = (id) => document.getElementById(id)
const instruments = {
  hydrogen: ['Hydrogène', '%'],
  quantum: ['Carburant quantique', '%'],
  speed: ['Vitesse', 'm/s'],
  boost: ['Réserve de boost', '%'],
  heading: ['Cap', '°'],
  altitude: ['Altitude', 'm']
}
const ids = Object.keys(instruments)
const layoutStorageName = 'lira-cockpit-v1'
let layout = { order: ids.slice(), columns: 3 }
try {
  const saved = JSON.parse(localStorage.getItem(layoutStorageName))
  if (
    Array.isArray(saved?.order) &&
    saved.order.length &&
    saved.order.every((id) => ids.includes(id)) &&
    [1, 2, 3].includes(saved.columns)
  )
    layout = { ...saved, order: [...new Set(saved.order)] }
} catch {}
let selected
let latest = {}
const deck = byId('deck')
const editor = byId('editor')

function swap(id) {
  if (!selected) selected = id
  else {
    const order = layout.order
    const a = order.indexOf(selected)
    const b = order.indexOf(id)
    ;[order[a], order[b]] = [order[b], order[a]]
    selected = null
  }
  render()
  deck.querySelector('[data-id="' + id + '"]').focus()
}

function render() {
  try {
    localStorage.setItem(layoutStorageName, JSON.stringify(layout))
  } catch {}
  byId('columns').value = layout.columns
  deck.dataset.cols = layout.columns
  byId('hint').textContent = selected
    ? 'Choisis la seconde position.'
    : 'Touche deux instruments pour échanger leurs places.'
  byId('options').replaceChildren()
  for (const id of ids) {
    const button = document.createElement('button')
    button.textContent = instruments[id][0]
    const enabled = layout.order.includes(id)
    button.setAttribute('aria-pressed', enabled)
    button.disabled = enabled && layout.order.length === 1
    button.onclick = () => {
      selected = null
      layout.order = enabled ? layout.order.filter((i) => i !== id) : [...layout.order, id]
      render()
    }
    byId('options').append(button)
  }
  deck.replaceChildren()
  for (const id of layout.order) {
    const [label, unit] = instruments[id]
    const tile = document.createElement('article')
    tile.dataset.id = id
    if (!editor.hidden) {
      tile.setAttribute('role', 'button')
      tile.setAttribute('aria-pressed', selected === id)
      tile.tabIndex = 0
      tile.onclick = () => swap(id)
      tile.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          swap(id)
        }
      }
    }
    tile.innerHTML =
      '<div class="label"></div><div class="dial"><svg viewBox="0 0 220 145" aria-hidden="true"><path d="M25 130 A90 90 0 1 1 195 130"/><path class="value" pathLength="100" d="M25 130 A90 90 0 1 1 195 130"/></svg><div class="readout"><strong></strong><span class="unit"></span></div></div>'
    if (id === 'speed' || id === 'altitude') {
      // Pas de maximum universel pour ces mesures. Repères fixes, sans faux pourcentage.
      const marks = tile.querySelector('path')
      marks.setAttribute('pathLength', 100)
      marks.setAttribute('stroke-dasharray', '0.5 3.5')
      marks.setAttribute('class', 'marks')
    }
    tile.querySelector('.label').textContent = label
    tile.querySelector('.unit').textContent = unit
    deck.append(tile)
  }
  paint(latest)
}

function paint(data) {
  const previous = latest
  latest = data
  byId('status').classList.toggle('demo', !!data.simulation)
  byId('status').textContent = (data.simulation ? 'SIMULATION · ' : '') + (data.status || 'En attente')
  for (const tile of deck.children) {
    const id = tile.dataset.id
    const value = data[id]
    const percent = instruments[id][1] === '%'
    tile.querySelector('strong').textContent = Number.isFinite(value)
      ? Math.round(value * (percent ? 100 : 1))
      : '—'
    const arc = tile.querySelector('.value')
    const fill = percent ? value * 100 : id === 'heading' ? value / 3.6 : 0
    arc.classList.toggle(
      'smooth',
      fill > 0 &&
        Number.isFinite(previous[id]) &&
        previous.model === data.model &&
        previous.status === data.status &&
        previous.simulation === data.simulation &&
        (percent || (id === 'heading' && Math.abs(previous[id] - value) < 180))
    )
    arc.setAttribute('visibility', fill > 0 ? 'visible' : 'hidden')
    arc.setAttribute('stroke-dasharray', fill + ' 100')
  }
}
byId('edit').onclick = () => {
  selected = null
  editor.hidden = !editor.hidden
  byId('edit').setAttribute('aria-expanded', !editor.hidden)
  byId('edit').textContent = editor.hidden ? 'Configurer' : 'Terminer'
  render()
}
byId('columns').onchange = (e) => {
  layout.columns = Number(e.target.value)
  render()
}
byId('reset').onclick = () => {
  selected = null
  layout = { order: ids.slice(), columns: 3 }
  render()
}
byId('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    byId('full').textContent = 'Plein écran indisponible'
  }
}
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  if (
    event.key === 'F11' ||
    (event.key === 'Escape' && document.fullscreenElement && !document.querySelector('dialog[open]'))
  ) {
    event.preventDefault()
    byId('full').click()
  }
})
document.onfullscreenchange = () => {
  byId('full').textContent = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran'
}

let code
async function refresh() {
  try {
    if (window.readPanel) paint(await window.readPanel())
    else {
      const response = await fetch('/display', {
        headers: { 'X-Lira-Code': code },
        signal: AbortSignal.timeout(1600)
      })
      if (!response.ok) {
        code = null
        byId('pair').hidden = false
        paint({ status: response.status === 429 ? 'Réessaie dans 30 secondes' : 'Code refusé' })
        return
      }
      paint(await response.json())
    }
  } catch {
    paint({ status: 'Déconnecté' })
    if (!window.readPanel) {
      code = null
      byId('pair').hidden = false
      return
    }
  }
  setTimeout(refresh, 200)
}
render()
if (window.readPanel) refresh()
else {
  byId('pair').hidden = false
  byId('pair').onsubmit = (event) => {
    event.preventDefault()
    const input = event.target.querySelector('input')
    code = input.value
    input.value = ''
    event.target.hidden = true
    refresh()
  }
}
