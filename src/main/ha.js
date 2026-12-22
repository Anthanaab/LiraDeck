// Intégration Home Assistant : contrôle local de toute la domotique via l'API
// REST de HA. L'utilisateur fournit l'URL de son instance + un token longue durée
// (profil HA > Sécurité > Jetons d'accès longue durée).
//
// HA pilote TOUT : lumières, prises, scènes, volets, chauffage, médias… L'IA
// utilise l'outil home_assistant (list / control / scene / service / state).

import { getSettings } from './store.js'

function cfg() {
  const ha = getSettings().homeAssistant || {}
  if (!ha.url || !ha.token) {
    throw new Error('Home Assistant non configuré (URL + token dans Réglages > Connexions > Home Assistant).')
  }
  return { url: ha.url.replace(/\/$/, ''), token: ha.token }
}

async function haFetch(path, { method = 'GET', body } = {}) {
  const { url, token } = cfg()
  let res
  try {
    res = await fetch(url + path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    })
  } catch (e) {
    throw new Error(`Home Assistant injoignable (${e.message}). Vérifie l'URL.`)
  }
  const text = await res.text()
  let data
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  if (!res.ok) {
    if (res.status === 401) throw new Error('Token Home Assistant refusé (401). Vérifie le jeton.')
    throw new Error(data?.message || `Erreur Home Assistant ${res.status}`)
  }
  return data
}

// Vérifie la connexion (GET /api/ renvoie { message: "API running." }).
export async function ping() {
  const r = await haFetch('/api/')
  return { ok: true, message: r?.message || 'OK' }
}

export async function getStates() {
  return haFetch('/api/states')
}

export async function status() {
  await ping()
  const states = await getStates()
  return { connected: true, entities: Array.isArray(states) ? states.length : 0 }
}

// Domaines contrôlables affichés par défaut (filtre le bruit : capteurs, etc.).
const CONTROLLABLE = [
  'light',
  'switch',
  'fan',
  'media_player',
  'scene',
  'cover',
  'climate',
  'input_boolean',
  'lock',
  'vacuum',
  'humidifier'
]

export async function listEntities({ domain, query } = {}) {
  const states = await getStates()
  let list = (states || []).map((s) => ({
    entity_id: s.entity_id,
    name: s.attributes?.friendly_name || s.entity_id,
    state: s.state,
    domain: s.entity_id.split('.')[0]
  }))
  if (domain) list = list.filter((e) => e.domain === domain)
  else if (!query) list = list.filter((e) => CONTROLLABLE.includes(e.domain))
  if (query) {
    const q = String(query).toLowerCase()
    list = list.filter((e) => e.name.toLowerCase().includes(q) || e.entity_id.toLowerCase().includes(q))
  }
  return { count: list.length, entities: list.slice(0, 80) }
}

// Résout un nom convivial (ou entity_id) vers un entity_id réel.
async function resolveEntity(target, { domains } = {}) {
  const t = String(target || '').trim().toLowerCase()
  if (!t) return null
  const states = await getStates()
  const inDomain = (s) => !domains || domains.includes(s.entity_id.split('.')[0])
  // entity_id exact
  if (t.includes('.')) {
    const found = (states || []).find((s) => s.entity_id.toLowerCase() === t)
    if (found && inDomain(found)) return found.entity_id
  }
  const cand = (states || []).filter(inDomain)
  for (const s of cand) if ((s.attributes?.friendly_name || '').toLowerCase() === t) return s.entity_id
  for (const s of cand) if ((s.attributes?.friendly_name || '').toLowerCase().includes(t)) return s.entity_id
  for (const s of cand) if (s.entity_id.toLowerCase().includes(t)) return s.entity_id
  return null
}

// --- Couleurs -> RGB (HA accepte rgb_color: [r,g,b]) -----------------------
const RGB_NAMES = {
  rouge: [255, 0, 0],
  red: [255, 0, 0],
  orange: [255, 120, 0],
  jaune: [255, 220, 0],
  yellow: [255, 220, 0],
  vert: [0, 255, 0],
  green: [0, 255, 0],
  cyan: [0, 255, 255],
  turquoise: [0, 200, 180],
  bleu: [0, 60, 255],
  blue: [0, 60, 255],
  violet: [150, 0, 255],
  purple: [150, 0, 255],
  mauve: [180, 120, 255],
  rose: [255, 0, 150],
  pink: [255, 80, 170],
  magenta: [255, 0, 255],
  blanc: [255, 255, 255],
  white: [255, 255, 255],
  chaud: [255, 180, 110],
  warm: [255, 180, 110],
  froid: [200, 220, 255],
  cold: [200, 220, 255]
}

