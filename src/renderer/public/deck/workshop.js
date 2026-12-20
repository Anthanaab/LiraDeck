import { parseChord } from './chords.js'

export function captureKey(e) {
  if (e.repeat || ['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return undefined
  if (e.metaKey || e.isComposing || e.getModifierState?.('AltGraph')) return null
  const key = e.key === ' ' ? 'SPACE' : /^Digit[0-9]$/.test(e.code) ? e.code.slice(-1) : e.key
  return (
    parseChord([e.ctrlKey && 'CTRL', e.altKey && 'ALT', e.shiftKey && 'SHIFT', key].filter(Boolean).join('+'))
      ?.name ?? null
  )
}

export function targets(item) {
  if (item.mechanism === 'lamp') return []
  if (item.mechanism === 'dial')
    return [
      ['−', item.minus],
      ['+', item]
    ]
  if (item.mechanism === 'selector')
    return Array.from({ length: [3, 5, 7].includes(item.steps) ? item.steps : 3 }, (_, i) => [
      'Cran ' + (i + 1),
      item.positions?.[i]
    ])
  return [['', item]]
}

export function conflicts(layout, target) {
  if (!target?.manualKey) return []
  const names = []
  layout.pages.forEach((row, p) =>
    row.forEach((button, i) => {
      for (const [suffix, other] of targets(button)) {
        if (other !== target && target.manualKey === other?.manualKey)
          names.push(
            [layout.details[p].name, i + 1 + ' · ' + button.label, suffix].filter(Boolean).join(' / ')
          )
      }
    })
  )
  return names
}

export function explain(item, permissions, status) {
  if (!item?.manualKey && !item?.gameAction) return 'Aucune affectation'
  if (item.manualKey && item.gameAction) return 'Affectation ambiguë · choisis une seule commande'
  if (status !== 'Flux actif') return 'En attente du jeu'
  if (!permissions) return 'Commandes verrouillées dans Cockpit'
  if (item.manualKey)
    return permissions.manualKeys.includes(item.manualKey)
      ? 'Touche autorisée'
      : 'Touche non autorisée pour cette session'
  return permissions.actions.some((a) => a.name === item.gameAction)
    ? 'Action API disponible'
    : 'Action absente du catalogue autorisé'
}

export const presets = [
  ['Drake Cutlass Black', 'drake', 'Transport', /\bcutlass black\b/, [0, 7]],
  ['RSI Aurora MR', 'rsi', 'Exploration', /\baurora mr\b/, [1, 10]],
  ['Aegis Gladius', 'aegis', 'Combat', /\bgladius$/, [3, 5]],
  ['MISC Prospector', 'misc', 'Minage', /\bprospector$/, [4, 8]],
  ['Drake Vulture', 'drake', 'Récupération', /\bvulture$/, [7, 4]],
  ['Anvil Carrack', 'anvil', 'Exploration', /\bcarrack$/, [8, 9]],
  ['Crusader C2 Hercules', 'crusader', 'Transport', /\b(c2 hercules|hercules c2|crus c2)$/, [10, 0]]
]
export function matchProfile(entries, model) {
  if (!model) return -1
  const exact = entries.findIndex((p) => p.model === model)
  if (exact >= 0) return exact
  const normalized = model
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  return entries.findIndex((p) =>
    presets.some(([name, , , pattern]) => p.autoShip === name && pattern.test(normalized))
  )
}
