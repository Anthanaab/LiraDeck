// Intégration Philips Hue : contrôle local des lumières (pas de cloud).
//
// Le pont Hue (bridge) expose une API HTTP locale. Flux de mise en place :
//   1. Détecter l'IP du pont (discovery.meethue.com ou saisie manuelle)
//   2. Appuyer sur le gros bouton du pont, puis créer un "username" (clé d'app)
//   3. Piloter lumières et pièces par leur nom
//
// L'IA contrôle ensuite via l'outil control_lights (allumer, couleur, luminosité,
// effets type « alerte rouge »).

import dgram from 'dgram'
import http from 'http'
import https from 'https'
import { getSettings, setSettings } from './store.js'

const DEVICE_TYPE = 'liraos#desktop'

// Requête HTTP/HTTPS bas niveau. Les ponts Hue récents (Bridge Pro) n'exposent
// plus que HTTPS avec un certificat AUTO-SIGNÉ local → on désactive la
// vérification du certificat (réseau local, IP du pont). HTTP reste supporté
// pour les anciens ponts (v2 blanc).
function rawRequest(url, { method = 'GET', body } = {}) {
  return new Promise((resolve, reject) => {
    let u
    try {
      u = new URL(url)
    } catch (e) {
      return reject(e)
    }
    const lib = u.protocol === 'https:' ? https : http
    const opts = {
      method,
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + u.search,
      headers: { 'Content-Type': 'application/json' },
      rejectUnauthorized: false, // certificat auto-signé du pont
      timeout: 8000
    }
    const req = lib.request(opts, (res) => {
      let data = ''
      res.on('data', (c) => (data += c))
      res.on('end', () => resolve({ status: res.statusCode, text: data }))
    })
    req.on('error', reject)
    req.on('timeout', () => req.destroy(new Error('Délai dépassé')))
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body))
    req.end()
  })
}

// --- Découverte & liaison --------------------------------------------------
// Découverte CLOUD (N-UPnP) : pratique mais ne liste PAS les vieux ponts v1
// (support cloud coupé en 2020) et échoue si le réseau bloque l'appel.
async function cloudDiscover() {
  try {
    const res = await fetch('https://discovery.meethue.com/', { headers: { Accept: 'application/json' } })
    if (!res.ok) return []
    const arr = await res.json()
    return (Array.isArray(arr) ? arr : []).map((b) => ({ ip: b.internalipaddress })).filter((b) => b.ip)
  } catch {
    return []
  }
}

// Découverte LOCALE (SSDP/UPnP) : trouve TOUS les ponts sur le réseau (v1 ET v2),
// sans cloud. Indispensable pour les anciens ponts ronds (1ʳᵉ génération).
function ssdpDiscover(timeout = 3000) {
  return new Promise((resolve) => {
    const found = new Map()
    let socket
    try {
      socket = dgram.createSocket({ type: 'udp4', reuseAddr: true })
    } catch {
      return resolve([])
    }
    const message = Buffer.from(
      'M-SEARCH * HTTP/1.1\r\n' +
        'HOST: 239.255.255.250:1900\r\n' +
        'MAN: "ssdp:discover"\r\n' +
        'MX: 2\r\n' +
        'ST: ssdp:all\r\n\r\n'
    )
    const done = () => {
      try {
        socket.close()
      } catch {
        /* ignore */
      }
      resolve([...found.values()])
    }
    socket.on('message', (buf, rinfo) => {
      const text = buf.toString()
      // Les ponts Hue répondent avec "IpBridge" dans SERVER (ou hue-bridgeid).
      if (/IpBridge/i.test(text) || /hue-bridgeid/i.test(text)) {
        const m = /LOCATION:\s*https?:\/\/([0-9.]+)/i.exec(text)
        const ip = m ? m[1] : rinfo.address
        if (ip) found.set(ip, { ip })
      }
    })
    socket.on('error', done)
    socket.bind(() => {
      try {
        socket.setBroadcast(true)
        socket.send(message, 0, message.length, 1900, '239.255.255.250')
      } catch {
        /* ignore */
      }
    })
    setTimeout(done, timeout)
  })
}

// Découverte combinée : cloud + local (SSDP), dédupliquée par IP.
export async function discoverBridges() {
  const out = new Map()
  const [cloud, local] = await Promise.all([cloudDiscover(), ssdpDiscover()])
  for (const b of [...cloud, ...local]) if (b.ip) out.set(b.ip, { ip: b.ip })
  return [...out.values()]
}

