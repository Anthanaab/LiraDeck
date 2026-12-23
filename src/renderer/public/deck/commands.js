// Commandes connues du jeu, rangées par thème : identifiant, nom affiché et icône.
// Les noms sont ceux de « Boutons et voix » (src/shared/readyCommands.js), un test compare les deux.
// L’ordre compte : les huit premières de chaque thème sont sur la première page de la roue.
export const commandThemes = {
  Vol: {
    symbol: 'nav',
    actions: {
      v_vtol_toggle: ['Mode vertical (VTOL)', 'vtol'],
      v_ifcs_vector_decoupling_toggle: ['Vol découplé', 'nav'],
      v_ifcs_throttle_swap_mode: ['Régulateur de vitesse', 'turbine'],
      v_ifcs_speed_limiter_toggle: ['Limiteur de vitesse', 'lock'],
      v_ifcs_proximity_assist_toggle: ['Aide de proximité', 'scan'],
      v_ifcs_toggle_gforce_safety: ['Protection contre les G', 'pilot'],
      v_ifcs_gravity_compensation_toggle: ['Compensation de gravité', 'orbit'],
      v_transform_deploy: ['Déployer les ailes', 'ramp'],
      v_transform_retract: ['Replier les ailes', 'ramp'],
      v_transform_cycle: ['Changer la configuration des ailes', 'ramp'],
      v_vtol_on: ['Activer le VTOL', 'vtol'],
      v_vtol_off: ['Couper le VTOL', 'vtol'],
      v_ifcs_vector_decoupling_on: ['Passer en découplé', 'nav'],
      v_ifcs_vector_decoupling_off: ['Passer en couplé', 'nav'],
      v_ifcs_gsafe_on: ['Activer la protection contre les G', 'pilot'],
      v_ifcs_gsafe_off: ['Couper la protection contre les G', 'pilot'],
      v_ifcs_proximity_assist_on: ['Activer l’aide de proximité', 'scan'],
      v_ifcs_proximity_assist_off: ['Couper l’aide de proximité', 'scan'],
      v_ifcs_stability_toggle: ['Stabilisation', 'horizon'],
      v_ifcs_wind_compensation_toggle: ['Compensation du vent', 'air'],
      v_ifcs_toggle_esp: ['Aide à la visée (ESP)', 'target'],
      v_flight_advanced_hud_toggle: ['Affichage de vol avancé', 'eye'],
      v_ifcs_reset_gmeter_max: ['Remettre à zéro les G maximum', 'clock']
    }
  },
  Atterrissage: {
    symbol: 'gear',
    actions: {
      v_toggle_landing_system: ['Train d’atterrissage', 'gear'],
      v_atc_request: ['Demander l’atterrissage', 'antenna'],
      v_toggle_docking_request: ['Demander l’amarrage', 'docking'],
      v_deploy_landing_system: ['Sortie du train', 'gear'],
      v_retract_landing_system: ['Rentrer le train', 'gear']
    }
  },
  Énergie: {
    symbol: 'bolt',
    actions: {
      v_power_toggle: ['Alimentation générale', 'power'],
      v_power_toggle_thrusters: ['Moteurs', 'turbine'],
      v_power_toggle_shields: ['Boucliers', 'shield'],
      v_power_toggle_weapons: ['Alimentation des armes', 'target'],
      v_flightready: ['Préparer le vaisseau au vol', 'pilot'],
      v_power_set_on: ['Allumer le vaisseau', 'power'],
      v_power_set_off: ['Éteindre le vaisseau', 'power'],
      v_power_set_thrusters_on: ['Allumer les moteurs', 'turbine'],
      v_power_set_thrusters_off: ['Couper les moteurs', 'turbine'],
      v_power_set_shields_on: ['Allumer les boucliers', 'shield'],
      v_power_set_shields_off: ['Couper les boucliers', 'shield'],
      v_power_set_weapons_on: ['Alimenter les armes', 'target'],
      v_power_set_weapons_off: ['Couper les armes', 'target']
    }
  },
  Portes: {
    symbol: 'door',
    actions: {
      v_toggle_all_doors: ['Portes', 'door'],
      v_toggle_all_doorlocks: ['Verrous des portes', 'lock'],
      v_open_all_doors: ['Ouvrir les portes', 'door'],
      v_close_all_doors: ['Fermer les portes', 'door'],
      v_lock_all_doors: ['Verrouiller les portes', 'lock'],
      v_unlock_all_doors: ['Déverrouiller les portes', 'unlock'],
      v_lock_all_ports: ['Verrouiller les sas', 'lock'],
      v_unlock_all_ports: ['Déverrouiller les sas', 'unlock'],
      v_toggle_all_portlocks: ['Verrous des sas', 'lock']
    }
  },
  Éclairage: {
    symbol: 'lights',
    actions: {
      v_lights: ['Phares', 'lights'],
      v_light_amplification_toggle: ['Vision nocturne', 'eye'],
      v_lights_on: ['Allumer les phares', 'lights'],
      v_lights_off: ['Éteindre les phares', 'lights'],
      v_light_amplification_on: ['Activer la vision nocturne', 'eye'],
      v_light_amplification_off: ['Couper la vision nocturne', 'eye']
    }
  },
  Navigation: {
    symbol: 'compass',
    actions: {
      v_invoke_ping: ['Ping radar', 'scan'],
      v_set_scan_mode: ['Mode scan', 'scan'],
      v_starmap: ['Carte stellaire', 'compass'],
      v_set_quantum_mode: ['Mode quantique', 'orbit'],
      v_toggle_qdrive_engagement: ['Saut quantique', 'orbit'],
      v_target_hail: ['Contacter la cible', 'antenna']
    }
  },
  Modes: {
    symbol: 'system',
    actions: {
      v_master_mode_set_scm: ['Mode manœuvre (SCM)', 'target'],
      v_master_mode_set_nav: ['Mode navigation (NAV)', 'nav'],
      v_master_mode_cycle: ['Changer SCM / NAV', 'system'],
      v_master_mode_set_stealth: ['Mode furtif', 'eye'],
      v_set_flight_mode: ['Mode vol', 'pilot'],
      v_set_guns_mode: ['Mode canons', 'target'],
      v_set_mining_mode: ['Mode minage', 'beacon'],
      v_set_salvage_mode: ['Mode récupération', 'wrench'],
      v_set_refuel_mode: ['Mode ravitaillement', 'fuel'],
      v_operator_mode_cycle_forward: ['Mode opérateur suivant', 'right'],
      v_operator_mode_cycle_back: ['Mode opérateur précédent', 'left'],
      v_enter_remote_turret_1: ['Tourelle à distance 1', 'camera'],
      v_enter_remote_turret_2: ['Tourelle à distance 2', 'camera'],
      v_enter_remote_turret_3: ['Tourelle à distance 3', 'camera'],
      visor_wipe: ['Essuyer la visière', 'eye']
    }
  }
}
