import { randomUUID } from 'node:crypto'
import { parseChord, pressChord } from './keyboard.js'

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
    const raw = options?.keys
    if (typeof raw !== 'string' || raw.length > 400) return 'Liste de touches invalide'
    const chords = raw.trim() ? raw.split(',').map(parseChord) : []
    if (chords.some((c) => !c) || chords.length > 24) return 'Raccourci invalide (24 maximum)'
    const keys = new Map(chords.map((k) => [k.name, k]))
    let actions = []
    if (options.api === true) {
      try {
        actions = await rpc.list()
      } catch {
        return 'Liste indisponible. Vérifie Game Telemetry Actions.'
      }
    }
    if (expected !== generation || !ready()) return 'Session interrompue'
    if (!keys.size && !actions.length) return 'Aucune commande autorisée. Vérifie les options du jeu.'
    permissions = { actions, keys, rpc, usb: options.usb === true, lan: options.lan === true }
    return ''
  }
  function info(source) {
    const p = current()
    if (!p || (source === 'usb' && !p.usb) || ((source === 'lan' || source.startsWith('lan:')) && !p.lan))
      return null
    const result = { actions: p.actions, keys: [...p.keys.keys()], usb: p.usb, lan: p.lan }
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
    if (typeof value !== 'string') return 'Commande non autorisée'
    const key = kind === 'key' && p.keys.get(value)
    if (!key && !(kind === 'api' && p.actions.some((a) => a.name === value))) return 'Commande non autorisée'
    busy = true
    last = now()
    try {
      if (key) return sendKey(key)
      const status = await p.rpc.trigger(value)
      return outcomes[status] ?? outcomes[0]
    } catch {
      return key ? 'Clavier indisponible' : 'Réponse absente ou action refusée'
    } finally {
      busy = false
    }
  }
  return { enable, lock, info, trigger }
}
