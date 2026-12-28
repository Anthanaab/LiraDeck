// Apparence d’un tableau : un style tout prêt, puis des retouches. Sans design, le tableau
// garde les couleurs de son constructeur. Les noms affichés sont dans DesignStudio.jsx.
export const designStyles = {
  lira: {
    accent: '#5ce8ff',
    ship: '#3d9bff',
    back: '#050b13',
    ground: 'halo',
    frame: 'arrondi',
    title: 'simple',
    gauge: 'segments',
    keys: 'contour',
    font: 'lira',
    fill: 16,
    edge: 24,
    line: 1,
    halo: 0
  },
  epure: {
    accent: '#ffffff',
    ship: '#b9c6d2',
    back: '#0a0b0d',
    ground: 'uni',
    frame: 'aucun',
    title: 'simple',
    gauge: 'fine',
    keys: 'ronde',
    font: 'legere',
    fill: 0,
    edge: 30,
    line: 1,
    halo: 0
  },
  atelier: {
    accent: '#ff9d2e',
    ship: '#ffb35c',
    back: '#24211d',
    ground: 'metal',
    frame: 'coupe',
    title: 'bandeau',
    gauge: 'hachures',
    keys: 'physique',
    font: 'condensee',
    fill: 0,
    edge: 55,
    line: 2,
    halo: 0
  },
  radar: {
    accent: '#56f58e',
    ship: '#56f58e',
    back: '#020a05',
    ground: 'lignes',
    frame: 'equerres',
    title: 'majuscules',
    gauge: 'pleine',
    keys: 'pleine',
    font: 'mono',
    fill: 7,
    edge: 45,
    line: 1,
    halo: 18
  },
  course: {
    accent: '#c8ff3e',
    ship: '#e9f5c9',
    back: '#0d0f12',
    ground: 'carbone',
    frame: 'biais',
    title: 'etiquette',
    gauge: 'hachures',
    keys: 'pleine',
    font: 'course',
    fill: 24,
    edge: 60,
    line: 2,
    halo: 0
  },
  cabine: {
    accent: '#0f5fd6',
    ship: '#5f9df2',
    back: '#dfe5ea',
    ground: 'uni',
    frame: 'bulle',
    title: 'simple',
    gauge: 'pleine',
    keys: 'pleine',
    font: 'ronde',
    fill: 72,
    edge: 14,
    line: 1,
    halo: 0
  }
}
export const designChoices = {
  ground: ['uni', 'halo', 'etoiles', 'grille', 'lignes', 'metal', 'carbone', 'image'],
  frame: ['arrondi', 'bulle', 'droit', 'coupe', 'biais', 'equerres', 'aucun'],
  title: ['simple', 'majuscules', 'etiquette', 'bandeau'],
  gauge: ['segments', 'pleine', 'fine', 'points', 'hachures'],
  keys: ['contour', 'pleine', 'physique', 'ronde'],
  font: ['lira', 'legere', 'ronde', 'condensee', 'mono', 'course']
}
export const designRanges = { fill: [0, 80], edge: [0, 100], line: [1, 4], halo: [0, 60] }
export const designColors = ['accent', 'ship', 'back']

// Skin importé (skins.js) : seul son identifiant est gardé avec le tableau.
export const validSkin = (id) => typeof id === 'string' && /^[a-z0-9]{4,32}$/.test(id)

export function startDesign(style) {
  return { style, ...designStyles[style] }
}

// Un profil importé ou modifié à la main ne peut fournir que des valeurs connues.
export function checkedDesign(value) {
  if (!value || typeof value !== 'object' || !Object.hasOwn(designStyles, value.style)) return null
  const design = startDesign(value.style)
  for (const key of designColors)
    if (typeof value[key] === 'string' && /^#[0-9a-f]{6}$/i.test(value[key]))
      design[key] = value[key].toLowerCase()
  for (const [key, list] of Object.entries(designChoices))
    if (list.includes(value[key])) design[key] = value[key]
  for (const [key, [min, max]] of Object.entries(designRanges))
    if (Number.isInteger(value[key]) && value[key] >= min && value[key] <= max) design[key] = value[key]
  if (value.auto === true) design.auto = true
  if (validSkin(value.skin)) design.skin = value.skin
  return design
}

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const luminance = (hex) => {
  const [r, g, b] = channels(hex).map((c) =>
    (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}
const dark = '#050b10'
const light = '#ffffff'
export const inkOn = (back) => (contrast(dark, back) > contrast(light, back) ? 'dark' : 'light')

// Éclaircit ou assombrit une couleur jusqu’à ce qu’elle se lise sur ce fond.
export function readable(color, back, least = 3) {
  const goal = channels(inkOn(back) === 'dark' ? dark : light)
  const from = channels(color)
  for (let step = 0; step <= 10; step++) {
    const mixed =
      '#' +
      from
        .map((c, i) =>
          Math.round(c + ((goal[i] - c) * step) / 10)
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    if (contrast(mixed, back) >= least) return mixed
  }
}

let stars
function starField() {
  if (stars) return stars
  let seed = 7
  const next = (max) => ((seed = (seed * 16807) % 2147483647) % (max * 10)) / 10
  const dots = Array.from(
    { length: 110 },
    () =>
      `<circle cx="${next(960)}" cy="${next(600)}" r="${0.4 + next(9) / 10}" opacity="${0.25 + next(7) / 10}"/>`
  ).join('')
  const image = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" fill="#fff">${dots}</svg>`
  return (stars = 'url("data:image/svg+xml,' + encodeURIComponent(image) + '")')
}

const attributes = Object.keys(designChoices)
const panel = '#0b1824'
// Pose les attributs et les variables lus par design.css. `themeAccent` sert aux couleurs
// du vaisseau en vol. Renvoie la couleur principale, ou rien sans design.
export function paintDesign(root, design, { themeAccent, wallpaper } = {}) {
  root.toggleAttribute('data-design', !!design)
  if (!design) {
    for (const key of [...attributes, 'ink']) delete root.dataset[key]
    for (const name of ['--ship', '--photo']) root.style.removeProperty(name)
    return null
  }
  for (const key of attributes) root.dataset[key] = design[key]
  if (design.ground === 'image' && !wallpaper) root.dataset.ground = 'halo'
  const ink = (root.dataset.ink = inkOn(design.back))
  const accent = design.auto ? themeAccent : design.accent
  const main = readable(accent, design.back)
  const values = {
    '--ship': design.auto ? themeAccent : design.ship,
    '--ground': design.back,
    '--accent': main,
    '--accent-panel': readable(accent, panel, 4.5),
    '--on': inkOn(main) === 'dark' ? dark : light,
    // Sur fond sombre, le remplissage reste discret pour garder le texte clair lisible.
    '--fill-a': Math.round(design.fill * (ink === 'dark' ? 1 : 0.3)) + '%',
    '--edge-a': design.edge + '%',
    '--w': design.line + 'px',
    '--halo': design.halo,
    '--stars': design.ground === 'etoiles' ? starField() : 'none',
    '--photo': wallpaper && design.ground === 'image' ? 'url("' + wallpaper + '")' : 'none'
  }
  for (const [name, value] of Object.entries(values)) root.style.setProperty(name, value)
  return main
}
