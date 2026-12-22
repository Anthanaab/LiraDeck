// Intégration Spotify : connexion OAuth (PKCE) + contrôle de la lecture.
//
// PKCE (Proof Key for Code Exchange) = flux OAuth SANS secret client. Parfait
// pour une app distribuée : on ne stocke aucun secret dans le binaire, chaque
// utilisateur connecte SON compte avec SON Client ID. Le contrôle de lecture
// (play/pause/volume…) nécessite un compte Spotify **Premium** (limite de l'API
// Spotify, pas de LiraOS).
//
// Mise en place côté utilisateur (une fois) :
//   1. developer.spotify.com/dashboard -> Create app
//   2. Redirect URI : http://127.0.0.1:8888/callback
//   3. Copier le Client ID dans LiraOS (Réglages > Connexions > Spotify)

import { shell } from 'electron'
import http from 'http'
import crypto from 'crypto'
import { getSettings, setSettings } from './store.js'

const REDIRECT_PORT = 8888
const REDIRECT_URI = `http://127.0.0.1:${REDIRECT_PORT}/callback`
// Scopes : lire l'état de lecture + le piloter, et lire les playlists de
// l'utilisateur (pour jouer « ma playlist X » par son nom).
const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-read-private',
  'playlist-read-collaborative'
].join(' ')

// --- Helpers PKCE ----------------------------------------------------------
function b64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function makeVerifier() {
  return b64url(crypto.randomBytes(64))
}
function challengeOf(verifier) {
  return b64url(crypto.createHash('sha256').update(verifier).digest())
}

function resultPage(title, msg) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<title>${title}</title><style>
body{font-family:system-ui,sans-serif;background:#0e1014;color:#e6e8ec;display:flex;
min-height:100vh;align-items:center;justify-content:center;margin:0}
.card{text-align:center;padding:40px;border:1px solid #2a2f3a;border-radius:16px;background:#161922}
h1{margin:0 0 12px;font-size:22px}p{margin:0;color:#9aa3b2}.ok{color:#1db954}
</style></head><body><div class="card"><h1 class="ok">${title}</h1><p>${msg}</p></div></body></html>`
}

// --- Connexion (Authorization Code + PKCE) ---------------------------------
// Ouvre le navigateur sur l'écran de consentement Spotify, écoute le retour sur
// un petit serveur HTTP local (loopback), échange le code contre les tokens et
// les enregistre (chiffrés via le store). Résout quand la connexion est faite.
export function startAuth(clientId) {
  return new Promise((resolve, reject) => {
    if (!clientId) return reject(new Error('Client ID Spotify manquant.'))
    const verifier = makeVerifier()
    const state = b64url(crypto.randomBytes(16))
    const authUrl =
      'https://accounts.spotify.com/authorize?' +
      new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        scope: SCOPES,
        redirect_uri: REDIRECT_URI,
        code_challenge_method: 'S256',
        code_challenge: challengeOf(verifier),
        state
      }).toString()

    let settled = false
    const finish = (fn, arg) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        server.close()
      } catch {
        /* ignore */
      }
      fn(arg)
    }

    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url, REDIRECT_URI)
        if (!url.pathname.startsWith('/callback')) {
          res.writeHead(404)
          res.end()
          return
        }
        const send = (title, msg) => {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
          res.end(resultPage(title, msg))
        }
        const err = url.searchParams.get('error')
        const code = url.searchParams.get('code')
        const retState = url.searchParams.get('state')
        if (err) {
          send('Connexion annulée', 'Autorisation refusée. Tu peux fermer cet onglet.')
          return finish(reject, new Error('Autorisation refusée : ' + err))
        }
        if (retState !== state) {
          send('Erreur', 'Vérification de sécurité échouée (state). Réessaie depuis LiraOS.')
          return finish(reject, new Error('State OAuth invalide.'))
        }
        const tokens = await exchangeCode(clientId, code, verifier)
        const sp = getSettings().spotify || {}
        setSettings({ spotify: { ...sp, clientId, enabled: true, ...tokens } })
        send('Spotify connecté ✓', 'Tu peux fermer cet onglet et revenir dans LiraOS.')
        finish(resolve, { ok: true })
      } catch (e) {
        try {
          res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' })
          res.end(resultPage('Erreur', e.message || String(e)))
        } catch {
          /* ignore */
        }
        finish(reject, e)
      }
    })

    server.on('error', (e) => {
      if (e.code === 'EADDRINUSE') {
        finish(
          reject,
          new Error(`Le port ${REDIRECT_PORT} est déjà utilisé. Ferme l'autre application et réessaie.`)
        )
      } else finish(reject, e)
    })

    // Expire au bout de 3 min si l'utilisateur n'a pas terminé.
    const timer = setTimeout(
      () => finish(reject, new Error("Délai dépassé : connexion Spotify non terminée.")),
      180000
    )

    server.listen(REDIRECT_PORT, '127.0.0.1', () => shell.openExternal(authUrl))
  })
}