// Crée un utilisateur sur le pont (nécessite que le bouton physique vienne d'être
// pressé). Renvoie { username } et l'enregistre, ou lève une erreur (needLink si
// le bouton n'a pas été pressé).
export async function pair(bridgeIp) {
  if (!bridgeIp) throw new Error('IP du pont Hue manquante.')
  let arr = null
  let scheme = null
  let lastErr = null
  // Essaie HTTP (ponts plus anciens) puis HTTPS (Bridge Pro : HTTPS seulement).
  for (const sch of ['http', 'https']) {
    try {
      const r = await rawRequest(`${sch}://${bridgeIp}/api`, {
        method: 'POST',
        body: { devicetype: DEVICE_TYPE }
      })
      arr = JSON.parse(r.text)
      scheme = sch
      break
    } catch (e) {
      lastErr = e
    }
  }
  if (!arr) {
    throw new Error(
      `Impossible de joindre le pont à ${bridgeIp} (${lastErr?.message || 'inconnu'}). Vérifie l'IP et que tu es sur le même réseau.`
    )
  }
  const first = Array.isArray(arr) ? arr[0] : arr
  if (first?.error) {
    if (first.error.type === 101) {
      const e = new Error(
        'Appuie sur le gros bouton rond du pont Hue, puis clique « Lier » dans les 30 secondes.'
      )
      e.needLink = true
      throw e
    }
    throw new Error(first.error.description || 'Échec de la liaison Hue.')
  }
  const username = first?.success?.username
  if (!username) throw new Error('Réponse inattendue du pont Hue.')
  const hue = getSettings().hue || {}
  setSettings({ hue: { ...hue, bridgeIp, username, scheme, enabled: true } })
  return { username }
}

// --- Appels API locale -----------------------------------------------------
function cfg() {
  const hue = getSettings().hue || {}
  if (!hue.bridgeIp || !hue.username) {
    throw new Error('Pont Hue non lié. Configure-le dans Réglages > Connexions > Lumières (Hue).')
  }
  return { ...hue, scheme: hue.scheme || 'http' }
}

// Le pont a peut-être changé d'IP (DHCP) : on le re-détecte en local (SSDP) et on
// met à jour l'IP enregistrée. Renvoie true si l'IP a changé (→ on peut réessayer).
async function rediscoverIp() {
  try {
    const bridges = await ssdpDiscover()
    const ip = bridges[0]?.ip
    if (!ip) return false
    const hue = getSettings().hue || {}
    if (ip && ip !== hue.bridgeIp) {
      setSettings({ hue: { ...hue, bridgeIp: ip } })
      return true
    }
    return false
  } catch {
    return false
  }
}

async function hueGet(path) {
  const { bridgeIp, username, scheme } = cfg()
  try {
    const r = await rawRequest(`${scheme}://${bridgeIp}/api/${username}${path}`)
    if (r.status < 200 || r.status >= 300) throw new Error(`Erreur Hue ${r.status}`)
    return JSON.parse(r.text)
  } catch (e) {
    if (await rediscoverIp()) {
      const c = cfg()
      const r = await rawRequest(`${c.scheme}://${c.bridgeIp}/api/${c.username}${path}`)
      if (r.status < 200 || r.status >= 300) throw new Error(`Erreur Hue ${r.status}`)
      return JSON.parse(r.text)
    }
    throw e
  }
}

async function huePut(path, body) {
  const send = () => {
    const { bridgeIp, username, scheme } = cfg()
    return rawRequest(`${scheme}://${bridgeIp}/api/${username}${path}`, { method: 'PUT', body })
  }
  let r
  try {
    r = await send()
  } catch (e) {
    if (await rediscoverIp()) r = await send()
    else throw e
  }
  let data = []
  try {
    data = JSON.parse(r.text || '[]')
  } catch {
    data = []
  }
  const errs = (Array.isArray(data) ? data : []).filter((x) => x.error)
  if (errs.length) throw new Error(errs[0].error.description || 'Erreur Hue')
  return data
}

export async function listLights() {
  const lights = await hueGet('/lights')
  return Object.entries(lights).map(([id, l]) => ({ id, name: l.name, on: !!l.state?.on }))
}

export async function listGroups() {
  const groups = await hueGet('/groups')
  return Object.entries(groups).map(([id, g]) => ({ id, name: g.name, type: g.type }))
}

export async function listAll() {
  const [lights, rooms] = await Promise.all([listLights(), listGroups()])
  return { lights, rooms }
}

export async function status() {
  const { lights, rooms } = await listAll()
  return { connected: true, lights: lights.length, rooms: rooms.length }
}

// --- Couleurs --------------------------------------------------------------
// Hue API v1 : hue (0-65535), sat (0-254), bri (1-254), ct (153-500 mireds).
const COLOR_NAMES = {
  rouge: { hue: 0, sat: 254 },
  red: { hue: 0, sat: 254 },
  orange: { hue: 5000, sat: 254 },
  ambre: { hue: 7000, sat: 254 },
  jaune: { hue: 10000, sat: 254 },
  yellow: { hue: 10000, sat: 254 },
  vert: { hue: 25500, sat: 254 },
  green: { hue: 25500, sat: 254 },
  lime: { hue: 20000, sat: 254 },
  cyan: { hue: 35000, sat: 254 },
  turquoise: { hue: 33000, sat: 254 },
  bleu: { hue: 46920, sat: 254 },
  blue: { hue: 46920, sat: 254 },
  indigo: { hue: 48000, sat: 254 },
  violet: { hue: 50000, sat: 254 },
  purple: { hue: 50000, sat: 254 },
  mauve: { hue: 50000, sat: 200 },
  rose: { hue: 56100, sat: 254 },
  pink: { hue: 56100, sat: 254 },
  magenta: { hue: 54000, sat: 254 },
  blanc: { sat: 0, ct: 250 },
  white: { sat: 0, ct: 250 },
  chaud: { sat: 0, ct: 454 },
  warm: { sat: 0, ct: 454 },
  froid: { sat: 0, ct: 153 },
  cold: { sat: 0, ct: 153 }
}

