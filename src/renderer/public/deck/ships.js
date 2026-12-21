// Schémas originaux et décoratifs. Chaque paire dessine une demi-silhouette
// et ses structures internes. Le cockpit générique couvre les modèles inconnus.
const shapes = [
  [
    /mustang/,
    'intercepteur',
    'M0 -116 11 -83 16 -24 42 13 48 -22 55 -32 63 -18 66 8 130 43 139 57 66 42 62 77 48 77 40 37 18 28 11 89 0 97Z',
    'M16 -24 15 26 41 36 42 13ZM46 19 53 -15 59 12 57 61 48 61ZM66 14 120 41 71 33ZM49 68H59'
  ],
  [
    /vulture/,
    'fourche',
    'M0 -51 26 -41 35 -9 43 -9 44 -117 66 -117 76 -90 76 58 66 82 44 82 33 63 29 96 0 96Z',
    'M47 -89H70V-12H47ZM47 -73H70M47 -61H70M47 -49H70M44 5H70V56H44ZM48 67H65M18 -33V64L28 75'
  ],
  [
    /prospector|mole/,
    'industriel',
    'M0 -101 25 -90 27 -48 60 -42 70 -28 92 -22 96 49 69 57 63 81 41 81 34 68 23 98 0 98Z',
    'M30 -39H53L60 -31V-4H30ZM30 5H60V40H30ZM70 -13H86V38H70ZM43 54H60V70H43ZM18 -67V75'
  ],
  [
    /cutlass|constellation|aurora/,
    'bimoteur',
    'M0 -105 24 -85 32 -55 83 -81 76 -55 40 -16 42 1 77 -20 98 -9 101 55 88 86 66 86 59 56 34 46 27 94 0 94Z',
    'M29 -51 63 -62 35 -28ZM64 11 78 -9 91 0 89 48 68 48ZM70 57H87L82 76H72ZM20 -68 30 -9 27 61 16 79Z'
  ],
  [
    /carrack|hercules|crus c2/,
    'cargo',
    'M0 -115 39 -79 49 -46 118 16 113 56 92 41 78 87 46 87 39 70 29 102 0 102Z',
    'M21 -73 38 -49 43 27 22 81ZM52 -33 107 19 106 32 52 11ZM51 18H83L73 74H54ZM57 31H74M57 42H74M57 53H74'
  ],
  [
    /gladius|400i|mercury/,
    'delta',
    'M0 -116Q13 -97 24 -30L119 62 110 75 51 60 41 91 16 91 0 81Z',
    'M27 -12 97 59 45 45ZM27 4 41 53 34 78 22 78ZM7 42 15 53 13 75 6 68Z'
  ]
]
export function silhouette(model, name) {
  const hint = [model, name]
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
  const match = shapes.find(([pattern]) => pattern.test(hint))
  if (!match) return null
  const [, kind, hull, panels] = match
  return { kind, hull, panels }
}
