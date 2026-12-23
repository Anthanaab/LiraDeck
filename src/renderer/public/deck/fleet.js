// Vaisseaux et véhicules pilotables de Star Citizen, par constructeur.
// Noms relevés le 23 décembre 2026 (Alpha 5.0) sur starcitizen.tools, verse-base.com et
// citizen-logbook.com. Les simples variantes de peinture ne sont pas reprises.
// Un vaisseau plus récent reste utilisable : il est proposé dès que le joueur est à bord.
export const fleet = [
  ['Aegis', ['Avenger Stalker', 'Avenger Titan', 'Avenger Titan Renegade', 'Avenger Warlock', 'Eclipse', 'Gladius', 'Gladius Dunlevy', 'Gladius Pirate', 'Gladius Valiant', 'Hammerhead', 'Idris-M', 'Idris-P', 'Reclaimer', 'Redeemer', 'Retaliator', 'Sabre', 'Sabre Comet', 'Sabre Firebird', 'Sabre Peregrine', 'Sabre Raven', 'Sabre Raven EX', 'Tiburon', 'Vanguard Harbinger', 'Vanguard Hoplite', 'Vanguard Sentinel', 'Vanguard Warden']],
  ['Anvil', ['Arrow', 'Asgard', 'Auxilia', 'Ballista', 'C8 Pisces', 'C8R Pisces Rescue', 'C8X Pisces Expedition', 'Carrack', 'Carrack Expedition', 'Centurion', 'F7A Hornet Mk I', 'F7A Hornet Mk II', 'F7C Hornet Mk I', 'F7C Hornet Mk II', 'F7C Hornet Wildfire Mk I', 'F7C-M Hornet Heartseeker Mk I', 'F7C-M Hornet Heartseeker Mk II', 'F7C-M Super Hornet Mk I', 'F7C-M Super Hornet Mk II', 'F7C-R Hornet Tracker Mk I', 'F7C-R Hornet Tracker Mk II', 'F7C-S Hornet Ghost Mk I', 'F7C-S Hornet Ghost Mk II', 'F8A Lightning', 'F8C Lightning', 'F8C Lightning Executive', 'Gladiator', 'Hawk', 'Hurricane', 'Liberator', 'Paladin', 'Spartan', 'Terrapin', 'Terrapin Medic', 'Valkyrie']],
  ['Aopoa', ['Khartu-al', 'Nox', 'Nox Kue', "San'tok.yāi"]],
  ['Argo', ['ATLS', 'ATLS GEO', 'ATLS IKTI', 'CSV-SM', 'MOLE', 'MOTH', 'MPUV Cargo', 'MPUV Personnel', 'MPUV Tractor', 'RAFT', 'SRV']],
  ['Banu', ['Defender']],
  ['C.O.', ['HoverQuad', 'Mustang Alpha', 'Mustang Beta', 'Mustang Delta', 'Mustang Gamma', 'Mustang Omega', 'Nomad']],
  ['Crusader', ['A1 Spirit', 'A2 Hercules', 'Ares Inferno', 'Ares Ion', 'C1 Spirit', 'C2 Hercules', 'Intrepid', 'M2 Hercules', 'Mercury Star Runner']],
  ['Drake', ['Buccaneer', 'Caterpillar', 'Caterpillar Pirate', 'Clipper', 'Corsair', 'Cutlass Black', 'Cutlass Blue', 'Cutlass Red', 'Cutlass Steel', 'Cutter', 'Cutter Rambler', 'Cutter Scout', 'Dragonfly', 'Dragonfly Yellowjacket', 'Golem', 'Golem OX', 'Herald', 'Ironclad', 'Ironclad Assault', 'Marauder', 'Mule', 'Pitbull', 'Vulture']],
  ['Esperia', ['Blade', 'Glaive', 'Prowler', 'Prowler Utility', 'Scythe', 'Stinger', 'Talon', 'Talon Shrike']],
  ['Gatac', ['Hyūn', 'Railen', 'Syulen', 'Tyilui']],
  ["Grey's Market", ['Basher', 'Shiv']],
  ['Greycat', ['MDC', 'MFC', 'MTC', 'PTV', 'ROC', 'ROC-DS', 'STV', 'UTV']],
  ['Kruger', ['L-21 Wolf', 'L-22 Alpha Wolf', 'P-52 Merlin', 'P-72 Archimedes', 'S-65 Stingray']],
  ['Mirai', ['Fury', 'Fury LX', 'Fury MX', 'Guardian', 'Guardian MX', 'Guardian QI', 'Pulse', 'Pulse LX', 'Razor', 'Razor EX', 'Razor LX']],
  ['MISC', ['Fortune', 'Freelancer', 'Freelancer DUR', 'Freelancer MAX', 'Freelancer MIS', 'Hull A', 'Hull B', 'Hull C', 'Pelican', 'Prospector', 'Raptor', 'Reliant Kore', 'Reliant Mako', 'Reliant Sen', 'Reliant Tana', 'Starfarer', 'Starfarer Gemini', 'Starlancer MAX', 'Starlancer TAC', 'Starlite']],
  ['Origin', ['100i', '125a', '135c', '300i', '315p', '325a', '350r', '400i', '600i', '600i Touring', '85X', '890 Jump', 'M50', 'M60', 'M80', 'X1', 'X1 Force', 'X1 Velocity']],
  ['RSI', ['Apollo Medivac', 'Apollo Triage', 'Aurora Mk I CL', 'Aurora Mk I ES', 'Aurora Mk I LN', 'Aurora Mk I LX', 'Aurora Mk I MR', 'Aurora Mk I SE', 'Aurora Mk II', 'Constellation Andromeda', 'Constellation Aquila', 'Constellation Centaurus', 'Constellation Phoenix', 'Constellation Taurus', 'Galaxy', 'Hermes', 'Lynx', 'Mantis', 'Meteor', 'Perseus', 'Polaris', 'Salvation', 'Scorpius', 'Scorpius Antares', 'Skylark', 'Ursa', 'Ursa Fortuna', 'Ursa Medivac', 'Zeus Mk II CL', 'Zeus Mk II ES']],
  ['Tumbril', ['Cyclone', 'Cyclone AA', 'Cyclone MT', 'Cyclone RC', 'Cyclone RN', 'Cyclone TR', 'Nova', 'Storm', 'Storm AA']]
].map(([maker, names]) => [maker, names.map((name) => maker + ' ' + name)])

