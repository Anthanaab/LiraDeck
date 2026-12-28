import { checkedDesign, designChoices, designColors, designRanges } from './design.js'

// Partage d’un design entre joueurs : un code court à coller, ou un fichier qui emporte
// aussi l’image de fond. Le nom du tableau, ses boutons et ses vaisseaux n’y sont jamais.
const version = 1
const format = 'lira-deck-design'
const maxText = 4 * 1024 * 1024
const maxSide = 1280 // Taille maximale produite par l’atelier.
const choices = Object.keys(designChoices)
const ranges = Object.keys(designRanges)

// L’ordre des valeurs fait partie du format : le changer demande une nouvelle version.
export function designCode(value) {
  const design = checkedDesign(value)
  return [
    'LIRA' + version,
    design.style,
    ...designColors.map((key) => design[key].slice(1)),
    ...choices.map((key) => (design[key] === 'image' ? 'halo' : design[key])),
    ...ranges.map((key) => design[key]),
    design.auto ? 1 : 0
  ].join('-')
}
export function designFile(value, wallpaper) {
  const design = checkedDesign(value)
  const image = design.ground === 'image' && wallpaper
  // Un skin a son propre fichier (skin-file.js).
  delete design.skin
  return JSON.stringify({ format, version, design, ...(image ? { image } : {}) })
}

export function fail(reason) {
  throw Object.assign(Error('Design invalide'), { reason })
}
export function checkVersion(value, latest = version) {
  if (!Number.isInteger(value) || value < 1) fail('invalid')
  if (value > latest) fail('newer')
}
function fromCode(number, body) {
  checkVersion(Number(number))
  const parts = body.toLowerCase().split('-')
  const design = { style: parts.shift() }
  for (const key of designColors) design[key] = '#' + parts.shift()
  for (const key of choices) design[key] = parts.shift()
  for (const key of ranges) design[key] = Number(parts.shift())
  design.auto = parts.shift() === '1'
  // Un code abîmé ou coupé est refusé, plutôt que complété avec d’autres valeurs.
  const checked = checkedDesign(design)
  if (!checked || designCode(checked) !== 'LIRA' + number + '-' + body.toLowerCase()) fail('invalid')
  return checked
}

// Dimensions lues dans l’en-tête, avant tout décodage : un petit fichier peut
// annoncer une image immense.
function webpSize(bytes) {
  const at = (i) => bytes.charCodeAt(i)
  if (bytes.length < 30 || bytes.slice(0, 4) !== 'RIFF' || bytes.slice(8, 12) !== 'WEBP') return null
  const kind = bytes.slice(12, 16)
  if (kind === 'VP8 ') return [(at(26) | (at(27) << 8)) & 0x3fff, (at(28) | (at(29) << 8)) & 0x3fff]
  if (kind === 'VP8L')
    return [1 + (at(21) | ((at(22) & 0x3f) << 8)), 1 + ((at(22) >> 6) | (at(23) << 2) | ((at(24) & 0xf) << 10))]
  if (kind === 'VP8X')
    return [1 + (at(24) | (at(25) << 8) | (at(26) << 16)), 1 + (at(27) | (at(28) << 8) | (at(29) << 16))]
  return null
}
export function checkedImage(value, sizes) {
  const start = 'data:image/webp;base64,'
  if (typeof value !== 'string' || !value.startsWith(start)) fail('invalid')
  let size
  try {
    size = webpSize(atob(value.slice(start.length)))
  } catch {
    fail('invalid')
  }
  if (!size || size.some((side) => side < 1 || side > maxSide)) fail('invalid')
  sizes?.push(...size)
  return value
}

// Lit un code, même entouré de texte, ou le contenu d’un fichier. Tout vient d’un inconnu :
// seules les valeurs connues passent, et l’atelier réencode encore l’image avant de l’afficher.
export function readDesign(text) {
  if (typeof text !== 'string' || text.length > maxText) fail('invalid')
  if (!text.trimStart().startsWith('{')) {
    const code = /\bLIRA(\d{1,3})-([a-z0-9-]{1,300})/i.exec(text)
    if (!code) fail('invalid')
    return { design: fromCode(code[1], code[2]) }
  }
  let data
  try {
    data = JSON.parse(text)
  } catch {
    fail('invalid')
  }
  if (data.format !== format) fail('invalid')
  checkVersion(data.version)
  const design = checkedDesign(data.design)
  if (!design) fail('invalid')
  delete design.skin
  if (design.ground !== 'image') return { design }
  if (data.image === undefined) return { design: { ...design, ground: 'halo' } }
  return { design, image: checkedImage(data.image) }
}