async function exchangeCode(clientId, code, verifier) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: verifier
    }).toString()
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j.error_description || j.error || 'Échec de l\'échange du token.')
  return {
    accessToken: j.access_token,
    refreshToken: j.refresh_token,
    expiresAt: Date.now() + (j.expires_in || 3600) * 1000
  }
}

async function refreshTokens(clientId, refreshToken) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    }).toString()
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j.error_description || j.error || 'Échec du rafraîchissement du token.')
  return {
    accessToken: j.access_token,
    refreshToken: j.refresh_token || refreshToken, // Spotify ne renvoie pas toujours un nouveau refresh
    expiresAt: Date.now() + (j.expires_in || 3600) * 1000
  }
}

// Renvoie un access token valide, en le rafraîchissant au besoin (et en
// persistant le nouveau token).
async function getToken() {
  const sp = getSettings().spotify || {}
  if (!sp.refreshToken) throw new Error('Spotify non connecté. Connecte ton compte dans Réglages > Connexions > Spotify.')
  if (sp.accessToken && sp.expiresAt && Date.now() < sp.expiresAt - 30000) return sp.accessToken
  try {
    const t = await refreshTokens(sp.clientId, sp.refreshToken)
    setSettings({ spotify: { ...sp, ...t } })
    return t.accessToken
  } catch (e) {
    const msg = (e.message || '').toLowerCase()
    // Token révoqué/invalide : on efface le token mort pour repartir propre.
    if (msg.includes('revoked') || msg.includes('invalid_grant') || msg.includes('invalid grant')) {
      setSettings({ spotify: { ...sp, accessToken: '', refreshToken: '', expiresAt: 0 } })
      throw new Error('Session Spotify expirée. Reconnecte ton compte dans Réglages > Connexions > Spotify.')
    }
    throw e
  }
}

// --- Appels Web API --------------------------------------------------------
async function api(path, { method = 'GET', body } = {}) {
  const token = await getToken()
  const res = await fetch('https://api.spotify.com/v1' + path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  if (res.status === 204) return {} // No Content (cas courant des commandes lecteur)
  const text = await res.text()
  let data
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = text
  }
  if (!res.ok) {
    const e = new Error(data?.error?.message || `Erreur Spotify ${res.status}`)
    e.status = res.status
    e.reason = data?.error?.reason
    throw e
  }
  return data
}

// Garantit qu'un appareil est actif (sinon Spotify renvoie 404). Renvoie l'id de
// l'appareil activé, ou null si aucun appareil disponible (rien d'ouvert).
async function ensureDevice() {
  const d = await api('/me/player/devices')
  const devices = d.devices || []
  if (!devices.length) return null
  const target = devices.find((x) => x.is_active) || devices[0]
  if (!target.is_active) {
    await api('/me/player', { method: 'PUT', body: { device_ids: [target.id], play: false } })
  }
  return target.id
}

const NO_DEVICE =
  "Aucun appareil Spotify actif. Ouvre Spotify (appli bureau, mobile ou web) une fois, puis réessaie."

