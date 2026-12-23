import { allScreens } from './cockpit.js'
import { paths, readings } from './profiles.js'
import { checkedDesign, readable } from './design.js'
import { themes, themeChoice } from './themes.js'

// Un dessin statique par page. Pas de flux de jeu ni de rendu 3D dans la grille.
const ship =
  '<path fill="currentColor" fill-opacity=".12" d="M50 10 60 41 83 63 84 73 60 64 58 79H42L40 64 16 73 17 63 40 41Z"/><path d="M50 10V67M41 41V65M59 41V65M43 49 50 31 57 49 50 57Z M17 68 39 55 M83 68 61 55M44 76H56"/>'
const scope =
  '<circle cx="50" cy="47" r="39" stroke-dasharray="53 8" stroke-width="2.5"/><path opacity=".6" stroke-dasharray="2 3" d="M50 2V96M3 47H97"/>'
const dial =
  '<path stroke-width="5" opacity=".2" d="M19 72A38 38 0 1 1 81 72"/><path stroke-width="4" d="M19 72A38 38 0 0 1 78 21"/><path stroke-width="5" opacity=".7" stroke-dasharray="1 4" d="M25 67A31 31 0 1 1 75 67"/>'
const bars =
  '<path stroke-width="6" opacity=".22" d="M14 25H86M14 43H86M14 61H86M14 79H86"/><path stroke-width="6" stroke="var(--glint)" d="M14 25H73M14 43H41M14 61H65M14 79H53"/>'
const graphics = {
  4: '<path stroke-width="10" opacity=".2" d="M20 78V18M40 78V18M60 78V18M80 78V18"/><path stroke-width="10" stroke-dasharray="5 2" d="M20 78V34M40 78V24M60 78V47M80 78V21"/>',
  6: scope + ship,
  10: '<circle cx="50" cy="50" r="39"/><circle cx="50" cy="50" r="25" opacity=".55"/><path d="M50 6V94M6 50H94" opacity=".4"/><path d="M30 72 44 58 41 31 68 24" stroke="var(--glint)" stroke-width="2"/><circle cx="68" cy="24" r="4" fill="currentColor"/>',
  14: '<path d="M15 19V76M85 19V76M34 22H66M34 42H66M29 78H71M41 58V70M59 58V70M41 64H59"/><path d="M25 32 50 47 75 32" stroke-width="4" stroke="var(--glint)"/>',
  19: scope + '<g transform="translate(-8 9) skewX(9) rotate(24 50 50) scale(1 .8)">' + ship + '</g>',
  8: '<path d="M12 17V78H89" opacity=".6"/><path d="M13 29 23 32 30 31 56 48 73 52 88 64" stroke-width="3"/><path d="M13 29 23 32 30 31 56 48 73 52 88 64V77H13Z" fill="currentColor" opacity=".15"/>',
  20: '<path opacity=".6" d="M9 15H91V85H9ZM50 15V85M9 50H91"/><path d="M10 26H37L49 32 M52 42L64 32H89 M10 66H29L49 80 M51 77L66 59 72 67H89" stroke-width="3"/>',
  23: bars,
  24: bars,
  9: bars
}
function symbol(key) {
  const d = Object.hasOwn(paths, key) ? paths[key] : paths.system
  return '<path transform="translate(21 20) scale(2.4)" stroke-width="1.5" d="' + d + '"/>'
}
export function catalogMap(layout, index = 0) {
  const map = document.createElement('span')
  map.className = 'catalogMap'
  map.setAttribute('aria-hidden', 'true')
  let [, accent, secondary, base] = themes[themeChoice(layout.theme)] || themes.lira
  const design = checkedDesign(layout.design)
  if (design) {
    base = design.back
    accent = secondary = readable(design.auto ? accent : design.accent, base)
  }
  map.style.setProperty('--ink', accent)
  map.style.setProperty('--glint', secondary)
  map.style.setProperty('--ground', base)
  const detail = layout.details[index],
    pads = layout.pages[index]
  const screens = allScreens({ ...detail })
  detail.boxes.forEach(({ x, y, w, h, z }, i) => {
    if (detail.hidden?.includes(i)) return
    const tile = document.createElement('span')
    const screen = screens[i - pads.length]
    const key = screen ? readings[screen.source]?.[1] : pads[i]?.symbol
    tile.className = screen ? 'miniScreen' : 'miniKey'
    Object.assign(tile.style, {
      left: x + '%',
      top: y + '%',
      width: w + '%',
      height: h + '%',
      zIndex: z || 0
    })
    const content = screen ? graphics[screen.source] || dial + symbol(key) : symbol(key)
    tile.innerHTML =
      '<svg viewBox="0 0 100 100" stroke="currentColor" fill="none" stroke-width="1.8">' + content + '</svg>'
    map.append(tile)
  })
  return map
}
