// Applique les règles regex à un texte.
//  - role  : 'user' ou 'assistant' (source du message)
//  - phase : 'display' (rendu) ou 'prompt' (contexte envoyé à l'IA)
// Chaque règle cible une source (user/ai) et une phase (affichage/contexte),
// indépendamment — comme dans SillyTavern.
export function applyRegex(text, role, phase, rules) {
  if (typeof text !== 'string' || !Array.isArray(rules)) return text
  let out = text
  for (const r of rules) {
    if (!r || !r.enabled || !r.find) continue
    const targetOk = role === 'user' ? r.targets?.user : r.targets?.ai
    if (!targetOk) continue
    const phaseOk = phase === 'display' ? r.affects?.display : r.affects?.prompt
    if (!phaseOk) continue
    try {
      const re = new RegExp(r.find, r.flags || 'g')
      out = out.replace(re, r.replace ?? '')
    } catch {
      // motif invalide : on ignore cette règle
    }
  }
  return out
}
