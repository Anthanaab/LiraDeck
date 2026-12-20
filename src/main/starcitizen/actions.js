import { randomUUID } from 'node:crypto'
// Identifiants explicitement décrits dans la documentation Telemetry 5.0.4.
// Appuis simples uniquement, jamais de hold_ms.
const allowed = new Map([
  ['v_deploy_landing_system', 'Train d’atterrissage'],
  ['v_invoke_ping', 'Ping simple']
])

const outcomes = [
  'Résultat inconnu',
  'Action acceptée',
  'Action inconnue',
  'Indisponible dans ce contexte',
  'Commande trop rapide',
  'Échec de la commande',
  'Maintien non autorisé',
  'Action bloquée par le jeu'
]

// Les autorisations sont propres à la connexion et ne sont jamais persistées.
export function createControls({ now, ready }) {
  let generation = 0,
    busy = false,
    last = -Infinity,
    permissions = null
  const tickets = new Map()
  function lock() {
    generation++
    permissions = null
    tickets.clear()
  }
  function current() {
    if (permissions && !ready()) lock()
    return permissions
  }
  async function enable(options, rpc) {
    lock()
    const expected = generation
    if (!ready() || !rpc) return 'Connecte-toi aux commandes d’un véhicule'
    if (options?.api !== true || Object.keys(options).length !== 1) return 'Autorisation API requise'
    let actions
    try {
      const offered = new Set((await rpc.list()).map((a) => a.name))
      actions = [...allowed].filter(([name]) => offered.has(name)).map(([name, group]) => ({ name, group }))
    } catch {
      return 'Liste indisponible. Vérifie Game Telemetry Actions.'
    }
    if (expected !== generation || !ready()) return 'Session interrompue'
    if (!actions.length) return 'Aucune action compatible proposée par le jeu.'
    permissions = { actions, rpc }
    return ''
  }
  function info(source) {
    const p = current()
    if (!p || !['owner', 'desktop'].includes(source)) return null
    const result = { actions: structuredClone(p.actions) }
    if (source === 'owner') return result
    const ticket = randomUUID()
    for (const [id, t] of tickets) if (now() - t.at > 1500) tickets.delete(id)
    if (tickets.size >= 64) tickets.delete(tickets.keys().next().value)
    tickets.set(ticket, { source, at: now() })
    return { ...result, ticket }
  }
  async function trigger(source, request) {
    const p = current()
    const ticket = tickets.get(request?.ticket)
    if (!p || !ticket || ticket.source !== source || now() - ticket.at > 1500)
      return 'Commande expirée ou verrouillée'
    tickets.delete(request.ticket)
    if (busy || now() - last < 250) return 'Commande trop rapide'
    const { kind, value } = request
    if (
      kind !== 'api' ||
      Object.keys(request).length !== 3 ||
      !allowed.has(value) ||
      !p.actions.some((a) => a.name === value)
    )
      return 'Commande non autorisée'
    busy = true
    last = now()
    try {
      const status = await p.rpc.trigger(value)
      return outcomes[status] ?? outcomes[0]
    } catch {
      return 'Réponse absente ou action refusée'
    } finally {
      busy = false
    }
  }
  return { enable, lock, info, trigger }
}
