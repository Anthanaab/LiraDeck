import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:https'
import { createLan, privateIP, sameNetwork } from '../src/main/starcitizen/lan.js'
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

test('HTTPS local, code unique, expiration, révocation et refus des origines étrangères', async (t) => {
  let time = 0,
    calls = 0
  const address = '127.0.0.1'
  const sent = []
  let access = {
    allows: (name) => name === 'v_lights',
    send: (action) => {
      sent.push(action)
      return 'OK'
    }
  }
  let layout = 'initial'
  let language = 'fr'
  const lan = createLan(
    'src/renderer/public/cockpit',
    () => {
      calls++
      return Buffer.from('image')
    },
    {
      language: () => language,
      remote: () => access,
      signalActive: () => true,
      economy: (jpeg) => Buffer.from('eco ' + jpeg),
      readCockpit: (page, slot) => ({
        jpeg: Buffer.from((slot === 3 ? '' : slot + ' ') + 'page ' + page),
        count: 4,
        layout,
        version: layout,
        targets: [
          { action: 'v_lights', box: [1, 2, 3, 4] },
          { action: 'not_allowed', box: [2, 3, 4, 5] }
        ]
      }),
      port: 0,
      interfaces: () => [{ address, netmask: '255.0.0.0' }],
      now: () => time
    }
  )
  t.after(lan.close)
  assert.equal(await lan.open('0.0.0.0'), null)
  assert.equal(await lan.open(address, 9), null)
  let { url, fingerprint } = await lan.open(address)
  let { origin } = new URL(url)
  const call = (path, headers = {}, method = 'GET', body = '') =>
    new Promise((resolve, reject) => {
      const req = request(
        origin + path,
        { method, headers, agent: false, rejectUnauthorized: false },
        (res) => {
          assert.equal(res.socket.getPeerX509Certificate().fingerprint256, fingerprint)
          let data = ''
          res.on('data', (chunk) => (data += chunk))
          res.on('end', () => resolve({ status: res.statusCode, data, headers: res.headers }))
        }
      )
      req.on('error', reject)
      req.end(body)
    })
  const pair = (code, extra = {}) =>
    call('/pair', { origin, 'content-type': 'application/json', 'x-lira-code': code, ...extra }, 'POST')
  const state = (token) => call('/display', { authorization: 'Bearer ' + token })
  assert.equal((await call('/deck/')).status, 200)
  // La page servie porte la langue de Lira, inconnue du navigateur distant.
  assert.match(String((await call('/deck/')).data), /<html lang="fr">/)
  language = 'en'
  assert.match(String((await call('/deck/')).data), /<html lang="en">/)
  assert.equal((await call('/deck/english.js')).status, 200)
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
  assert.equal((await state(token)).status, 202)
  assert.equal(calls, 0)
  assert.equal(lan.approve('absent'), false)
  assert.deepEqual(lan.previews(), [])
  assert.equal(lan.approve(lan.current().clients[0].id), true)
  assert.equal(lan.configure({ id: lan.current().clients[0].id, slot: 2 }), false)
  const gauges = await state(token)
  assert.equal(gauges.status, 200)
  assert.equal(gauges.data, 'image')
  assert.equal(gauges.headers['x-lira-slot'], '0')
  assert.equal(calls, 1)
  const auth = { authorization: 'Bearer ' + token, origin, 'content-type': 'application/json' }
  for (const path of ['/tap', '/deck-state', '/profile/0', '/display/cockpit/1'])
    assert.equal((await call(path, auth, path === '/tap' ? 'POST' : 'GET')).status, 403)
  assert.equal((await state(token)).status, 429)
  time += 200
  lan.invite()
  const other = JSON.parse((await pair(lan.current().code)).data).token
  const [, observer] = lan.current().clients
  lan.revoke(observer.id)
  assert.equal((await state(other)).status, 401)
  assert.equal((await state(token)).status, 200)
  lan.reset()
  assert.equal((await state(token)).status, 401)
  const next = JSON.parse((await pair(lan.current().code)).data).token
  time += 900000
  assert.equal((await state(next)).status, 401)
  time += 8 * 3600000
  assert.equal(lan.current(), null)
  const deck = await lan.open(address, 3)
  assert.equal(deck.slot, 3)
  origin = new URL(deck.url).origin
  fingerprint = deck.fingerprint
  const paired = await pair(deck.code)
  const headers = { authorization: 'Bearer ' + JSON.parse(paired.data).token }
  const page = '/display/cockpit/2'
  assert.equal((await call(page)).status, 401)
  assert.equal((await call(page, headers)).status, 202)
  const id = lan.current().clients[0].id
  lan.approve(id)
  for (const path of [page + '?tap=1', page + '5', '/display/cockpit/0', '/deck/deck.js', '/projection.cjs'])
    assert.equal((await call(path, headers)).status, 403)
  assert.equal((await call(page, headers, 'POST')).status, 403)
  const result = await call(page, headers)
  assert.equal(result.headers['x-lira-slot'], '3')
  assert.equal(result.headers['x-lira-pages'], '4')
  assert.equal(result.data, 'page 2')
  assert.equal(lan.current().clients[0].page, 2)
  lan.invite()
  const second = JSON.parse((await pair(lan.current().code)).data).token
  lan.approve(lan.current().clients[1].id)
  assert.equal((await state(second)).data, 'image')
  assert.deepEqual(
    lan.current().clients.map((c) => c.page),
    [2, 0]
  )
  const ack = { 'x-lira-frame': result.headers['x-lira-frame'] }
  time += 65
  const unchanged = await call(page, { ...headers, ...ack })
  assert.equal(unchanged.status, 204)
  assert.equal(unchanged.headers['x-lira-frame'], ack['x-lira-frame'])
  assert.equal(unchanged.data, '')
  time += 65
  assert.equal((await call(page, { authorization: 'Bearer ' + second, ...ack })).status, 200)
  assert.equal(result.headers['x-lira-ticket'], undefined)
  assert(lan.authorize({ id, enable: true }))
  async function ticket() {
    time += 65
    const response = await call(page, headers)
    assert.equal(response.headers['x-lira-buttons'], '[[1,2,3,4]]')
    assert(!JSON.stringify(response).includes('v_lights'))
    return {
      ...headers,
      origin,
      'content-type': 'application/json',
      'x-lira-ticket': response.headers['x-lira-ticket'],
      'x-lira-button': '0'
    }
  }
  const press = (h) => call('/press', h, 'POST')
  const h = await ticket()
  assert.equal((await press({ ...h, origin: 'https://example.org' })).status, 403)
  assert.equal((await press({ ...h, authorization: 'Bearer ' + second })).status, 403)
  time += 960
  const renewed = await ticket()
  assert.notEqual(renewed['x-lira-ticket'], h['x-lira-ticket'])
  assert.equal((await press(h)).status, 200)
  assert.equal((await press(renewed)).status, 403)
  assert.equal((await press(h)).status, 403)
  assert.equal((await press({ ...(await ticket()), 'x-lira-button': '1' })).status, 403)
  const stale = await ticket()
  assert.equal(lan.assign({ id, page: 5 }), false)
  assert(lan.assign({ id, page: 1 }))
  assert.equal((await press(stale)).status, 403)
  time += 65
  assert.equal((await call(page, headers)).headers['x-lira-pin'], '1')
  assert(lan.assign({ id, page: 0, initialPage: 3 }))
  time += 65
  const reminder = await call(page, { ...headers, 'x-lira-size': '1280x720' })
  assert.equal(reminder.status, 204)
  assert.equal(reminder.headers['x-lira-page'], '3')
  assert.equal(lan.current().clients[0].viewport, '1280x720')
  time += 65
  const arrived = await call('/display/cockpit/3', headers)
  assert.equal(arrived.headers['x-lira-page'], '3')
  time += 65
  const free = await call(page, headers)
  assert.equal(free.headers['x-lira-page'], undefined)
  assert.equal(free.headers['x-lira-pin'], undefined)
  assert.equal(free.data, 'page 2')
  const moved = await ticket()
  layout = 'new'
  assert.equal((await press(moved)).status, 403)
  const expiredPress = await ticket()
  time += 1500
  assert.equal((await press(expiredPress)).status, 403)
  const prior = await ticket()
  for (const patch of [{ slot: 9 }, { slot: 0 }, { fps: 120 }, { quality: 'ultra' }, { slot: 2, fps: 90 }])
    assert.equal(lan.configure({ id, ...patch }), false)
  assert(lan.configure({ id, slot: 2, fps: 8, quality: 'eco' }))
  assert.equal(lan.current().clients[0].actions, false)
  assert.equal(lan.current().clients[1].slot, 3)
  assert.equal((await press(prior)).status, 403)
  time += 130
  const otherSlot = await call(page, { ...headers, 'x-lira-latency': '97' })
  assert.equal(otherSlot.headers['x-lira-slot'], '2')
  assert.equal(otherSlot.headers['x-lira-interval'], '125')
  assert.equal(otherSlot.data, 'eco 2 page 2')
  assert.equal(lan.current().clients[0].latency, 97)
  assert.equal(lan.previews()[0][1].toString(), otherSlot.data)
  assert(lan.configure({ id, quality: 'auto', fps: 16 }))
  for (const [latency, n, quality] of [
    [230, 4, 'eco'],
    [32, 12, 'standard']
  ]) {
    let reply
    for (let i = 0; i < n; i++) {
      time += 130
      reply = await call(page, { ...headers, 'x-lira-latency': String(latency), 'x-lira-rate': '7' })
      if (i < n - 1) assert.notEqual(reply.headers['x-lira-quality'], quality)
    }
    assert.equal(reply.headers['x-lira-quality'], quality)
    assert.equal(reply.headers['x-lira-interval'], quality === 'eco' ? '125' : '63')
    assert.equal(lan.current().clients[0].rate, 7)
    assert.equal(lan.current().clients[1].limited, false)
  }
  assert(lan.authorize({ id, enable: true }))
  const old = await ticket()
  access = { ...access }
  assert.equal((await press(old)).status, 403)
  assert.equal(lan.current().clients[0].actions, false)
  assert.deepEqual(sent, ['v_lights'])
  time += 2100
  assert.equal(lan.current().clients[0].page, null)
  assert.deepEqual(lan.previews(), [])
  lan.revoke(id)
  assert.equal((await call(page, headers)).status, 401)
})

test('Arcs réseau continus, remise à zéro, perte, changement de véhicule et nord', async () => {
  const { arcFilter } = await import('../src/preload/gauges.js')
  const arc = arcFilter()
  assert.equal(arc('boost', 1, 0), 1)
  const a = arc('boost', 0.4, 60),
    b = arc('boost', 0.4, 120)
  assert.ok(1 > a && a > b && b > 0.4)
  assert.equal(arc('boost', 0, 180), 0)
  assert.equal(arc('boost', null, 240), null)
  assert.equal(arc('boost', 0.3, 300), 0.3)
  assert.equal(arc('boost', 0.6, 360, true), 0.6)
  assert.equal(arc('boost', 0.9, 1000), 0.9)
  arc('heading', 0.99, 0)
  assert.equal(arc('heading', 0.01, 60), 0.01)
})
