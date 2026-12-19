import { createServer } from 'node:http'
import { randomInt } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Port fixe pour la redirection USB. Aucun accès LAN ni commande entrante.
const host = '127.0.0.1:2943'
export function createTablet(directory, snapshot) {
  let server = null
  let code = null
  let attempts = 0
  let unlock = 0

  function close() {
    code = null
    server?.close()
    server?.closeAllConnections()
    server = null
  }
  async function open() {
    if (server) return code
    const files = new Map([
      ['/deck/', ['text/html', readFileSync(join(directory, '../deck/index.html'))]],
      ['/deck/deck.css', ['text/css', readFileSync(join(directory, '../deck/deck.css'))]],
      ['/deck/deck.js', ['text/javascript', readFileSync(join(directory, '../deck/deck.js'))]],
      ['/', ['text/html', readFileSync(join(directory, 'index.html'))]],
      ['/panel.css', ['text/css', readFileSync(join(directory, 'panel.css'))]],
      ['/panel.js', ['text/javascript', readFileSync(join(directory, 'panel.js'))]]
    ])
    const listener = createServer((req, res) => {
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
      )
      const reject = (status) => {
        res.writeHead(status)
        res.end()
      }
      if (
        req.method !== 'GET' ||
        req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== 'http://' + host)
      )
        return reject(403)
      if (files.has(req.url)) {
        const [type, body] = files.get(req.url)
        res.setHeader('Content-Type', type + '; charset=utf-8')
        return res.end(body)
      }
      if (req.url !== '/display') return reject(404)
      if (!code || Date.now() < unlock) return reject(429)
      if (req.headers['x-lira-code'] !== code) {
        if (++attempts >= 5) {
          unlock = Date.now() + 30000
          attempts = 0
        }
        return reject(401)
      }
      attempts = 0
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(snapshot()))
    })
    server = listener
    try {
      await new Promise((resolve, reject) => {
        listener.once('error', reject)
        listener.listen(2943, '127.0.0.1', resolve)
      })
      if (listener !== server) {
        listener.close()
        return null
      }
      code = String(randomInt(10000000, 100000000))
      attempts = unlock = 0
      return code
    } catch {
      if (listener === server) close()
      return null
    }
  }
  return { open, close, current: () => code }
}
