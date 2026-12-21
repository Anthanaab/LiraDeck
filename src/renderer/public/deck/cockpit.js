import { cell, maxCards, minWidth, minHeight, nextCell } from './layout.js'
export function uniqueName(input, entries) {
  const name = input.trim().slice(0, 36) || 'Mon cockpit'
  const used = new Set(entries.map((item) => item.name.trim().toLocaleLowerCase('fr')))
  if (!used.has(name.toLocaleLowerCase('fr'))) return name
  for (let i = 2; ; i++) {
    const suffix = ' (' + i + ')'
    const candidate = name.slice(0, 36 - suffix.length) + suffix
    if (!used.has(candidate.toLocaleLowerCase('fr'))) return candidate
  }
}
export function archiveImages(config) {
  return {
    wallpaper: config.wallpaper,
    icons: config.pages.map((row) => row.map((button) => button.picture ?? null))
  }
}
// Seuls les WebP réencodés par l'éditeur sont admis. Aucun lien externe.
export function restoreImages(layout, images) {
  function image(value) {
    if (typeof value !== 'string' || !/^data:image\/webp;base64,UklGR[a-zA-Z0-9+/]+=*$/.test(value))
      throw Error('Image invalide')
    const bytes = atob(value.slice('data:image/webp;base64,'.length))
    if (bytes.slice(0, 4) !== 'RIFF' || bytes.slice(8, 12) !== 'WEBP' || bytes.slice(12, 15) !== 'VP8')
      throw Error('Image invalide')
    return value
  }
  if (images?.wallpaper) layout.wallpaper = image(images.wallpaper)
  layout.pages.forEach((row, i) =>
    row.forEach((button, j) => {
      const icon = images?.icons?.[i]?.[j]
      if (icon) button.picture = image(icon)
    })
  )
}
export const fonts = { theme: 'Du thème', mono: 'Console', sans: 'Sans sérif', narrow: 'Condensée' }
export function allScreens(detail) {
  if (detail.screens) return detail.screens
  detail.center ??= { source: 6, color: 'blue', style: 'Arc' }
  return [...detail.hud, detail.center, ...(detail.extra ?? [])]
}
export function addScreen(detail, item) {
  if (allScreens(detail).length >= maxCards) return false
  const visible = detail.boxes.filter((_, i) => !detail.hidden?.includes(i))
  let box = detail.grid ? nextCell(detail, true) : null
  if (detail.grid && !box) return false
  for (const [w, h] of [
    [25, 32],
    [17, 22]
  ]) {
    for (let y = 0; y <= 100 - h && !box; y += 1)
      for (let x = 0; x <= 100 - w; x += 1) {
        if (visible.every((r) => x + w <= r.x || x >= r.x + r.w || y + h <= r.y || y >= r.y + r.h)) {
          box = { x, y, w, h }
          break
        }
      }
    if (box) break
  }
  if (!box) {
    const part = visible
      .filter((b) => !b.locked && (b.w >= 2 * minWidth || b.h >= 2 * minHeight))
      .sort((a, b) => b.w * b.h - a.w * a.h)[0]
    if (!part) return false
    const vertical = part.w < 2 * minWidth || (part.h >= 2 * minHeight && part.h > part.w * 1.35)
    if (vertical) {
      part.h /= 2
      box = { ...part, y: part.y + part.h }
    } else {
      part.w /= 2
      box = { ...part, x: part.x + part.w }
    }
  }
  const list = detail.screens ?? (detail.extra ??= [])
  list.push(structuredClone(item))
  detail.boxes.push(box)
  return true
}
export function gridLayout(count, total, format) {
  if (!total) return []
  const cols = Math.max(
    Math.ceil(total / 12),
    Math.min(16, Math.ceil(Math.sqrt(total * (format === 'portrait' ? 0.6 : format === 'wide' ? 2.4 : 1.55))))
  )
  const rows = Math.ceil(total / cols)
  return Array.from({ length: total }, (_, i) => {
    const j = i < count ? i + total - count : i - count
    return cell(cols, rows, j)
  })
}
// Les pages historiques gardent leurs trois emplacements tant qu’ils existent.
// Après le retrait d’un emplacement de base, la liste libre peut même être vide.
export function removeScreen(detail, index) {
  const box = detail.boxes[index]
  if (!box || box.locked || !Number.isInteger(index)) return false
  const screens = allScreens(detail)
  const offset = index - (detail.boxes.length - screens.length)
  if (offset < 0 || !screens[offset]) return false
  if (!detail.screens && offset >= 3) detail.extra.splice(offset - 3, 1)
  else {
    screens.splice(offset, 1)
    detail.screens = screens
    delete detail.hud
    delete detail.center
    delete detail.extra
  }
  detail.boxes.splice(index, 1)
  detail.hidden = detail.hidden?.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i))
  return true
}
export const procedures = [
  [
    'Démarrage',
    ['Réacteurs actifs', 'reactors', true],
    ['Survie active', 'support', true],
    ['Refroidissement', 'coolers', true],
    ['Portes fermées', 'doors', false],
    ['Poste prêt']
  ],
  [
    'Décollage',
    ['Autorisation reçue'],
    ['Zone dégagée'],
    ['Moteurs actifs', 'engines', true],
    ['Générateurs actifs', 'generators', true],
    ['Train rentré', 'gear', 'rentré']
  ],
  [
    'Atterrissage',
    ['Autorisation reçue'],
    ['Zone dégagée'],
    ['Train sorti', 'gear', 'sorti'],
    ['Vaisseau posé', 'landed', true],
    ['Moteurs coupés', 'engines', false]
  ]
]
export function stepState([, field, want], data) {
  if (!field) return 'manual'
  const value = field === 'gear' || field === 'landed' ? data?.approach?.[field] : data?.indicators?.[field]
  return value == null ? 'unknown' : value === want ? 'ok' : 'waiting'
}
export function checklist(body, check, interactive) {
  const [title, ...steps] = procedures[check.phase]
  body.replaceChildren()
  body.classList.add('procedure')
  function add(text, fn) {
    const el = document.createElement(interactive && fn ? 'button' : 'span')
    el.textContent = text
    if (interactive && fn) el.onclick = fn
    body.append(el)
    return el
  }
  const refresh = () => {
    const saved = body.data
    checklist(body, check, interactive)
    body.update(saved)
  }
  add(title + ' ⇄', () => {
    check.phase = (check.phase + 1) % procedures.length
    refresh()
  })
  const manual = check.done[check.phase]
  const nodes = steps.map(([label, field], i) =>
    add(
      label,
      field
        ? null
        : () => {
            if (!manual.delete(i)) manual.add(i)
            body.update(body.data)
          }
    )
  )
  const reset = add('Réinitialiser', () => {
    manual.clear()
    body.update(body.data)
  })
  body.update = (data) => {
    body.data = data
    let count = 0
    steps.forEach((step, i) => {
      const state = stepState(step, data)
      const auto = state !== 'manual',
        ok = auto ? state === 'ok' : manual.has(i)
      if (ok) count++
      const node = nodes[i]
      node.dataset.ok = ok
      node.textContent =
        (ok ? '✓ ' : state === 'unknown' ? '— ' : '○ ') +
        step[0] +
        (auto ? (state === 'unknown' ? ' · inconnu' : ' · auto') : ' · manuel')
      if (!auto) node.setAttribute('aria-pressed', ok)
    })
    reset.textContent = 'Réinitialiser · ' + count + '/' + steps.length
  }
}
