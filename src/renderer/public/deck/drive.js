import { bar, dial, finite, line, low, node, percent, put, signed, whole } from './cards.js'
import { flightSlope } from './workshop.js'

// Cartes de la vue « Véhicule terrestre » : conduite, puis commandes utiles au volant.
export const demoDrive = {
  kind: 'ground',
  speed: 19.4,
  altitude: 412,
  verticalSpeed: 1.2,
  heading: 63,
  quantum: null,
  approach: null
}

const kinds = { ground: 'Au sol', gravlev: 'Antigravité', boat: 'Sur l’eau' }
export function driveCard(root) {
  const kind = node('em', 'tabState', root)
  const [show, detail] = dial(root, 'km/h')
  const slope = line(detail, 'Pente estimée')
  const boost = line(detail, 'Boost')
  const fuel = line(detail, 'Hydrogène')
  const level = bar(detail)
  return (data) => {
    const known = finite(data?.speed)
    const speed = known ? data.speed * 3.6 : null
    // Certains véhicules pourraient ne transmettre aucune mesure de conduite : le dire.
    put(kind, !data ? '' : known ? (kinds[data.kind] ?? '') : 'Vitesse non transmise')
    show(known ? whole.format(speed) : '—', known ? speed / (speed > 200 ? 1000 : 200) : null)
    put(slope, signed(flightSlope(data?.speed, data?.verticalSpeed), '°'))
    put(boost, percent(data?.boost))
    put(fuel, percent(data?.hydrogen))
    detail.lastChild.dataset.tint = low(data?.hydrogen)
    level(data?.hydrogen)
  }
}

// Voyant lu dans la télémétrie quand il existe, puis action du jeu.
export const driveKeys = {
  lights: ['Phares', 'lights', 'v_lights'],
  night: ['Vision nocturne', 'eye', 'v_light_amplification_toggle'],
  doors: ['Portes', 'door', 'v_toggle_all_doors'],
  locks: ['Verrous', 'lock', 'v_toggle_all_doorlocks'],
  reactors: ['Contact', 'power', 'v_power_toggle'],
  generators: ['Boucliers', 'shield', 'v_power_toggle_shields'],
  ping: ['Ping radar', 'scan', 'v_invoke_ping']
}
const words = { doors: ['Ouvertes', 'Fermées'] }
export function driveKeysCard(root, { icon, power, onWheel }) {
  const state = node('em', 'tabState', root)
  const box = node('div', 'tabPower tabDrive', root)
  let armed = null
  let timer
  const release = () => {
    clearTimeout(timer)
    if (armed) delete armed.dataset.armed
    armed = null
  }
  const key = (name, symbol) => {
    const cell = node('button', '', box)
    cell.type = 'button'
    cell.innerHTML = icon(symbol)
    node('b', '', cell).textContent = name
    node('small', '', cell)
    return cell
  }
  const label = (cell) => {
    if (cell === armed) return
    const [on, off] = words[cell.dataset.drive] ?? ['En marche', 'Coupé']
    put(cell.querySelector('small'), { true: on, false: off }[cell.dataset.state] ?? '')
  }
  const cells = Object.entries(driveKeys).map(([id, [name, symbol, action]]) => {
    const cell = key(name, symbol)
    cell.dataset.drive = id
    cell.onclick = (event) => {
      if (!event.isTrusted || event.detail !== 1) return
      // Couper le contact en roulant demande un deuxième appui.
      if (id === 'reactors' && cell.dataset.state !== 'false' && armed !== cell) {
        release()
        armed = cell
        cell.dataset.armed = ''
        put(cell.querySelector('small'), 'Confirmer')
        timer = setTimeout(() => {
          release()
          label(cell)
        }, 3000)
        return
      }
      release()
      power.press(id, action, cell)
    }
    return cell
  })
  const wheel = key('Roue', 'orbit')
  wheel.title = 'Ouvrir la roue de commandes'
  wheel.disabled = !onWheel
  if (onWheel) wheel.onclick = onWheel
  return (data) => {
    const ready = cells.map((cell) => !!power?.can(driveKeys[cell.dataset.drive][2]))
    put(state, ready.some(Boolean) ? '' : 'Lecture seule')
    cells.forEach((cell, i) => {
      cell.dataset.state = String(data?.indicators?.[cell.dataset.drive])
      cell.disabled = !ready[i]
      if (!ready[i] && cell === armed) release()
      label(cell)
    })
  }
}
