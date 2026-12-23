import { looseKey } from './deckVoice.js'

// Phrases proposées d’office. Seules celles dont l’action figure dans la liste
// autorisée par le jeu sont utilisables. Une phrase du joueur passe toujours avant.
const list = {
  v_lights: [
    ['Allume les phares', 'Éteins les phares', 'Phares'],
    ['Lights on', 'Lights off', 'Turn on the lights', 'Turn off the lights', 'Lights']
  ],
  v_toggle_landing_system: [
    ['Sors le train', 'Rentre le train', 'Train d’atterrissage'],
    ['Landing gear', 'Gear up', 'Gear down']
  ],
  v_deploy_landing_system: [['Déploie le train'], ['Deploy landing gear']],
  v_toggle_all_doors: [
    ['Ouvre les portes', 'Ferme les portes', 'Portes'],
    ['Open the doors', 'Close the doors', 'Doors']
  ],
  v_toggle_all_doorlocks: [
    ['Verrouille les portes', 'Déverrouille les portes'],
    ['Lock the doors', 'Unlock the doors']
  ],
  v_power_toggle: [
    ['Allume le vaisseau', 'Éteins le vaisseau', 'Alimentation générale'],
    ['Main power', 'Power up the ship', 'Power down the ship']
  ],
  v_power_toggle_thrusters: [
    ['Allume les moteurs', 'Coupe les moteurs', 'Moteurs'],
    ['Engines', 'Start the engines', 'Cut the engines']
  ],
  v_power_toggle_shields: [
    ['Allume les boucliers', 'Coupe les boucliers', 'Boucliers'],
    ['Shields', 'Shields up', 'Shields down']
  ],
  v_power_toggle_weapons: [
    ['Alimente les armes', 'Coupe les armes'],
    ['Weapons power', 'Power up the weapons', 'Power down the weapons']
  ],
  v_vtol_toggle: [
    ['Mode vertical', 'Décollage vertical'],
    ['Vertical mode', 'Vertical takeoff']
  ],
  v_transform_deploy: [['Déploie les ailes'], ['Deploy the wings']],
  v_transform_retract: [['Replie les ailes'], ['Fold the wings']],
  v_ifcs_vector_decoupling_toggle: [
    ['Mode découplé', 'Mode couplé'],
    ['Decoupled mode', 'Coupled mode']
  ],
  v_ifcs_throttle_swap_mode: [['Régulateur de vitesse', 'Vitesse de croisière'], ['Cruise control']],
  v_ifcs_speed_limiter_toggle: [['Limiteur de vitesse'], ['Speed limiter']],
  v_ifcs_proximity_assist_toggle: [['Aide à l’atterrissage', 'Aide de proximité'], ['Proximity assist']],
  v_ifcs_toggle_gforce_safety: [['Protection contre les G'], ['G force safety']],
  v_ifcs_gravity_compensation_toggle: [['Compensation de gravité'], ['Gravity compensation']],
  v_light_amplification_toggle: [['Vision nocturne'], ['Night vision']],
  v_master_mode_set_scm: [['Mode manœuvre', 'Mode standard'], ['Maneuver mode', 'Standard mode']],
  v_master_mode_set_stealth: [['Mode furtif'], ['Stealth mode']],
  v_invoke_ping: [['Lance un scan', 'Ping radar'], ['Radar ping', 'Scan the area']]
}

const names = {
  v_lights: ['Phares', 'Lights'],
  v_toggle_landing_system: ['Train d’atterrissage', 'Landing gear'],
  v_deploy_landing_system: ['Sortie du train', 'Gear down'],
  v_toggle_all_doors: ['Portes', 'Doors'],
  v_toggle_all_doorlocks: ['Verrous des portes', 'Door locks'],
  v_power_toggle: ['Alimentation générale', 'Main power'],
  v_power_toggle_thrusters: ['Moteurs', 'Engines'],
  v_power_toggle_shields: ['Boucliers', 'Shields'],
  v_power_toggle_weapons: ['Alimentation des armes', 'Weapons power'],
  v_vtol_toggle: ['Mode vertical (VTOL)', 'VTOL'],
  v_transform_deploy: ['Déployer les ailes', 'Deploy wings'],
  v_transform_retract: ['Replier les ailes', 'Fold wings'],
  v_ifcs_vector_decoupling_toggle: ['Vol découplé', 'Decoupled flight'],
  v_ifcs_throttle_swap_mode: ['Régulateur de vitesse', 'Cruise control'],
  v_ifcs_speed_limiter_toggle: ['Limiteur de vitesse', 'Speed limiter'],
  v_ifcs_proximity_assist_toggle: ['Aide de proximité', 'Proximity assist'],
  v_ifcs_toggle_gforce_safety: ['Protection contre les G', 'G-force safety'],
  v_ifcs_gravity_compensation_toggle: ['Compensation de gravité', 'Gravity compensation'],
  v_light_amplification_toggle: ['Vision nocturne', 'Night vision'],
  v_master_mode_set_scm: ['Mode manœuvre (SCM)', 'Maneuver mode (SCM)'],
  v_master_mode_set_stealth: ['Mode furtif', 'Stealth mode'],
  v_invoke_ping: ['Ping radar', 'Radar ping']
}

export const readyActions = Object.keys(list)
const side = (language) => (language === 'en' ? 1 : 0)

export function readyPhrases(action, language = 'fr') {
  return Object.hasOwn(list, action) ? list[action][side(language)] : []
}

// Nom lisible d’une action. Une action inconnue garde les mots de son identifiant.
export function actionName(action, language = 'fr') {
  if (Object.hasOwn(names, action)) return names[action][side(language)]
  const words = action.replace(/^[a-z]_/i, '').replace(/[_.:-]+/g, ' ').trim()
  return words ? words[0].toUpperCase() + words.slice(1) : action
}

// Complète les phrases du joueur. `offered` est la liste du jeu, ou null hors connexion.
// Une phrase déjà prise par le joueur n’est jamais proposée pour une autre action.
export function withReady(rows, offered, language, off = []) {
  const own = new Set(rows.map((row) => row.action))
  const taken = new Set(rows.flatMap((row) => [row.phrase, ...(row.aliases || [])].map(looseKey)))
  const added = []
  for (const action of readyActions) {
    if (own.has(action) || off.includes(action) || (offered && !offered.includes(action))) continue
    const [phrase, ...aliases] = readyPhrases(action, language).filter((text) => !taken.has(looseKey(text)))
    if (phrase) added.push({ action, phrase, aliases, accepted: [], refused: [], ready: true })
  }
  return [...rows, ...added]
}

// Boutons d’origine encore vides, reliés seulement quand leur nom ne laisse aucun doute.
const labels = new Map(
  Object.entries({
    v_toggle_landing_system: ['Train', 'Gear', 'Landing gear'],
    v_lights: ['Phares', 'Éclairage', 'Lights'],
    v_vtol_toggle: ['VTOL'],
    v_toggle_all_doors: ['Portes', 'Doors'],
    v_power_toggle_thrusters: ['Moteurs', 'Engines'],
    v_invoke_ping: ['Ping']
  }).flatMap(([action, texts]) => texts.map((text) => [looseKey(text), action]))
)
export const suggestedAction = (label) => labels.get(looseKey(label)) ?? null
