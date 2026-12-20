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
