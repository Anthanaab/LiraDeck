// Écran à pied et EVA dans le Studio, avec des valeurs d’exemple : ni jeu, ni commande.
// Avec `apercu`, la page n’est qu’une image fixe pour « Mes tableaux ».
import { characterHud } from './character.js'
import { footSample, footViews } from './foot.js'
import { demoMission } from './tableau.js'

const query = new URLSearchParams(location.search)
const wanted = Number(query.get('slot'))
const slot = Number.isInteger(wanted) && wanted >= 1 && wanted <= 8 ? wanted : 1
const still = query.has('apercu')
const layoutKey = 'lira-deck-personal-layout-' + slot
let view = Object.hasOwn(footViews, query.get('vue')) ? query.get('vue') : 'pied'
let text // disposition retouchée, `undefined` sans brouillon

const tell = (message) => window.parent.postMessage({ type: 'studio-foot', ...message }, '*')
const state = (notice = '') => tell({ view, draft: text !== undefined, notice })

const hud = characterHud(slot, {
  still,
  edited(next, changed) {
    if (next !== view) {
      view = next
      paint()
    }
    if (changed !== false) text = changed === localStorage.getItem(layoutKey) ? undefined : changed
    state()
  }
})
function paint() {
  const posture = { walking: false, running: false, crouched: false, armed: false }
  const character = { ...footSample(view), posture: view === 'pied' ? posture : null }
  hud.update({ simulation: true, character, mission: demoMission })
}
// Repart de la disposition enregistrée.
function restart() {
  text = undefined
  hud.arrange(false)
  hud.arrange(true)
}
function save() {
  if (text === undefined) return
  try {
    text === null ? localStorage.removeItem(layoutKey) : localStorage.setItem(layoutKey, text)
  } catch {
    return state('Enregistrement impossible.')
  }
  text = undefined
  state('Disposition enregistrée.')
}

if (still) document.body.inert = true
paint()
if (!still) {
  hud.arrange(true)
  window.addEventListener('storage', (event) => {
    if (event.key === layoutKey && text === undefined) restart()
  })
  window.addEventListener('message', ({ source, data }) => {
    if (source !== window.parent || source === window || data?.type !== 'studio') return
    if (data.command === 'save') save()
    if (data.command === 'cancel') {
      restart()
      state()
    }
    if (data.command === 'view' && data.view !== view && Object.hasOwn(footViews, data.view)) {
      document.querySelector('.modViews [data-view="' + data.view + '"]').click()
    }
  })
}
