import { networkInterfaces } from 'node:os'
import { isIPv4 } from 'node:net'
import { createServer } from 'node:https'
import { randomBytes, randomUUID, randomInt, X509Certificate } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Le serveur ne reçoit ni session, ni phrase, ni accès aux commandes.
function panelFiles(directory) {
  return new Map(
    ['screen.html', 'screen.js', 'panel.css'].map((name) => {
      const mime = name.endsWith('.html')
        ? 'text/html'
        : name.endsWith('.css')
          ? 'text/css'
          : 'text/javascript'
      const body = readFileSync(join(directory, name), 'utf8')
      return ['/deck/' + (name === 'screen.html' ? '' : name), [mime, body]]
    })
  )
}

export function privateIP(ip) {
  return isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
}
const numeric = (ip) => ip.split('.').reduce((n, b) => n * 256 + Number(b), 0)
export function sameNetwork(local, remote) {
  if (!isIPv4(remote) || (!privateIP(remote) && !(local.address === '127.0.0.1' && remote === '127.0.0.1')))
    return false
  const mask = numeric(local.netmask)
  return mask !== 0 && (numeric(remote) & mask) === (numeric(local.address) & mask)
}
export function addresses() {
  const interfaces = Object.entries(networkInterfaces()).flatMap(([name, items]) =>
    (items || [])
      .filter((i) => !i.internal && privateIP(i.address) && isIPv4(i.netmask) && numeric(i.netmask))
      .map(({ address, netmask }) => ({ address, netmask, name }))
  )
  return [...interfaces, { name: 'Ce PC uniquement', address: '127.0.0.1', netmask: '255.255.255.255' }]
}
async function certificate(ip) {
  const { generate } = await import('selfsigned')
  const pem = await generate([{ name: 'commonName', value: 'Lira Deck' }], {
    algorithm: 'sha256',
    keySize: 2048,
    notAfterDate: new Date(Date.now() + 86400000),
    extensions: [
      { name: 'basicConstraints', cA: false },
      { name: 'keyUsage', digitalSignature: true, keyEncipherment: true },
      { name: 'extKeyUsage', serverAuth: true },
      { name: 'subjectAltName', altNames: [{ type: 7, ip }] }
    ]
  })
  return { cert: pem.cert, key: pem.private }
}