// Lance une lecture (corps = { uris:[...] } ou { context_uri:... }). Récupère
// automatiquement si aucun appareil n'est sélectionné mais qu'un est dispo.
async function startPlayback(body) {
  try {
    await api('/me/player/play', { method: 'PUT', body })
  } catch (e) {
    if (e.status === 404) {
      const id = await ensureDevice()
      if (!id) throw new Error(NO_DEVICE)
      await api('/me/player/play', { method: 'PUT', body })
    } else throw e
  }
}

export async function me() {
  return api('/me')
}

export async function play() {
  await startPlayback(undefined)
  return { ok: true, note: 'Lecture reprise.' }
}

export async function pause() {
  await api('/me/player/pause', { method: 'PUT' })
  return { ok: true, note: 'Lecture en pause.' }
}

export async function next() {
  await api('/me/player/next', { method: 'POST' })
  return { ok: true, note: 'Chanson suivante.' }
}

export async function previous() {
  await api('/me/player/previous', { method: 'POST' })
  return { ok: true, note: 'Chanson précédente.' }
}

export async function setVolume(pct) {
  const v = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)))
  await api(`/me/player/volume?volume_percent=${v}`, { method: 'PUT' })
  return { ok: true, volume: v }
}

export async function current() {
  const d = await api('/me/player/currently-playing')
  if (!d || !d.item) return { playing: false, note: 'Rien en cours de lecture.' }
  return {
    playing: !!d.is_playing,
    track: d.item.name,
    artists: (d.item.artists || []).map((a) => a.name).join(', '),
    album: d.item.album?.name || ''
  }
}

// Cherche une playlist DANS celles de l'utilisateur (correspondance par nom),
// plutôt que dans les playlists publiques au hasard. Parcourt jusqu'à 200.
async function findUserPlaylist(query) {
  const q = query.trim().toLowerCase()
  let path = '/me/playlists?limit=50'
  const seen = []
  for (let page = 0; page < 4 && path; page++) {
    const r = await api(path)
    const items = (r.items || []).filter(Boolean)
    seen.push(...items)
    // Correspondance exacte prioritaire à chaque page.
    const exact = items.find((p) => (p.name || '').toLowerCase() === q)
    if (exact) return exact
    path = r.next ? r.next.replace('https://api.spotify.com/v1', '') : null
  }
  // Sinon, correspondance partielle sur l'ensemble récupéré.
  return (
    seen.find((p) => (p.name || '').toLowerCase().includes(q)) ||
    seen.find((p) => q.includes((p.name || '').toLowerCase()) && (p.name || '').length > 2) ||
    null
  )
}

export async function searchAndPlay(query, type = 'track') {
  if (!query || !query.trim()) return { error: 'Précise quoi jouer (titre, artiste, album ou playlist).' }
  const t = ['track', 'artist', 'album', 'playlist'].includes(type) ? type : 'track'

  // Playlist : on cherche d'abord dans les playlists DE L'UTILISATEUR (par nom),
  // sinon on retombe sur la recherche publique. Évite les résultats aléatoires.
  if (t === 'playlist') {
    let mine = null
    try {
      mine = await findUserPlaylist(query)
    } catch {
      /* scope manquant (ancienne connexion) : on tente la recherche publique */
    }
    if (mine?.uri) {
      await startPlayback({ context_uri: mine.uri })
      return { ok: true, nowPlaying: `Playlist : ${mine.name}` }
    }
  }

  const r = await api(`/search?q=${encodeURIComponent(query)}&type=${t}&limit=1`)
  const items = r[t + 's']?.items?.filter(Boolean) || []
  if (!items.length) return { error: `Rien trouvé pour « ${query} ».` }
  const it = items[0]
  const body = t === 'track' ? { uris: [it.uri] } : { context_uri: it.uri }
  await startPlayback(body)
  const label =
    t === 'track'
      ? `${it.name} — ${(it.artists || []).map((a) => a.name).join(', ')}`
      : t === 'playlist'
        ? `Playlist : ${it.name}`
        : t === 'artist'
          ? it.name
          : `${it.name}${it.artists ? ' — ' + (it.artists || []).map((a) => a.name).join(', ') : ''}`
  return { ok: true, nowPlaying: label }
}
