// Trames décodées, sans transport. Une nouvelle connexion repart de null.
const ratio = value => Number.isFinite(value) && value >= 0 && value <= 1 ? value : null

export function receiveFuel(previous, frame, now) {
  const sequence = frame?.header?.sequence
  if (sequence == null || (previous && BigInt(sequence) <= previous.sequence)) return previous
  const instruments = frame.vehicle?.flight?.instruments
  return {
    sequence: BigInt(sequence),
    received: now,
    // Float proto3 sans présence : zéro implicite seulement si le bloc existe.
    hydrogen: instruments ? ratio(instruments.hydrogen_fuel === undefined ? 0 : instruments.hydrogen_fuel) : null,
    quantum: ratio(instruments?.quantum_fuel)
  }
}

export function fuelView(sample, now) {
  const empty = { hydrogen: null, quantum: null }
  if (!sample) return { ...empty, status: 'Déconnecté' }
  if (now - sample.received >= 2000) return { ...empty, status: 'Données périmées' }
  const { hydrogen, quantum } = sample
  return { hydrogen, quantum, status: hydrogen == null && quantum == null ? 'Sans données' : 'Flux actif' }
}
