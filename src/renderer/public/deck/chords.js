// Uniquement des combinaisons individuelles. Aucun texte, raccourci système ou script.
export function parseChord(text) {
  if (typeof text !== 'string' || text.length > 32) return null
  const parts = text
    .toUpperCase()
    .split('+')
    .map((s) => s.trim())
  const key = parts.pop()
  const modifiers = new Set(parts.map((s) => (s === 'MAJ' ? 'SHIFT' : s)))
  if (modifiers.size !== parts.length || [...modifiers].some((s) => !['CTRL', 'SHIFT', 'ALT'].includes(s)))
    return null
  if (
    modifiers.has('ALT') &&
    (modifiers.has('CTRL') || modifiers.has('SHIFT') || ['F4', 'TAB', 'SPACE'].includes(key))
  )
    return null
  let vk
  if (/^[A-Z0-9]$/.test(key)) vk = key.charCodeAt(0)
  else if (/^F([1-9]|1[0-2])$/.test(key)) vk = 111 + Number(key.slice(1))
  else if (key === 'TAB') vk = 9
  else if (key === 'SPACE') vk = 32
  else return null
  const names = [],
    keys = []
  for (const [name, code] of [
    ['CTRL', 17],
    ['ALT', 18],
    ['SHIFT', 16]
  ]) {
    if (modifiers.has(name)) {
      names.push(name)
      keys.push(code)
    }
  }
  return { name: [...names, key].join('+'), keys: [...keys, vk] }
}

// Seule la syntaxe des raccourcis est partagée avec l’éditeur.
// Les permissions sont toujours vérifiées dans le processus principal.
const baseKeys = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  'SPACE',
  'TAB',
  ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1))
]
export const shortcutGroups = ['', 'CTRL', 'SHIFT', 'ALT', 'CTRL+SHIFT'].map((modifier) => ({
  label: modifier || 'Touche simple',
  names: baseKeys.map((key) => (modifier ? modifier + '+' + key : key)).filter((name) => parseChord(name))
}))
