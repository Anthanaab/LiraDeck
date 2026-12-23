import test from 'node:test'
import assert from 'node:assert/strict'
import { createControls } from '../src/main/starcitizen/actions.js'
import { createSession } from '../src/main/starcitizen/session.js'

const gear = 'v_deploy_landing_system'
const ping = 'v_invoke_ping'
test('Catalogue de session élargi, anciennes méthodes et actions de combat refusées', async () => {
  const c = createControls({ now: () => 0, ready: () => true })
  const rpc = {
    list: async () => [
      { name: gear },
      { name: 'fire' },
      { name: 'v_lights', group: 'Flight' },
      { name: gear },
      { name: 'v_fireMissile' },
      { name: 'v_lock', group: 'Combat' },
      null
    ]
  }
  for (const options of [{ api: false }, { api: true, manualKeys: 'N' }])
    assert.ok(await c.enable(options, rpc))
  for (const options of [
    { keys: 'N' },
    { api: true, usb: true },
    { api: true, keys: 'N' },
    { api: true, lan: true },
    {}
  ]) {
    assert.ok(await c.enable(options, rpc))
    assert.equal(c.info('desktop'), null)
  }
  assert.ok(await c.enable({ api: true }, { list: async () => [{ name: 'fire' }] }))
  assert.equal(await c.enable({ api: true }, rpc), '')
  assert.deepEqual(
    c.info('desktop').actions.map((a) => a.name),
    [gear, 'v_lights']
  )
  assert.equal(c.info('owner').ticket, undefined)
  assert.equal(c.info('lan:a'), null)
  assert.equal(c.info('usb'), null)
  for (const extra of [
    { value: ping },
    { kind: 'key' },
    { value: 'fire' },
    { hold_ms: 1 },
    { shieldZone: 4 },
    { circuit: 'weapons' }
  ]) {
    assert.match(
      await c.trigger('desktop', { ticket: c.info('desktop').ticket, kind: 'api', value: gear, ...extra }),
      /non autorisée/
    )
  }
})
test('Commandes explicites, isolées, éphémères et sans repli clavier', async () => {
  let time = 0
  const calls = []
  const c = createControls({ ready: () => true, now: () => time })
  const rpc = {
    list: async () => [{ name: gear }],
    trigger: async (name) => {
      calls.push(name)
      return 7
    }
  }
  assert.equal(c.info('desktop'), null)
  assert.equal(await c.enable({ api: true }, rpc), '')
  assert.equal(c.info('usb'), null)
  const cmd = (kind = 'api', value = gear) => ({ kind, value, ticket: c.info('desktop').ticket })
  const a = cmd()
  assert.match(await c.trigger('usb', a), /verrouillée/)
  assert.match(await c.trigger('desktop', a), /bloquée/)
  assert.match(await c.trigger('desktop', a), /expirée/)
  assert.match(await c.trigger('desktop', cmd('key', 'N')), /rapide/)
  time += 300
  assert.match(await c.trigger('desktop', cmd('key', 'L')), /non autorisée/)
  assert.match(await c.trigger('desktop', cmd('api', 'other')), /non autorisée/)
  const old = cmd()
  time += 1600
  assert.match(await c.trigger('desktop', old), /expirée/)
  await c.trigger('desktop', cmd('key', 'N'))
  assert.deepEqual(calls, [gear])
  const pending = c.enable({ api: true }, rpc)
  c.lock()
  await pending
  assert.equal(c.info('desktop'), null)
})
test('Flux périmé, sortie du véhicule, déconnexion et simulation verrouillent le Deck', async (t) => {
  let time = 0,
    push,
    seq = 0
  const session = createSession(
    (_, cb) => {
      push = cb
      return Object.assign(() => {}, { list: async () => [{ name: gear }] })
    },
    () => time
  )
  t.after(session.disconnect)
  session.start()
  const frame = () =>
    push({ header: { sequence: ++seq }, vehicle: { flight: { instruments: { hydrogen_fuel: 0 } } } })
  const enable = async () => {
    frame()
    assert.equal(await session.enable({ api: true }), '')
    assert.ok(session.deck('desktop').controls)
  }
  await enable()
  time = 2000
  assert.equal(session.deck('desktop').controls, null)
  frame()
  assert.equal(session.deck('desktop').controls, null)
  await enable()
  push({ header: { sequence: ++seq } })
  assert.equal(session.deck('desktop').controls, null)
  await enable()
  session.disconnect()
  assert.equal(session.deck('desktop').controls, null)
  session.simulate('En vol')
  assert.ok(await session.enable({ api: true }))
  assert.equal(session.deck('desktop').controls, null)
})

