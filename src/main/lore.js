// World Info : sélectionne les entrées de lore à injecter dans le contexte,
// selon les mots-clés détectés dans les messages récents.

const SCAN_DEPTH = 8 // nombre de messages récents scannés pour les mots-clés

function normalize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // accents
}

// Renvoie le texte des entrées actives (constantes + déclenchées par mots-clés).
export function selectLore(entries, messages) {
  if (!Array.isArray(entries) || entries.length === 0) return ''

  const recent = (messages || [])
    .slice(-SCAN_DEPTH)
    .map((m) => (typeof m.content === 'string' ? m.content : ''))
    .join('\n')
  const hay = normalize(recent)

  const active = []
  for (const e of entries) {
    if (!e || !e.enabled || !e.content) continue
    if (e.constant) {
      active.push(e.content)
      continue
    }
    const keys = (e.keys || '')
      .split(/[,\n]/)
      .map((k) => normalize(k.trim()))
      .filter(Boolean)
    if (keys.some((k) => hay.includes(k))) active.push(e.content)
  }
  return active.join('\n\n')
}
