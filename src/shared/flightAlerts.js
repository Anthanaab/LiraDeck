import { rechargeDetector } from '../renderer/public/deck/engineering.js'

export const shieldFaces = ['avant', 'arrière', 'gauche', 'droit', 'global']

// Activées d’office. Les autres annonces du contexte sont au choix.
const readyAlerts = ['missile', 'stall', 'arrival', 'contract', 'timer']

// Les événements restent sur le PC. Aucun accès aux commandes du jeu.
export const alertTypes = {
  hydrogen: ['Hydrogène', 'Hydrogène à {niveau} %.', 15],
  quantum: ['Carburant quantique', 'Carburant quantique à {niveau} %.', 15],
  shield: ['Boucliers', 'Bouclier {face} à {niveau} %.', 25],
  recharge: ['Recharge des boucliers', 'Recharge des boucliers en cours.'],
  gear: ['Train sorti', 'Train d’atterrissage déployé.'],
  link: ['Reconnexion', 'Liaison avec le vaisseau rétablie.']
}

export const contextAlerts = {
  missile: ['Missile en approche', 'Missile en approche.'],
  stall: ['Risque de décrochage', 'Attention, risque de décrochage.'],
  boost: ['Boost critique', 'Réserve de boost critique.'],
  jump: ['Saut quantique', 'Saut quantique engagé.'],
  arrival: ['Arrivée du saut dans une minute', 'Arrivée dans une minute.'],
  contract: ['Contrat bientôt expiré', 'Attention, il reste peu de temps pour ton contrat.'],
  armistice: ['Entrée en zone d’armistice', 'Entrée en zone d’armistice.'],
  armisticeEnd: ['Sortie de zone d’armistice', 'Sortie de la zone d’armistice.'],
  timer: ['Minuteur terminé', 'Minuteur terminé.'],
  welcome: ['Entrée à bord', 'Bienvenue à bord.'],
  reactors: ['Réacteurs allumés', 'Réacteurs opérationnels.'],
  gearUp: ['Train rentré', 'Train rentré, bonne route.'],
  hull: ['Intégrité de la coque', 'Attention, intégrité de la coque à {niveau} %.'],
  touchdown: ['Vaisseau posé', 'Atterrissage confirmé. Bienvenue à destination.']
}

export function alertSettings(saved) {
  const values = { enabled: saved?.enabled === true }
  for (const [key, [, message, limit]] of Object.entries(alertTypes)) {
    const row = saved?.[key]
    values[key] = {
      on: key === 'recharge' ? row?.on === true : row?.on !== false,
      text: typeof row?.text === 'string' ? row.text.slice(0, 120) : message,
      limit: limit && Number.isInteger(row?.limit) ? Math.min(95, Math.max(1, row.limit)) : limit
    }
  }
  for (const [key, text] of [
    ['terrain', 'Attention, terrain proche.'],
    ['sink', 'Descente rapide, vérifie la vitesse verticale.'],
    ...Object.entries(contextAlerts).map(([key, [, text]]) => [key, text])
  ]) {
    const row = saved?.[key]
    values[key] = {
      on: readyAlerts.includes(key) ? row?.on !== false : row?.on === true,
      ...(key === 'hull'
        ? { limit: Number.isInteger(row?.limit) ? Math.min(95, Math.max(1, row.limit)) : 50 }
        : {}),
      text: typeof row?.text === 'string' && row.text.trim() ? row.text.slice(0, 120) : text
    }
  }
  return values
}

