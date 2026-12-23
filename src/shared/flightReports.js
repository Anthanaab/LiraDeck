import { spokenAction } from './deckVoice.js'
import { shieldFaces } from './flightAlerts.js'

export const questions = {
  status: [
    'fais-moi un rapport de situation',
    'rapport de situation',
    'état du vaisseau',
    'bilan de vol',
    'quel est l’état de mon vaisseau',
    'comment va mon vaisseau'
  ],
  fuel: [
    'combien de carburant il me reste',
    'combien de carburant me reste-t-il',
    'niveau de carburant',
    'carburant restant'
  ],
  shields: ['état des boucliers', 'état du bouclier', 'comment sont les boucliers'],
  range: [
    'quelle est notre autonomie',
    'autonomie restante',
    'quelle est mon autonomie',
    'combien de temps je peux encore voler',
    'combien de temps puis-je encore voler'
  ],
  impacts: ['résume-moi les derniers impacts', 'derniers impacts', 'combien d’impacts avons-nous reçus'],
  approach: ['rapport d’approche', 'état du train', 'hauteur radar']
}
const words = new Map(
  Object.entries(questions).flatMap(([key, lines]) =>
    lines.map((line) => [line.replace(/[’'-]/gu, ' '), key])
  )
)
const displayWords = new Map()
for (const [i, name] of ['un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit'].entries())
  for (const n of [name, String(i + 1)])
    for (const device of ['l écran', 'le cockpit'])
      displayWords.set('affiche l ingénierie sur ' + device + ' ' + n, i + 1)
// Phrases des questions, pour le moteur qui n’entend que ce qu’on lui annonce.
export const questionPhrases = [...words.keys(), ...displayWords.keys()].filter((line) => !/\d/u.test(line))
export function displayIntent(wake, text) {
  return spokenAction(displayWords, wake, text)
}
export function reportIntent(wake, text) {
  return spokenAction(words, wake, text)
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
    case 'impacts': {
      const summary = d.recentImpacts
      if (!summary) line = 'Historique des impacts indisponible.'
      else if (!summary.count) line = 'Aucun impact détecté sur la période observée.'
      else {
        const last = shieldFaces[summary.face]
        line =
          (summary.count === 256 ? 'Au moins ' : '') +
          summary.count +
          (summary.count === 1 ? ' impact détecté' : ' impacts détectés') +
          ' dans la dernière minute. '
        line += last ? 'Dernière face probable, ' + last + '.' : 'Dernière face indéterminée.'
      }
      break
    }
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

// Phrases des bilans enregistrées avec les voix livrées, toujours en français.
export const reportLines = [
  'Simulation.',
  'Télémétrie indisponible. Vérifie la liaison.',
  'Réservoir d’hydrogène vide.',
  'Autonomie inconnue. Il faut au moins trente secondes de consommation mesurable.',
  'Historique des impacts indisponible.',
  'Aucun impact détecté sur la période observée.',
  ...['Intégrité', 'Hydrogène', 'Carburant quantique', ...shieldFaces.map((face) => 'Bouclier ' + face)].flatMap(
    (name) => [name + ' {niveau} %.', name + ' indisponible.']
  )
]
