import { themes } from './themes.js'
import { fresh, upgrade, colors, symbols, readings } from './profiles.js'
import { careerLayout, portable } from './systems.js'
import { presets } from './workshop.js'
import { gallery } from './gallery.js'
import { pilotLayout } from './pilot.js'
import { addStation } from './hardware.js'
import { tableauLayout } from './tableau.js'

// Composition du poste de vol, de gauche à droite. Les nombres sont les indices
// stables des instruments des profils. Le bandeau de commandes reste fixe.
const builders = {
  drake: [[22, 19, 23], 25, 25],
  origin: [[23, 22, 10], 24, 28],
  anvil: [[24, 19, 22], 28, 24],
  aegis: [[2, 20, 19], 24, 34],
  rsi: [[22, 6, 8], 28, 26],
  misc: [[23, 8, 14], 24, 32],
  mirai: [[12, 22, 3], 24, 24],
  crusader: [[10, 14, 23], 30, 25],
  argo: [[4, 20, 24], 31, 25],
  co: [[22, 19, 12], 30, 24],
  esperia: [[19, 22, 24], 32, 24],
  banu: [[8, 10, 13], 28, 28],
  gatac: [[10, 19, 20], 25, 33],
  tumbril: [[24, 22, 4], 24, 30],
  kruger: [[3, 22, 19], 24, 33],
  aopoa: [[23, 19, 10], 24, 32]
}

const jobs = {
  Combat: ['aegis', [2, 19, 24]],
  Minage: ['argo', [4, 20, 23]],
  Transport: ['misc', [8, 14, 23]],
  Exploration: ['origin', [23, 10, 8]],
  Récupération: ['drake', [4, 19, 20]],
  Course: ['mirai', [3, 22, 12]]
}

function consoleLayout(theme, job) {
  const layout = pilotLayout(theme)
  const [flight, left, right] = builders[theme]
  if (job) {
    const controls = careerLayout(job, upgrade(fresh())).pages[0]
    layout.pages.unshift(controls)
    layout.details.unshift({ ...structuredClone(layout.details[0]), name: job })
  }
  for (const detail of layout.details) {
    const sources = detail.name === 'Vol' ? flight : job && detail.name === job ? jobs[job][1] : null
    if (sources) {
      detail.screens.forEach((screen, i) => {
        screen.source = sources[i]
        screen.mfdKeys = [...new Set([screen.source, ...screen.mfdKeys])].slice(0, 3)
      })
    }
    const [a, b, c] = detail.boxes.slice(-3)
    a.w = left
    b.x = left
    b.w = 100 - left - right
    c.x = 100 - right
    c.w = right
  }
  addStation(layout, 'console')
  return layout
}

// Chaque consultation crée des dispositions autonomes, sans identifiant local,
// affectation d'action ou association automatique.
export function catalog(type) {
  const items = []
  function add(name, layout, origin, ship) {
    const clean = portable(layout, symbols, colors)
    const hint = clean.details[0].screens?.map(({ source }) => readings[source][0]).join(' · ')
    items.push({
      catalogId: type + '/' + (type === 'brand' ? clean.theme : name),
      name,
      layout: clean,
      origin,
      ship,
      hint: hint || clean.details.map((d) => d.name).join(' · ')
    })
  }
  if (type === 'brand') {
    for (const key of Object.keys(builders)) {
      const name = key === 'drake' ? 'Drake · Console' : themes[key][0]
      add(name, consoleLayout(key), 'Constructeur · ' + name.split(' · ')[0])
    }
  } else if (type === 'career') {
    add('Tableau de vol', tableauLayout(), 'Tableau de vol')
    for (const [job, [theme]] of Object.entries(jobs)) add(job, consoleLayout(theme, job), 'Métier · ' + job)
    add('Poste pilote', pilotLayout(), 'Poste pilote')
    add('Standard', upgrade(fresh()), 'Base standard')
  } else if (type === 'ship') {
    for (const [name, theme, career, , [left, right]] of presets) {
      const layout = careerLayout(career, upgrade(fresh()))
      layout.theme = theme
      layout.details[0].hud[0].source = left
      layout.details[0].hud[1].source = right
      add(name, layout, 'Vaisseau · ' + name, name)
    }
  } else if (type === 'example') {
    for (const { name, layout } of gallery()) add(name, layout, 'Exemple')
  }
  return items
}

export function searchKey(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}
