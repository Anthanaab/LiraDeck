import { chatIntent } from './deckVoice.js'
import { shieldFaces } from './flightPersona.js'

export const questions = {
  status: ['fais-moi un rapport de situation', 'rapport de situation', 'état du vaisseau', 'bilan de vol'],
  fuel: [
    'combien de carburant il me reste',
    'combien de carburant me reste-t-il',
    'niveau de carburant',
    'carburant restant'
  ],
  shields: ['état des boucliers', 'état du bouclier', 'comment sont les boucliers'],
  range: ['quelle est notre autonomie', 'autonomie restante', 'quelle est mon autonomie'],
  approach: ['rapport d’approche', 'état du train', 'hauteur radar']
}
const words = new Map(
  Object.entries(questions).flatMap(([key, lines]) =>
    lines.map((line) => [line.replace(/[’'-]/gu, ' '), key])
  )
)
export function reportIntent(wake, text) {
  return chatIntent(words, wake, text)?.action ?? null
}
const pct = (n) => (Number.isFinite(n) ? Math.round(n * 100) + ' %' : 'indisponible')
export function flightReport(kind, d) {
  if (d?.status !== 'Flux actif') return 'Télémétrie indisponible. Vérifie la liaison.'
  const prefix = d.simulation ? 'Simulation. ' : ''
  const fuel = 'Hydrogène ' + pct(d.hydrogen) + '. Carburant quantique ' + pct(d.quantum) + '.'
  const shields = 'Bouclier global ' + pct(d.shield ?? (d.faceCount === 1 ? d.faces?.[0] : null)) + '.'
  let line
  switch (kind) {
    case 'status':
      line = 'Intégrité ' + pct(d.health) + '. ' + shields + ' ' + fuel
      break
    case 'fuel':
      line = fuel
      break
    case 'shields':
      line = shields
      if ([2, 4].includes(d.faceCount))
        for (let i = 0; i < d.faceCount; i++)
          line += ' Bouclier ' + shieldFaces[i] + ' ' + pct(d.faces?.[i]) + '.'
      break
    case 'range':
      line =
        d.hydrogen === 0
          ? 'Réservoir d’hydrogène vide.'
          : Number.isFinite(d.rangeMinutes)
            ? 'Autonomie estimée en hydrogène au rythme actuel, ' +
              (d.rangeMinutes ? d.rangeMinutes + ' minutes.' : 'moins d’une minute.')
            : 'Autonomie inconnue. Il faut au moins trente secondes de consommation mesurable.'
      break
    case 'approach': {
      const a = d.approach
      line =
        'Train ' +
        (a?.gear || 'indisponible') +
        '. Hauteur radar ' +
        (Number.isFinite(a?.radar) ? Math.round(a.radar) + ' mètres' : 'indisponible') +
        '. ' +
        (a?.label || '')
      break
    }
    default:
      return ''
  }
  return prefix + line
}
