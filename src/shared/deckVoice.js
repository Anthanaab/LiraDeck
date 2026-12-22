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
    if (
      !row ||
      !Array.isArray(row.aliases ?? []) ||
      (row.aliases?.length ?? 0) > 11 ||
      typeof row?.action !== 'string' ||
      !/^[a-z0-9_][a-z0-9_.:-]{0,159}$/i.test(row.action)
    )
      throw Error('Vérifie la phrase et l’identifiant de l’action.')

    if (actions.has(row.action)) throw Error('Cette action possède déjà une phrase.')
    for (const text of [row.phrase, ...(row.aliases ?? [])]) {
      const key = phraseKey(text)
      if (!key || !key.match(/\p{L}/u)) throw Error('Phrase invalide. Utilise des lettres et des espaces.')
      if (words.has(key)) throw Error('Doublon vocal « ' + text + ' ». Choisis une autre phrase.')
      words.set(key, row.action)
    }
    actions.add(row.action)
  }
  return words
}

export function wakeKey(value) {
  if (typeof value !== 'string') return ''
  const word = value.normalize('NFC').trim().toLowerCase()
  return /^[\p{L}][\p{L}\p{M}\p{N}]{0,31}$/u.test(word) ? word : ''
}

// Le déclencheur doit rester distinct de la commande, même pour les variantes.
export function chatPhrase(phrase, wake) {
  const key = phraseKey(phrase)
  return key && !key.split(' ').includes(wakeKey(wake)) ? key : ''
}

export function chatIntent(words, wake, text, optionalWake = false) {
  const word = wakeKey(wake)
  if (typeof text !== 'string' || !word) return null
  const line = text
    .normalize('NFC')
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, ' ')
    .replace(/[.!?…]+$/u, '')
    .trim()
  // Whisper peut ponctuer l’interpellation. Ne toucher à aucun mot au milieu.
  const first = line.match(/^([\p{L}\p{M}\p{N}]+)(?: ?[,.:!?] ?| )/u)
  const last = line.match(/(?: ?[,.:!?] ?| )([\p{L}\p{M}\p{N}]+)$/u)
  const prefix = first?.[1] === word
  const suffix = last?.[1] === word
  if (!prefix && !suffix) {
    if (optionalWake !== true) return null
    const key = chatPhrase(line, word)
    if (key && words.has(key)) return { action: words.get(key) }
    // Une commande prolongée ne doit pas déclencher une action par préfixe.
    for (const phrase of words.keys()) {
      if (key.startsWith(phrase + ' ')) return { action: null }
    }
    return null
  }
  if (prefix && suffix) return { action: null }
  const phrase = prefix ? line.slice(first[0].length) : line.slice(0, last.index)
  const key = chatPhrase(phrase, word)
  if (key && words.has(key)) return { action: words.get(key) }
  // Une consigne suivie de mots supplémentaires ne doit pas devenir
  // une commande générique du chat par correspondance de préfixe.
  const loose = phrase.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
  for (const name of words.keys()) {
    if (loose === name || loose.startsWith(name + ' ') || (loose && name.startsWith(loose + ' ')))
      return { action: null }
  }
  return null
}
