export const metrics = {
  shield: ['Bouclier global', '%'],
  speed: ['Vitesse', 'm/s'],
  altitude: ['Altitude mer', 'm'],
  hydrogen: ['Hydrogène consommé', 'pts'],
  quantum: ['Quantique consommé', 'pts'],
  damage: ['Dégâts cumulés', 'pts']
}

export function flightCurve(flight, key) {
  // D’anciens vols ont enregistré l’altitude démesurée que le jeu envoie dans l’espace.
  const usable = (v) => Number.isFinite(v) && (key !== 'altitude' || Math.abs(v) < 1e6)
  const values = flight.samples.map((s) => s[key]).filter(usable)
  if (!values.length) return null
  const low = Math.min(0, ...values),
    high = Math.max(1, key === 'shield' ? 100 : 0, ...values)
  let path = '',
    gap = true
  for (const s of flight.samples) {
    const value = s[key]
    if (!usable(value)) {
      gap = true
      continue
    }
    const x = (s.at / Math.max(1, flight.duration)) * 600
    const y = 100 - ((value - low) * 100) / (high - low)
    path +=
      (gap || s.gap || s.breaks?.includes?.(key) ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2) + 'h.1'
    gap = false
  }
  return { path, low, high }
}

export function fleetStats(flights) {
  const groups = new Map()
  for (const flight of flights) {
    const key = flight.model
    const item = groups.get(key) ?? {
      model: key,
      count: 0,
      duration: 0,
      maxSpeed: null,
      hydrogen: null,
      quantum: null,
      damage: null
    }
    groups.set(key, item)
    item.count++
    item.duration += flight.duration
    if (Number.isFinite(flight.maxSpeed)) item.maxSpeed = Math.max(item.maxSpeed ?? 0, flight.maxSpeed)
    for (const key of ['hydrogen', 'quantum', 'damage']) {
      if (Number.isFinite(flight[key])) item[key] = (item[key] ?? 0) + flight[key]
    }
  }
  return [...groups.values()].sort((a, b) => b.duration - a.duration)
}
