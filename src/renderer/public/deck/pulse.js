// Courbe illustrative. Le flux fournit une fréquence, sans signal électrique.
// Une seconde vaut 100 unités horizontales et le bord droit correspond au présent.
export function cardiacStrip(bpm) {
  if (!Number.isFinite(bpm) || bpm <= 0) return null
  const period = 6000 / bpm
  // Au-delà de la résolution du tracé, conserver uniquement le nombre.
  if (!Number.isFinite(period) || period < 4 || period > 1e6) return null
  const path = []
  const x = (n) => +(period * n).toFixed(3)
  for (let i = 0; i <= Math.ceil(320 / period) + 1; i++) {
    // Une période se raccorde à la suivante sur la ligne de base.
    path.push(
      'M' + x(i - 0.31) + ' 56',
      'H' + x(i - 0.25),
      'C' + x(i - 0.2) + ' 56 ' + x(i - 0.2) + ' 44 ' + x(i - 0.16) + ' 48',
      'S' + x(i - 0.13) + ' 56 ' + x(i - 0.1) + ' 56',
      'H' + x(i - 0.065),
      'L' + x(i - 0.037) + ' 67 ' + x(i) + ' 7 ' + x(i + 0.039) + ' 85 ' + x(i + 0.073) + ' 56',
      'H' + x(i + 0.125),
      'C' + x(i + 0.21) + ' 56 ' + x(i + 0.2) + ' 30 ' + x(i + 0.26) + ' 39',
      'S' + x(i + 0.31) + ' 56 ' + x(i + 0.38) + ' 56',
      'H' + x(i + 0.69)
    )
  }
  return { path: path.join(' '), offset: (phase) => 320 - (Math.ceil(320 / period) + phase) * period }
}

export function beatPhase(previous, elapsedMs, bpm) {
  if (!Number.isFinite(bpm) || bpm <= 0) return 0
  return (previous + (Math.max(0, elapsedMs) * bpm) / 60000) % 1
}
