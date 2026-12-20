// Ne jamais rapprocher deux verbes par similarité ou rechercher un fragment.
export function phraseKey(text) {
  if (typeof text !== 'string' || text.length > 120) return ''
  const key = text
    .normalize('NFC')
    .toLowerCase()
    .trim()
    .replace(/[.!?…]+$/u, '')
    .replace(/[’'‐‑–-]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  return /^[\p{L}\p{M}\p{N} ]+$/u.test(key) ? key : ''
}

export function dictionary(rows) {
  if (!Array.isArray(rows) || rows.length > 2048) throw Error('Liste vocale invalide.')
  const words = new Map(),
    actions = new Set()
  for (const row of rows) {
    const key = phraseKey(row?.phrase)
    if (
      !key ||
      !key.match(/\p{L}/u) ||
      typeof row?.action !== 'string' ||
      !/^[a-z0-9_][a-z0-9_.:-]{0,159}$/i.test(row.action)
    )
      throw Error('Vérifie la phrase et l’identifiant de l’action.')
    if (words.has(key)) throw Error('Cette phrase est déjà associée à une action.')
    if (actions.has(row.action)) throw Error('Cette action possède déjà une phrase.')
    words.set(key, row.action)
    actions.add(row.action)
  }
  return words
}

// Le mot doit précéder la phrase entière. Whisper insère souvent une virgule
// après une interpellation. Ne rien supprimer au milieu d'une commande.
export function wakeKey(value) {
  if (typeof value !== 'string') return ''
  const word = value.normalize('NFC').trim().toLowerCase()
  return /^[\p{L}][\p{L}\p{M}\p{N}]{0,31}$/u.test(word) ? word : ''
}

export function chatIntent(words, wake, text) {
  if (typeof text !== 'string' || !wakeKey(wake)) return null
  const head = text
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .match(/^([\p{L}\p{M}\p{N}]+)(?:\s*[,.:!?]\s*|\s+|$)(.*)$/su)
  if (!head || head[1] !== wakeKey(wake)) return null
  const key = phraseKey(head[2])
  if (words.has(key)) return { action: words.get(key) }
  // Une consigne suivie de mots supplémentaires ne doit pas devenir
  // une commande générique du chat par correspondance de préfixe.
  const loose = head[2].replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
  for (const name of words.keys()) {
    if (loose === name || loose.startsWith(name + ' ') || (loose && name.startsWith(loose + ' ')))
      return { action: null }
  }
  return null
}