function hexToState(hex) {
  const m = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(m)) return null
  const r = parseInt(m.slice(0, 2), 16) / 255
  const g = parseInt(m.slice(2, 4), 16) / 255
  const b = parseInt(m.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  const s = max === 0 ? 0 : d / max
  return { hue: Math.round((h / 360) * 65535), sat: Math.round(s * 254) }
}

function colorToState(color) {
  if (!color) return null
  const c = String(color).trim().toLowerCase()
  if (c.startsWith('#')) return hexToState(c)
  // tolère « blanc chaud », « bleu foncé »… en cherchant un mot connu
  if (COLOR_NAMES[c]) return COLOR_NAMES[c]
  for (const key of Object.keys(COLOR_NAMES)) {
    if (c.includes(key)) return COLOR_NAMES[key]
  }
  return null
}

// --- Résolution de cible (nom -> endpoint Hue) -----------------------------
const ALL_WORDS = ['all', 'tout', 'tous', 'toutes', 'partout', 'toutes les lumières', 'maison']

async function resolveTarget(target) {
  const t = String(target || '').trim().toLowerCase()
  if (!t || ALL_WORDS.includes(t)) {
    return { path: '/groups/0/action', label: 'toutes les lumières' }
  }
  const groups = await hueGet('/groups')
  // pièces/zones : correspondance exacte puis partielle
  for (const [id, g] of Object.entries(groups)) {
    if (g.name?.toLowerCase() === t) return { path: `/groups/${id}/action`, label: g.name }
  }
  for (const [id, g] of Object.entries(groups)) {
    if (g.name?.toLowerCase().includes(t)) return { path: `/groups/${id}/action`, label: g.name }
  }
  const lights = await hueGet('/lights')
  for (const [id, l] of Object.entries(lights)) {
    if (l.name?.toLowerCase() === t) return { path: `/lights/${id}/state`, label: l.name }
  }
  for (const [id, l] of Object.entries(lights)) {
    if (l.name?.toLowerCase().includes(t)) return { path: `/lights/${id}/state`, label: l.name }
  }
  return null
}

// --- Action principale -----------------------------------------------------
export async function setLights({ target, on, brightness, color, effect } = {}) {
  const tgt = await resolveTarget(target)
  if (!tgt) {
    return {
      error: `Lumière ou pièce introuvable : « ${target} ». Utilise l'action 'list' pour voir les noms disponibles.`
    }
  }
  const state = {}

  // Normalise `on` : le modèle peut envoyer un booléen, une chaîne ("false",
  // "off"…) ou exprimer l'extinction via brightness 0 / effect off.
  let onVal = on
  if (typeof onVal === 'string') {
    const v = onVal.trim().toLowerCase()
    if (['false', 'off', '0', 'non', 'no', 'éteint', 'eteint'].includes(v)) onVal = false
    else if (['true', 'on', '1', 'oui', 'yes', 'allumé', 'allume'].includes(v)) onVal = true
  }
  const bri = brightness != null && brightness !== '' ? Number(brightness) : null
  if (bri != null && bri <= 0) onVal = false // luminosité 0 = éteindre
  if (effect === 'off') onVal = false

  if (typeof onVal === 'boolean') state.on = onVal

  // Quand on ÉTEINT, on ignore couleur/luminosité/effet (sinon ça rallume).
  if (onVal !== false) {
    const col = colorToState(color)
    if (col) {
      if (state.on === undefined) state.on = true
      if (col.hue != null) state.hue = col.hue
      if (col.sat != null) state.sat = col.sat
      if (col.ct != null) state.ct = col.ct
    }
    if (bri != null && bri > 0) {
      if (state.on === undefined) state.on = true
      state.bri = Math.max(1, Math.min(254, Math.round((bri / 100) * 254)))
    }
    if (effect === 'flash') state.alert = 'lselect'
    else if (effect === 'colorloop') {
      if (state.on === undefined) state.on = true
      state.effect = 'colorloop'
    } else if (effect === 'none') state.effect = 'none'
  }

  console.log(
    '[hue] setLights args=',
    JSON.stringify({ target, on, brightness, color, effect }),
    '-> cible=',
    tgt.label,
    'state=',
    JSON.stringify(state)
  )

  if (Object.keys(state).length === 0) {
    return { error: 'Rien à changer : précise on, color, brightness ou effect.' }
  }
  await huePut(tgt.path, state)
  return { ok: true, target: tgt.label, applied: state }
}
