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
export function transform(box, dx, dy, resize) {
  const { x, y, w, h } = box
  return resize
    ? { x, y, w: clamp(w + dx, 9, 100 - x), h: clamp(h + dy, 12, 100 - y) }
    : { x: clamp(x + dx, 0, 100 - w), y: clamp(y + dy, 0, 100 - h), w, h }
}
export function validBox(b) {
  return (
    b &&
    [b.x, b.y, b.w, b.h].every(Number.isFinite) &&
    b.x >= 0 &&
    b.y >= 0 &&
    b.w >= 9 &&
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
  return layout
}
