import { randomUUID } from 'node:crypto'
import { parseChord, pressChord } from './keyboard.js'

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
    actions.set(name, { name, group })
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

// Les autorisations sont propres à la connexion et ne sont jamais persistées.
export function createControls({ now, ready, sendKey = pressChord }) {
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
    if (
      typeof options?.api !== 'boolean' ||
      Object.keys(options).some((k) => !['api', 'manualKeys'].includes(k))
    )
      return 'Autorisation incorrecte'
    const keys = new Map()
    if (Object.hasOwn(options, 'manualKeys')) {
      const raw = options.manualKeys
      if (typeof raw !== 'string' || raw.length > 800 || raw.split(',').length > 24)
        return '24 raccourcis au maximum'
      for (const text of raw.split(',')) {
        const chord = parseChord(text)
        if (!chord) return 'Raccourci invalide. Exemple : N, L, Ctrl+G'
        keys.set(chord.name, chord)
      }
    }
    let actions = []
    try {
      if (options.api) actions = catalog(await rpc.list())
    } catch {
      return 'Liste indisponible. Vérifie Game Telemetry Actions.'
    }
    if (expected !== generation || !ready()) return 'Session interrompue'
    if (!actions.length && !keys.size) return 'Aucune action compatible proposée par le jeu.'
    const allowed = new Set(actions.map((a) => a.name))
    const remote = actions.length
      ? {
          allows: (value) => allowed.has(value),
          send(value) {
            const p = current()
            if (p?.remote !== remote || !allowed.has(value)) return 'Commande verrouillée'
            return dispatch(p, { kind: 'api', value })
          }
        }
      : null
    permissions = { actions, rpc, keys, remote }
    return ''
  }
  function info(source) {
    const p = current()
    if (!p || !['owner', 'desktop'].includes(source)) return null
    const result = { actions: structuredClone(p.actions), manualKeys: [...p.keys.keys()] }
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
    if (Object.keys(request).length !== 3) return 'Commande non autorisée'
    return dispatch(p, request)
  }
  async function dispatch(p, request) {
    if (busy || now() - last < 250) return 'Commande trop rapide'
    const { kind, value } = request
    const chord = kind === 'key' && p.keys.get(value)
    const api = kind === 'api' && p.actions.some((a) => a.name === value)
    if (!api && !chord) return 'Commande non autorisée'
    busy = true
    last = now()
    try {
      if (chord) return sendKey(chord)
      const status = await p.rpc.trigger(value)
      return outcomes[status] ?? outcomes[0]
    } catch {
      return 'Réponse absente ou action refusée'
    } finally {
      busy = false
    }
  }
  return { enable, lock, info, trigger, remote: () => current()?.remote ?? null }
}
