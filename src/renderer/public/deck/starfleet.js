import { finite, line, node, put, whole } from './cards.js'

// Carte Star Fleet : le hangar et les routes enregistrées du joueur, en lecture seule.
export const demoStarFleet = {
  connected: true,
  count: 5,
  scu: 884,
  ships: [
    { name: 'C2 Hercules', nickname: 'Atlas', quantity: 1, scu: 696 },
    { name: 'Cutlass Black', nickname: '', quantity: 2, scu: 92 },
    { name: 'Freelancer MAX', nickname: '', quantity: 1, scu: 96 },
    { name: 'Gladius', nickname: '', quantity: 1, scu: 0 }
  ],
  routes: [
    { commodity: 'Laranite', origin: 'ARC-L1', destination: 'Area 18', scu: 96, profit: 48000, shared: false },
    { commodity: 'Titanium', origin: 'Port Tressler', destination: 'Lorville', scu: 46, profit: 9200, shared: true }
  ]
}

// L’onglet choisi est gardé quand le tableau change de vue.
const key = 'lira-starfleet-tab'
const stored = () => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
let tab = stored() === 'routes' ? 'routes' : 'ships'

function shipRow(parent, { name, nickname, quantity, scu }) {
  const row = node('div', 'fleetRow', parent)
  const title = node('span', '', row)
  title.translate = false
  title.textContent = (quantity > 1 ? quantity + ' × ' : '') + name
  node('b', '', row).textContent = scu > 0 ? whole.format(scu) + ' SCU' : ''
  if (!nickname) return
  const alias = node('small', '', row)
  alias.translate = false
  alias.textContent = nickname
}
function routeRow(parent, { commodity, origin, destination, scu, profit, shared }) {
  const row = node('div', 'fleetRow', parent)
  const title = node('span', '', row)
  title.translate = false
  title.textContent = commodity || '—'
  node('b', '', row).textContent = finite(profit)
    ? (profit > 0 ? '+' : '') + whole.format(profit).replace('-', '−') + ' aUEC'
    : ''
  const way = node('small', '', row)
  way.translate = false
  way.textContent = (origin || '—') + ' → ' + (destination || '—')
  const load = node('small', '', row)
  load.textContent = scu > 0 ? whole.format(scu) + ' SCU' : ''
  if (shared) row.dataset.shared = ''
  if (shared) row.title = 'Partagée avec ta corporation'
}

export function starFleetCard(root, { starFleet }) {
  root.classList.add('tabFleet')
  const state = node('em', 'tabState', root)
  const tabs = node('div', 'fleetTabs', root)
  const buttons = Object.entries({ ships: 'Flotte', routes: 'Routes' }).map(([id, name]) => {
    const button = node('button', '', tabs)
    button.type = 'button'
    button.textContent = name
    button.onclick = () => {
      tab = id
      try {
        localStorage.setItem(key, id)
      } catch {
        // Le choix vaut alors jusqu’à la fermeture.
      }
      update()
    }
    return [id, button]
  })
  const list = node('div', 'tabList', root)
  const hold = line(root, 'Soute totale')
  hold.parentNode.dataset.extra = ''
  const note = node('p', 'tabGoal', root)
  let drawn, shown
  function update() {
    const source = starFleet()
    const data = source === 'demo' ? demoStarFleet : source
    if (data === drawn && tab === shown) return
    const moved = tab !== shown
    drawn = data
    shown = tab
    const ready = !!data?.ships
    const ships = tab === 'ships'
    tabs.hidden = !ready
    for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === tab))
    const count = !ready ? null : ships ? data.count : data.routes.length
    put(
      state,
      count === null ? '' : count + (ships ? (count > 1 ? ' vaisseaux' : ' vaisseau') : count > 1 ? ' routes' : ' route')
    )
    hold.parentNode.hidden = !ready || !ships
    put(hold, ready ? whole.format(data.scu) + ' SCU' : '')
    // Après une panne, les dernières données restent affichées avec leur heure.
    const time = data?.at && new Date(data.at)
    put(
      note,
      ready && data.error
        ? 'Hors ligne · données de ' +
            [time.getHours(), time.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
        : ''
    )
    note.hidden = !note.textContent
    const top = moved ? 0 : list.scrollTop
    list.replaceChildren()
    const rows = !ready ? [] : ships ? data.ships : data.routes
    if (!rows.length)
      node('span', 'tabEmpty', list).textContent =
        data === 'hidden'
          ? 'Visible sur le PC de jeu'
          : !data
            ? 'Chargement…'
            : !data.connected
              ? 'Connecte-toi dans Lira Deck : Réglages → Star Fleet.'
              : !ready
                ? 'Star Fleet ne répond pas. Nouvel essai dans une minute.'
                : ships
                  ? 'Ton hangar est vide'
                  : 'Aucune route enregistrée'
    for (const row of rows) (ships ? shipRow : routeRow)(list, row)
    list.scrollTop = top
  }
  return update
}
