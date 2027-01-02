// Traduction anglaise du Deck, des instruments et de l’écran réseau.
//
// Ces pages écrivent leurs textes en français, qui sert de clé. Quand Lira est
// en anglais, cette couche remplace les textes affichés après chaque changement
// du DOM et avant l’affichage. En français, elle ne fait rien.
//
// Les textes du joueur ne sont pas traduits : un élément marqué translate="no"
// n’accepte que les noms livrés avec Lira (NAMES). Les données enregistrées, les
// champs de saisie et les valeurs des listes gardent toujours le texte d’origine.

// Noms livrés avec Lira et enregistrés dans les profils : pages, boutons, modèles.
export const NAMES = {
  Vol: 'Flight',
  Combat: 'Combat',
  Navigation: 'Navigation',
  Systèmes: 'Systems',
  Approche: 'Approach',
  Console: 'Console',
  'Page libre': 'Blank page',
  Minage: 'Mining',
  Transport: 'Transport',
  Exploration: 'Exploration',
  Récupération: 'Salvage',
  Course: 'Racing',
  Pilote: 'Pilot',
  Ingénieur: 'Engineer',
  Copilote: 'Co-pilot',
  Standard: 'Standard',
  'Mon cockpit': 'My cockpit',
  Profil: 'Profile',
  'Poste pilote': 'Pilot station',
  'Tableau de vol': 'Flight board',
  'Mustang Gamma · Course': 'Mustang Gamma · Racing',
  'Ingénierie · Portrait': 'Engineering · Portrait',
  'Copilote · Transit': 'Co-pilot · Transit',
  'Ingénierie · Suivi de vol': 'Engineering · Flight tracking',
  'RSI · Orbite': 'RSI · Orbit',
  'Drake · Atelier': 'Drake · Workshop',
  'Origin · Opale': 'Origin · Opal',
  'Anvil · Tactique': 'Anvil · Tactical',
  'Aegis · Sentinelle': 'Aegis · Sentinel',
  'Mirai · Impulsion': 'Mirai · Impulse',
  'Argo · Fonderie': 'Argo · Foundry',
  'Consolidated Outland · Frontière': 'Consolidated Outland · Frontier',
  'Banu · Ambre': 'Banu · Amber',
  'Gatac · Prisme': 'Gatac · Prism',
  'Kruger · Acier': 'Kruger · Steel',
  'Aopoa · Spectre': 'Aopoa · Spectrum',
  Train: 'Landing gear',
  Phares: 'Lights',
  Portes: 'Doors',
  Moteurs: 'Engines',
  Verrous: 'Locks',
  Cible: 'Target',
  Boucliers: 'Shields',
  Évasion: 'Evasion',
  Armement: 'Weapons',
  Énergie: 'Energy',
  Balise: 'Beacon',
  Décollage: 'Takeoff',
  Saut: 'Jump',
  Puissance: 'Power',
  Éclairage: 'Lighting',
  Soute: 'Cargo bay',
  Leurres: 'Decoys',
  Éjection: 'Eject',
  Extraction: 'Extraction',
  'Arrêt laser': 'Laser off',
  Verrouillage: 'Lock',
  Faisceau: 'Beam',
  Intensité: 'Intensity',
  Tracteur: 'Tractor',
  Fracture: 'Fracture',
  Carte: 'Map',
  Portée: 'Range',
  Réacteurs: 'Power plants',
  'Refroid.': 'Cooling',
  Refroidissement: 'Cooling',
  Capteurs: 'Sensors',
  Armes: 'Weapons',
  'Gén. boucliers': 'Shield gen.',
  Émetteurs: 'Emitters',
  Séparateur: 'Separator',
  Zone: 'Zone'
}

