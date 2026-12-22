import { networkInterfaces } from 'node:os'
import { isIPv4 } from 'node:net'
import { createServer } from 'node:https'
import { randomBytes, randomUUID, randomInt, X509Certificate } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Les mesures de chaque navigateur ne modifient que le coût de son propre flux.
export function streamQuality(client, sample) {
  if (client.quality !== 'auto') return client.quality
  if (!Number.isFinite(sample) || sample <= 0) return client.limited ? 'eco' : 'standard'
  const change = client.limited ? sample < 85 : sample > 160
  client.streak = change ? (client.streak ?? 0) + 1 : 0
  if (client.streak >= (client.limited ? 12 : 4)) {
    client.limited = !client.limited
    client.streak = 0
  }
  return client.limited ? 'eco' : 'standard'
}

// Seuls les fichiers de la visionneuse sont servis.
function panelFiles(directory) {
  return new Map(
    ['screen.html', 'screen.js', 'english.js', 'panel.css'].map((name) => {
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
  {
    signalActive = () => false,
    readCockpit,
    economy = (image) => image,
    remote = () => null,
    remoteStatus = () => 'locked',
    interfaces = addresses,
    language = () => 'fr',
    port = 2944,
    now = Date.now
  } = {}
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
  function assign({ id, page, initialPage }) {
    const client = current() && [...active.clients.values()].find((c) => c.id === id)
    if (
      !client?.approved ||
      !active.slot ||
      !Number.isInteger(page) ||
      page < 0 ||
      page > (client.count ?? 24)
    )
      return false
    client.initialPage =
      !page && Number.isInteger(initialPage) && initialPage >= 0 && initialPage <= 24 ? initialPage : null
    client.pin = page
    client.tap = null
    client.frame = null
    return true
  }
  function disarm(client) {
    client.access = null
    client.tap = null
  }
  function configure({ id, slot, quality, fps, format }) {
    const c = current() && [...active.clients.values()].find((c) => c.id === id)
    if (
      !c?.approved ||
      (slot !== undefined && (!active.slot || !Number.isInteger(slot) || slot < 1 || slot > 8)) ||
      (format !== undefined && (!active.slot || !['landscape', 'portrait', 'wide'].includes(format))) ||
      (quality !== undefined && !['eco', 'standard', 'auto'].includes(quality)) ||
      (fps !== undefined && ![8, 12, 16].includes(fps))
    )
      return false
    if (slot !== undefined && c.slot !== slot) {
      disarm(c)
      Object.assign(c, { slot, pin: 0, initialPage: null, page: null, count: undefined, frame: null })
    }
    if (format !== undefined && format !== c.format) {
      // Les zones tactiles et leur échelle changent avec le format.
      c.tap = c.frame = null
      c.format = format
    }
    if (quality !== undefined && quality !== c.quality)
      Object.assign(c, { quality, limited: false, streak: 0 })
    if (fps !== undefined) c.fps = fps
    return true
  }
  function previews() {
    if (!current() || !signalActive()) return []
    return [...active.clients.values()]
      .filter((c) => c.approved && c.frame && now() - c.last < 2000)
      .map((c) => [c.id, c.frame.jpeg])
  }
  function authorize({ id, enable }) {
    const client = current() && [...active.clients.values()].find((c) => c.id === id)
    if (!client?.approved || !active.slot) return false
    disarm(client)
    if (enable === true) {
      client.granted = now()
      client.access = remote(client.slot)
    }
    return !!client.access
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
    for (const c of s.clients.values())
      if (c.access && (c.access !== remote(c.slot) || now() - Math.max(c.last ?? 0, c.granted) > 10000))
        disarm(c)
    const clients = [...s.clients.values()].map(
      ({
        id,
        peer,
        viewport,
        name,
        approved,
        page,
        last,
        access,
        pin = 0,
        count,
        slot,
        quality,
        fps,
        format,
        latency,
        limited,
        rate
      }) => ({
        ...(viewport ? { viewport } : {}),
        limited: quality === 'auto' && !!limited,
        rate: now() - last < 2000 ? rate : null,
        slot,
        quality,
        fps,
        format,
        latency: now() - last < 2000 ? latency : null,
        name,
        pin,
        count,
        actions: !!access,
        id,
        peer,
        approved,
        page: now() - last < 2000 ? page : null
      })
    )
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
            const [mime, page] = files.get(req.url)
            // Le navigateur distant ne connaît pas la langue choisie dans Lira.
            const body =
              mime === 'text/html' && language() === 'en' ? page.replace('<html lang="fr">', '<html lang="en">') : page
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
            s.clients.set(token, {
              peer,
              id,
              slot: s.slot,
              format: 'landscape',
              quality: 'standard',
              fps: 16,
              latency: null,
              approved: false,
              until: now() + 120000
            })
            return res.end(JSON.stringify({ token, screen: id.slice(0, 8) }))
          }
          const token = h.authorization?.startsWith('Bearer ') ? h.authorization.slice(7) : ''
          const client = s.clients.get(token)
          const valid = () =>
            active === s && current() && client && client.peer === peer && s.clients.get(token) === client
          if (!valid()) return reject(401)
          if (post && req.url === '/press') {
            if (
              !client.approved ||
              !client.access ||
              !client.tap ||
              h['transfer-encoding'] ||
              h['content-length'] !== '0' ||
              (h['x-lira-ticket'] !== client.tap.id &&
                (!client.tap.previous || h['x-lira-ticket'] !== client.tap.previous.id)) ||
              !/^(?:0|[1-9]\d?)$/.test(h['x-lira-button'])
            )
              return reject(403)
            const ticket = h['x-lira-ticket'] === client.tap.id ? client.tap : client.tap.previous
            client.tap = null
            const view = readCockpit(client.page, client.slot, client.format)
            const target = ticket.targets[Number(h['x-lira-button'])]
            if (
              !target ||
              now() - ticket.at > 1200 ||
              !view ||
              view.layout !== ticket.layout ||
              !client.access.allows(target.action)
            )
              return reject(403)
            // One use, no retry. Only the server knows the actual action.
            try {
              const message = await client.access.send(target.action)
              if (!valid()) return reject(401)
              return res.end(JSON.stringify({ message }))
            } catch {
              return reject(503)
            }
          }
          const page = s.slot && Number(/^\/display\/cockpit\/([1-9]|1\d|2[0-4])$/.exec(req.url)?.[1])
          if (req.method !== 'GET' || (!page && req.url !== '/display')) return reject(403)
          if (!client.approved) return reject(202)
          if (client.last !== undefined && now() - client.last < 45) return reject(429)
          const label = h['x-lira-name']
          if (typeof label === 'string' && label.length <= 384) {
            try {
              const name = decodeURIComponent(label)
              if (/^[\p{L}\p{M}\p{N} ._-]{0,32}$/u.test(name)) client.name = name.trim()
            } catch {} // Ignorer un nom mal encodé sans interrompre le flux.
          }
          res.setHeader('X-Lira-Slot', client.slot)
          const viewport = /^(\d{2,5})x(\d{2,5})$/.exec(h['x-lira-size'])
          if (viewport && viewport.slice(1).every((n) => +n >= 64 && +n <= 16384))
            client.viewport = viewport[0]
          const reading = Number(h['x-lira-latency'])
          if (Number.isInteger(reading) && reading > 0 && reading < 10000) client.latency = reading
          const rate = Number(h['x-lira-rate'])
          if (Number.isInteger(rate) && rate >= 0 && rate <= 30) client.rate = rate
          const quality = streamQuality(client, client.latency === reading ? reading : null)
          const fps = client.limited ? Math.min(8, client.fps) : client.fps
          res.setHeader('X-Lira-Quality', quality)
          res.setHeader('X-Lira-Interval', Math.ceil(1000 / fps))
          client.last = now()
          client.until = now() + 900000
          if (client.initialPage != null && client.viewport) {
            res.setHeader('X-Lira-Page', client.initialPage)
            if (page !== client.initialPage) return reject(204)
            client.initialPage = null
          }
          if (client.pin) {
            res.setHeader('X-Lira-Pin', client.pin)
            if (page !== client.pin) {
              client.tap = null
              return reject(204)
            }
          }
          if (client.page !== page) client.tap = null
          client.page = page || 0
          const view = page ? readCockpit(page, client.slot, client.format) : null
          if (view) {
            client.count = view.count
            if (client.pin > view.count) {
              client.pin = 0
              client.tap = null
              res.removeHeader('X-Lira-Pin')
            }
            res.setHeader('X-Lira-Pages', view.count)
            if (view.panels?.length) res.setHeader('X-Lira-Panels', JSON.stringify(view.panels))
            if (view.cadence) res.setHeader('X-Lira-Interval', Math.ceil(1000 / Math.min(fps, view.cadence)))
            if (view.preview) {
              client.tap = null
              res.setHeader('X-Lira-Read-Only', 'editing')
            }
          }
          const image = page ? view?.jpeg : readImage()
          const jpeg = image && quality === 'eco' ? economy(image) : image
          if (!Buffer.isBuffer(jpeg)) {
            client.tap = null
            client.frame = null
            if (signalActive()) res.setHeader('X-Lira-Wait', 'render')
            return reject(204)
          }
          if (page && !client.access && !view?.preview)
            res.setHeader('X-Lira-Read-Only', remoteStatus(client.slot))
          if (view && client.access && !view.preview) {
            const targets = view.targets.filter((t) => client.access.allows(t.action))
            if (!client.tap || client.tap.layout !== view.layout || now() - client.tap.at > 1000) {
              // A press can cross the next image response. Both tokens share one consumption.
              const old = client.tap
              const previous =
                old?.layout === view.layout && now() - old.at <= 1200 ? { ...old, previous: null } : null
              client.tap = { id: randomUUID(), at: now(), layout: view.layout, targets, previous }
            }
            res.setHeader('X-Lira-Layout', view.version)
            res.setHeader('X-Lira-Ticket', client.tap.id)
            res.setHeader('X-Lira-Buttons', JSON.stringify(targets.map((t) => t.box)))
          }
          // Only omit the payload when this viewer confirms it painted this very image.
          if (
            client.frame &&
            h['x-lira-frame'] === client.frame.id &&
            client.frame.page === client.page &&
            client.frame.jpeg.equals(jpeg)
          ) {
            res.setHeader('X-Lira-Frame', client.frame.id)
            return reject(204)
          }
          client.frame = { id: randomUUID(), jpeg, page: client.page }
          res.setHeader('X-Lira-Frame', client.frame.id)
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
  return { open, close, current, reset, invite, revoke, approve, authorize, assign, configure, previews }
}
