import { fits, minWidth, minHeight, cell, grids } from './layout.js'

export const studioChannel = 'lira-atelier-v1'
export const rates = [4, 8, 10, 16]
export const shapes = { square: 'Carré', round: 'Arrondi', hex: 'Hexagonal', industrial: 'Industriel' }
export function appearance(b) {
  const clean = {}
  for (const prop of ['activeColor', 'idleColor', 'blockedColor'])
    if (typeof b[prop] === 'string' && /^#[a-f0-9]{6}$/i.test(b[prop])) clean[prop] = b[prop]
  if (typeof b.shape === 'string' && Object.hasOwn(shapes, b.shape)) clean.shape = b.shape
  if (['soft', 'relay', 'digital', 'mute'].includes(b.sound)) clean.sound = b.sound
  for (const prop of ['opacity', 'glow', 'volume'])
    if (Number.isInteger(b[prop]) && b[prop] >= 0 && b[prop] <= 100) clean[prop] = b[prop]
  return clean
}
export function resizeGroup(boxes, indices, dx, dy) {
  const group = indices.map((i) => boxes[i])
  function scale(axis, size, delta, minimum) {
    const start = Math.min(...group.map((b) => b[axis]))
    const span = Math.max(...group.map((b) => b[axis] + b[size])) - start
    const ratio = Math.min(
      (100 - start) / span,
      Math.max(...group.map((b) => minimum / b[size]), 1 + delta / span)
    )
    return (b) => ({ [axis]: start + (b[axis] - start) * ratio, [size]: b[size] * ratio })
  }
  const x = scale('x', 'w', dx, minWidth),
    y = scale('y', 'h', dy, minHeight)
  return group.map((b) => ({ ...b, ...x(b), ...y(b) }))
}

export function overlaps({ boxes, hidden }) {
  const found = new Set()
  boxes.forEach((b, i) => {
    if (hidden?.includes(i)) return
    for (let j = 0; j < i; j++) if (!hidden?.includes(j) && !fits(b, boxes[j])) found.add(i).add(j)
  })
  return found
}
// Never partially move a selection or change the order of its controls.
export function arrangeSelection(detail, selected, op) {
  const { boxes, hidden } = detail
  const indices = [...new Set(selected)].filter((i) => boxes[i] && !hidden?.includes(i))
  const next = boxes.map((b) => ({ ...b }))
  if (op === 'resolve') {
    const occupied = next.filter((b, i) => b.locked && !hidden?.includes(i))
    if (overlaps({ boxes: occupied }).size) return false
    const cols = detail.grid || 16,
      rows = grids[cols]
    const pending = []
    next.forEach((b, i) => {
      if (b.locked || hidden?.includes(i)) return
      if (occupied.every((other) => fits(b, other))) occupied.push(b)
      else pending.push(b)
    })
    for (const b of pending) {
      let found
      for (let i = 0; i < cols * rows; i++) {
        const { x, y } = cell(cols, rows, i)
        const candidate = { ...b, x, y }
        if (
          x + b.w <= 100.00001 &&
          y + b.h <= 100.00001 &&
          occupied.every((other) => fits(candidate, other))
        ) {
          found = candidate
          break
        }
      }
      if (!found) return false
      occupied.push(Object.assign(b, found))
    }
  } else {
    if (!indices.length || indices.some((i) => boxes[i].locked)) return false
    if (['front', 'back'].includes(op)) {
      const order = next
        .map((_, i) => i)
        .sort(
          (a, b) =>
            (Number(indices.includes(a)) - Number(indices.includes(b))) * (op === 'front' ? 1 : -1) ||
            (next[a].z || 0) - (next[b].z || 0)
        )
      order.forEach((i, z) => (next[i].z = z + 1))
    } else {
      const [axis, size] = ['left', 'spaceX'].includes(op) ? ['x', 'w'] : ['y', 'h']
      const group = indices.map((i) => next[i]).sort((a, b) => a[axis] - b[axis])
      if (group.length < 2) return false
      let start = group[0][axis]
      const end = Math.max(...group.map((b) => b[axis] + b[size]))
      const gap = (end - start - group.reduce((n, b) => n + b[size], 0)) / (group.length - 1)
      const spacing = op.startsWith('space')
      if (spacing && gap < -1e-8) return false
      for (const b of group) {
        b[axis] = start
        if (spacing) start += b[size] + gap
      }
    }
  }
  detail.boxes = next
  return true
}
