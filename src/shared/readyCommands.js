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

// Les 22 commandes de base, toujours proposées. À lire avant d’y joindre les autres.
export const readyActions = Object.keys(list)

// Commandes à ajouter à la demande. Identifiants relevés dans l’API d’actions du jeu.
// Autodestruction, éjection et sortie d’urgence n’ont volontairement aucune phrase prête.
// Chaque entrée : [nom, phrases] en français, puis en anglais.
const more = {
  Vol: {
    v_master_mode_set_nav: [['Mode navigation (NAV)', 'Mode navigation', 'Mode nav'], ['Navigation mode (NAV)', 'Navigation mode', 'Nav mode']],
    v_master_mode_cycle: [['Changer SCM / NAV', 'Change de mode'], ['Switch SCM / NAV', 'Switch master mode']],
    v_vtol_on: [['Activer le VTOL', 'Active le mode vertical'], ['VTOL on', 'Vertical mode on']],
    v_vtol_off: [['Couper le VTOL', 'Coupe le mode vertical'], ['VTOL off', 'Vertical mode off']],
    v_ifcs_vector_decoupling_on: [['Passer en découplé', 'Mode découplé'], ['Go decoupled', 'Decoupled mode']],
    v_ifcs_vector_decoupling_off: [['Passer en couplé', 'Mode couplé'], ['Go coupled', 'Coupled mode']],
    v_ifcs_gsafe_on: [['Activer la protection contre les G', 'Active la protection contre les G'], ['G-force safety on', 'G force safety on']],
    v_ifcs_gsafe_off: [['Couper la protection contre les G', 'Coupe la protection contre les G'], ['G-force safety off', 'G force safety off']],
    v_ifcs_proximity_assist_on: [['Activer l’aide de proximité', 'Active l’aide de proximité'], ['Proximity assist on', 'Proximity assist on']],
    v_ifcs_proximity_assist_off: [['Couper l’aide de proximité', 'Coupe l’aide de proximité'], ['Proximity assist off', 'Proximity assist off']],
    v_ifcs_toggle_esp: [['Aide à la visée (ESP)', 'Aide à la visée'], ['Aim assist (ESP)', 'Aim assist']],
    v_ifcs_stability_toggle: [['Stabilisation', 'Stabilisation du vol'], ['Stability', 'Flight stability']],
    v_ifcs_wind_compensation_toggle: [['Compensation du vent', 'Compensation du vent'], ['Wind compensation', 'Wind compensation']],
    v_ifcs_reset_gmeter_max: [['Remettre à zéro les G maximum', 'Remets les G à zéro'], ['Reset max G', 'Reset the G meter']],
    v_transform_cycle: [['Changer la configuration des ailes', 'Change la configuration des ailes'], ['Switch wing configuration', 'Switch wing configuration']],
    v_flight_advanced_hud_toggle: [['Affichage de vol avancé', 'Affichage avancé'], ['Advanced flight HUD', 'Advanced display']]
  },
  'Atterrissage et saut': {
    v_atc_request: [['Demander l’atterrissage', 'Demande l’atterrissage', 'Appelle la tour'], ['Request landing', 'Request landing', 'Call the tower']],
    v_retract_landing_system: [['Rentrer le train', 'Rentre le train'], ['Gear up', 'Gear up']],
    v_toggle_docking_request: [['Demander l’amarrage', 'Demande l’amarrage'], ['Request docking', 'Request docking']],
    v_set_quantum_mode: [['Mode quantique', 'Mode quantique'], ['Quantum mode', 'Quantum mode']],
    v_toggle_qdrive_engagement: [['Saut quantique', 'Lance le saut quantique', 'Saut quantique'], ['Quantum jump', 'Engage quantum drive', 'Quantum jump']]
  },
  Énergie: {
    v_flightready: [['Préparer le vaisseau au vol', 'Prépare le vaisseau', 'Prêt au vol'], ['Flight ready', 'Flight ready', 'Prepare the ship']],
    v_power_set_on: [['Allumer le vaisseau', 'Allume le vaisseau'], ['Main power on', 'Power up the ship']],
    v_power_set_off: [['Éteindre le vaisseau', 'Éteins le vaisseau'], ['Main power off', 'Power down the ship']],
    v_power_set_thrusters_on: [['Allumer les moteurs', 'Allume les moteurs'], ['Engines on', 'Start the engines']],
    v_power_set_thrusters_off: [['Couper les moteurs', 'Coupe les moteurs'], ['Engines off', 'Cut the engines']],
    v_power_set_shields_on: [['Allumer les boucliers', 'Allume les boucliers'], ['Shields on', 'Shields up']],
    v_power_set_shields_off: [['Couper les boucliers', 'Coupe les boucliers'], ['Shields off', 'Shields down']],
    v_power_set_weapons_on: [['Alimenter les armes', 'Alimente les armes'], ['Weapons power on', 'Power up the weapons']],
    v_power_set_weapons_off: [['Couper les armes', 'Coupe les armes'], ['Weapons power off', 'Power down the weapons']]
  },
  'Portes et éclairage': {
    v_open_all_doors: [['Ouvrir les portes', 'Ouvre les portes'], ['Open doors', 'Open the doors']],
    v_close_all_doors: [['Fermer les portes', 'Ferme les portes'], ['Close doors', 'Close the doors']],
    v_lock_all_doors: [['Verrouiller les portes', 'Verrouille les portes'], ['Lock doors', 'Lock the doors']],
    v_unlock_all_doors: [['Déverrouiller les portes', 'Déverrouille les portes'], ['Unlock doors', 'Unlock the doors']],
    v_lock_all_ports: [['Verrouiller les sas', 'Verrouille les sas'], ['Lock ports', 'Lock the ports']],
    v_unlock_all_ports: [['Déverrouiller les sas', 'Déverrouille les sas'], ['Unlock ports', 'Unlock the ports']],
    v_toggle_all_portlocks: [['Verrous des sas', 'Verrous des sas'], ['Port locks', 'Port locks']],
    v_lights_on: [['Allumer les phares', 'Allume les phares'], ['Lights on', 'Lights on', 'Turn on the lights']],
    v_lights_off: [['Éteindre les phares', 'Éteins les phares'], ['Lights off', 'Lights off', 'Turn off the lights']],
    v_light_amplification_on: [['Activer la vision nocturne', 'Active la vision nocturne'], ['Night vision on', 'Night vision on']],
    v_light_amplification_off: [['Couper la vision nocturne', 'Coupe la vision nocturne'], ['Night vision off', 'Night vision off']]
  },
  'Modes et poste': {
    v_set_flight_mode: [['Mode vol', 'Mode vol'], ['Flight mode', 'Flight mode']],
    v_set_guns_mode: [['Mode canons', 'Mode canons'], ['Guns mode', 'Guns mode']],
    v_set_scan_mode: [['Mode scan', 'Mode scan'], ['Scan mode', 'Scan mode']],
    v_set_mining_mode: [['Mode minage', 'Mode minage'], ['Mining mode', 'Mining mode']],
    v_set_salvage_mode: [['Mode récupération', 'Mode récupération'], ['Salvage mode', 'Salvage mode']],
    v_set_refuel_mode: [['Mode ravitaillement', 'Mode ravitaillement'], ['Refuel mode', 'Refuel mode']],
    v_operator_mode_cycle_forward: [['Mode opérateur suivant', 'Mode suivant'], ['Next operator mode', 'Next mode']],
    v_operator_mode_cycle_back: [['Mode opérateur précédent', 'Mode précédent'], ['Previous operator mode', 'Previous mode']],
    v_enter_remote_turret_1: [['Tourelle à distance 1', 'Première tourelle'], ['Remote turret 1', 'First turret']],
    v_enter_remote_turret_2: [['Tourelle à distance 2', 'Deuxième tourelle'], ['Remote turret 2', 'Second turret']],
    v_enter_remote_turret_3: [['Tourelle à distance 3', 'Troisième tourelle'], ['Remote turret 3', 'Third turret']],
    v_target_hail: [['Contacter la cible', 'Contacte la cible'], ['Hail target', 'Hail the target']],
    v_starmap: [['Carte stellaire', 'Carte stellaire', 'Ouvre la carte'], ['Star map', 'Star map', 'Open the map']],
    visor_wipe: [['Essuyer la visière', 'Essuie la visière'], ['Wipe visor', 'Wipe the visor']]
  }
}
for (const group of Object.values(more))
  for (const [action, sides] of Object.entries(group)) {
    names[action] = sides.map(([name]) => name)
    list[action] = sides.map(([, ...phrases]) => phrases)
  }

export const moreGroups = Object.entries(more).map(([name, group]) => ({ name, actions: Object.keys(group) }))
export const moreActions = moreGroups.flatMap((group) => group.actions)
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
// `extra` : commandes ajoutées par le joueur. Plus précises que les bascules de base,
// elles reprennent leur phrase : « Ouvre les portes » ouvre alors toujours.
export function withReady(rows, offered, language, off = [], extra = []) {
  const own = new Set(rows.map((row) => row.action))
  const taken = new Set(rows.flatMap((row) => [row.phrase, ...(row.aliases || [])].map(looseKey)))
  const base = []
  const added = []
  for (const action of new Set([...extra, ...readyActions])) {
    const chosen = extra.includes(action)
    if (own.has(action) || off.includes(action) || (offered && !offered.includes(action))) continue
    const [phrase, ...aliases] = readyPhrases(action, language).filter((text) => !taken.has(looseKey(text)))
    if (!phrase) continue
    const row = { action, phrase, aliases, accepted: [], refused: [], ready: true }
    if (chosen) {
      added.push(row)
      for (const text of [phrase, ...aliases]) taken.add(looseKey(text))
    } else base.push(row)
  }
  return [...rows, ...base, ...added]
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
