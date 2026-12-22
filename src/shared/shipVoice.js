import { alertSettings } from './flightAlerts.js'
import { shieldFaces, styles } from './flightPersona.js'
import { standard } from './copilot.js'
import { reportLines } from './flightReports.js'

// Voix livrées avec Lira Deck. Les phrases sont enregistrées d’avance par
// scripts/make-voices.py, donc rien n’est calculé ni envoyé pendant le jeu.
export const shipVoices = {
  ordinateur: ['Ordinateur de bord', 'Nette, avec un léger écho de cabine'],
  intercom: ['Intercom', 'Comme une radio de vaisseau'],
  synthetique: ['Synthétique', 'La plus robotique'],
  doux: ['Vaisseau doux', 'Calme, avec un écho plus ample']
}
export const defaultShipVoice = 'ordinateur'
export const shipVoice = (id) => (Object.hasOwn(shipVoices, id ?? '') ? id : defaultShipVoice)

export const samples = {
  hello: 'Bonjour, voici ma voix.',
  cockpit: 'Attention, le bouclier avant faiblit. On se met à l’abri ?'
}
export const micSample = 'Bonjour, ceci est un test de reconnaissance vocale.'

export function phraseId(text) {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[\s\u00a0\u202f]+/g, ' ')
    .replace(/ %/g, '%')
    .replace(/[\s.!?…,;:]+$/, '')
    .trim()
}

// « Bouclier gauche à 17 % » devient deux extraits : le nom, puis la valeur exacte.
const level = /^(.*?)(?:\s+(?:à|at))?\s+(\d{1,3}|\{niveau\})\s*%[.!?]*$/iu
export function splitLevel(text) {
  const [, name, value] = text.trim().match(level) ?? []
  return name ? { name, value } : null
}

// Liste complète des phrases à enregistrer, dans la langue de `t`.
export function shipLines(t, language) {
  const texts = [
    ...Object.values(alertSettings()).flatMap((row) => row?.text ?? []),
    ...Object.values(styles).flatMap(({ name, ...lines }) => Object.values(lines)),
    ...standard,
    ...Object.values(samples),
    micSample
  ].map((text) => t(text))
  if (language === 'fr') texts.push(...reportLines)
  const lines = new Map()
  for (const text of texts)
    for (const face of text.includes('{face}') ? shieldFaces : ['']) {
      const line = text.replaceAll('{face}', t(face))
      const parts = splitLevel(line)
      // L’article aide la voix à bien articuler « bouclier ».
      const spoken = parts ? parts.name.replace(/^Bouclier/, 'Le bouclier') + ',' : line
      lines.set(phraseId(parts?.name ?? line), spoken)
    }
  // Avec « à », le nombre reste bien plus net que prononcé seul.
  for (let n = 0; n <= 100; n++)
    lines.set(n + '%', language === 'fr' ? 'à ' + n + ' pour cent.' : 'at ' + n + ' percent.')
  return lines
}

// Extraits à enchaîner pour lire un texte, ou null s’il contient autre chose.
export function shipClips(text, has) {
  const one = (line) => {
    const id = phraseId(line)
    if (has(id)) return [id]
    const parts = splitLevel(line)
    const ids = parts ? [phraseId(parts.name), Number(parts.value) + '%'] : []
    return ids.length && ids.every(has) ? ids : null
  }
  const whole = one(text)
  if (whole) return whole
  const clips = (text.match(/[^.!?]+[.!?]*/g) ?? []).filter((line) => line.trim()).map(one)
  return clips.length && clips.every(Boolean) ? clips.flat() : null
}
