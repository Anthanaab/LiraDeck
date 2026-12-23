// Mesures partagées par les cartes et les anciens écrans, sans dépendre des profils.
export const powerNames = {
  reactors: 'Réacteurs',
  engines: 'Moteurs',
  weapons: 'Armes',
  coolers: 'Refroidissement',
  support: 'Survie',
  gravity: 'Gravité',
  sensors: 'Capteurs',
  generators: 'Gén. boucliers',
  emitters: 'Émetteurs'
}
export function consumption(series) {
  const last = series.at(-1)
  if (!last) return null
  const first = series.find((s) => last.t - s.t <= 5000)
  const elapsed = last.t - first.t
  if (elapsed < 1000 || first.value < last.value) return null
  return ((first.value - last.value) * 6000000) / elapsed
}
export function clockText(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—'
  const seconds = Math.floor(ms / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export function autonomy(series) {
  if (series.length < 2) return null
  const first = series[0],
    last = series.at(-1),
    dt = (last.t - first.t) / 60000,
    used = first.value - last.value
  if (last.value === 0) return 0
  if (dt < 0.5 || used < 0.0001) return null
  return Math.round((last.value * dt) / used)
}
