import { appearance, shapes, overlaps, arrangeSelection } from './studio.js'
const $ = (id) => document.getElementById(id)
const styleKey = 'lira-deck-button-styles-v1'
export function applySkin(button, item) {
  const skin = appearance(item)
  if (skin.shape) button.dataset.shape = skin.shape
  if (skin.opacity != null) button.style.setProperty('--fill', skin.opacity + '%')
  if (skin.glow != null) button.style.setProperty('--beam', skin.glow / 4 + 'px')
  if (skin.blockedColor) button.style.setProperty('--blocked', skin.blockedColor)
}
export function attachTools({ detail, items, selected, render, paint }) {
  const multiple = new Set()
  const pick = () => items().filter((item) => multiple.has(item))
  const indices = () => items().flatMap((b, i) => (multiple.has(b) || i === selected() ? [i] : []))
  const button = () => items()[selected()]
  function clear() {
    multiple.clear()
    $('multi').setAttribute('aria-pressed', 'false')
  }
  $('multi').onclick = () => {
    if ($('multi').getAttribute('aria-pressed') === 'true') clear()
    else {
      multiple.add(button())
      $('multi').setAttribute('aria-pressed', 'true')
    }
    render()
  }
  $('zoomLevel').onchange = () => {
    const zoom = Number($('zoomLevel').value)
    document.querySelector('main').classList.toggle('zoomed', zoom > 1)
    $('board').style.setProperty('--zoom', zoom * 100 + '%')
  }
  function collisions() {
    const found = overlaps(detail())
    $('collisions').textContent = found.size ? found.size + ' cartes superposées' : 'Aucun conflit'
    $('geometry').querySelector('[data-arrange=resolve]').disabled = !found.size
  }
  for (const tool of $('geometry').querySelectorAll('[data-arrange]'))
    tool.onclick = () => {
      if (!arrangeSelection(detail(), indices(), tool.dataset.arrange)) {
        $('collisions').textContent = 'Vérifie la place et les verrous'
        return
      }
      render()
    }
  for (const [key, name] of Object.entries(shapes)) $('shape').add(new Option(name, key))
  for (const prop of ['shape', 'opacity', 'glow'])
    $(prop).oninput = () => {
      const b = button()
      if (prop === 'shape' && !$(prop).value) delete b.shape
      else b[prop] = prop === 'shape' ? $(prop).value : Number($(prop).value)
      paint()
    }
  function styles() {
    try {
      const data = JSON.parse(localStorage.getItem(styleKey))
      if (Array.isArray(data)) return data.filter((s) => typeof s?.name === 'string' && s.skin).slice(0, 40)
    } catch {}
    return []
  }
  function list() {
    const saved = styles()
    $('styles').replaceChildren(...saved.map((s) => new Option(s.name)))
    $('applyStyle').disabled = $('dropStyle').disabled = !saved.length
  }
  function save(data) {
    try {
      localStorage.setItem(styleKey, JSON.stringify(data.slice(0, 40)))
      list()
    } catch {
      $('heading').textContent = 'Stockage plein'
    }
  }
  $('saveStyle').onclick = () => {
    const name = $('styleName').value.trim()
    if (!name) return $('styleName').focus()
    save([{ name, skin: appearance(button()) }, ...styles().filter((s) => s.name !== name)])
  }
  $('dropStyle').onclick = () => save(styles().filter((s) => s.name !== $('styles').value))
  $('applyStyle').onclick = () => {
    const chosen = styles().find((s) => s.name === $('styles').value)
    if (!chosen) return
    const b = button()
    for (const key of Object.keys(appearance(b))) delete b[key]
    Object.assign(b, appearance(chosen.skin))
    render()
  }
  list()
  return {
    clear,
    members(i, event) {
      const b = items()[i]
      const toggle = event.ctrlKey || event.metaKey || $('multi').getAttribute('aria-pressed') === 'true'
      if (toggle) {
        if (!multiple.size) multiple.add(button())
        if (
          (event.ctrlKey || event.metaKey) &&
          multiple.has(b) &&
          multiple.size > 1 &&
          !event.target.closest('.grip')
        ) {
          multiple.delete(b)
          return { select: items().indexOf(pick()[0]) }
        }
        multiple.add(b)
      } else if (!multiple.has(b)) multiple.clear()
      return multiple.has(b) ? { indices: items().flatMap((item, j) => (multiple.has(item) ? [j] : [])) } : {}
    },
    inspect(isHud) {
      const b = button()
      $('skin').hidden = isHud || !b
      if (!isHud && b) {
        $('shape').value = b.shape || ''
        $('opacity').value = b.opacity ?? 100
        $('glow').value = b.glow ?? 0
      }
      if (!pick().length) multiple.clear()
      const chosen = indices()
      $('selectionSize').textContent = chosen.length + ' sélectionné' + (chosen.length > 1 ? 's' : '')
      for (const tile of $('board').querySelectorAll('[data-panel]'))
        tile.classList.toggle('multiSelected', chosen.length > 1 && chosen.includes(+tile.dataset.panel))
      for (const tool of $('geometry').querySelectorAll('button[data-arrange]'))
        tool.disabled = chosen.length < (['front', 'back'].includes(tool.dataset.arrange) ? 1 : 2)
      collisions()
    }
  }
}
