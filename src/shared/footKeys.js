// Touches qui font bouger la silhouette à pied. Le jeu ne transmet ni la marche, ni la
// course, ni l’accroupi, ni l’arme. Chaque touche est retenue par sa place sur le clavier, comme
// dans le jeu : les valeurs de départ conviennent donc aussi bien en AZERTY qu’en QWERTY.
export const footActions = {
  forward: ['Avancer', 'KeyW'],
  back: ['Reculer', 'KeyS'],
  left: ['Aller à gauche', 'KeyA'],
  right: ['Aller à droite', 'KeyD'],
  sprint: ['Courir, touche maintenue', 'ShiftLeft'],
  crouch: ['S’accroupir ou se relever', 'ControlLeft'],
  jump: ['Sauter', 'Space'],
  weapon1: ['Sortir l’arme de poing', 'Digit1'],
  weapon2: ['Sortir l’arme principale', 'Digit2'],
  weapon3: ['Sortir la deuxième arme', 'Digit3'],
  holster: ['Ranger l’arme, touche maintenue', 'KeyR'],
  unarmed: ['Mains vides', 'Digit0']
}

// Place physique (KeyboardEvent.code) vers le numéro que Windows donne à cette place.
const row = (first, codes) => codes.map((code, i) => [code, first + i])
const letters = (text) => [...text].map((c) => 'Key' + c)
const scans = new Map([
  ...row(0x02, [...'1234567890'].map((n) => 'Digit' + n)),
  ...row(0x0c, ['Minus', 'Equal', 'Backspace', 'Tab']),
  ...row(0x10, letters('QWERTYUIOP')),
  ...row(0x1a, ['BracketLeft', 'BracketRight', 'Enter', 'ControlLeft']),
  ...row(0x1e, letters('ASDFGHJKL')),
  ...row(0x27, ['Semicolon', 'Quote', 'Backquote', 'ShiftLeft', 'Backslash']),
  ...row(0x2c, letters('ZXCVBNM')),
  ...row(0x33, ['Comma', 'Period', 'Slash', 'ShiftRight']),
  ['AltLeft', 0x38],
  ['Space', 0x39],
  ['CapsLock', 0x3a],
  ['IntlBackslash', 0x56],
  ...row(0x3b, Array.from({ length: 10 }, (_, i) => 'F' + (i + 1)))
])
// Touches étendues : même numéro que le pavé numérique, donc code Windows direct.
const direct = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ControlRight: 163, AltRight: 165 }

export const footKey = (code) => scans.has(code) || Object.hasOwn(direct, code)
export const defaultFoot = {
  enabled: false,
  ...Object.fromEntries(Object.entries(footActions).map(([id, [, code]]) => [id, code]))
}
export function footSettings(saved) {
  const keys = Object.keys(footActions).map((id) => [id, footKey(saved?.[id]) ? saved[id] : defaultFoot[id]])
  return { enabled: saved?.enabled === true, ...Object.fromEntries(keys) }
}
// `fromScan` traduit la place en touche de la disposition active du clavier.
export const windowsKey = (code, fromScan) => (Object.hasOwn(direct, code) ? direct[code] : fromScan(scans.get(code)))
