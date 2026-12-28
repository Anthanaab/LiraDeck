// Trames décodées, sans transport. Une nouvelle connexion repart de null.
const ratio = value => Number.isFinite(value) && value >= 0 && value <= 1 ? value : null

// Type annoncé par le jeu : à roues, antigravité ou bateau.
export const onSurface = kind => ['ground', 'gravlev', 'boat'].includes(kind)

export function receiveFuel(previous, frame, now) {
  const sequence = frame?.header?.sequence
  if (sequence == null || (previous && BigInt(sequence) <= previous.sequence)) return previous
  const instruments = frame.vehicle?.flight?.instruments
  const surface = onSurface(frame.vehicle?.kind)
  const hydrogen = instruments ? ratio(instruments.hydrogen_fuel === undefined ? 0 : instruments.hydrogen_fuel) : null
  return {
    sequence: BigInt(sequence),
    received: now,
    // Float proto3 sans présence : zéro implicite seulement si le bloc existe.
    // Sur un véhicule de surface, ce zéro peut dire « pas de réservoir » : ne rien affirmer.
    hydrogen: surface && hydrogen === 0 ? null : hydrogen,
    quantum: ratio(instruments?.quantum_fuel),
    // Un véhicule de surface peut ne transmettre aucun instrument de vol. La liaison reste active.
    surface
  }
}

export function fuelView(sample, now) {
  const empty = { hydrogen: null, quantum: null }
  if (!sample) return { ...empty, status: 'Déconnecté' }
  if (now - sample.received >= 2000) return { ...empty, status: 'Données périmées' }
  const { hydrogen, quantum } = sample
  return { hydrogen, quantum, status: hydrogen == null && quantum == null && !sample.surface ? 'Sans données' : 'Flux actif' }
}