function colorToRgb(color) {
  if (!color) return null
  const c = String(color).trim().toLowerCase()
  if (c.startsWith('#')) {
    const m = c.replace('#', '')
    if (!/^[0-9a-f]{6}$/i.test(m)) return null
    return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)]
  }
  if (RGB_NAMES[c]) return RGB_NAMES[c]
  for (const k of Object.keys(RGB_NAMES)) if (c.includes(k)) return RGB_NAMES[k]
  return null
}

// Domaines qui ont leurs propres turn_on/turn_off/toggle.
const DOMAIN_SVC = ['light', 'switch', 'fan', 'media_player', 'input_boolean', 'humidifier']

// Allumer / éteindre / basculer une entité, avec options lumière.
export async function control({ target, on, toggle, brightness, color } = {}) {
  const entity = await resolveEntity(target)
  if (!entity) {
    return { error: `Entité introuvable : « ${target} ». Utilise l'action 'list' pour voir les noms.` }
  }
  const domain = entity.split('.')[0]
  if (!CONTROLLABLE.includes(domain)) return { error: 'Domaine non contrôlable.' }

  // Normalise on (string -> bool ; brightness 0 -> off).
  let onVal = on
  if (typeof onVal === 'string') {
    const v = onVal.trim().toLowerCase()
    if (['false', 'off', '0', 'non', 'no'].includes(v)) onVal = false
    else if (['true', 'on', '1', 'oui', 'yes'].includes(v)) onVal = true
  }
  const bri = brightness != null && brightness !== '' ? Number(brightness) : null
  if (bri != null && bri <= 0) onVal = false

  let service
  if (toggle) service = 'toggle'
  else if (onVal === false) service = 'turn_off'
  else service = 'turn_on'

  const data = { entity_id: entity }
  if (service === 'turn_on' && domain === 'light') {
    if (bri != null && bri > 0) data.brightness_pct = Math.max(1, Math.min(100, Math.round(bri)))
    const rgb = colorToRgb(color)
    if (rgb) data.rgb_color = rgb
  }

  // Lumière avec options -> light.turn_on ; sinon service générique homeassistant.*
  const useDomainSvc = DOMAIN_SVC.includes(domain) && (domain !== 'light' || service !== 'turn_on' || data.rgb_color || data.brightness_pct)
  const callDomain = useDomainSvc ? domain : 'homeassistant'
  await haFetch(`/api/services/${callDomain}/${service}`, { method: 'POST', body: data })
  return { ok: true, entity, service, data }
}

export async function activateScene(target) {
  const entity = await resolveEntity(target, { domains: ['scene'] })
  if (!entity) return { error: `Scène introuvable : « ${target} ».` }
  await haFetch('/api/services/scene/turn_on', { method: 'POST', body: { entity_id: entity } })
  return { ok: true, scene: entity }
}

export async function getState(target) {
  const entity = await resolveEntity(target)
  if (!entity) return { error: `Entité introuvable : « ${target} ».` }
  const s = await haFetch('/api/states/' + encodeURIComponent(entity))
  return { entity, state: s?.state, attributes: s?.attributes }
}

// Appel de service brut (échappatoire pour les cas avancés).
export async function callService({ domain, service, target, data } = {}) {
  if (!CONTROLLABLE.includes(domain) || typeof service !== 'string' || !/^[a-z0-9_]+$/.test(service)) {
    return { error: 'Domaine ou service non autorisé.' }
  }
  const body = { ...(data || {}) }
  if (target) {
    const entity = String(target).includes('.') ? target : await resolveEntity(target)
    if (entity) body.entity_id = entity
  }
  if (body.entity_id && !String(body.entity_id).split(',').every(id => id.trim().startsWith(domain + '.'))) {
    return { error: 'Entité incompatible avec le domaine.' }
  }
  const r = await haFetch(`/api/services/${domain}/${service}`, { method: 'POST', body })
  return { ok: true, affected: Array.isArray(r) ? r.length : undefined }
}
