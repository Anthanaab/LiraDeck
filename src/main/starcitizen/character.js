// Projection locale du personnage. Aucun identifiant, contrat ni lieu.
const finite = (n) => (Number.isFinite(n) ? n : null)
const positive = (n) => (Number.isFinite(n) && n >= 0 ? n : null)
function percent(gauge) {
  const max = positive(gauge?.limit)
  const value = positive(gauge?.value)
  return max && value !== null && value <= max ? (100 * value) / max : null
}

export function characterView(actor) {
  const motion = actor?.state?.motion
  if (motion !== 1 && motion !== 2) return null
  const body = actor.body
  const air = actor.air
  return {
    mode: motion === 1 ? 'À pied' : 'EVA',
    health: percent(body?.health),
    oxygen: percent(body?.oxygen),
    food: percent(body?.food),
    water: percent(body?.water),
    temperature: finite(body?.temperature?.value),
    pulse: positive(body?.pulse),
    gravity: positive(body?.gravity),
    pressure: positive(body?.pressure),
    intoxication: [0, 1, 2, 3].includes(body?.intoxication) ? body.intoxication : null,
    outside: finite(air?.outside),
    radiation: positive(air?.radiation),
    breathable: typeof air?.breathable === 'boolean' ? air.breathable : null
  }
}

// Démonstration : chaque posture à son tour, trois secondes chacune.
const poses = [
  {},
  { walking: true },
  { walking: true, running: true },
  { armed: true },
  { walking: true, armed: true },
  { crouched: true, armed: true },
  { crouched: true },
  { walking: true, crouched: true }
]
export function demoPosture(elapsed) {
  const step = poses[Math.floor(Math.max(0, elapsed) / 3000) % poses.length]
  return { walking: false, running: false, crouched: false, armed: false, ...step }
}

export function demoCharacter(mode) {
  const eva = mode === 'EVA'
  const gauge = (value) => ({ value, limit: 100 })
  return {
    state: { motion: eva ? 2 : 1 },
    body: {
      health: gauge(94),
      oxygen: gauge(eva ? 95 : 98),
      food: gauge(72),
      water: gauge(63),
      temperature: { value: 36.8 },
      pulse: eva ? 92 : 76,
      gravity: eva ? 0 : 0.96,
      pressure: eva ? 0 : 1.01,
      intoxication: 0
    },
    air: { outside: eva ? -84 : 18.4, radiation: 0, breathable: !eva }
  }
}
