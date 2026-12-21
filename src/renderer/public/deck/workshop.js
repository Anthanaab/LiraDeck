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
  if (!target?.gameAction) return []
  const names = []
  layout.pages.forEach((row, p) =>
    row.forEach((button, i) => {
      for (const [suffix, other] of targets(button)) {
        if (other !== target && target.gameAction === other?.gameAction)
          names.push(
            [layout.details[p].name, i + 1 + ' · ' + button.label, suffix].filter(Boolean).join(' / ')
          )
      }
    })
  )
  return names
}

export function explain(item, permissions, status) {
  if (!item?.gameAction) return 'Aucune affectation'
  if (status !== 'Flux actif') return 'En attente du jeu'
  if (!permissions) return 'Commandes verrouillées dans Cockpit'
  return permissions.actions.some((a) => a.name === item.gameAction)
    ? 'Action API disponible'
    : 'Action absente du catalogue autorisé'
}

export function flightSlope(speed, vertical) {
  if (!Number.isFinite(speed) || speed <= 0 || !Number.isFinite(vertical) || Math.abs(vertical) > speed)
    return null
  return (Math.asin(vertical / speed) * 180) / Math.PI
}
export const presets = [
  ['Drake Cutlass Black', 'drake', 'Transport', /\bcutlass black\b/, [0, 7]],
  ['RSI Aurora MR', 'rsi', 'Exploration', /\baurora mr\b/, [1, 10]],
  ['Aegis Gladius', 'aegis', 'Combat', /\bgladius$/, [3, 5]],
  ['MISC Prospector', 'misc', 'Minage', /\bprospector$/, [4, 8]],
  ['Drake Vulture', 'drake', 'Récupération', /\bvulture$/, [7, 4]],
  ['Anvil Carrack', 'anvil', 'Exploration', /\bcarrack$/, [8, 9]],
  ['Origin 400i', 'origin', 'Exploration', /\b400i$/, [11, 8]],
  ['Argo MOLE', 'argo', 'Minage', /\bmole$/, [4, 11]],
  ['RSI Constellation Andromeda', 'rsi', 'Transport', /\bconstellation andromeda$/, [11, 7]],
  ['Crusader Mercury Star Runner', 'crusader', 'Transport', /\bmercury( star runner)?$/, [8, 11]],
  ['C.O. Mustang Gamma', 'co', 'Course', /\bmustang gamma$/, [11, 12]],
  ['Drake Caterpillar', 'drake', 'Transport', /\bcaterpillar$/, [20, 8]],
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
