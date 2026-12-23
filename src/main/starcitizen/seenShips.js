import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { shipName } from '../../renderer/public/deck/fleet.js'

// Vaisseaux pilotés que la liste livrée ne connaît pas encore : gardés sur ce PC et proposés
// pour les tableaux. Rien d’autre que leur nom, jamais envoyé.
export function seenShips(path) {
  let names = [],
    last
  try {
    const saved = JSON.parse(readFileSync(path, 'utf8'))
    if (Array.isArray(saved))
      names = saved.filter((name) => typeof name === 'string' && name && name.length <= 80).slice(-100)
  } catch {}
  return {
    // Un vaisseau ajouté depuis à la liste livrée n’est plus à proposer ici.
    list: () => names.filter((name) => !shipName(name)),
    observe({ status, simulation, model, name }) {
      if (status !== 'Flux actif' || simulation || !model) return
      const ship = String(name || model).slice(0, 80)
      if (ship === last) return
      last = ship
      if (shipName(name, model) || names.includes(ship)) return
      names = [...names, ship].slice(-100)
      try {
        writeFileSync(path + '.new', JSON.stringify(names), { mode: 0o600 })
        renameSync(path + '.new', path)
      } catch {
        // Disque plein ou protégé : le vaisseau reste proposé jusqu’à la fermeture.
      }
    }
  }
}
