import { dictionary } from './deckVoice.js'

export const format = 'lira-voice-1'
export const standard = ['Commande acceptée.', 'Commande non envoyée.', 'Commande non confirmée.']
const rejected = new Set([
  'Action inconnue',
  'Indisponible dans ce contexte',
  'Maintien non autorisé',
  'Action bloquée par le jeu',
  'Échec de la commande'
])
export function outcome(message) {
  if (message === 'Action acceptée') return 'accepted'
  if (rejected.has(message)) return 'refused'
  if (['Résultat inconnu', 'Réponse absente ou action refusée'].includes(message)) return 'unknown'
  return 'blocked'
}

function lines(values, max, length) {
  if (
    !Array.isArray(values) ||
    values.length > max ||
    values.some((v) => typeof v !== 'string' || !v.trim() || v.length > length || /[\u0000-\u001f<>]/.test(v))
  )
    throw Error('Variantes invalides ou trop longues.')
  const clean = values.map((v) => v.trim())
  if (clean.length !== new Set(clean).size) throw Error('Chaque variante doit être différente.')
  return clean
}

// Les profils ne transportent aucune autorisation, donnée du vaisseau ou option d’activation.
export function cleanRows(rows) {
  dictionary(rows)
  return rows.map(({ action, phrase, aliases = [], accepted = [], refused = [] }) => ({
    action,
    phrase: phrase.trim(),
    aliases: lines(aliases, 11, 120),
    accepted: lines(accepted, 6, 180),
    refused: lines(refused, 6, 180)
  }))
}
export function imported(text) {
  if (text.length > 512000) throw Error('Fichier trop volumineux.')
  const data = JSON.parse(text)
  if (data?.format !== format) throw Error('Format vocal incompatible.')
  return mergeRows(cleanRows(data.rows))
}
export function exported(rows) {
  return JSON.stringify({ format, rows: cleanRows(rows) }, null, 2)
}
export function mergeRows(...layers) {
  const merged = new Map()
  for (const rows of layers) for (const row of rows) merged.set(row.action, row)
  const result = [...merged.values()]
  dictionary(result)
  if (new Set(result.flatMap((r) => [...(r.accepted || []), ...(r.refused || [])])).size > 96)
    throw Error('Limite de 96 réponses vocales distinctes par profil actif.')
  return result
}
export function localRows(profiles, slot, model = '') {
  return profiles.find((p) => p.slot === slot && p.model === model)?.rows || []
}
export function effective(profiles, slot, model) {
  return mergeRows(
    localRows(profiles, 0),
    slot ? localRows(profiles, slot) : [],
    slot && model ? localRows(profiles, slot, model) : []
  )
}
export function replaceProfile(profiles, slot, model, rows) {
  const next = profiles.filter((p) => p.slot !== slot || p.model !== model)
  if (rows.length) next.push({ slot, model, rows: cleanRows(rows) })
  for (const p of next) effective(next, p.slot, p.model)
  return next
}
export function chooseLine(row, result, last) {
  const kind = outcome(result)
  const options = row?.[kind]
  if (!Array.isArray(options) || !options.length)
    return standard[kind === 'accepted' ? 0 : kind === 'blocked' ? 1 : 2]
  const index = (last.get(row.action + ':' + kind) ?? -1) + 1
  last.set(row.action + ':' + kind, index % options.length)
  return options[index % options.length]
}
