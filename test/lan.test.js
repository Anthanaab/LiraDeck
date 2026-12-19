import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:https'
import { createLan, privateIP, sameNetwork } from '../src/main/starcitizen/lan.js'
import { createControls } from '../src/main/starcitizen/actions.js'
import { identify, themeChoice } from '../src/renderer/public/deck/themes.js'

test('Constructeur, préfixe du modèle puis nom, avec thème de secours', () => {
  assert.equal(identify({ manufacturer: 'Drake Interplanetary', model: 'ORIG_300i' }), 'drake')
  assert.equal(identify({ manufacturer: 'Inconnu', model: 'ANVL_Arrow' }), 'anvil')
  assert.equal(identify({ name: 'RSI Aurora' }), 'rsi')
  assert.equal(identify({ name: 'constructor' }), 'lira')
  assert.equal(themeChoice('__proto__'), 'auto')
  assert.equal(themeChoice('origin'), 'origin')
})

test('Interface privée et sous-réseau uniquement', () => {
  for (const a of ['172.16.0.1', '172.31.1.2', '10.1.0.1', '192.168.0.1']) assert.ok(privateIP(a))
  for (const a of ['172.32.0.1', '127.0.0.1', '::1', '169.254.0.1', '0.0.0.0']) assert.ok(!privateIP(a))
  const local = { address: '192.168.1.4', netmask: '255.255.255.0' }
  assert.ok(sameNetwork(local, '192.168.1.5'))
  assert.ok(!sameNetwork(local, '192.168.2.5'))
  assert.ok(!sameNetwork({ ...local, netmask: '255.0.0.0' }, '192.1.2.3'))
})

test('Accès réseau distinct de l’USB et ticket à usage unique', async () => {
  let count = 0
  const c = createControls({ ready: () => true, now: () => 1, sendKey: () => ++count })
  await c.enable({ keys: 'N', usb: true }, {})
  assert.equal(c.info('lan'), null)
  await c.enable({ keys: 'N', lan: true }, {})
  const cmd = { kind: 'key', value: 'N', ticket: c.info('lan').ticket }
  await c.trigger('desktop', cmd)
  assert.equal(count, 0)
  await c.trigger('lan', cmd)
  await c.trigger('lan', cmd)
  assert.equal(count, 1)
})

test('HTTPS local, code unique, expiration, révocation et refus des origines étrangères', async (t) => {
  let time = 0,
    locks = 0
  const address = '127.0.0.1'
  const lan = createLan(
    'src/renderer/public/cockpit',
    { lock: () => locks++, snapshot: () => ({ source: 'lan' }), deck: (source) => ({ source }) },
    { port: 0, interfaces: () => [{ address, netmask: '255.0.0.0' }], now: () => time }
  )
  t.after(lan.close)
  assert.equal(await lan.open('0.0.0.0'), null)
  const { url, fingerprint } = await lan.open(address)
  const { origin } = new URL(url)
  const call = (path, headers = {}, method = 'GET', body = '') =>
    new Promise((resolve, reject) => {
      const req = request(
        origin + path,
        { method, headers, agent: false, rejectUnauthorized: false },
        (res) => {
          assert.equal(res.socket.getPeerX509Certificate().fingerprint256, fingerprint)
          let data = ''
          res.on('data', (chunk) => (data += chunk))
          res.on('end', () => resolve({ status: res.statusCode, data }))
        }
      )
      req.on('error', reject)
      req.end(body)
    })
  const pair = (code, extra = {}) =>
    call('/pair', { origin, 'content-type': 'application/json', 'x-lira-code': code, ...extra }, 'POST')
  const state = (token) => call('/deck-state', { authorization: 'Bearer ' + token })
  assert.equal((await call('/deck/')).status, 200)
  assert.equal((await call('/deck/', { host: 'example.org' })).status, 403)
  assert.equal((await state('invalid')).status, 401)
  const first = lan.current().code
  assert.equal((await pair(first, { origin: 'https://example.org' })).status, 403)
  for (let i = 0; i < 5; i++) assert.equal((await pair('00000000')).status, 401)
  assert.equal((await pair(first)).status, 429)
  lan.reset()
  const expired = lan.current().code
  time += 300000
  assert.equal((await pair(expired)).status, 429)
  lan.reset()
  const code = lan.current().code
  const { token } = JSON.parse((await pair(code)).data)
  assert.equal((await pair(code)).status, 429)
  assert.equal(JSON.parse((await state(token)).data).controls, null)
  lan.invite()
  const other = JSON.parse((await pair(lan.current().code)).data).token
  const [pilot, observer] = lan.current().clients
  assert.ok(lan.authorize([pilot.id]))
  assert.equal(JSON.parse((await state(token)).data).source, 'lan:' + pilot.id)
  assert.equal(JSON.parse((await state(other)).data).controls, null)
  lan.revoke(observer.id)
  assert.equal((await state(other)).status, 401)
  assert.equal((await state(token)).status, 200)
  lan.reset()
  assert.equal(locks, 1)
  assert.equal((await state(token)).status, 401)
  const next = JSON.parse((await pair(lan.current().code)).data).token
  time += 900000
  assert.equal((await state(next)).status, 401)
  assert.equal(locks, 1)
  time += 8 * 3600000
  assert.equal(lan.current(), null)
})
