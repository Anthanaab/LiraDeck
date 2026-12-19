// Jeu d'émotions PAR DÉFAUT pour les expressions de personnage (panneau de gauche).
// Chaque perso peut définir sa propre liste (persona.emotions) ; sinon on utilise
// celle-ci.
export const EMOTIONS = [
  { key: 'neutral', label: 'Neutre' },
  { key: 'joy', label: 'Joie' },
  { key: 'sad', label: 'Tristesse' },
  { key: 'angry', label: 'Colère' },
  { key: 'surprised', label: 'Surprise' },
  { key: 'love', label: 'Tendresse' },
  { key: 'thinking', label: 'Pensif' },
  { key: 'smug', label: 'Malice' }
]

// Liste d'émotions effective d'un perso : sa liste custom si définie, sinon défaut.
export function emotionsFor(persona) {
  return persona?.emotions?.length ? persona.emotions : EMOTIONS
}
