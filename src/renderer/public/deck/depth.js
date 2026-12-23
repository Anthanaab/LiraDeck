// Profondeur par pixel sans dépendance au GPU. Chaque triangle est parcouru
// par lignes horizontales, du haut vers le bas. Le point visible est le plus proche.
export function triangle(buffer, w, h, p, a, b, c, material, light) {
  if (p[a + 1] > p[b + 1]) [a, b] = [b, a]
  if (p[b + 1] > p[c + 1]) [b, c] = [c, b]
  if (p[a + 1] > p[b + 1]) [a, b] = [b, a]
  const top = p[a + 1],
    mid = p[b + 1],
    bottom = p[c + 1]
  const first = Math.max(0, Math.ceil(top)),
    end = Math.min(h, Math.ceil(bottom))
  if (first >= end) return
  const dx = (p[c] - p[a]) / (bottom - top),
    dz = (p[c + 2] - p[a + 2]) / (bottom - top)
  for (let y = first; y < end; y++) {
    const u = y < mid ? a : b,
      v = y < mid ? b : c
    const f = (y - p[u + 1]) / (p[v + 1] - p[u + 1])
    const x0 = p[a] + (y - top) * dx,
      z0 = p[a + 2] + (y - top) * dz
    const x1 = p[u] + (p[v] - p[u]) * f,
      z1 = p[u + 2] + (p[v + 2] - p[u + 2]) * f
    const from = Math.max(0, Math.ceil(Math.min(x0, x1))),
      to = Math.min(w, Math.ceil(Math.max(x0, x1)))
    if (from >= to) continue
    const slope = (z1 - z0) / (x1 - x0)
    let z = z0 + (from - x0) * slope
    for (let i = y * w + from, last = y * w + to; i < last; i++, z += slope) {
      if (z <= buffer[i]) continue
      buffer[i] = z
      if (material) material[i] = light
    }
  }
}

export const empty = -1e6

export const bandFrequency = (scale) => (2 * Math.PI) / Math.max(3.8, Math.min(6.6, scale * 1.41))

// Le personnage et les coques partagent les mêmes bandes courbées et le
// même halo aux angles rasants. 32 est le matériau neutre, 255 une tuyère.
export function shadeScan(depth, frame, scale, t, material, tint) {
  const { width: w, height: h } = frame
  const rgba = frame.data
  const scan = t ? ((t * 0.19) % 1) * 1.32 - 0.16 : -1
  const frequency = bandFrequency(scale)
  rgba.fill(0)
  for (let y = 1; y < h - 1; y++) {
    const sweep = Math.exp(-(((y / h - scan) * 20) ** 2))
    for (let i = y * w + 1, last = (y + 1) * w - 1; i < last; i++) {
      const z = depth[i]
      if (z === empty) continue
      const dx = (depth[i + 1] - depth[i - 1]) * 0.5
      const dy = (depth[i + w] - depth[i - w]) * 0.5
      const normal = 1 / Math.sqrt(1 + dx * dx + dy * dy)
      const edge = 1 - normal
      const rim = edge * (0.42 + 0.58 * edge)
      const key = Math.max(0, (dx * 0.45 + dy * 0.82 + 0.32) * normal)
      const wave = 0.5 + 0.5 * Math.cos((y + 0.145 * z) * frequency)
      const bands = wave * wave * wave * (0.66 + 0.34 * normal)
      const value = material ? material[i] : 32
      const glow = value === 255 ? 1 : 0
      const level = (value - 32) / 330 + 0.12 + key * 0.15 + bands * 0.33 + sweep * 0.12 + rim * 0.76
      const j = i * 4
      const low = 10 + rim * 92 + bands * 26 + sweep * 21 + glow * 143
      const mid = 46 + level * 163 + rim * 64
      const high = 102 + level * 185 + rim * 72
      if (tint) {
        for (let k = 0; k < 3; k++) {
          const c = tint[k]
          rgba[j + k] = c < 0.5 ? low + (mid - low) * 2 * c : mid + (high - mid) * (2 * c - 1)
        }
      } else {
        rgba[j] = low
        rgba[j + 1] = mid
        rgba[j + 2] = high
      }
      rgba[j + 3] = 128 + level * 171
    }
  }
}
