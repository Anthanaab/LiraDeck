// Les interactions restent locales. Le menu ne déclenche jamais le clic de la tuile.
export function bindPanelMenu(board, dialog, describe) {
  const title = dialog.querySelector('strong')
  const kind = dialog.querySelector('small')
  const list = dialog.querySelector('section')
  const close = () => dialog.close()
  dialog.querySelector('button').onclick = close
  let anchor, hold, swallow, dragged
  function place() {
    const { width, height } = dialog.getBoundingClientRect()
    const fit = (v, size, limit) => Math.max(8, Math.min(v, limit - size - 8))
    dialog.style.left = fit(anchor.x, width, innerWidth) + 'px'
    dialog.style.top = fit(anchor.y, height, innerHeight) + 'px'
  }
  window.addEventListener('resize', () => {
    if (dialog.open) place()
  })
  function open(index, x, y) {
    if (document.querySelector('dialog[open]')) return
    const menu = describe(index)
    if (!menu) return
    title.textContent = menu.title
    kind.textContent = menu.kind
    list.replaceChildren()
    for (const { label, icon, run, disabled, danger } of menu.actions) {
      const button = document.createElement('button')
      button.innerHTML = icon
      button.append(document.createTextNode(label))
      button.disabled = !!disabled
      if (danger) button.className = 'danger'
      button.onclick = () => {
        if (!dialog.open || button.disabled) return
        close()
        run()
      }
      list.append(button)
    }
    anchor = { x, y }
    dialog.showModal()
    place()
    dialog.scrollTop = 0
    list.querySelector('button:enabled')?.focus({ preventScroll: true })
  }
  dialog.onkeydown = (event) => {
    event.stopPropagation()
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = [...list.querySelectorAll('button:enabled')]
    if (!items.length) return
    event.preventDefault()
    const at = items.indexOf(document.activeElement)
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : at + (event.key === 'ArrowDown' ? 1 : -1)
    items[(next + items.length) % items.length].focus()
  }
  dialog.oncontextmenu = (e) => e.preventDefault()
  dialog.onclick = (e) => {
    const b = dialog.getBoundingClientRect()
    if (
      e.target === dialog &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      close()
  }
  function cancel() {
    if (hold) clearTimeout(hold.timer)
    hold = null
  }
  function tileOf(event) {
    // Les cadres de rangement couvrent les cartes : chercher celle qui est dessous.
    if (event.target.closest('.modLayer'))
      return document
        .elementsFromPoint(event.clientX, event.clientY)
        .map((el) => el.closest('[data-panel]'))
        .find(Boolean)
    return event.target.closest('[data-panel]')
  }
  function show(event, tile = tileOf(event)) {
    const box = (tile || board).getBoundingClientRect()
    const keyboard = !event.clientX && !event.clientY
    open(
      tile ? Number(tile.dataset.panel) : null,
      keyboard ? box.left + box.width / 2 : event.clientX,
      keyboard ? box.top + box.height / 2 : event.clientY
    )
  }
  board.addEventListener(
    'contextmenu',
    (event) => {
      event.preventDefault()
      if (event.pointerType === 'touch' || event.pointerType === 'pen') return
      cancel()
      show(event)
    },
    true
  )
  // Un petit déplacement du doigt ne lance pas un glisser. Un vrai déplacement annule le menu.
  document.addEventListener(
    'pointerdown',
    (event) => {
      cancel()
      swallow = dragged = null
      if (
        !board.contains(event.target) ||
        !event.isPrimary ||
        event.button !== 0 ||
        !['touch', 'pen'].includes(event.pointerType) ||
        event.target.closest('.grip, input[type=range]')
      )
        return
      const tile = tileOf(event)
      hold = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        timer: setTimeout(() => {
          cancel()
          if (tile && !board.contains(tile)) return
          swallow = event.pointerId
          show(event, tile)
        }, 520)
      }
    },
    true
  )
  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId === swallow) event.stopPropagation()
      if (hold?.id !== event.pointerId) return
      if (Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 9) {
        dragged = hold.id
        cancel()
      } else event.stopPropagation()
    },
    true
  )
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    document.addEventListener(
      name,
      (event) => {
        if (hold?.id === event.pointerId) cancel()
      },
      true
    )
  }
  window.addEventListener('blur', cancel)
  document.addEventListener(
    'click',
    (event) => {
      if ((swallow == null && dragged == null) || !event.detail) return
      swallow = dragged = null
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    true
  )
  return open
}