// Textes de l’interface. {n} et {m} sont des nombres, {t} un texte à
// traduire à son tour, {x} un nom choisi par le joueur et {v} une valeur.
export const TEXTS = {
  // Cartes du tableau de vol
  'Génér.': 'Gener.',
  'En marche': 'On',
  'Coupé': 'Off',
  '{v} coupés': '{v} off',
  '{v} coupé': '{v} off',
  'Tout en marche': 'All on',
  'Général': 'Main',
  'Calcul en vol': 'Worked out in flight',
  'pente estimée': 'estimated slope',
  'En mouvement, au-dessus de 1 m/s': 'Moving, above 1 m/s',
  'Dernière réponse': 'Last reply',
  'Micro en démonstration': 'Microphone in demo',
  'Micro à l’écoute': 'Microphone listening',
  'Micro au repos': 'Microphone idle',
  'Micro inconnu': 'Microphone unknown',
  'Voix active': 'Voice on',
  'Voix inactive': 'Voice off',
  'Énergie et carburant': 'Power and fuel',
  'Vaisseau et boucliers': 'Ship and shields',
  'Voyage et atterrissage': 'Travel and landing',
  'Outils': 'Tools',
  'Touches': 'Keys',
  'Av.': 'Fr.',
  'Arr.': 'Re.',
  'Gau.': 'Le.',
  'Dr.': 'Ri.',
  'Nord': 'North',
  'Nord-est': 'North-east',
  'Est': 'East',
  'Sud-est': 'South-east',
  'Sud': 'South',
  'Sud-ouest': 'South-west',
  'Ouest': 'West',
  'Nord-ouest': 'North-west',
  'Confirmer': 'Confirm',
  'Inconnu': 'Unknown',
  'Consommation': 'Consumption',
  '{v} faces': '{v} faces',
  // Vue « Véhicule terrestre »
  'Véhicule terrestre': 'Ground vehicle',
  'Véhicule antigravité': 'Grav-lev vehicle',
  'Conduite': 'Driving',
  'Commandes du véhicule': 'Vehicle controls',
  'Au sol': 'On the ground',
  'Antigravité': 'Grav-lev',
  'Sur l’eau': 'On water',
  'Vitesse non transmise': 'Speed not sent',
  'Contact': 'Ignition',
  'Ouvertes': 'Open',
  'Fermées': 'Closed',
  // Carte Minage
  Minage: 'Mining',
  MINAGE: 'MINING',
  'Ça passe': 'It breaks',
  'Trop juste': 'Too close',
  'Trop gros': 'Too big',
  'Aucun rocher': 'No rock',
  Estimation: 'Estimate',
  'Se règle sur le PC de jeu': 'Set it on the gaming PC',
  'Scanne un rocher, puis tape sa masse': 'Scan a rock, then enter its mass',
  'Surveille l’instabilité': 'Watch the instability',
  'Passe avec {v}': 'Breaks with {v}',
  'Passe à {v} lasers': 'Breaks with {v} lasers',
  'Laisse ce rocher': 'Leave this rock',
  Masse: 'Mass',
  Résistance: 'Resistance',
  'Masse maximale': 'Maximum mass',
  'Changer de laser': 'Change laser',
  'Masse du rocher, en kg': 'Rock mass, in kg',
  'Résistance du rocher, en %': 'Rock resistance, in %',
  'Effacer un chiffre': 'Erase a digit',
  'Nombre de lasers': 'Number of lasers',
  'Taille {v}': 'Size {v}',
  'Sans gadget': 'No gadget',

  // Carte En attente
  'En attente': 'Waiting on',
  '+ Minuteur': '+ Timer',
  Minuteur: 'Timer',
  'Nom, facultatif': 'Name, optional',
  'Nom du minuteur': 'Timer name',
  '+1 min': '+1 min',
  '+10 min': '+10 min',
  '+1 h': '+1 h',
  Zéro: 'Zero',
  'Remettre la durée à zéro': 'Reset the length to zero',
  Démarrer: 'Start',
  'Six minuteurs au maximum': 'Six timers at most',
  'Minuteur non enregistré': 'Timer not saved',
  'Retirer le minuteur': 'Remove the timer',
  'Rien en attente': 'Nothing waiting',
  'Sans limite': 'No time limit',
  Expiré: 'Expired',
  '{n} terminés': '{n} done',
  Raffinerie: 'Refinery',
  Hangar: 'Hangar',
  // Carte Star Fleet
  'Star Fleet': 'Star Fleet',
  Flotte: 'Fleet',
  Routes: 'Routes',
  'Soute totale': 'Total cargo',
  '{n} vaisseau': '{n} ship',
  '{n} vaisseaux': '{n} ships',
  'Partagée avec ta corporation': 'Shared with your organization',
  'Hors ligne · données de {v}': 'Offline · data from {v}',
  'Connecte-toi dans Lira Deck : Réglages → Star Fleet.': 'Sign in from Lira Deck: Settings → Star Fleet.',
  'Star Fleet ne répond pas. Nouvel essai dans une minute.': 'Star Fleet is not responding. Trying again in a minute.',
  'Ton hangar est vide': 'Your hangar is empty',
  'Aucune route enregistrée': 'No saved routes',
  // Tableau de vol, alerte missile et roue
  Voyants: 'Warning lights',
  'Saut quantique': 'Quantum jump',
  'Contrat suivi': 'Tracked contract',
  'Journal de vol': 'Flight log',
  'Vitesse et boost': 'Speed and boost',
  'Mesures de vol': 'Flight readings',
  'Roue de commandes': 'Command wheel',
  'Ouvrir la roue de commandes': 'Open the command wheel',
  Roue: 'Wheel',
  'Nouveau tableau': 'New board',
  'Installer le nouveau tableau sur ce cockpit. Tes profils restent en place.':
    'Install the new board on this cockpit. Your profiles stay in place.',
  'Tableau de vol installé': 'Flight board installed',
  'ton ancien profil reste dans le Studio': 'your previous profile stays in the Studio',
  'career/Tableau de vol': 'career/Flight board',
  'Missile en approche': 'Incoming missile',
  'Essayer l’alerte missile': 'Try the missile warning',
  'Zone d’armistice': 'Armistice zone',
  'Commande indisponible': 'Command unavailable',
  ALIM: 'PWR',
  ARMES: 'WPN',
  PROP: 'THR',
  BOUCL: 'SHLD',
  REFR: 'COOL',
  QUANT: 'QDRV',
  PROX: 'PROX',
  Armes: 'Weapons',
  Propulseurs: 'Thrusters',
  Refroidissement: 'Cooling',
  'Moteur quantique': 'Quantum drive',
  Proximité: 'Proximity',
  'Toutes les armes': 'All weapons',
  'Livraison prioritaire': 'Priority delivery',
  'Déposer la caisse au dépôt 12': 'Drop the crate at depot 12',
  'Saut quantique engagé': 'Quantum jump started',
  'Fin du saut quantique': 'Quantum jump ended',
  'Alignement quantique': 'Quantum alignment',
  'Réacteurs allumés': 'Power plants on',
  'Réacteurs coupés': 'Power plants off',
  'Vaisseau en vol': 'Ship airborne',
  'Boucliers faibles': 'Shields low',
  'À bord': 'On board',
  'SOUS LE FEU': 'UNDER FIRE',
  ALERTE: 'WARNING',
  'À SURVEILLER': 'CAUTION',
  'SYSTÈMES NOMINAUX': 'SYSTEMS NOMINAL',
  'SANS DONNÉE': 'NO DATA',
  'Sans donnée': 'No data',
  Éteint: 'Off',
  Prêt: 'Ready',
  Prête: 'Ready',
  Alignement: 'Alignment',
  'En route': 'In transit',
  'Distance restante': 'Distance left',
  'Destination non affichée': 'Destination not shown',
  'Aucune destination': 'No destination',
  Bruit: 'Noise',
  'Aucune arme': 'No weapons',
  Objectifs: 'Objectives',
  'Visible sur le PC de jeu': 'Visible on the gaming PC',
  'Aucun contrat suivi': 'No tracked contract',
  'Suis un contrat dans le mobiGlas pour l’afficher ici.': 'Track a contract in the mobiGlas to show it here.',
  'Aucun événement': 'No events',
  Verticale: 'Vertical',
  'Force G': 'G-force',
  Serveur: 'Server',
  'Recherche et loi': 'Wanted level and law',
  'Aides au vol': 'Flight aids',
  'images/s': 'frames/s',
  Latence: 'Latency',
  Pertes: 'Packet loss',
  'Active « Game Telemetry Debug Info » dans les options du jeu.':
    'Turn on "Game Telemetry Debug Info" in the game options.',
  'Hors juridiction': 'No jurisdiction',
  'Non recherché': 'Not wanted',
  'Vol couplé': 'Coupled',
  'Durée d’appui': 'Press length',
  'Appui bref': 'Short press',
  Stabilité: 'Stability',
  'Protection G': 'G-safe',
  Croisière: 'Cruise',
  Limiteur: 'Limiter',
  'Risque de décrochage': 'Stall risk',
  'Boost critique': 'Boost critical',
  Pic: 'Peak',
  Sorti: 'Down',
  Rentré: 'Up',
  FURTIF: 'STEALTH',
  'Mode de vol': 'Flight mode',
  Régulateur: 'Cruise control',
  'Demande tour': 'Call tower',
  Cabine: 'Cabin',
  Lieu: 'Location',
  // Commandes de la roue (deck/commands.js).
  'Mode vertical (VTOL)': 'VTOL',
  'Vol découplé': 'Decoupled flight',
  'Régulateur de vitesse': 'Cruise control',
  'Limiteur de vitesse': 'Speed limiter',
  'Aide de proximité': 'Proximity assist',
  'Protection contre les G': 'G-force safety',
  'Compensation de gravité': 'Gravity compensation',
  'Déployer les ailes': 'Deploy wings',
  'Replier les ailes': 'Fold wings',
  'Changer la configuration des ailes': 'Switch wing configuration',
  'Activer le VTOL': 'VTOL on',
  'Couper le VTOL': 'VTOL off',
  'Passer en découplé': 'Go decoupled',
  'Passer en couplé': 'Go coupled',
  'Activer la protection contre les G': 'G-force safety on',
  'Couper la protection contre les G': 'G-force safety off',
  'Activer l’aide de proximité': 'Proximity assist on',
  'Couper l’aide de proximité': 'Proximity assist off',
  Stabilisation: 'Stability',
  'Compensation du vent': 'Wind compensation',
  'Aide à la visée (ESP)': 'Aim assist (ESP)',
  'Affichage de vol avancé': 'Advanced flight HUD',
  'Remettre à zéro les G maximum': 'Reset max G',
  'Train d’atterrissage': 'Landing gear',
  'Demander l’atterrissage': 'Request landing',
  'Demander l’amarrage': 'Request docking',
  'Sortie du train': 'Gear down',
  'Rentrer le train': 'Gear up',
  'Alimentation générale': 'Main power',
  'Alimentation des armes': 'Weapons power',
  'Préparer le vaisseau au vol': 'Flight ready',
  'Allumer le vaisseau': 'Main power on',
  'Éteindre le vaisseau': 'Main power off',
  'Allumer les moteurs': 'Engines on',
  'Couper les moteurs': 'Engines off',
  'Allumer les boucliers': 'Shields on',
  'Couper les boucliers': 'Shields off',
  'Alimenter les armes': 'Weapons power on',
  'Couper les armes': 'Weapons power off',
  'Verrous des portes': 'Door locks',
  'Ouvrir les portes': 'Open doors',
  'Fermer les portes': 'Close doors',
  'Verrouiller les portes': 'Lock doors',
  'Déverrouiller les portes': 'Unlock doors',
  'Verrouiller les sas': 'Lock ports',
  'Déverrouiller les sas': 'Unlock ports',
  'Verrous des sas': 'Port locks',
  'Vision nocturne': 'Night vision',
  'Allumer les phares': 'Lights on',
  'Éteindre les phares': 'Lights off',
  'Activer la vision nocturne': 'Night vision on',
  'Couper la vision nocturne': 'Night vision off',
  'Ping radar': 'Radar ping',
  'Mode scan': 'Scan mode',
  'Carte stellaire': 'Star map',
  'Mode quantique': 'Quantum mode',
  'Contacter la cible': 'Hail target',
  'Mode manœuvre (SCM)': 'Maneuver mode (SCM)',
  'Mode navigation (NAV)': 'Navigation mode (NAV)',
  'Changer SCM / NAV': 'Switch SCM / NAV',
  'Mode furtif': 'Stealth mode',
  'Mode vol': 'Flight mode',
  'Mode canons': 'Guns mode',
  'Mode minage': 'Mining mode',
  'Mode récupération': 'Salvage mode',
  'Mode ravitaillement': 'Refuel mode',
  'Mode opérateur suivant': 'Next operator mode',
  'Mode opérateur précédent': 'Previous operator mode',
  'Tourelle à distance 1': 'Remote turret 1',
  'Tourelle à distance 2': 'Remote turret 2',
  'Tourelle à distance 3': 'Remote turret 3',
  'Essuyer la visière': 'Wipe visor',
  Égaliser: 'Balance',
  'Répartition égale': 'Balance power',
  'Moins d’énergie': 'Less power',
  'Plus d’énergie': 'More power',
  'Touche encore pour confirmer': 'Tap again to confirm',
  Suite: 'More',
  'Active les actions du jeu pour remplir la roue.': 'Turn on game actions to fill the wheel.',
  // Instruments
  Hydrogène: 'Hydrogen',
  'Réserve boost': 'Boost reserve',
  'Réserve de boost': 'Boost reserve',
  Quantique: 'Quantum',
  'Carburant quantique': 'Quantum fuel',
  Intégrité: 'Integrity',
  'Intégrité faible': 'Low integrity',
  Poussée: 'Thrust',
  Vitesse: 'Speed',
  Alimentation: 'Power supply',
  Vaisseau: 'Ship',
  Autonomie: 'Endurance',
  Trajectoire: 'Trajectory',
  Chronomètre: 'Stopwatch',
  Atterrissage: 'Landing',
  Diagnostic: 'Diagnostics',
  Texte: 'Text',
  'Hologramme 3D': '3D hologram',
  Ingénierie: 'Engineering',
  'Boîte noire': 'Black box',
  Cap: 'Heading',
  Coque: 'Hull',
  'Coque critique': 'Hull critical',
  Dégâts: 'Damage',
  Réserves: 'Reserves',
  'Instruments de vol': 'Flight instruments',
  'Lira Deck · Instruments de vol': 'Lira Deck · Flight instruments',
  'LIRA / STAR CITIZEN · NON AFFILIÉ À CIG OU RSI': 'LIRA / STAR CITIZEN · NOT AFFILIATED WITH CIG OR RSI',
  'Alt. mer': 'Sea alt.',
  'Altitude mer': 'Sea altitude',
  'Radar terrain': 'Terrain radar',
  'Hauteur radar': 'Radar height',
  'V. verticale': 'Vert. speed',
  'Vitesse verticale': 'Vertical speed',
  'Vitesse en mètres par seconde': 'Speed in meters per second',
  'Terrain proche': 'Terrain close',
  'En attente du flux': 'Waiting for the stream',
  rentré: 'retracted',
  sorti: 'extended',
  'en sortie': 'extending',
  'en rentrée': 'retracting',
  Posé: 'Landed',
  'Vitesse inconnue': 'Unknown speed',
  'Descente rapide': 'Rapid descent',
  'Verticale stable': 'Vertically stable',
  Descente: 'Descending',
  Montée: 'Climbing',
  'Vitesse faible': 'Low speed',
  Chasseur: 'Fighter',
  'Vaisseau mère': 'Capital ship',
  Industriel: 'Industrial',
  'PENTE ESTIMÉE': 'ESTIMATED SLOPE',
  'Pente estimée': 'Estimated slope',
  '{t} · Pente estimée {x}': '{t} · Estimated slope {x}',
  'Accél. estimée': 'Est. accel.',
  ARRÊT: 'STOPPED',
  INDISPONIBLE: 'UNAVAILABLE',
  MONTÉE: 'CLIMBING',
  DESCENTE: 'DESCENDING',
  PALIER: 'LEVEL',
  'En attente': 'Waiting',
  Configurer: 'Configure',
  Terminer: 'Done',
  Colonnes: 'Columns',
  Réinitialiser: 'Reset',
  'Choisis la seconde position.': 'Choose the second position.',
  'Touche deux instruments pour échanger leurs places.': 'Tap two instruments to swap them.',
  'Plein écran': 'Full screen',
  'Plein écran indisponible': 'Full screen unavailable',
  'Quitter le plein écran': 'Exit full screen',

  // Boucliers et impacts
  Avant: 'Front',
  Arrière: 'Rear',
  Gauche: 'Left',
  Droite: 'Right',
  Centre: 'Center',
  'Centre · rééquilibrer': 'Center · rebalance',
  'Face G.': 'Left face',
  'Face D.': 'Right face',
  Bulle: 'Bubble',
  'AV {v}': 'FR {v}',
  'AR {v}': 'RE {v}',
  'G {n}%': 'L {n}%',
  'D {n}%': 'R {n}%',
  'G {n} %': 'L {n} %',
  'D {n} %': 'R {n} %',
  'G —': 'L —',
  'D —': 'R —',
  'BULLE COMMUNE': 'SHARED BUBBLE',
  '{n} FACES': '{n} FACES',
  '{n} faces': '{n} faces',
  'TOTAL SEUL': 'TOTAL ONLY',
  'Total seul': 'Total only',
  'BOUCLIERS {v}': 'SHIELDS {v}',
  'Boucliers {v}': 'Shields {v}',
  'Bulle {v}': 'Bubble {v}',
  '{t} ?': '{t} ?',
  'Impact · zone inconnue': 'Impact · unknown area',
  'Impact · côté inconnu': 'Impact · unknown side',
  'Impact signalé': 'Impact reported',
  'Aucun impact': 'No impact',
  'Aucun impact détecté': 'No impact detected',
  'Face probable du bouclier, estimée par les variations de charge.':
    'Probable shield face, estimated from charge variations.',
  'Aucune position de dégât connue.': 'No known damage position.',
  'Affichage d’une bulle unique': 'Single bubble display',
  Anneau: 'Ring',
  '4 arcs liés': '4 linked arcs',
  'Les quatre arcs liés suivent la même valeur. Les vraies faces restent séparées.':
    'The four linked arcs follow the same value. Real faces stay separate.',
  'Simulation · faces du bouclier': 'Simulation · shield faces',
  'Simulation · boucliers': 'Simulation · shields',
  'Bulle unique · aucune répartition possible.': 'Single bubble · no distribution possible.',
  'En pilotage, touche un côté pour le renforcer et le centre pour équilibrer.':
    'While flying, tap a side to reinforce it and the center to balance.',
  '2 faces · avant et arrière.': '2 faces · front and rear.',
  '4 faces · avant, arrière, gauche et droite.': '4 faces · front, rear, left and right.',
  'Répartition inconnue.': 'Unknown distribution.',
  '{t} Lecture seule en jeu.': '{t} Read-only in game.',
  'Rééquilibrer les boucliers': 'Rebalance the shields',
  Renforcer: 'Reinforce',

  // Hologramme
  'Vue 3D manuelle du vaisseau générique': 'Manual 3D view of the generic ship',
  'INCL. ESTIMÉE': 'EST. TILT',
  'ARRIVÉE {v}': 'ARRIVAL {v}',
  'Glisse pour faire pivoter le vaisseau ou utilise les flèches. Début rétablit la vue 3D.':
    'Drag to rotate the ship or use the arrow keys. Home restores the 3D view.',
  Dessus: 'Top',
  Recentrer: 'Recenter',
  'Simuler un impact sur cet hologramme': 'Simulate an impact on this hologram',
  'CAP {v}': 'HDG {v}',
  'Sans signal': 'No signal',

  // Énergie et systèmes
  Survie: 'Life support',
  Gravité: 'Gravity',
  ÉNERGIE: 'ENERGY',
  'Énergie en lecture seule.': 'Energy is read-only.',
  'Simulation · 12 unités à répartir.': 'Simulation · 12 units to distribute.',
  'État des circuits · niveaux non reçus': 'Circuit status · levels not received',
  'réserve {n}': 'reserve {n}',
  'Circuits en lecture seule.': 'Circuits are read-only.',
  'Touche un circuit pour simuler sa mise sous tension ou son arrêt.':
    'Tap a circuit to simulate powering it on or off.',
  'Lecture seule': 'Read-only',
  'Gén. B.': 'Shld gen.',
  'Émett.': 'Emit.',
  'Historique hydrogène': 'Hydrogen history',
  'Débit H₂': 'H₂ flow',
  'Autonomie estimée': 'Estimated endurance',
  'EN MOUVEMENT': 'MOVING',
  'Vitesse > 1 m/s': 'Speed > 1 m/s',
  MICRO: 'MICROPHONE',
  'DERNIÈRE RÉPONSE API': 'LAST API RESPONSE',
  Démo: 'Demo',
  Écoute: 'Listening',
  Repos: 'Idle',
  'Deck vocal': 'Voice Deck',
  Actif: 'Active',
  Inactif: 'Inactive',
  Micro: 'Microphone',

  // Listes de vérification
  Démarrage: 'Start-up',
  'Réacteurs actifs': 'Power plants on',
  'Survie active': 'Life support on',
  'Portes fermées': 'Doors closed',
  'Poste prêt': 'Station ready',
  'Autorisation reçue': 'Clearance received',
  'Zone dégagée': 'Area clear',
  'Moteurs actifs': 'Engines on',
  'Générateurs actifs': 'Generators on',
  'Train rentré': 'Gear up',
  'Train sorti': 'Gear down',
  'Vaisseau posé': 'Ship landed',
  'Moteurs coupés': 'Engines off',
  '{t} ⇄': '{t} ⇄',
  inconnu: 'unknown',
  manuel: 'manual',

  // Ingénierie et boîte noire
  'Revoir les dernières secondes': 'Review the last seconds',
  Direct: 'Live',
  Suivi: 'Tracking',
  'Relecture · −{x}': 'Replay · −{x}',
  'Relecture · fin': 'Replay · end',
  Recharge: 'Recharging',
  'À cet instant': 'At this moment',
  'En attente de télémétrie': 'Waiting for telemetry',
  'Il y a {n} s': '{n} s ago',
  'Recharge en cours': 'Recharging now',
  'Charge globale': 'Overall charge',

  // Personnage
  Pouls: 'Pulse',
  Santé: 'Health',
  'O₂ sanguin': 'Blood O₂',
  'Temp. corporelle': 'Body temp.',
  Hydratation: 'Hydration',
  'Lieu et contrat': 'Place and contract',
  Émotes: 'Emotes',
  'Édition en cours': 'Editing in progress',
  'Activer les émotes': 'Enable emotes',
  'Lecture des émotes proposées par le jeu…': 'Reading the emotes the game offers…',
  'Les émotes attendent ton accord pour être envoyées au jeu.':
    'Emotes need your permission before they are sent to the game.',
  Saluts: 'Greetings',
  Réactions: 'Reactions',
  Gestes: 'Gestures',
  Provocations: 'Taunts',
  'Faire coucou': 'Wave',
  'Dire bonjour': 'Greet',
  'Salut militaire': 'Salute',
  'S’incliner': 'Bow',
  'Garde-à-vous': 'Attention',
  'Position de repos': 'At ease',
  'D’accord': 'Agree',
  'Pas d’accord': 'Disagree',
  Acclamer: 'Cheer',
  Applaudir: 'Clap',
  Rire: 'Laugh',
  Pleurer: 'Cry',
  Stupeur: 'Gasp',
  Colère: 'Angry',
  Ennui: 'Bored',
  Échec: 'Failure',
  Danser: 'Dance',
  'S’asseoir': 'Sit',
  Dormir: 'Sleep',
  'Montrer du doigt': 'Point',
  'Viens ici': 'Come here',
  Attends: 'Wait',
  'Montrer ses muscles': 'Flex',
  Siffler: 'Whistle',
  Lancement: 'Launch',
  Provoquer: 'Taunt',
  Menacer: 'Threaten',
  'Geste grossier': 'Rude gesture',
  'Se vanter': 'Gloat',
  'Poule mouillée': 'Chicken',
  Flirter: 'Flirt',
  Roter: 'Burp',
  'Bla-bla': 'Blah',
  'Ça sent mauvais': 'Smells bad',
  'Vue à pied': 'On-foot view',
  'Vue EVA': 'EVA view',
  'Disposition enregistrée.': 'Layout saved.',
  Environnement: 'Environment',
  'Déplacer, agrandir, retirer ou ajouter les cartes de cet écran':
    'Move, resize, remove or add the cards on this screen',
  'Tous les modules sont déjà dans cette vue.': 'Every module is already in this view.',
  'Tracé simulé': 'Simulated trace',
  'Tracé indisponible': 'Trace unavailable',
  'HUD personnage': 'Character HUD',
  Personnage: 'Character',
  'Effets animés': 'Animated effects',
  'Animations réduites dans le système': 'Animations are reduced in the system',
  'Silhouette 3D illustrative. Glisse pour tourner ou utilise les flèches.':
    'Illustrative 3D figure. Drag to rotate or use the arrow keys.',
  'Tourner à gauche': 'Rotate left',
  'Tourner à droite': 'Rotate right',
  Atmosphère: 'Atmosphere',
  Extérieur: 'Outside',
  Pression: 'Pressure',
  Rayonnement: 'Radiation',
  Respirable: 'Breathable',
  Irrespirable: 'Not breathable',
  'JEU LOCAL': 'LOCAL GAME',
  'Revoir le personnage en démonstration': 'Show the character demo again',
  'Afficher automatiquement le personnage sur ce poste à pied et en EVA':
    'Show the character automatically on this station on foot and in EVA',
  'Revenir au cockpit pour cette démonstration': 'Return to the cockpit for this demo',
  'Revenir au cockpit et suspendre la bascule automatique sur ce poste':
    'Return to the cockpit and pause automatic switching on this station',

  // Touches des écrans multifonctions
  'BOUCL.': 'SHLD',
  'ALIM.': 'PWR',
  'ÉNER.': 'ENRG',
  'VAIS.': 'SHIP',
  'MAINT.': 'MAINT.',
  'AUTO.': 'ENDUR.',
  LISTE: 'LIST',
  'TRAJ.': 'TRAJ.',
  'DIAG.': 'DIAG.',
  INGÉ: 'ENG',
  'HIST.': 'HIST.',
  VOL: 'FLT',
  'RÉS.': 'RES.',
  ÉTAT: 'STATE',
  'Raccourcis du MFD': 'MFD shortcuts',
  'Raccourcis du MFD {n}': 'MFD {n} shortcuts',
  'Capot ouvert · confirme sous 4 s': 'Guard open · confirm within 4 s',
  'Capot refermé · aucun envoi': 'Guard closed · nothing sent',
  Rétroéclairage: 'Backlight',
  'Rétroéclairage du MFD': 'MFD backlight',
  'Mode nuit du MFD': 'MFD night mode',
  Nuit: 'Night',
  'Nuit · active': 'Night · on',
  'MFD précédent': 'Previous MFD',
  'MFD suivant': 'Next MFD',
  'Diminuer la luminosité': 'Decrease brightness',
  'Augmenter la luminosité': 'Increase brightness',
  JOUR: 'DAY',
  NUIT: 'NIGHT',
  'Jour ou nuit': 'Day or night',
  'Changer MFD {n}': 'Change MFD {n}',
  'Changer MFD gauche': 'Change left MFD',
  'Changer MFD droit': 'Change right MFD',
  'Changer MFD central': 'Change center MFD',
  'MFD {n} · {t}': 'MFD {n} · {t}',

  // En-tête et navigation
  'Lira Deck · Cockpit tactile': 'Lira Deck · Touch cockpit',
  'Retour au cockpit': 'Back to the cockpit',
  Profils: 'Profiles',
  'Profils · {x}': 'Profiles · {x}',
  'Mode immersif': 'Immersive mode',
  Immersion: 'Immersive',
  'Jeu local': 'Local game',
  Pilotage: 'Fly',
  Édition: 'Edit',
  'Mode nuit': 'Night mode',
  'Revenir au jour': 'Back to day mode',
  'Fermer les options': 'Close options',
  'Rallumer les MFD simulés': 'Turn the simulated MFDs back on',
  'Modifier ce poste dans le Studio': 'Edit this station in the Studio',
  'Modifier dans le Studio': 'Edit in the Studio',
  'STUDIO · APERÇU {n} · LECTURE SEULE': 'STUDIO · PREVIEW {n} · READ-ONLY',
  'Simulation · Lecture seule': 'Simulation · Read-only',
  'Écran réseau': 'Network screen',
  'BUS DE PUISSANCE': 'POWER BUS',
  AUTOTEST: 'SELF-TEST',
  BIENVENUE: 'WELCOME',
  TÉLÉMÉTRIE: 'TELEMETRY',
  INITIALISATION: 'INITIALIZING',
  ACTIF: 'ACTIVE',
  VERROUILLÉ: 'LOCKED',
  Démonstration: 'Demo',
  'Studio · en pause': 'Studio · paused',
  'Jeu · actif': 'Game · active',
  'Activer les actions': 'Enable actions',
  'Connecté au jeu': 'Connected to the game',
  'STAR CITIZEN': 'STAR CITIZEN',
  'Affectations mises à jour': 'Assignments updated',
  'Liaison indisponible · commandes suspendues': 'Link unavailable · commands suspended',
  'Liaison locale perdue': 'Local link lost',
  'Hors jeu': 'Not in game',
  'Hors jeu · modifications conservées dans l’éditeur': 'Not in game · changes kept in the editor',
  'Aucun envoi au jeu': 'Nothing sent to the game',
  'Aucun envoi': 'Nothing sent',
  'aucun envoi': 'nothing sent',
  'aucun envoi au jeu': 'nothing sent to the game',
  'Modification dans le Studio · commandes suspendues': 'Being edited in the Studio · commands suspended',
  'À définir · touche la tuile pour choisir son action': 'Not set · tap the tile to choose its action',
  'Voyants actifs · touche Activer les actions': 'Indicators active · tap Enable actions',
  'Connexion…': 'Connecting…',
  'Disposition et voyants · active les actions en pilotage': 'Layout and indicators · enable actions in Fly mode',
  'Glisse pour déplacer · clic droit ou appui long pour les options':
    'Drag to move · right-click or long press for options',
  'TEST · AUCUN ENVOI': 'TEST · NOTHING SENT',
  DÉMONSTRATION: 'DEMO',
  'Flux indisponible': 'Stream unavailable',

  // Commandes du jeu
  'Commandes du jeu': 'Game commands',
  'Activer les actions API': 'Enable API actions',
  'Verrouiller les commandes': 'Lock commands',
  'Les voyants affichent l’état du vaisseau. Dans Star Citizen, active Game Telemetry Actions. Autorise ensuite les actions hors combat pour cette session sur les fenêtres locales de ce PC.':
    'Indicators show the ship’s status. In Star Citizen, turn on Game Telemetry Actions. Then allow non-combat actions for this session on this PC’s local windows.',
  '{n} actions disponibles. Règle les boutons dans le Studio.':
    '{n} actions available. Set up the buttons in the Studio.',
  'Ouvrir le Studio': 'Open the Studio',
  'Aucune action disponible. Vérifie Game Telemetry Actions dans le jeu.':
    'No action available. Check Game Telemetry Actions in the game.',
  '{n} action disponible · {x}. Choisis une action par bouton. Enregistrer ne déclenche rien. Les mécanismes complexes se règlent en Édition.':
    '{n} action available · {x}. Choose one action per button. Saving triggers nothing. Complex mechanisms are set up in Edit mode.',
  '{n} actions disponibles · {x}. Choisis une action par bouton. Enregistrer ne déclenche rien. Les mécanismes complexes se règlent en Édition.':
    '{n} actions available · {x}. Choose one action per button. Saving triggers nothing. Complex mechanisms are set up in Edit mode.',
  'À définir': 'Not set',
  Indisponible: 'Unavailable',
  'Cette page ne contient aucun bouton simple disponible. Utilise Édition pour changer une affectation existante.':
    'This page has no simple button available. Use Edit mode to change an existing assignment.',
  'Affectations enregistrées · appuie pour commander': 'Assignments saved · press to send commands',
  'Lecture des actions proposées par Star Citizen…': 'Reading the actions offered by Star Citizen…',
  'Connexion impossible. Vérifie Game Telemetry Actions dans le jeu.':
    'Could not connect. Check Game Telemetry Actions in the game.',
  'Action proposée par le jeu': 'Action offered by the game',
  'Copier l’action vers {x}': 'Copy the action to {x}',
  'Identifiant API facultatif': 'Optional API identifier',
  'Hors connexion ou commandes verrouillées · identifiant à vérifier en jeu.':
    'Offline or commands locked · check the identifier in game.',
  'Identifiant invalide · affectation précédente conservée': 'Invalid identifier · previous assignment kept',
  'À vérifier avec le catalogue du jeu': 'To be checked against the game’s list',
  'Sans affectation': 'Not assigned',
  'Aucune affectation': 'No assignment',
  Doublon: 'Duplicate',
  '{t} · Doublon avec {x}': '{t} · Same action as {x}',
  'Commandes suspendues': 'Commands suspended',
  'Action acceptée': 'Action accepted',
  'Envoi…': 'Sending…',
  'Résultat inconnu': 'Unknown result',
  'vérifie dans le jeu': 'check in the game',
  'En attente du jeu': 'Waiting for the game',
  'Commandes verrouillées dans Cockpit': 'Commands locked in Cockpit',
  'Action API disponible': 'API action available',
  'Action absente du catalogue autorisé': 'Action missing from the allowed list',
  'Cran {n}': 'Position {n}',
  'Jeu · API': 'Game · API',
  Bloqué: 'Blocked',
  'Commande indisponible ou verrouillée': 'Command unavailable or locked',
  'À affecter en édition': 'Assign it in Edit mode',
  Voyant: 'Indicator',
  'Voyant en lecture seule': 'Read-only indicator',
  'Cran non affecté · aucun envoi': 'Position not assigned · nothing sent',
  'Sens non affecté': 'Direction not assigned',
  '{x} · Activé en simulation': '{x} · On in simulation',
  '{x} · Désactivé en simulation': '{x} · Off in simulation',
  SOULEVER: 'LIFT',

  // Messages reçus du jeu et de Lira
  'À pied': 'On foot',
  Debout: 'Standing',
  Marche: 'Walking',
  'En course': 'Running',
  Accroupi: 'Crouched',
  'Arme en main': 'Weapon drawn',
  Estimé: 'Estimated',
  'En vol': 'In flight',
  'Flux actif': 'Stream active',
  Déconnecté: 'Disconnected',
  'Flux figé': 'Stream frozen',
  'Données périmées': 'Stale data',
  'Jeu sans réponse': 'Game not responding',
  'Trame sans en-tête': 'Frame without header',
  'Appel refusé': 'Call refused',
  'Phrase refusée ou renouvelée': 'Passphrase refused or renewed',
  'Vérifie la phrase de connexion': 'Check the connection passphrase',
  'Connecte-toi aux commandes d’un véhicule': 'Take the controls of a vehicle',
  'Liste indisponible. Vérifie Game Telemetry Actions.': 'List unavailable. Check Game Telemetry Actions.',
  'Aucune émote proposée par le jeu.': 'The game offers no emote.',
  'Aucune action compatible proposée par le jeu.': 'The game offers no compatible action.',
  Autres: 'Other',
  'Action inconnue': 'Unknown action',
  'Indisponible dans ce contexte': 'Unavailable in this context',
  'Commande trop rapide': 'Command too fast',
  'Échec de la commande': 'Command failed',
  'Autorisation incorrecte': 'Invalid authorization',
  'Session interrompue': 'Session interrupted',
  'Phrase invalide': 'Invalid passphrase',
  'Flux interrompu ou jeu indisponible': 'Stream interrupted or game unavailable',
  'Connexion impossible': 'Could not connect',
  'Reconnexion…': 'Reconnecting…',
  'Commande verrouillée': 'Command locked',
  'Commande expirée ou verrouillée': 'Command expired or locked',
  'Commande non autorisée': 'Command not authorized',
  'Réponse absente ou action refusée': 'No reply or action refused',
  'Maintien non autorisé': 'Hold not authorized',
  'Action bloquée par le jeu': 'Action blocked by the game',
  'Les actions API sont déjà actives pour cette session.': 'API actions are already active for this session.',
  'Confirmation locale requise': 'Local confirmation required',
  'Appui direct requis': 'Direct press required',

  // Profils et modèles
  'PROFILS DU COCKPIT': 'COCKPIT PROFILES',
  BIBLIOTHÈQUE: 'LIBRARY',
  'Gestion des profils': 'Profile management',
  'Mes profils': 'My profiles',
  Modèles: 'Templates',
  'Écran et rôle': 'Screen and role',
  Transférer: 'Transfer',
  'Mes cockpits': 'My cockpits',
  'Mes cockpits · {x}': 'My cockpits · {x}',
  'Depuis un modèle': 'From a template',
  'Un seul profil pour le jeu et la démonstration. Duplique-le pour créer une variante indépendante.':
    'One profile for both the game and the demo. Duplicate it to create an independent variant.',
  'Profil à utiliser': 'Profile to use',
  'Thème du cockpit': 'Cockpit theme',
  'Nom du profil': 'Profile name',
  Renommer: 'Rename',
  Dupliquer: 'Duplicate',
  'Charger le profil associé au changement de vaisseau': 'Load the linked profile when the ship changes',
  'Supprimer ce profil': 'Delete this profile',
  'Supprimer le profil « {x} » et ses pages ?': 'Delete the profile "{x}" and its pages?',
  'Automatique · constructeur': 'Automatic · manufacturer',
  'Ouvre une carte pour voir ses pages.': 'Open a card to see its pages.',
  Installer: 'Install',
  'active une copie sur ce poste et conserve tes autres profils. Les actions restent à affecter.':
    'activates a copy on this station and keeps your other profiles. Actions still need to be assigned.',
  'Type de modèle': 'Template type',
  Constructeurs: 'Manufacturers',
  'Métiers et bases': 'Careers and bases',
  'Par vaisseau': 'By ship',
  Exemples: 'Examples',
  Exemple: 'Example',
  'Filtrer les modèles': 'Filter templates',
  'Aucun modèle pour cette recherche.': 'No template matches this search.',
  '{n} modèles': '{n} templates',
  '{n} modèle': '{n} template',
  'Rechercher un constructeur ou un instrument': 'Search for a manufacturer or an instrument',
  'Rechercher un métier ou un instrument': 'Search for a career or an instrument',
  'Rechercher un vaisseau ou un constructeur': 'Search for a ship or a manufacturer',
  'Rechercher un exemple': 'Search for an example',
  'Aperçu de {t}': 'Preview of {t}',
  '{n} pages': '{n} pages',
  Installé: 'Installed',
  'Déjà installé · {x}': 'Already installed · {x}',
  'Installer {t}': 'Install {t}',
  Importé: 'Imported',
  Personnel: 'Personal',
  Constructeur: 'Manufacturer',
  Poste: 'Station',
  Métier: 'Career',
  'Métier {t}': '{t} career',
  'Base {t}': 'Base {t}',
  'Base standard': 'Standard base',
  Équipage: 'Crew',
  Utiliser: 'Use',
  '{n} p.': '{n} p.',
  'En attente du vaisseau': 'Waiting for the ship',
  'Écran {x}': 'Screen {x}',
  'Profil à exporter · {x}': 'Profile to export · {x}',
  'Dissocier ce vaisseau': 'Unlink this ship',
  'Associer au vaisseau actuel': 'Link to the current ship',
  'Rappel désactivé': 'Recall off',
  'Rappel pour {x}': 'Recalled for {x}',
  'associé à {x}': 'linked to {x}',
  'Installer une autre copie': 'Install another copy',
  'Installer la copie': 'Install the copy',
  'Remplacer le profil associé à {x}': 'Replace the profile linked to {x}',
  'Rappeler cette copie pour ce modèle de vaisseau': 'Recall this copy for this ship model',
  '{x} · {n} boutons': '{x} · {n} buttons',
  '{n} boutons': '{n} buttons',
  'Choisis un nom différent pour cette copie.': 'Choose a different name for this copy.',
  '{x} · installé et actif sur le cockpit {n}': '{x} · installed and active on cockpit {n}',
  'Un autre profil porte déjà ce nom.': 'Another profile already has this name.',
  'Ce profil a changé. Ferme et rouvre les profils pour le recharger.':
    'This profile has changed. Close and reopen the profiles to reload it.',
  'Profil illisible': 'Unreadable profile',
  'Ancienne disposition illisible': 'Unreadable old layout',
  'Disposition invalide': 'Invalid layout',
  'Profil illisible · sauvegarde désactivée pour protéger tes données':
    'Unreadable profile · saving disabled to protect your data',
  'Stockage plein': 'Storage full',
  'Stockage plein · modifications pour cette session': 'Storage full · changes for this session only',
  'Audio indisponible sur cet écran.': 'Audio unavailable on this screen.',
  'Copie disponible pour ce rôle jusqu’à la fermeture du Studio.':
    'Copy available for this role until the Studio closes.',
  'Disposition disponible sur les fenêtres locales · sans affectations ni images.':
    'Layout available on local windows · without assignments or images.',
  'Profil trop volumineux.': 'Profile too large.',
  'Aucun profil publié pour ce rôle.': 'No profile published for this role.',
  'Aucune copie pour ce rôle dans le Studio.': 'No copy for this role in the Studio.',
  'Connecte cet écran au PC avant de récupérer un profil.': 'Connect this screen to the PC before fetching a profile.',
  'Masquer le HUD transparent': 'Hide the transparent HUD',
  'Afficher le HUD transparent': 'Show the transparent HUD',
  'Profil supérieur à 4 Mo. Exporte sans les images.': 'Profile larger than 4 MB. Export without the images.',
  'Fichier invalide ou trop volumineux (4 Mo maximum).': 'Invalid or oversized file (4 MB maximum).',
  'Ferme le panneau ouvert avant de gérer les profils.': 'Close the open panel before managing profiles.',
  'Enregistre ou annule la disposition avant de gérer les profils.':
    'Save or cancel the layout before managing profiles.',
  'Mode nuit, sons et immersion': 'Night mode, sounds and immersion',
  'Contour lumineux · impact, boucliers et coque critique': 'Light border · impact, shields and critical hull',
  'Animer les alertes et impacts': 'Animate alerts and impacts',
  'Sons mécaniques du constructeur': 'Manufacturer’s mechanical sounds',
  'Allumage et effets de dégâts': 'Power-up and damage effects',
  'Intensité des effets': 'Effect intensity',
  'Mettre les MFD en veille si les réacteurs sont coupés': 'Put the MFDs on standby when the power plants are off',
  'Accent de cet écran': 'Accent for this screen',
  'Suivre le thème': 'Follow the theme',
  'Jour / nuit': 'Day / night',
  'Luminosité du Deck': 'Deck brightness',
  'Alertes du constructeur en jeu · test à l’activation': 'Manufacturer alerts in game · tested when turned on',
  'Seuils visuels de cet écran': 'Visual thresholds for this screen',
  'Le bandeau, les bips et le panneau Ingénierie suivent ces valeurs. À 30 % de coque ou moins, le contour devient rouge. La voix se règle dans Lira.':
    'The banner, beeps and Engineering panel follow these values. At 30% hull or less, the border turns red. The voice is set up in Lira.',
  'Seuils par défaut': 'Default thresholds',
  'Équipage et profils du PC': 'Crew and PC profiles',
  'Rôle de cet écran': 'Role of this screen',
  'Créer le poste de ce rôle': 'Create the station for this role',
  'Copier pour ce rôle': 'Copy for this role',
  'Récupérer la copie': 'Fetch the copy',
  'Synchronisation manuelle par rôle. Chaque réception crée une copie sans commandes ni images.':
    'Manual synchronization by role. Each fetch creates a copy without commands or images.',
  'Le fichier JSON contient toutes les pages du profil, ses MFD, boutons, zones, polices et couleurs. Les actions de jeu, accès, associations et réglages vocaux restent sur ce PC.':
    'The JSON file contains all the profile’s pages, MFDs, buttons, zones, fonts and colors. Game actions, access rights, links and voice settings stay on this PC.',
  'Inclure mes images et mon fond personnel': 'Include my images and custom background',
  'Vérifie les libellés et les droits des images avant tout partage.':
    'Check labels and image rights before sharing.',
  'Exporter ce profil': 'Export this profile',
  'Importer une copie': 'Import a copy',
  'APERÇU DE LA COPIE': 'COPY PREVIEW',
  'Nom du nouveau profil': 'New profile name',
  'Le nouveau profil deviendra actif. Les commandes seront à affecter et les profils existants seront conservés.':
    'The new profile will become active. Commands will need to be assigned and existing profiles will be kept.',

  // Éditeur
  Annuler: 'Cancel',
  '↶ Annuler': '↶ Undo',
  '↷ Rétablir': '↷ Redo',
  Fermer: 'Close',
  Enregistrer: 'Save',
  Bouton: 'Button',
  'Bouton {n}': 'Button {n}',
  Replacer: 'Reset position',
  'Historique local': 'Local history',
  'Historique indisponible · vérifie le stockage': 'History unavailable · check storage',
  'Brouillon enregistré · historique': 'Draft saved · history',
  'Brouillon local disponible': 'Local draft available',
  'Versions précédentes': 'Previous versions',
  'Aucune version précédente': 'No previous version',
  Reprendre: 'Resume',
  Restaurer: 'Restore',
  'Aperçu restauré · enregistre pour appliquer': 'Preview restored · save to apply',
  'Reprends un brouillon ou prévisualise une ancienne version, puis enregistre pour l’appliquer. Annuler efface le brouillon.':
    'Resume a draft or preview an older version, then save to apply it. Cancel deletes the draft.',
  Disposition: 'Layout',
  'Maj + glisser sur le cockpit': 'Shift + drag on the cockpit',
  Grouper: 'Group',
  'Ou Ctrl + clic': 'Or Ctrl + click',
  'Sélection multiple': 'Multiple selection',
  'Zoom de l’éditeur': 'Editor zoom',
  'Aligner à gauche': 'Align left',
  'En haut': 'Top',
  'Espacer ↔': 'Space ↔',
  'Espacer ↕': 'Space ↕',
  'Premier plan': 'Bring to front',
  'Arrière-plan': 'Send to back',
  Dégager: 'Clear overlaps',
  '{n} cartes superposées': '{n} overlapping cards',
  'Aucun conflit': 'No conflict',
  'Vérifie la place et les verrous': 'Check the space and the locks',
  'Les huit groupes sont déjà utilisés': 'All eight groups are already in use',
  '{n} sélectionné': '{n} selected',
  '{n} sélectionnés': '{n} selected',
  'Composants et images': 'Components and images',
  'Glisse un bouton sur le cockpit ou touche pour l’ajouter.': 'Drag a button onto the cockpit or tap to add it.',
  'Glisse un instrument dans un espace libre pour l’ajouter ou sur un MFD pour le remplacer. Un appui remplace le MFD sélectionné ou celui du centre. Si le centre a été supprimé, tu peux ajouter un nouveau panneau.':
    'Drag an instrument into an empty space to add it or onto an MFD to replace it. A tap replaces the selected MFD or the center one. If the center was deleted, you can add a new panel.',
  'Fond du profil': 'Profile background',
  'Retirer le fond': 'Remove the background',
  'Icône du bouton': 'Button icon',
  'Retirer l’icône': 'Remove the icon',
  'Image invalide': 'Invalid image',
  'Image PNG, JPEG ou WebP · 5 Mo maximum': 'PNG, JPEG or WebP image · 5 MB maximum',
  'Disposition et cadres': 'Layout and frames',
  'Aperçu par résolution': 'Preview by resolution',
  'Aperçu statique du panneau': 'Static panel preview',
  'Résolution du panneau': 'Panel resolution',
  '2560 × 1080 · Ultralarge': '2560 × 1080 · Ultrawide',
  '1024 × 768 · Tablette': '1024 × 768 · Tablet',
  'Aperçu impossible. Vérifie la disposition.': 'Could not preview. Check the layout.',
  'Grille de la page': 'Page grid',
  'Libre · garder les positions': 'Free · keep positions',
  'Une case par carte': 'One cell per card',
  'Appliquer la grille': 'Apply the grid',
  'Les instruments occupent plusieurs cases si possible. Glisse une carte pour la déplacer ou tire sur son coin pour la redimensionner.':
    'Instruments use several cells when possible. Drag a card to move it or pull its corner to resize it.',
  'Réorganiser la page actuelle': 'Rearrange the current page',
  Ultralarge: 'Ultrawide',
  'Cadres des instruments': 'Instrument frames',
  'Du thème': 'From the theme',
  Équerres: 'Corner brackets',
  'Double filet': 'Double line',
  'Touches physiques': 'Physical keys',
  'Déplacer avec le groupe': 'Move with the group',
  Indépendant: 'Independent',
  'Groupe {n}': 'Group {n}',
  'Les éléments d’un même groupe se déplacent ensemble. Chaque commande reste indépendante.':
    'Items in the same group move together. Each command stays independent.',
  'Instrument ou décor à ajouter': 'Instrument or decoration to add',
  'MFD / décor': 'MFD / decoration',
  'Tester les boutons': 'Test the buttons',
  'Nom de la page': 'Page name',
  Supprimer: 'Delete',
  Élément: 'Item',
  '{n} · {x} (masqué)': '{n} · {x} (hidden)',
  'Options du panneau': 'Panel options',
  Retirer: 'Remove',
  'Verrouiller la position': 'Lock position',
  'Déverrouiller la position': 'Unlock position',
  'Grille 2 %': '2% grid',
  Aimantation: 'Snapping',
  Copier: 'Copy',
  Coller: 'Paste',
  'Coller le MFD…': 'Paste the MFD…',
  'Coller le panneau…': 'Paste the panel…',
  'Coller le bouton': 'Paste the button',
  'Dupliquer le bouton': 'Duplicate the button',
  'Dupliquer le MFD…': 'Duplicate the MFD…',
  'Style et son du bouton': 'Button style and sound',
  'Son du bouton': 'Button sound',
  Doux: 'Soft',
  Relais: 'Relay',
  Numérique: 'Digital',
  Muet: 'Muted',
  Écouter: 'Listen',
  'Volume du bouton': 'Button volume',
  Forme: 'Shape',
  Thème: 'Theme',
  'Opacité du fond': 'Background opacity',
  'Halo du contour': 'Border glow',
  'Nom du style': 'Style name',
  Mémoriser: 'Store',
  'Styles enregistrés': 'Saved styles',
  Appliquer: 'Apply',
  Carré: 'Square',
  Arrondi: 'Rounded',
  'Sans nom': 'Unnamed',
  'Page vide': 'Empty page',
  'Afficher cet élément': 'Show this item',
  'Masquer cet élément': 'Hide this item',
  'Déverrouille toutes les positions pour réorganiser la page': 'Unlock every position to rearrange the page',
  'Déverrouille les positions avant de réorganiser.': 'Unlock the positions before rearranging.',
  'Choisis une grille plus grande pour cette page.': 'Choose a larger grid for this page.',
  'Libère de la place ou déverrouille une position': 'Free some space or unlock a position',
  'Position verrouillée · déverrouille l’élément ou son groupe pour le déplacer':
    'Position locked · unlock the item or its group to move it',
  'Grille pleine · active « Une case par carte » ou agrandis la grille':
    'Grid full · turn on "One cell per card" or enlarge the grid',
  'Élément supprimé · ↶ Annuler pour le retrouver': 'Item deleted · ↶ Undo to get it back',
  '{n}/{m} boutons · {x} panneaux': '{n}/{m} buttons · {x} panels',
  '{x} cases': '{x} cells',
  Redimensionner: 'Resize',
  'Ajoute un bouton ou un panneau avec un clic droit sur la page vide.':
    'Add a button or a panel by right-clicking the empty page.',
  'Ajoute un bouton à cette page pour commencer.': 'Add a button to this page to get started.',
  'Luminosité de cet instrument': 'Brightness of this instrument',
  'Luminosité · {x}': 'Brightness · {x}',
  Luminosité: 'Brightness',
  'Touche {n}': 'Key {n}',
  'Teinte de l’instrument': 'Instrument tint',
  'Reprendre la teinte du thème': 'Use the theme’s tint',
  Police: 'Font',
  'Sans sérif': 'Sans serif',
  Condensée: 'Condensed',
  'Donnée affichée': 'Displayed data',
  'Charge, carburants et autonomie estimée après 30 s de mesures. Les seuils se règlent dans Studio → Écran → Régler.':
    'Charge, fuel and estimated endurance after 30 s of measurements. Thresholds are set in Studio → Screen → Adjust.',
  'Relecture de la dernière minute en mémoire. En pilotage, fais glisser le curseur pour remonter le temps.':
    'Replay of the last minute in memory. While flying, drag the slider to go back in time.',
  'Silhouette 3D': '3D silhouette',
  Inclinaison: 'Tilt',
  Estimée: 'Estimated',
  Fixe: 'Fixed',
  'Le cap et les vitesses donnent une inclinaison illustrative. Glisse pour passer en vue libre. Reviens en 3D pour reprendre le suivi. Le ? indique une face probable.':
    'Heading and speeds give an illustrative tilt. Drag to switch to free view. Return to 3D to resume tracking. The ? marks a probable face.',
  Indicateur: 'Gauge type',
  Cadran: 'Dial',
  Segments: 'Segments',
  'Rotation +': 'Rotation +',
  'Rotation −': 'Rotation −',
  'Action du jeu': 'Game action',
  'Jeu local · {t}': 'Local game · {t}',
  'aucun envoi en simulation': 'nothing sent in simulation',
  'Pour affecter une action, ouvre Boutons et voix → Boutons du cockpit dans Lira Deck.':
    'To assign an action, open Buttons and voice → Cockpit buttons in Lira Deck.',
  'Nom du bouton': 'Button name',
  Mécanisme: 'Mechanism',
  Poussoir: 'Push button',
  Levier: 'Lever',
  'Molette − / +': 'Dial − / +',
  'Capot de sécurité': 'Safety guard',
  'Voyant indépendant': 'Standalone indicator',
  'Sélecteur à crans': 'Multi-position selector',
  'Deux appuis distincts en local. Le capot se referme après 4 s.':
    'Two separate presses on this PC. The guard closes after 4 s.',
  'Sur le réseau, ce mécanisme est en lecture seule.': 'Over the network, this mechanism is read-only.',
  'Nombre de crans': 'Number of positions',
  'Cran à affecter': 'Position to assign',
  'Voyant en jeu': 'In-game indicator',
  Aucun: 'None',
  'Au repos': 'At rest',
  'Couleurs du thème': 'Theme colors',
  Icône: 'Icon',
  Couleur: 'Color',
  Ambre: 'Amber',
  Menthe: 'Mint',
  Corail: 'Coral',
  Marche: 'Power',
  Bouclier: 'Shield',
  Carburant: 'Fuel',
  Réglages: 'Settings',
  Fret: 'Cargo',
  Amarrage: 'Docking',
  Verrou: 'Lock',
  Soins: 'Medical',
  Orbite: 'Orbit',
  Entretien: 'Service',
  Caméra: 'Camera',
  Compas: 'Compass',
  Batterie: 'Battery',
  Vue: 'View',
  Sas: 'Airlock',
  Rampe: 'Ramp',
  Radiateur: 'Radiator',
  Parabole: 'Dish',
  Modifier: 'Change',
  'Changer de panneau': 'Change panel',
  'Changer de panneau…': 'Change panel…',
  'Ajouter un panneau': 'Add a panel',
  'Ajouter un panneau…': 'Add a panel…',
  'Ajouter un bouton': 'Add a button',
  'Page Console': 'Console page',
  'Ajouter sans remplacer': 'Add without replacing',
  'Écran multifonction': 'Multifunction display',
  'Composer · {x}': 'Compose · {x}',
  'Échanger avec {t}': 'Swap with {t}',
  'Copier le MFD': 'Copy the MFD',
  'Choisis l’instrument à remplacer sur cette page. Sa position et sa taille seront conservées.':
    'Choose the instrument to replace on this page. Its position and size will be kept.',
  'MFD copié · colle-le sur la page de ton choix': 'MFD copied · paste it on the page of your choice',
  'Bouton copié · colle-le sur la page de ton choix': 'Button copied · paste it on the page of your choice',
  'Grouper la sélection': 'Group the selection',
  'Dissocier du groupe': 'Remove from the group',
  'Afficher les éléments masqués': 'Show hidden items',
  Afficher: 'Show',
  Masquer: 'Hide',
  Décor: 'Decoration',
  'Panneau MFD': 'MFD panel',
  'Clic droit ou appui long sur un panneau pour ouvrir ses options':
    'Right-click or long press a panel to open its options',
  'Disposition enregistrée': 'Layout saved',
  'Disposition enregistrée sur le poste {n}': 'Layout saved on station {n}',
  'Disposition précédente rétablie': 'Previous layout restored',
  'Profil modifié sur un autre écran · annule pour le recharger':
    'Profile changed on another screen · cancel to reload it',
  'Le profil a changé ailleurs. Annule pour recharger la dernière version.':
    'The profile was changed elsewhere. Cancel to reload the latest version.',
  'Profil ou page supprimé · disposition ignorée': 'Profile or page deleted · layout ignored',
  'Impossible d’enregistrer. Vérifie le stockage.': 'Could not save. Check storage.',
  'Configuration incomplète': 'Incomplete configuration',
  'Profil ou page introuvable': 'Profile or page not found',
  'TEST LOCAL · AUCUN ENVOI': 'LOCAL TEST · NOTHING SENT',
  'Choisis un bouton pour lire son affectation. Touche son voyant pour simuler un état.':
    'Choose a button to read its assignment. Tap its indicator to simulate a state.',
  'Aucune commande exécutée': 'No command executed',
  Essayer: 'Try',

  // Écran réseau
  'Lira Deck · Écran réseau': 'Lira Deck · Network screen',
  'LIRA DECK · STAR CITIZEN · NON AFFILIÉ À CIG OU RSI': 'LIRA DECK · STAR CITIZEN · NOT AFFILIATED WITH CIG OR RSI',
  Affichage: 'Display',
  Jauges: 'Gauges',
  'Page précédente': 'Previous page',
  'Page suivante': 'Next page',
  'Réglages de cet écran': 'Settings for this screen',
  Écran: 'Screen',
  'Afficher la navigation': 'Show navigation',
  'Code à usage unique de Lira Deck': 'Single-use code from Lira Deck',
  Associer: 'Pair',
  'Vérifie l’empreinte du certificat indiquée sur le PC de jeu. Ne saisis jamais la phrase du jeu ici.':
    'Check the certificate fingerprint shown on the gaming PC. Never enter the game passphrase here.',
  'Cet écran': 'This screen',
  'Connexion en attente': 'Waiting for connection',
  'Nom envoyé au PC de jeu': 'Name sent to the gaming PC',
  'Poste ingénieur': 'Engineer station',
  'À l’ouverture': 'On opening',
  'Dernière page utilisée': 'Last page used',
  Teinte: 'Tint',
  'Enregistré sur ce navigateur. Une page attribuée depuis le PC reste prioritaire.':
    'Saved in this browser. A page assigned from the PC takes priority.',
  'Couleurs par défaut': 'Default colors',
  'En pause': 'Paused',
  Quitter: 'Exit',
  'Chargement…': 'Loading…',
  'Simulation · lecture seule': 'Simulation · read-only',
  'Sur le PC, termine l’édition du cockpit': 'On the PC, finish editing the cockpit',
  'Sur le PC, choisis « Autoriser les actions sur cet écran »': 'On the PC, choose "Allow actions on this screen"',
  'Sur le PC, choisis « Activer l’API et autoriser cet écran »':
    'On the PC, choose "Enable the API and allow this screen"',
  'API · boutons encadrés': 'API · framed buttons',
  'Associe une action du jeu à un poussoir ou levier visible sur le PC':
    'Link a game action to a push button or lever visible on the PC',
  'Action API {n}': 'API action {n}',
  'Signal interrompu · reconnexion…': 'Signal lost · reconnecting…',
  'Image figée · reprise en cours': 'Image frozen · resuming',
  'Hors ligne · reconnexion…': 'Offline · reconnecting…',
  Fluide: 'Smooth',
  Lent: 'Slow',
  Éco: 'Eco',
  '{n} i/s': '{n} fps',
  'Confirme l’écran {x} sur le PC de jeu dans les deux minutes.':
    'Confirm screen {x} on the gaming PC within two minutes.',
  'Préparation du cockpit…': 'Preparing the cockpit…',
  'En attente du signal': 'Waiting for the signal',
  'Reconnexion · {n}': 'Reconnecting · {n}',
  'Réseau interrompu · reconnexion…': 'Network lost · reconnecting…',
  'Écran déconnecté': 'Screen disconnected',
  'Écran déconnecté. Actualise la page si le partage est toujours actif ou demande un nouveau code.':
    'Screen disconnected. Refresh the page if sharing is still on, or request a new code.',
  'Ce tableau a changé sur un autre écran. Clique sur « Terminé » pour le recharger.': 'This board changed on another screen. Click “Done” to reload it.',
  'Glisse un module pour le déplacer, tire son coin pour l’agrandir.': 'Drag a module to move it, pull its corner to resize it.',
  'Vue bloquée': 'Locked view',
  'Auto': 'Auto',
  'Choisir la vue ou déplacer les modules': 'Choose the view or move the modules',
  'Suivre le vol': 'Follow the flight',
  'Bloquer une vue': 'Lock a view',
  'Modifier la disposition': 'Edit the layout',
  'Vue à modifier': 'View to edit',
  'Vol normal': 'Normal flight',
  'Pas assez de place ici. Réduis ou retire un module.': 'Not enough room here. Shrink or remove a module.',
  'Pas assez de place dans une autre vue. Libère ce module pour le déplacer ici seulement.': 'Not enough room in another view. Unpin this module to move it here only.',
  '+ Ajouter un module': '+ Add a module',
  'Dernier changement annulé.': 'Last change undone.',
  'Disposition d’origine': 'Original layout',
  'Cette vue a retrouvé sa disposition d’origine. Les modules épinglés restent en place.': 'This view is back to its original layout. Pinned modules stay in place.',
  'Tout remettre à zéro': 'Reset everything',
  'Toutes les vues ont retrouvé leur disposition d’origine.': 'All views are back to their original layout.',
  'Terminé': 'Done',
  'Plus de place dans cette vue. Réduis ou retire un module.': 'No room left in this view. Shrink or remove a module.',
  'Module ajouté.': 'Module added.',
  'Module épinglé : il garde la même place dans toutes les vues.': 'Module pinned: it keeps the same place in every view.',
  'Module libéré : sa place est de nouveau propre à chaque vue.': 'Module unpinned: each view has its own place for it again.',
  'Module retiré. Tu peux le remettre avec « Ajouter un module ».': 'Module removed. You can put it back with “Add a module”.',
  'Libérer': 'Unpin',
  'Épingler': 'Pin',
  'Changer': 'Change',
  'Modules': 'Modules',
  'Autres écrans': 'Other screens',
  'Commandes': 'Controls',
  'État des boucliers': 'Shield status',
  'Hauteur du sol': 'Height above ground',
  'Sous le feu': 'Under fire',
  'À surveiller': 'Check',
  'Alerte': 'Alert',
  'Systèmes nominaux': 'All systems normal',
  'Hors portée': 'Out of range',
  'Lieu inconnu': 'Unknown place',
  'Oui': 'Yes',
  'Non': 'No',
  '{n} leurres · {m} bruits': '{n} decoys · {m} noise',
  'Association refusée. Vérifie le code sur le PC de jeu.': 'Pairing refused. Check the code on the gaming PC.'
}

