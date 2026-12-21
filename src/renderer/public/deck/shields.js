export const directions = ['Avant', 'Arrière', 'Gauche', 'Droite', 'Centre · rééquilibrer']

// Les quadrants suivent l'ordre de la télémétrie, pas celui des angles.
export function sectors(count) {
  if (count === 1)
    return [
      {
        index: 0,
        angle: 0,
        name: 'Bulle',
        short: '',
        arc: 'M0 -135 A135 135 0 1 1 0 135 A135 135 0 1 1 0 -135'
      }
    ]
  if (count !== 2 && count !== 4) return []
  return [0, 180, -90, 90].slice(0, count).map((angle, index) => ({
    index,
    angle,
    name: directions[index],
    short: ['AV', 'AR', 'G', 'D'][index],
    // Garder des séparations visibles même à pleine charge, embouts arrondis compris.
    arc: count === 2 ? 'M-134 -15 A135 135 0 0 1 134 -15' : 'M-83 -106 A135 135 0 0 1 83 -106'
  }))
}

// Uniquement pour la démo. Les mesures en jeu proviennent toujours du flux.
export function redistribute(faces, index) {
  const total = faces.reduce((a, b) => a + b, 0)
  if (index === 4) return faces.map(() => total / faces.length)
  const rest = total - faces[index]
  if (!rest) return faces.slice()
  const delta = Math.min(0.1, 1 - faces[index], rest)
  return faces.map((v, i) => (i === index ? v + delta : v * (1 - delta / rest)))
}

export function targetPath(count) {
  return count === 2
    ? 'M-150 -3 A150 150 0 0 1 150 -3 L46 -3 A46 46 0 0 0 -46 -3Z'
    : 'M-104 -108 A150 150 0 0 1 104 -108 L31 -34 A46 46 0 0 0 -31 -34Z'
}
