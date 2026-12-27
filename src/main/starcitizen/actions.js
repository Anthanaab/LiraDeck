import { randomUUID } from 'node:crypto'
import { holdTimes } from '../../renderer/public/deck/workshop.js'

// ListTriggerableActions est la source des actions hors combat pour la session.
function catalog(entries) {
  const actions = new Map()
  const combat =
    /(?:^|[^a-z])(fire|firing|attack|missiles?|combat|torpedoes|torpedo|countermeasures?)(?:$|[^a-z])/i
  for (const entry of entries) {
    const name = entry?.name
    if (typeof name !== 'string' || !/^[a-z0-9_][a-z0-9_.:-]{0,159}$/i.test(name)) continue
    const group = (typeof entry.group === 'string' && entry.group.trim()) || 'Autres'
    if (combat.test((name + ' ' + group).replace(/([a-z])([A-Z])/g, '$1 $2'))) continue
    actions.set(name, { name, group, ...(entry.holdable === true ? { holdable: true } : {}) })
  }
  return [...actions.values()]
}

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

// À pied, seules les émotes du personnage sont proposées, et seulement sur ce PC.
const emote = ({ name }) => /^emote_/i.test(name)

// `ready` rend la situation du joueur : « foot » à pied, toute autre valeur vraie à bord.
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
    if (permissions && ready() !== permissions.scope) lock()
    return permissions
  }
  async function enable(options, rpc) {
    lock()
    const expected = generation
    const scope = ready()
    if (!scope || !rpc) return 'Connecte-toi aux commandes d’un véhicule'
    if (options?.api !== true || Object.keys(options).length !== 1) return 'Autorisation incorrecte'
    let actions = []
    try {
      actions = catalog(await rpc.list())
    } catch {
      return 'Liste indisponible. Vérifie Game Telemetry Actions.'
    }
    if (expected !== generation || ready() !== scope) return 'Session interrompue'
    const foot = scope === 'foot'
    if (foot) actions = actions.filter(emote)
    if (!actions.length)
      return foot ? 'Aucune émote proposée par le jeu.' : 'Aucune action compatible proposée par le jeu.'
    const allowed = new Set(actions.map((a) => a.name))
    const remote = !foot
      ? {
          allows: (value) => allowed.has(value),
          send(value) {
            const p = current()
            if (p?.remote !== remote || !allowed.has(value)) return 'Commande verrouillée'
            return dispatch(p, { kind: 'api', value })
          }
        }
      : null
    permissions = { actions, rpc, remote, scope }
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
    if (Object.keys(request).some((key) => !['kind', 'value', 'ticket', 'hold'].includes(key))) return 'Commande non autorisée'
    return dispatch(p, request)
  }
  async function dispatch(p, request) {
    if (busy || now() - last < 250) return 'Commande trop rapide'
    const { kind, value } = request
    const action = kind === 'api' && p.actions.find((a) => a.name === value)
    if (!action) return 'Commande non autorisée'
    const { hold } = request
    if (hold !== undefined && (!action.holdable || !holdTimes.includes(hold))) return 'Maintien non autorisé'
    busy = true
    last = now()
    try {
      const status = await p.rpc.trigger(value, hold)
      return outcomes[status] ?? outcomes[0]
    } catch {
      return 'Réponse absente ou action refusée'
    } finally {
      busy = false
    }
  }
  return { enable, lock, info, trigger, remote: () => current()?.remote ?? null }
}