test('API par défaut · une liste par véhicule, zéro action et priorité au verrouillage manuel', async (t) => {
  let seq = 0,
    calls = 0,
    sent = 0,
    now = 0,
    push
  const session = createSession(
    (_, frame) => {
      push = frame
      return Object.assign(() => {}, {
        list: async () => {
          calls++
          return [{ name: calls === 1 ? gear : ping }, { name: 'v_fire' }]
        },
        trigger: async () => {
          sent++
          return 1
        }
      })
    },
    () => now
  )
  t.after(session.disconnect)
  const frame = async (model) => {
    push({ header: { sequence: ++seq }, vehicle: model ? { model, flight: { instruments: {} } } : null })
    await new Promise((resolve) => setImmediate(resolve))
  }
  session.start('synthetic')
  await frame(null)
  assert.equal(calls, 0)
  await frame('A')
  await frame('A')
  const original = session.remote()
  assert.equal(calls, 1)
  assert(original.allows(gear))
  assert(!original.allows('v_fire'))
  now = 2001
  assert.equal(session.remote(), null)
  await frame('A')
  assert.equal(calls, 2)
  assert.equal(await original.send(gear), 'Commande verrouillée')
  assert(session.remote().allows(ping))
  await frame('B')
  assert.equal(calls, 3)
  session.lock()
  await frame(null)
  await frame('A')
  assert.equal(session.remote(), null)
  assert.equal(calls, 3)
  session.start('synthetic', undefined, false)
  await frame('B')
  assert.equal(calls, 3)
  assert.equal(session.remote(), null)
  assert.equal(await session.enable({ api: true }), '')
  assert.ok(session.remote())
  session.simulate('En vol')
  assert.equal(session.remote(), null)
  assert.equal(calls, 4)
  assert.equal(sent, 0)
})

test('API par défaut · liste refusée ou tardive, aucun déverrouillage ni boucle de requêtes', async (t) => {
  let push,
    resolve,
    attempts = 0
  const session = createSession((_, frame) => {
    push = frame
    return Object.assign(() => {}, {
      list: () => {
        attempts++
        if (attempts === 1) throw Error()
        return new Promise((done) => {
          resolve = done
        })
      }
    })
  })
  t.after(session.disconnect)
  const frame = (sequence) => push({ header: { sequence }, vehicle: { flight: { instruments: {} } } })
  session.start('synthetic')
  frame(1)
  await new Promise((done) => setImmediate(done))
  frame(2)
  assert.equal(attempts, 1)
  assert.match(session.snapshot().actionsError, /Game Telemetry Actions/)
  assert.equal(session.remote(), null)
  session.start('synthetic')
  frame(1)
  frame(2)
  assert.equal(attempts, 2)
  assert(session.snapshot().actionsPending)
  session.lock()
  resolve([{ name: gear }])
  await new Promise((done) => setImmediate(done))
  frame(3)
  assert.equal(attempts, 2)
  assert.equal(session.remote(), null)
  assert(!session.snapshot().actionsPending)
})

test('Appui maintenu · durées proposées seulement, pour les actions que le jeu laisse maintenir', async () => {
  let time = 0
  const calls = []
  const c = createControls({ now: () => (time += 300), ready: () => true })
  await c.enable(
    { api: true },
    {
      list: async () => [{ name: ping, holdable: true }, { name: gear }],
      trigger: async (...args) => (calls.push(args), 1)
    }
  )
  const tap = (value, hold) =>
    c.trigger('desktop', { ticket: c.info('desktop').ticket, kind: 'api', value, ...(hold ? { hold } : {}) })
  assert.equal(await tap(ping, 1000), 'Action acceptée')
  assert.equal(await tap(ping), 'Action acceptée')
  assert.match(await tap(ping, 9000), /Maintien non autorisé/)
  assert.match(await tap(gear, 1000), /Maintien non autorisé/)
  assert.deepEqual(calls, [
    [ping, 1000],
    [ping, undefined]
  ])
})
