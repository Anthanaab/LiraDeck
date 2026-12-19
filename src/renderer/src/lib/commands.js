// Correspondance entre une phrase dictée/tapée et les commandes vocales.

function normalize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // accents
    .replace(/[.,!?;:]/g, ' ') // ponctuation -> espace
    .replace(/\s+/g, ' ')
    .trim()
}

// Renvoie la première commande active dont le mot-clé correspond au texte.
// Correspond si le texte est exactement le mot-clé, ou commence par lui.
export function matchCommand(commands, text) {
  const t = normalize(text)
  if (!t) return null
  for (const cmd of commands || []) {
    if (!cmd.enabled || !cmd.phrase) continue
    const p = normalize(cmd.phrase)
    if (!p) continue
    if (t === p || t.startsWith(p + ' ')) return cmd
  }
  return null
}
