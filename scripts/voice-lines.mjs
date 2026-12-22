// Phrases à enregistrer pour les voix livrées, lues par make-voices.py.
import { makeT } from '../src/renderer/src/lib/i18n.js'
import { shipLines } from '../src/shared/shipVoice.js'

console.log(
  JSON.stringify(Object.fromEntries(['fr', 'en'].map((lang) => [lang, [...shipLines(makeT(lang), lang)]])))
)
