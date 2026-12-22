// Géométrie en pourcentage, identique pour la souris et les écrans tactiles.
export function guides(boxes, members, hidden) {
  const others = boxes.filter((_, i) => !members.includes(i) && !hidden?.includes(i))
  const result = []
  for (const [axis, size] of [
    ['x', 'w'],
    ['y', 'h']
  ]) {
    const min = Math.min(...members.map((i) => boxes[i][axis]))
    const max = Math.max(...members.map((i) => boxes[i][axis] + boxes[i][size]))
    for (const ratio of [0, 0.5, 1]) {
      const pos = min + (max - min) * ratio
      if (
        Math.abs(pos - ratio * 100) < 0.001 ||
        others.some(
          (b) =>
            Math.abs(pos - b[axis] - ratio * b[size]) < 0.001 ||
            (ratio !== 0.5 && Math.abs(pos - b[axis] - (1 - ratio) * b[size]) < 0.001)
        )
      )
        result.push({ axis, pos })
    }
  }
  return result
}
export function displayGuides(board, lines = []) {
  board.querySelectorAll('.alignment').forEach((el) => el.remove())
  for (const { axis, pos } of lines) {
    const line = document.createElement('i')
    line.className = 'alignment ' + axis
    line.style[axis === 'x' ? 'left' : 'top'] = pos + '%'
    board.append(line)
  }
}

// La copie est inerte et possède sa propre portée pour les ID et les styles.
// Aucun nouveau Deck, accès IPC ou écouteur de commande.
export function preview(board, dialog) {
  const host = dialog.querySelector('.previewHost')
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.href = 'deck.css'
  const html = document.documentElement.cloneNode(false)
  const body = document.createElement('body')
  body.inert = true
  body.style.cssText =
    'display:block;width:100%;height:100%;min-width:0;min-height:0;margin:0;padding:0;overflow:hidden'
  const copy = board.cloneNode(true)
  copy.querySelectorAll('.grip,.alignment,.marquee').forEach((el) => el.remove())
  copy
    .querySelectorAll('.selected,.linked,.fixedTile,.multiSelected')
    .forEach((el) => el.classList.remove('selected', 'linked', 'fixedTile', 'multiSelected'))
  copy.style.cssText = 'width:100%;height:100%;margin:0'
  body.append(copy)
  html.append(body)
  const extra = css.cloneNode(false)
  extra.href = 'studio.css'
  const pilot = css.cloneNode(false)
  pilot.href = 'pilot.css'
  const tableau = css.cloneNode(false)
  tableau.href = 'tableau.css'
  root.replaceChildren(css, extra, pilot, tableau, html)
  const select = dialog.querySelector('select')
  function fit() {
    const [w, h] = select.value.split('x').map(Number)
    const scale = Math.min(host.clientWidth / w, host.clientHeight / h)
    html.style.cssText +=
      ';position:absolute;display:block;left:50%;top:50%;width:' +
      w +
      'px;height:' +
      h +
      'px;transform:translate(-50%,-50%) scale(' +
      scale +
      ')'
  }
  select.onchange = fit
  window.addEventListener('resize', fit)
  dialog.onclose = () => {
    window.removeEventListener('resize', fit)
    root.replaceChildren()
  }
  dialog.showModal()
  fit()
}
