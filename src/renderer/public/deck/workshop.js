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

// Durées d’appui proposées, en millisecondes, pour les actions que le jeu laisse maintenir.
export const holdTimes = [500, 1000, 2000, 3000, 5000]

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
// Vaisseaux d’un tableau. `model` et `autoShip` viennent des versions qui n’en
// acceptaient qu’un seul : ils sont lus, puis remplacés au premier changement.
export function shipsOf(entry) {
  return [...new Set([entry?.model, entry?.autoShip, ...(Array.isArray(entry?.ships) ? entry.ships : [])])].filter(
    (name) => typeof name === 'string' && name
  )
}
// Un vaisseau n’appelle qu’un tableau par écran : le dernier choisi le garde.
export function linkShips(entries, entry, names) {
  function write(item, ships) {
    delete item.model
    delete item.autoShip
    if (ships.length) item.ships = ships
    else delete item.ships
  }
  for (const other of entries) {
    const kept = shipsOf(other).filter((name) => !names.includes(name))
    if (other !== entry && kept.length !== shipsOf(other).length) write(other, kept)
  }
  write(entry, [...new Set(names)])
}
export function matchProfile(entries, model) {
  if (!model) return -1
  const exact = entries.findIndex((p) => shipsOf(p).includes(model))
  if (exact >= 0) return exact
  const name = presetName(model)
  return name ? entries.findIndex((p) => shipsOf(p).includes(name)) : -1
}
// Nom courant d’un modèle transmis par le jeu, s’il est connu.
export function presetName(model) {
  const normalized = String(model || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  return presets.find(([, , , pattern]) => pattern.test(normalized))?.[0] || ''
}
