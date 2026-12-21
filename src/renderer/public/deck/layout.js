// Géométrie relative à la surface utile, indépendante de la résolution.
export function initialBoxes() {
  return [
    ...Array.from({ length: 6 }, (_, i) => ({ x: i * 16.85, y: 65, w: 15.75, h: 35 })),
    { x: 0, y: 0, w: 25, h: 62 },
    { x: 75, y: 0, w: 25, h: 62 },
    { x: 26.2, y: 0, w: 47.6, h: 62 }
  ]
}
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
// La grille la plus dense compte 12 colonnes et 8 lignes.
const minWidth = 100 / 12
export function transform(box, dx, dy, resize, snap = false) {
  const { x, y, w, h } = box
  if (snap && (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35)) {
    const align = (v, delta) => Math.round((v + delta) / 2) * 2 - v
    dx = align(resize ? w : x, dx)
    dy = align(resize ? h : y, dy)
  }
  return resize
    ? { x, y, w: clamp(w + dx, minWidth, 100 - x), h: clamp(h + dy, 12, 100 - y) }
    : { x: clamp(x + dx, 0, 100 - w), y: clamp(y + dy, 0, 100 - h), w, h }
}
export function validBox(b) {
  return (
    b &&
    [b.x, b.y, b.w, b.h].every(Number.isFinite) &&
    b.x >= 0 &&
    b.y >= 0 &&
    b.w >= minWidth &&
    b.h >= 12 &&
    b.x + b.w <= 100.001 &&
    b.y + b.h <= 100.001
  )
}

export function prepareLayout(layout, names) {
  if (!layout.details) {
    layout.details = layout.pages.map((_, i) => ({
      name: names[i],
      hud: structuredClone(layout.hud),
      boxes: initialBoxes()
    }))
    delete layout.hud
  }
  return localLayout(layout)
}

export function pack(count) {
  if (count === 6) return initialBoxes()
  const columns = Math.max(1, Math.min(10, Math.max(Math.min(6, count), Math.ceil(Math.sqrt(count * 2)))))
  const rows = Math.max(1, Math.ceil(count / columns))
  const top = Math.max(25, Math.min(65, 100 - rows * 15))
  const buttons = Array.from({ length: count }, (_, i) => ({
    x: ((i % columns) * 100) / columns,
    y: top + (Math.floor(i / columns) * (100 - top)) / rows,
    w: 100 / columns - 1,
    h: (100 - top) / rows - 1
  }))
  return [
    ...buttons,
    ...initialBoxes()
      .slice(-3)
      .map((b) => ({ ...b, h: top - 2 }))
  ]
}
export function changeButtons(layout, page, index, item) {
  const row = layout.pages[page],
    d = layout.details[page]
  const automatic = item && !d.screens && JSON.stringify(d.boxes) === JSON.stringify(pack(row.length))
  if (item) {
    const b = { x: 40, y: 40, w: 16, h: 18 }
    outer: for (let y = 0; y <= 82; y += 2)
      for (let x = 0; x <= 84; x += 2) {
        if (
          d.boxes.every(
            (r, i) =>
              d.hidden?.includes(i) || x >= r.x + r.w || x + b.w <= r.x || y >= r.y + r.h || y + b.h <= r.y
          )
        ) {
          b.x = x
          b.y = y
          break outer
        }
      }
    row.splice(index, 0, item)
    d.boxes.splice(index, 0, b)
    d.hidden = (d.hidden || []).map((i) => (i >= index ? i + 1 : i))
  } else {
    row.splice(index, 1)
    d.boxes.splice(index, 1)
    d.hidden = (d.hidden || []).filter((i) => i !== index).map((i) => (i > index ? i - 1 : i))
  }
  if (automatic) d.boxes = pack(row.length)
}

// Ne jamais réactiver une ancienne liaison, même sous un sélecteur ou une molette.
export function localLayout(value) {
  if (!value || typeof value !== 'object') return value
  const legacy = value.localActions !== 1
  value.localActions = 1
  const stack = [value]
  while (stack.length) {
    const node = stack.pop()
    if (
      legacy ||
      'manualKey' in node ||
      String(node.gameAction).startsWith('@key:') ||
      'method' in node ||
      'chord' in node ||
      'key' in node ||
      'mode' in node
    ) {
      delete node.gameAction
      delete node.manualKey
    }
    for (const key of [
      'key',
      'chord',
      'mode',
      'method',
      'shieldBindings',
      'energy',
      'bindings',
      'usb',
      'lan',
      'devices',
      'shortcuts'
    ])
      delete node[key]
    for (const child of Object.values(node)) if (child && typeof child === 'object') stack.push(child)
  }
  return value
}

// Les trois MFD de base suivent les boutons dans boxes. Les formats ne changent
// ni les affectations ni l'ordre des éléments dans le profil.
export function arrange(n, format) {
  if (format !== 'portrait' && format !== 'wide') return pack(n)
  const vertical = format === 'portrait'
  const columns = vertical ? Math.max(3, Math.ceil(n / 5)) : Math.max(6, Math.ceil(n / 5))
  const rows = Math.max(1, Math.ceil(n / columns))
  const top = Math.min(vertical ? 60 : 66, 100 - rows * 13)
  const row = (100 - top) / rows
  const gap = 1
  const pads = Array.from({ length: n }, (_, i) => ({
    x: ((i % columns) * 100) / columns,
    y: top + Math.floor(i / columns) * row,
    w: 100 / columns - gap,
    h: row - gap
  }))
  const split = Math.max(12, (top - 2) * 0.45)
  return pads.concat(
    vertical
      ? [
          { x: 0, y: top - split - 1, w: 49, h: split },
          { x: 51, y: top - split - 1, w: 49, h: split },
          { x: 0, y: 0, w: 100, h: top - split - 2 }
        ]
      : [
          { x: 0, y: 0, w: 31, h: top - 2 },
          { x: 69, y: 0, w: 31, h: top - 2 },
          { x: 32, y: 0, w: 36, h: top - 2 }
        ]
  )
}

// Aimantation des bords et des centres dans l'espace relatif du panneau.
export function moveCluster(boxes, indices, hidden, dx, dy, snap) {
  const members = indices.map((i) => boxes[i])
  const others = boxes.filter((_, i) => !indices.includes(i) && !hidden?.includes(i))
  function shift(axis, size, delta) {
    const min = Math.min(...members.map((b) => b[axis]))
    const max = Math.max(...members.map((b) => b[axis] + b[size]))
    if (snap && Math.abs(delta) > 0.35) {
      let best = 1.05
      let aligned
      for (const ratio of [0, 1, 0.5]) {
        const edge = min + (max - min) * ratio
        for (const other of others) {
          const offset = other[axis] + other[size] * ratio - edge
          const distance = Math.abs(offset - delta)
          if (distance < best) {
            best = distance
            aligned = offset
          }
        }
      }
      delta = aligned ?? Math.round((min + delta) / 2) * 2 - min
    }
    return clamp(delta, -min, 100 - max)
  }
  const x = shift('x', 'w', dx),
    y = shift('y', 'h', dy)
  return indices.map((i) => ({ ...boxes[i], x: boxes[i].x + x, y: boxes[i].y + y }))
}