// Un écran en attente ne reçoit aucune image avant confirmation sur le PC de jeu.
export function createLan(
  directory,
  readImage,
  { readCockpit, interfaces = addresses, port = 2944, now = Date.now } = {}
) {
  let active = null
  function invite() {
    if (!active?.url || active.clients.size >= 8) return
    Object.assign(active, {
      code: String(randomInt(10000000, 100000000)),
      until: now() + 300000,
      attempts: 0
    })
  }
  function reset() {
    if (!active?.url) return
    active.clients.clear()
    invite()
  }
  function approve(id) {
    const client = current() && [...active.clients.values()].find((c) => c.id === id)
    if (!client || client.approved) return false
    client.approved = true
    client.until = now() + 900000
    return true
  }
  function revoke(id) {
    if (!active) return
    for (const [token, c] of active.clients) if (c.id === id) active.clients.delete(token)
  }
  function close() {
    const s = active
    active = null
    if (!s) return
    clearInterval(s.timer)
    s.listener?.close()
    s.listener?.closeAllConnections()
  }
  function current() {
    const s = active
    if (!s?.url) return null
    if (now() >= s.expires) {
      close()
      return null
    }
    if (now() >= s.until) s.code = null
    for (const [token, c] of s.clients) if (now() >= c.until) s.clients.delete(token)
    const clients = [...s.clients.values()].map(({ id, peer, approved, page, last }) => ({
      id,
      peer,
      approved,
      page: now() - last < 2000 ? page : null
    }))
    return {
      slot: s.slot,
      url: s.url,
      fingerprint: s.fingerprint,
      peer: clients[0]?.peer,
      clients,
      code: s.code
    }
  }
  async function open(address, slot = 0) {
    if (!Number.isInteger(slot) || slot < 0 || slot > 8 || (slot && !readCockpit)) return null
    if (active) return current()
    const local = interfaces().find((i) => i.address === address)
    if (!local) return null
    const s = { slot, clients: new Map() }
    active = s
    try {
      const tls = await certificate(address)
      if (active !== s) return null
      const files = panelFiles(directory)
      const server = createServer(
        { ...tls, minVersion: 'TLSv1.2', requestTimeout: 5000, headersTimeout: 5000, handshakeTimeout: 5000 },
        async (req, res) => {
          res.setHeader('Cache-Control', 'no-store')
          res.setHeader('X-Content-Type-Options', 'nosniff')
          res.setHeader('Referrer-Policy', 'no-referrer')
          res.setHeader(
            'Content-Security-Policy',
            "default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
          )
          const reject = (status) => {
            res.writeHead(status)
            res.end()
          }
          const peer = req.socket.remoteAddress
          const h = req.headers
          if (
            active !== s ||
            !current() ||
            !sameNetwork(local, peer) ||
            h.host !== s.host ||
            (h.origin && h.origin !== s.origin)
          )
            return reject(403)
          if (req.method === 'GET' && req.url === '/') {
            res.writeHead(302, { Location: '/deck/' })
            res.end()
            return
          }
          if (req.method === 'GET' && files.has(req.url)) {
            const [mime, body] = files.get(req.url)
            res.setHeader('Content-Type', mime + '; charset=utf-8')
            return res.end(body)
          }
          const post =
            req.method === 'POST' && h.origin === s.origin && h['content-type'] === 'application/json'
          res.setHeader('Content-Type', 'application/json')
          if (post && req.url === '/pair') {
            if (h['transfer-encoding'] || Number(h['content-length'] || 0) !== 0) return reject(413)
            if (!s.code) return reject(429)
            if (h['x-lira-code'] !== s.code) {
              if (++s.attempts >= 5) s.code = null
              return reject(401)
            }
            s.code = null
            const token = randomBytes(32).toString('base64url')
            const id = randomUUID()
            s.clients.set(token, { peer, id, approved: false, until: now() + 120000 })
            return res.end(JSON.stringify({ token, screen: id.slice(0, 8) }))
          }
          const token = h.authorization?.startsWith('Bearer ') ? h.authorization.slice(7) : ''
          const client = s.clients.get(token)
          const valid = () =>
            active === s && current() && client && client.peer === peer && s.clients.get(token) === client
          if (!valid()) return reject(401)
          const page = s.slot && Number(/^\/display\/cockpit\/([1-9]|1\d|2[0-4])$/.exec(req.url)?.[1])
          if (req.method !== 'GET' || (!page && req.url !== '/display')) return reject(403)
          if (!client.approved) return reject(202)
          if (client.last !== undefined && now() - client.last < 45) return reject(429)
          client.last = now()
          client.until = now() + 900000
          client.page = page || 0
          res.setHeader('X-Lira-Slot', s.slot)
          const view = page ? readCockpit(page) : null
          if (view) res.setHeader('X-Lira-Pages', view.count)
          const jpeg = page ? view?.jpeg : readImage()
          if (!Buffer.isBuffer(jpeg)) return reject(204)
          res.setHeader('Content-Type', 'image/jpeg')
          return res.end(jpeg)
        }
      )
      server.maxConnections = 24
      s.listener = server
      await new Promise((ok, fail) => {
        server.once('error', fail)
        server.listen(port, address, () => {
          server.off('error', fail)
          server.on('error', () => {
            if (active === s) close()
          })
          ok()
        })
      })
      if (active !== s) {
        server.close()
        return null
      }
      s.host = address + ':' + server.address().port
      s.origin = 'https://' + s.host
      s.url = s.origin + '/deck/'
      s.fingerprint = new X509Certificate(tls.cert).fingerprint256
      s.expires = now() + 8 * 3600000
      reset()
      s.timer = setInterval(() => {
        if (!interfaces().some((i) => i.address === address && i.netmask === local.netmask)) close()
        else current()
      }, 10000)
      s.timer.unref()
      return current()
    } catch {
      if (active === s) close()
      return null
    }
  }
  return { open, close, current, reset, invite, revoke, approve }
}
