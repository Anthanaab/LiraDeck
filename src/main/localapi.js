// Petit serveur HTTP LOCAL (localhost uniquement) pour brancher des outils
// externes comme VoiceAttack. Une requête /ask transmet une phrase à LiraOS :
// LIRA y répond dans la fenêtre avec sa voix (via le flux de chat normal).
//
// Sécurité : lié à 127.0.0.1 seulement → inaccessible depuis le réseau.

import http from 'http'

let server = null
let currentPort = 0

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve) => {
    let d = ''
    req.on('data', (c) => {
      d += c
      if (d.length > 1024 * 1024) req.destroy()
    })
    req.on('end', () => resolve(d))
    req.on('error', () => resolve(''))
  })
}

export function stopLocalApi() {
  if (server) {
    try {
      server.close()
    } catch {
      /* ignore */
    }
  }
  server = null
  currentPort = 0
}

// Démarre / redémarre / arrête le serveur selon les réglages. `onAsk(text)` est
// appelé à chaque requête /ask. Renvoie l'état { running, port }.
export function applyLocalApi(settings, onAsk) {
  const cfg = settings.localApi || {}
  const wantPort = Number(cfg.port) || 8123
  // Un port encore en cours de saisie peut être invalide.
  if (!cfg.enabled || !Number.isInteger(wantPort) || wantPort < 1 || wantPort > 65535) {
    stopLocalApi()
    return { running: false, port: 0 }
  }
  if (server && currentPort === wantPort) return { running: true, port: wantPort }
  stopLocalApi()

  server = http.createServer(async (req, res) => {
    let url
    try {
      url = new URL(req.url, 'http://localhost')
    } catch {
      return send(res, 400, { ok: false, error: 'URL invalide.' })
    }
    if (url.pathname === '/health') {
      return send(res, 200, { ok: true, service: 'liraos-local', version: 1 })
    }
    if (url.pathname === '/ask') {
      let text = url.searchParams.get('text') || ''
      if (!text && req.method === 'POST') {
        const raw = await readBody(req)
        try {
          text = JSON.parse(raw).text || ''
        } catch {
          text = raw
        }
      }
      text = String(text || '').trim()
      if (!text) return send(res, 400, { ok: false, error: 'Paramètre "text" manquant.' })
      try {
        onAsk(text)
      } catch {
        /* ignore */
      }
      return send(res, 200, { ok: true })
    }
    send(res, 404, { ok: false, error: 'Route inconnue.' })
  })

  server.on('error', (err) => {
    console.error('[localapi] erreur serveur :', err.message)
    server = null
    currentPort = 0
  })
  server.listen(wantPort, '127.0.0.1')
  currentPort = wantPort
  return { running: true, port: wantPort }
}

export function localApiStatus() {
  return { running: !!server, port: currentPort }
}