// Constructeurs, en toutes lettres ou en préfixe interne, et mots que le jeu écrit ou non.
const ignored = new Set(
  (
    'aegs aegis dynamics anvl anvil aerospace aopo aopoa xian xnaa argo astronautics banu souli co cnou consolidated outland ' +
    'crus crusader industries drak drake interplanetary espr esperia vncl vanduul gatac gatc manufacture greys grey market ' +
    'grin greycat industrial krig kruger intergalactic misc musashi and starflight concern mrai mirai orig origin jumpworks ' +
    'rsi roberts space tmbl tumbril land systems ' +
    'hercules starlifter ares star fighter starfighter super tracker ghost hm6 interceptor limited edition'
  ).split(' ')
)
// Même clé pour « RSI Aurora Mk I MR », « RSI Aurora MR » et « RSI_Aurora_MR ».
function shipKey(text) {
  const words = String(text || '')
    .normalize('NFD')
    .replace(/[\p{M}’'.]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bmk ?(ii|2)\b/g, 'mk2')
    .replace(/\bmk ?(iv|v|i|[145])\b/g, '')
    .replace(/\bmercury( star runner)?\b|\bstar runner\b/, 'starrunner')
    .replace(/\bf7c ([mrs])\b/, 'f7c$1')
    .replace(/\b([lps]) (\d\d)\b/, '$1$2')
    .replace(/\b890 jump\b/, '890jump')
    .split(' ')
    .filter((word) => word && !ignored.has(word))
  const has = (word) => words.includes(word)
  return words
    .filter(
      (word) =>
        !(has('zeus') && word === 'mk2') &&
        !(has('pisces') && ['expedition', 'rescue'].includes(word)) &&
        !(has('dragonfly') && word === 'black')
    )
    .sort()
    .join(' ')
}
const known = new Map(fleet.flatMap(([, names]) => names.map((name) => [shipKey(name), name])))

// Nom de la liste pour un vaisseau transmis par le jeu ou enregistré par une ancienne version.
// Un modèle inconnu, même proche d’un autre, ne donne rien.
export function shipName(...labels) {
  for (const label of labels) {
    const name = known.get(shipKey(label))
    if (name) return name
  }
  return ''
}