const owns = (table, key) => Object.hasOwn(table, key)
const number = '(\\d+(?:[.,]\\d+)?)'
// Les modèles les plus précis passent en premier.
const templates = Object.entries(TEXTS)
  .filter(([key]) => /\{\w\}/.test(key))
  .sort(([a], [b]) => b.length - a.length)
  .map(([key, english]) => {
    const holes = []
    const source = key
      .replace(/[.*+?^$()|[\]\\]/g, '\\$&')
      .replace(/\{(\w)\}/g, (_, hole) => {
        holes.push(hole)
        return { n: number, m: number, v: '([^·]+?)' }[hole] ?? '(.+?)'
      })
    return { pattern: new RegExp('^' + source + '$', 'u'), holes, english }
  })
// Certains titres sont mis en capitales par le code ou par l’instrument.
const capitals = new Map(
  Object.entries({ ...TEXTS, ...NAMES }).map(([key, english]) => [key.toUpperCase(), english.toUpperCase()])
)
const letters = /\p{L}{2}|[GD] [\d—]/u

// Un nom livré avec Lira, y compris numéroté ou copié. Tout autre nom est rendu tel quel.
export function translateName(text) {
  if (owns(NAMES, text)) return NAMES[text]
  const [, base, suffix] = text.match(/^(.+?)( \(?\d+\)?| · copie(?: \(\d+\))?)$/) ?? []
  if (base === 'Bouton') return 'Button' + suffix
  if (base && owns(NAMES, base)) return NAMES[base] + suffix.replace('copie', 'copy')
  return text
}