export function flightAlerts() {
  let previous,
    ship,
    online = false,
    reconnecting = false,
    gear = null,
    far = false,
    count = 0
  const charging = rechargeDetector()
  const active = new Set(),
    last = new Map()
  return (data, options, now) => {
    if (!options.enabled || data.simulation || data.status !== 'Flux actif' || data.frameAge >= 2000) {
      charging(null, now)
      active.delete('recharge')
    }
    if (!options.enabled || data.simulation || data.status === 'Déconnecté') {
      ship = undefined
      online = reconnecting = false
      previous = null
      gear = null
      active.clear()
      last.clear()
      return []
    }
    if (data.status !== 'Flux actif' || data.frameAge >= 2000) {
      active.delete('terrain')
      active.delete('sink')
      if (online && data.status !== 'Sans données') reconnecting = true
      online = false
      previous = null
      gear = null
      if (data.status === 'Sans données') {
        ship = undefined
        reconnecting = false
      }
      return []
    }
    const lines = []
    const emit = (key, id = key, level = '', face = '') => {
      const row = options[key]
      if (!row?.on || now - (last.get(id) ?? -Infinity) < (key === 'missile' ? 5000 : 30000)) return
      last.set(id, now)
      lines.push({
        key,
        level,
        face,
        text: (row.text.trim() || alertSettings()[key].text)
          .replaceAll('{niveau}', String(level))
          .replaceAll('{face}', options.faces?.[face] ?? face)
      })
    }
    if (ship !== data.model) {
      active.clear()
      last.clear()
      previous = null
      gear = null
      far = false
      ship = data.model
      if (ship) emit('welcome')
    }
    if (reconnecting) emit('link')
    online = true
    reconnecting = false
    const limit = (key, value, id = key, face = '') => {
      if (!Number.isFinite(value) || value < 0 || value > 1) return
      if (!options[key]) return
      const pct = Math.round(value * 100)
      if (pct >= options[key].limit + 5) active.delete(id)
      if (pct <= options[key].limit && !active.has(id)) {
        active.add(id)
        emit(key, id, pct, face)
      }
    }
    limit('hydrogen', data.hydrogen)
    limit('quantum', data.quantum)
    limit('hull', data.health)
    // « major » et « minor » sont les deux états d'alarme envoyés par le jeu.
    // « minor » est un simple verrouillage ennemi : rien n’est encore tiré.
    if (data.systems?.signals?.missile !== 'major') active.delete('missile')
    else if (!active.has('missile')) {
      active.add('missile')
      emit('missile')
    }
    for (const [key, alarm] of [
      ['stall', data.stalling],
      ['boost', data.systems?.boost?.critical]
    ]) {
      if (!alarm) active.delete(key)
      else if (!active.has(key)) {
        active.add(key)
        emit(key)
      }
    }
    const drive = data.systems?.quantum?.state
    const eta = data.systems?.quantum?.eta
    // Un saut commencé à moins d’une minute de l’arrivée ne dit rien.
    if (drive !== 'travel') far = false
    else if (eta > 65) far = true
    else if (far && Number.isFinite(eta) && eta <= 60) {
      far = false
      emit('arrival')
    }
    if (previous?.systems?.quantum && previous.systems.quantum.state !== 'travel' && drive === 'travel') emit('jump')
    if (previous?.indicators?.reactors === false && data.indicators?.reactors === true) emit('reactors')
    if (previous?.approach?.landed === false && data.approach?.landed === true) emit('touchdown')
    if (gear === true && data.indicators?.gear === false) emit('gearUp')
    previous = data
    if (count !== data.faceCount) {
      for (const id of active) if (id.startsWith('shield')) active.delete(id)
      count = data.faceCount
    }
    if ([2, 4].includes(count) && data.faces?.slice(0, count).some(Number.isFinite)) {
      for (let i = 0; i < count; i++) limit('shield', data.faces[i], 'shield' + i, shieldFaces[i])
    } else limit('shield', count === 1 ? (data.faces?.[0] ?? data.shield) : data.shield, 'shield', 'global')
    if (!charging(data, now)) active.delete('recharge')
    else if (!active.has('recharge')) {
      active.add('recharge')
      if (!lines.length) emit('recharge')
    }
    if (gear === false && data.indicators?.gear === true) emit('gear')
    if (typeof data.indicators?.gear === 'boolean') gear = data.indicators.gear
    for (const [key, event] of [
      ['terrain', data.approach?.near],
      ['sink', data.approach?.rapid && data.approach?.gear === 'sorti']
    ]) {
      if (!event) active.delete(key)
      else if (!active.has(key) && options[key]?.on) {
        active.add(key)
        emit(key)
      }
    }
    return lines
  }
}

// Contrat, zone d’armistice et minuteurs : valables aussi à pied, et indépendants du vaisseau.
// Reçoit seulement une heure de fin et un oui ou non, jamais le nom du lieu ou du contrat.
const contractNotice = 5 * 60000
export function missionAlerts() {
  let zone = null
  let contract = null
  let checked = null
  return ({ present, cues, timers = [] }, options, now) => {
    const lines = []
    const say = (key) => {
      const row = options[key]
      if (row?.on) lines.push({ key, level: '', face: '', text: row.text.trim() || alertSettings()[key].text })
    }
    // Un minuteur terminé pendant que Lira Deck était fermé n’est pas annoncé au lancement.
    const since = checked ?? now
    checked = now
    if (!options.enabled) {
      zone = contract = null
      return []
    }
    if (timers.some(({ endsAt }) => endsAt > since && endsAt <= now)) say('timer')
    if (!present || !cues) return lines
    const { endsAt, armistice } = cues
    if (typeof armistice === 'boolean') {
      if (zone !== null && zone !== armistice) say(armistice ? 'armistice' : 'armisticeEnd')
      zone = armistice
    }
    const left = endsAt - now
    if (endsAt && endsAt !== contract && left > 0 && left <= contractNotice) {
      contract = endsAt
      say('contract')
    }
    return lines
  }
}
