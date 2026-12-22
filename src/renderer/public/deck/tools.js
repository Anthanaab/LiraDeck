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
export function attachTools({ detail, items, selected, choose, editing, soundEffect, render, paint }) {
  const multiple = new Set()
  const pick = () => items().filter((item) => multiple.has(item))
  const indices = () => items().flatMap((b, i) => (multiple.has(b) || i === selected() ? [i] : []))
  const button = () => items()[selected()]
  const board = $('board')
  function arm(enabled) {
    board.classList.toggle('boxSelect', enabled)
    $('boxSelect').setAttribute('aria-pressed', String(enabled))
  }
  $('boxSelect').onclick = () => arm(!board.classList.contains('boxSelect'))
  function group() {
    const chosen = indices()
    if (chosen.length < 2) return
    const used = new Set(
      items()
        .filter((b, i) => !chosen.includes(i))
        .map((b) => b.cluster)
    )
    const id = [1, 2, 3, 4, 5, 6, 7, 8].find((n) => !used.has(n))
    if (!id) {
      $('collisions').textContent = 'Les huit groupes sont déjà utilisés'
      return
    }
    const list = items()
    for (const i of chosen) list[i].cluster = id
    clear()
    render()
  }
  $('join').onclick = group
  board.addEventListener(
    'pointerdown',
    (e) => {
      if (
        !editing() ||
        !e.isPrimary ||
        e.button !== 0 ||
        !(e.shiftKey || board.classList.contains('boxSelect'))
      )
        return
      e.preventDefault()
      e.stopPropagation()
      const area = board.getBoundingClientRect()
      const rect = document.createElement('div')
      rect.className = 'marquee'
      board.append(rect)
      board.setPointerCapture(e.pointerId)
      function move(v) {
        const x = ((Math.min(v.clientX, e.clientX) - area.left) * 100) / area.width
        const y = ((Math.min(v.clientY, e.clientY) - area.top) * 100) / area.height
        const w = (Math.abs(v.clientX - e.clientX) * 100) / area.width
        const h = (Math.abs(v.clientY - e.clientY) * 100) / area.height
        Object.assign(rect.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' })
        return { x, y, w, h }
      }
      function stop(v) {
        if (v.pointerId !== e.pointerId) return
        board.removeEventListener('pointermove', move)
        board.removeEventListener('lostpointercapture', stop)
        board.removeEventListener('pointerup', stop)
        rect.remove()
        arm(false)
        if (!editing() || v.type !== 'pointerup') return
        const { x, y, w, h } = move(v)
        const list = items(),
          d = detail()
        clear()
        d.boxes.forEach((b, i) => {
          if (
            !d.hidden?.includes(i) &&
            list[i] &&
            b.x < x + w &&
            b.x + b.w > x &&
            b.y < y + h &&
            b.y + b.h > y
          )
            multiple.add(list[i])
        })
        if (multiple.size) choose(list.indexOf(pick()[0]))
        render()
      }
      board.addEventListener('pointermove', move)
      board.addEventListener('lostpointercapture', stop)
      board.addEventListener('pointerup', stop)
    },
    true
  )
  function clear() {
    arm(false)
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
  $('audition').onclick = () => soundEffect(button().mechanism, button(), true)
  for (const prop of ['shape', 'opacity', 'glow', 'sound', 'volume'])
    $(prop).oninput = () => {
      const b = button()
      if (['shape', 'sound'].includes(prop) && !$(prop).value) delete b[prop]
      else b[prop] = ['shape', 'sound'].includes(prop) ? $(prop).value : Number($(prop).value)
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
    $('styles').replaceChildren(...saved.map((s) => Object.assign(new Option(s.name, s.name), { translate: false })))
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
    group,
    indices,
    contains: (i) => multiple.has(items()[i]),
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
        $('sound').value = b.sound || ''
        $('volume').value = b.volume ?? 100
        $('shape').value = b.shape || ''
        $('opacity').value = b.opacity ?? 100
        $('glow').value = b.glow ?? 0
      }
      if (!pick().length) multiple.clear()
      const chosen = indices()
      $('join').disabled = chosen.length < 2
      $('selectionSize').textContent = chosen.length + ' sélectionné' + (chosen.length > 1 ? 's' : '')
      for (const tile of $('board').querySelectorAll('[data-panel]'))
        tile.classList.toggle('multiSelected', chosen.length > 1 && chosen.includes(+tile.dataset.panel))
      for (const tool of $('geometry').querySelectorAll('button[data-arrange]'))
        tool.disabled = chosen.length < (['front', 'back'].includes(tool.dataset.arrange) ? 1 : 2)
      collisions()
    }
  }
}
