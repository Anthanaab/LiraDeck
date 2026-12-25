import test from 'node:test'
import assert from 'node:assert/strict'
import { createStarFleet, routesOf, serverBase, shipsOf } from '../src/main/starfleet.js'

// Serveur simulé : `reply(url, request)` renvoie [statut, corps].
function setup(t, session, reply) {
  const state = { url: '', server: 'https://flotte.test/v1', account: '', accessToken: 'a1', refreshToken: 'r1', ...session }
  const calls = []
  const clock = { time: 0 }
  t.mock.method(globalThis, 'fetch', async (address, request) => {
    const url = new URL(address)
    calls.push({ url, request })
    const [status, body] = await reply(url, request)
    return Response.json({ ok: status < 400, ...body }, { status })
  })
  const client = createStarFleet({
    load: () => ({ ...state }),
    save: (next) => Object.assign(state, next),
    now: () => clock.time
  })
  return { state, calls, clock, client }
}
const data = (url) => [
  200,
  url.pathname.endsWith('fleet.php') ? { entries: [{ name: 'Gladius', quantity: 1 }] } : { routes: [] }
]

test('Star Fleet · l’adresse doit être en HTTPS, sauf sur ce PC', () => {
  assert.equal(serverBase(' https://flotte.test/api/v1/index.php?x=1'), 'https://flotte.test/api/v1')
  assert.equal(serverBase('http://127.0.0.1:80/v1/'), 'http://127.0.0.1/v1')
  assert.throws(() => serverBase('http://flotte.test/api'), /https/)
  assert.throws(() => serverBase('flotte'), /invalide/)
})

test('Star Fleet · la connexion demande la lecture seule et n’enregistre pas le mot de passe', async (t) => {
  const { state, calls, client } = setup(t, { accessToken: '' }, () => [
    200,
    { access_token: 'a2', refresh_token: 'r2', user: { username: 'Pilote' }, corporation: null }
  ])
  await client.login({ url: 'https://autre.test/v1/', identifier: 'moi', password: 'secret-test' })
  assert.equal(JSON.parse(calls[0].request.body).scopes, 'read')
  assert.equal(calls[0].request.redirect, 'error')
  assert.deepEqual([state.server, state.account], ['https://autre.test/v1', 'Pilote'])
  assert(!JSON.stringify(state).includes('secret-test'))
})

test('Star Fleet · la carte reçoit seulement ce qu’elle affiche', () => {
  const { ships, count, scu } = shipsOf({
    entries: [
      { name: 'C2 Hercules', quantity: '2', total_scu: '1392', custom_name: ' Mon\ncargo ', notes: 'privé', owner: { username: 'x' } },
      { name: '', quantity: 1 }
    ]
  })
  assert.deepEqual(ships, [{ name: 'C2 Hercules', nickname: 'Mon cargo', quantity: 2, scu: 1392 }])
  assert.deepEqual([count, scu], [3, 1392])
  const routes = routesOf({
    routes: [
      { commodity: 'Titane', origin: 'A', destination: 'B', buy_price: '10', sell_price: 15.5, scu: 10, visibility: 'corpo', notes: 'privé' },
      { commodity: 'Or', origin: 'C', destination: 'D', total_profit: null, visibility: 'private' }
    ]
  })
  assert.deepEqual(routes, [
    { commodity: 'Or', origin: 'C', destination: 'D', scu: null, profit: null, shared: false },
    { commodity: 'Titane', origin: 'A', destination: 'B', scu: 10, profit: 55, shared: true }
  ])
  assert.deepEqual(shipsOf({}), { ships: [], count: 0, scu: 0 })
  assert.deepEqual(routesOf({ routes: null }), [])
})

test('Star Fleet · une lecture sert cinq minutes, une panne garde les données', async (t) => {
  let down = false
  const { calls, clock, client } = setup(t, {}, (url) => (down ? [500, {}] : data(url)))
  const [first] = await Promise.all([client.card(), client.card()])
  assert.equal(first.ships[0].name, 'Gladius')
  assert.equal(calls.length, 2)
  clock.time = 299000
  await client.card()
  assert.equal(calls.length, 2)
  down = true
  const late = await client.status(true)
  assert.equal(late.ships[0].name, 'Gladius')
  assert.equal(late.at, 0)
  assert.match(late.error, /inattendue/)
  await client.card()
  assert.equal(calls.length, 4)
  clock.time += 60000
  await client.card()
  assert.equal(calls.length, 6)
})

test('Star Fleet · un jeton expiré n’est renouvelé qu’une fois', async (t) => {
  let renewals = 0
  const { state, client } = setup(t, {}, (url, request) => {
    if (url.searchParams.get('action') === 'refresh') {
      renewals++
      return [200, { access_token: 'a2', refresh_token: 'r2' }]
    }
    return request.headers.Authorization === 'Bearer a2' ? data(url) : [401, { code: 'TOKEN_EXPIRED' }]
  })
  assert.equal((await client.card()).ships.length, 1)
  assert.equal(renewals, 1)
  assert.deepEqual([state.accessToken, state.refreshToken], ['a2', 'r2'])
})

test('Star Fleet · un renouvellement refusé oublie la session, une panne la garde', async (t) => {
  let down = true
  const { state, clock, client } = setup(t, {}, (url) => {
    if (url.searchParams.get('action') !== 'refresh') return [401, { code: 'TOKEN_EXPIRED' }]
    return down ? [500, {}] : [401, { code: 'INVALID_REFRESH_TOKEN' }]
  })
  assert.equal((await client.card()).connected, true)
  assert.equal(state.refreshToken, 'r1')
  down = false
  clock.time = 60000
  assert.deepEqual(await client.card(), { connected: false })
  assert.equal(state.refreshToken, '')
})

test('Star Fleet · une réponse arrivée après la déconnexion est ignorée', async (t) => {
  let release
  const wait = new Promise((ok) => (release = ok))
  const { state, client } = setup(t, {}, async (url, request) => {
    if (request.method === 'POST') return [500, {}]
    await wait
    return data(url)
  })
  const reading = client.card()
  assert.deepEqual(await client.logout(), { revoked: false })
  release()
  assert.deepEqual(await reading, { connected: false })
  assert.equal(state.accessToken + state.refreshToken, '')
  assert.deepEqual(await client.card(), { connected: false })
})
