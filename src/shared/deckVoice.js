// Ne jamais rapprocher deux verbes par similarité ni rechercher une sous-chaîne dans un mot.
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

// Repères conservateurs pour les mentions et demandes ambiguës en conversation.
const mention = new Set(
  'pourquoi comment écris lis explique raconte citation expression ordonne entends demande consigne simule rappelle'.split(
    ' '
  )
)
const caution = new Set(
  (
    'ne n non pas jamais aucun sans plus rien si sinon quand lorsque avant après attends annule stop ' +
    'exemple phrase commande mot dire disais dit répète répéter entendu signifie signification prononce prononcer ' +
    'test tester faudrait devrais pourrais imagine unless if not never don dont'
  ).split(' ')
)

// Le chat et l’hôte vérifient indépendamment la même dictée complète.
// Les indices gardent la casse et la ponctuation du reste de la conversation.
function embedded(words, wake, text) {
  const tokens = [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)]
  const keys = tokens.map((t) => t[0].toLowerCase())
  const blocked = { action: null }
  let hit
  for (let i = 0; i < keys.length; i++) {
    let key = ''
    for (let j = i; j < keys.length; j++) {
      const start = tokens[i].index
      const end = tokens[j].index + tokens[j][0].length
      if (end - start > 120) break
      key += (key ? ' ' : '') + keys[j]
      if (!words.has(key) || chatPhrase(text.slice(start, end), wake) !== key) continue
      if (hit) return blocked
      hit = { i, j, start, end, action: words.get(key) }
    }
  }
  if (!hit) return null
  const { i, j, start, end, action } = hit
  let left = text.slice(0, start).trim()
  let right = text.slice(end).trim()
  const outside = [...keys.slice(0, i), ...keys.slice(j + 1)]
  // Une mention, une condition ou une correction ne vaut pas ordre.
  if (
    keys.slice(0, i).some((k) => mention.has(k)) ||
    /(?:^|\s)(?:je|j|tu|il|elle|on|nous|vous|ils|elles)$/iu.test(left) ||
    /[«»“”"‘]/u.test(text) ||
    outside.filter((k) => k === wake).length > 1 ||
    outside.some((k) => caution.has(k)) ||
    /(?:^| )(?:je dis|tu dis|on dit|il dit|elle dit|ça veut dire|au cas où)(?: |$)/u.test(outside.join(' '))
  )
    return blocked
  // Un mot isolé est trop facile à rencontrer accidentellement.
  if (i === j && !(/[,;.!?]$/u.test(left) && /^[,;.!?]/u.test(right))) return null
  if (/[’'‐‑–-]$/u.test(left) || /^[’'‐‑–-]/u.test(right)) return blocked
  if (
    right &&
    !/^[,;.!?]/u.test(right) &&
    !/^(?:et|puis|merci|s[’']il|stp|tu|on|je|ça|dis|maintenant)\b/iu.test(right)
  )
    return blocked
  if (
    /^[\s,;:.!?]*(?:et|puis|ensuite)\s+(?:coupe|allume|éteins|active|désactive|ferme|ouvre|sors|rentre|lance|déploie)\b/iu.test(
      right
    )
  )
    return blocked
  left = left
    .replace(/[\s,;:]+$/u, '')
    .replace(/(?:^|\s)(?:et|puis|donc)$/iu, '')
    .trim()
  right = right
    .replace(/^[\s,;:.!?]+/u, '')
    .replace(/^(?:et |puis )?(?:s[’']il te pla[iî]t|stp|merci)[\s,.!?]*/iu, '')
    .trim()
  if (phraseKey(left) === wake) left = ''
  if (phraseKey(right) === wake) right = ''
  if (!left) right = right.replace(/^(?:et|puis)\s+/iu, '')
  const remainder = [left, right]
    .filter(Boolean)
    .join(/^(?:et|puis)\s/iu.test(right) || /[.!?]$/u.test(left) ? ' ' : ', ')
  return remainder ? { action, remainder } : { action }
}

export function chatIntent(words, wake, text, optionalWake = false) {
  const word = wakeKey(wake)
  if (typeof text !== 'string' || !word) return null
  if (text.length > 1024) return null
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
  if (optionalWake === true) {
    const exact = chatPhrase(line, word)
    if (exact && words.has(exact)) return { action: words.get(exact) }
    if (prefix !== suffix) {
      const direct = chatPhrase(prefix ? line.slice(first[0].length) : line.slice(0, last.index), word)
      if (direct && words.has(direct)) return { action: words.get(direct) }
    }
    const match = embedded(words, word, text.normalize('NFC').trim())
    if (match) return match
  }
  if (!prefix && !suffix) {
    if (optionalWake !== true) return null
    const key = chatPhrase(line, word)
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

// Une prise du Deck ne contient que la commande. Le mot d’appel et une formule de
// politesse sont acceptés autour, jamais une autre phrase.
export function spokenAction(words, wake, text) {
  const exact = words.get(phraseKey(text))
  if (exact) return exact
  const intent = chatIntent(words, wake, text, true)
  return (!intent?.remainder && intent?.action) || null
}