// Plusieurs noms peuvent se suivre : « Vol · Approche ».
function names(text) {
  const name = translateName(text)
  return name === text ? text.split(' · ').map(translateName).join(' · ') : name
}

export function translateText(text, own = new Set()) {
  function whole(value) {
    if (owns(TEXTS, value)) return TEXTS[value]
    if (owns(NAMES, value)) return NAMES[value]
    return capitals.get(value) ?? null
  }
  function part(value) {
    // Un nom choisi par le joueur garde son texte, même s’il ressemble à un mot de l’interface.
    if (own.has(value)) return translateName(value)
    return say(value) ?? value
  }
  function say(value) {
    const known = whole(value)
    if (known !== null) return known
    const name = translateName(value)
    if (name !== value) return name
    for (const { pattern, holes, english } of templates) {
      const found = value.match(pattern)
      if (!found) continue
      return english.replace(/\{(\w)\}/g, (_, hole) => {
        const content = found[holes.indexOf(hole) + 1]
        return hole === 'x' ? names(content) : hole === 't' ? part(content) : content
      })
    }
    const sign = value.match(/^[^\p{L}\d]+ (?=.)/u)?.[0]
    if (sign) return sign + part(value.slice(sign.length))
    const state = value.match(/ (?:ON|OFF|[—−+])$/)?.[0]
    if (state) return part(value.slice(0, -state.length)) + state
    if (value.endsWith(' ·')) return part(value.slice(0, -2)) + ' ·'
    const separator = value.match(/ · | \/ /)?.[0]
    if (separator) return value.split(separator).map(part).join(separator)
    return null
  }
  const body = text.trim()
  if (!letters.test(body)) return text
  const start = text.indexOf(body)
  const flat = body.replace(/\s+/g, ' ')
  let english = own.has(flat) && !whole(flat) ? translateName(flat) : say(flat)
  // La ligne du HUD transparent aligne ses mesures avec plusieurs espaces.
  if (/\S {2,}\S/.test(body) && !whole(flat))
    english = body
      .split(/( {2,}(?:[·/] {2,})?)/)
      .map((piece, i) => (i % 2 ? piece : part(piece)))
      .join('')
  if (english === null || english === flat) return text
  return text.slice(0, start) + english + text.slice(start + body.length)
}

