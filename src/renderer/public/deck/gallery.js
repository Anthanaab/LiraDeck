import { fresh, upgrade, colors, symbols } from './profiles.js'
import { portable } from './systems.js'
import { arrange } from './layout.js'

// Dispositions d'exemple livrées avec l'application. Aucun accès réseau.
export function gallery() {
  return [
    ['Mustang Gamma · Course', 'lira', 'wide', 'corners', [10, 6, 12]],
    ['Ingénierie · Portrait', 'drake', 'portrait', 'double', [21, 20, 2]],
    ['Copilote · Transit', 'origin', 'landscape', 'corners', [8, 11, 13]],
    ['Ingénierie · Suivi de vol', 'lira', 'landscape', 'standard', [19, 20, 21]]
  ].map(([name, theme, format, bezel, first]) => {
    const layout = upgrade(fresh())
    layout.theme = theme
    const screens = [first, [7, 2, 5], [10, 11, 12], [4, 7, 13]]
    for (const [i, d] of layout.details.entries()) {
      const [left, center, right] = screens[i]
      const instrument = (source) => ({
        source,
        color: theme === 'drake' ? 'orange' : 'blue',
        style: 'Arc',
        linkedBubble: true
      })
      d.center = instrument(center)
      d.hud = [instrument(left), instrument(right)]
      d.bezel = bezel
      d.boxes = arrange(layout.pages[i].length, format)
      for (const [k, b] of layout.pages[i].entries()) b.cluster = 1 + Math.floor(k / 3)
    }
    return {
      format: first.some((n) => n >= 15) ? 'lira-deck-2' : 'lira-deck-1',
      name,
      layout: portable(layout, symbols, colors)
    }
  })
}