// Les nombres sont composés pour le français : 1 840 m et 1,5 %/min.
export const translateNumbers = (text) =>
  text
    .replace(/(\d),(?=\d)/g, '$1.')
    .replace(/(\d)[\u202f\u00a0](?=\d{3}(?!\d))/g, '$1,')
    .replace(/^(\d{1,3}) (?=\d{3} m$)/, '$1,')

const attributes = [
  'title',
  'aria-label',
  'aria-description',
  'aria-valuetext',
  'placeholder',
  'label',
  'data-short'
]

function layer(document) {
  // Pour chaque nœud : le texte français d’origine et celui affiché à sa place.
  const written = new WeakMap()
  let own = new Set()
  let watching = false
  const english = (text, element) => {
    if (element?.closest?.('[translate="no"]')) return translateName(text)
    // Sur le capot, « Lever » est un verbe. Ailleurs, c’est la traduction de « Levier ».
    if (text === 'Lever' && element?.closest?.('.mechanical')) return 'Lift'
    return translateText(translateNumbers(text), own)
  }
  function write(node, field, element, current, put) {
    const record = written.get(node) ?? {}
    if (current === null || record[field]?.[1] === current) return
    const next = english(current, element)
    if (next === current) return
    written.set(node, { ...record, [field]: [current, next] })
    put(next)
  }
  function text(node) {
    const parent = node.parentElement
    if (!node.data.trim() || (parent && /^(SCRIPT|STYLE|TEXTAREA)$/.test(parent.tagName))) return
    write(node, 'text', parent, node.data, (next) => {
      // Sans attribut, la valeur d’une option est son texte. La figer avant de le changer.
      if (parent?.tagName === 'OPTION' && !parent.hasAttribute('value')) parent.value = parent.text
      node.data = next
    })
  }
  function element(el) {
    for (const name of attributes)
      if (el.hasAttribute?.(name))
        write(el, name, el, el.getAttribute(name), (next) => el.setAttribute(name, next))
  }
  function visit(root, onText, onElement) {
    if (root.nodeType === 3) return onText(root)
    onElement(root)
    const walker = document.createTreeWalker(root, 5)
    while (walker.nextNode())
      if (walker.currentNode.nodeType === 3) onText(walker.currentNode)
      else onElement(walker.currentNode)
  }
  const translate = (root) => visit(root, text, element)
  const observer = new MutationObserver((changes) => {
    for (const { type, target, addedNodes, attributeName } of changes) {
      if (type === 'childList') addedNodes.forEach(translate)
      else if (type === 'characterData') text(target)
      else
        write(target, attributeName, target, target.getAttribute(attributeName), (next) =>
          target.setAttribute(attributeName, next)
        )
    }
    observer.takeRecords()
  })
  const ask = window.confirm.bind(window)

  return {
    // Remet le français en place ou installe l’anglais, sans recharger la page.
    use(language) {
      const wanted = language === 'en'
      document.documentElement.lang = wanted ? 'en' : 'fr'
      if (wanted === watching) return
      watching = wanted
      if (wanted) {
        window.confirm = (message) => ask(english(message))
        translate(document)
        observer.observe(document, {
          subtree: true,
          childList: true,
          characterData: true,
          attributes: true,
          attributeFilter: attributes
        })
        return
      }
      observer.disconnect()
      window.confirm = ask
      const restore = (node, field, current, put) => {
        const record = written.get(node)?.[field]
        if (record?.[1] === current) put(record[0])
      }
      visit(
        document,
        (node) => restore(node, 'text', node.data, (value) => (node.data = value)),
        (el) => {
          for (const name of attributes)
            if (el.hasAttribute?.(name))
              restore(el, name, el.getAttribute(name), (value) => el.setAttribute(name, value))
        }
      )
    },
    // Noms choisis par le joueur dans ses profils.
    keep(names) {
      own = new Set(names)
    },
    // Équivalent anglais pour la recherche, ou texte d’origine en français.
    text: (value) => (watching ? translateText(value, own) : value),
    // Texte français écrit par le code dans cet élément.
    source: (el) => {
      const record = written.get(el.firstChild)?.text
      return record?.[1] === el.textContent ? record[0] : el.textContent
    }
  }
}

if (typeof document !== 'undefined') {
  const key = 'lira-language'
  const stored = () => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }
  window.liraEnglish = layer(document)
  // Le PC écrit la langue dans la page servie aux écrans réseau.
  window.liraEnglish.use(document.documentElement.lang === 'en' ? 'en' : stored())
  window.addEventListener('storage', (event) => {
    if (event.key === key) window.liraEnglish.use(event.newValue)
  })
}
