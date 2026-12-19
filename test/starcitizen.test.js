import test from 'node:test'
import assert from 'node:assert/strict'
import { decode } from '../src/main/starcitizen/stream.js'
import { createSession } from '../src/main/starcitizen/session.js'
import { createTablet } from '../src/main/starcitizen/tablet.js'

test('projection protobuf indépendante, présence des champs et séquence 64 bits', () => {
  const absent = decode(Buffer.from('0a001a06120442021a00', 'hex')).vehicle.flight.instruments
  assert.equal(absent.hydrogen_fuel, 0)
  assert.equal(absent.quantum_fuel, null)
  assert.equal(absent.altitude, null)
  const frame = decode(Buffer.from('0a0a088180808080808080011a0b120942071a051d00000000', 'hex'))
  assert.equal(frame.header.sequence, '72057594037927937')
  assert.equal(frame.vehicle.flight.instruments.quantum_fuel, 0)
  assert.throws(() => decode(Buffer.from([0])))
})

test('mesures effacées en cas de gel, perte du véhicule et déconnexion', () => {
  let time = 0,
    push,
    close
  const session = createSession(
    (_, data, end) => {
      push = data
      close = end
      return () => {}
    },
    () => time
  )
  session.start()
  const frame = {
    header: { sequence: 1 },
    vehicle: {
      flight: {
        instruments: {
          hydrogen_fuel: 0.5,
          quantum_fuel: 0,
          speed: 500,
          heading: 120,
          altitude: -1,
          boost: { reserves: 0.2 }
        }
      }
    }
  }
  push(frame)
  assert.equal(session.snapshot().altitude, -1)
  assert.equal(session.snapshot().boost, 0.2)
  time += 2100
  push(frame)
  assert.equal(session.snapshot().speed, null)
  assert.equal(session.snapshot().status, 'Données périmées')
  push({ header: { sequence: 2 } })
  assert.equal(session.snapshot().status, 'Sans données')
  close('Déconnecté')
  assert.equal(session.snapshot().active, false)
  assert.equal(session.snapshot().heading, null)
})

test('USB local, code obligatoire, aucune commande ni accès aux autres fichiers', async (t) => {
  const tablet = createTablet('src/renderer/public/cockpit', () => ({ speed: 10 }))
  t.after(tablet.close)
  const code = await tablet.open()
  assert.ok(code)
  const local = 'http://127.0.0.1:2943'
  assert.equal((await fetch(local + '/display')).status, 401)
  const headers = { 'X-Lira-Code': code }
  assert.deepEqual(await (await fetch(local + '/display', { headers })).json(), { speed: 10 })
  assert.equal((await fetch(local + '/readPanel.cjs', { headers })).status, 404)
  assert.equal((await fetch(local + '/display', { method: 'POST', headers })).status, 403)
  assert.equal(
    (await fetch(local + '/display', { headers: { ...headers, Origin: 'https://example.org' } })).status,
    403
  )
})

test('lecture gRPC sur boucle locale avec phrase éphémère, sans jeu', { timeout: 5000 }, async (t) => {
  const { default: grpc } = await import('@grpc/grpc-js')
  const { randomUUID } = await import('node:crypto')
  const { subscribe } = await import('../src/main/starcitizen/stream.js')
  const phrase = randomUUID()
  const server = new grpc.Server()
  t.after(() => server.forceShutdown())
  server.addService(
    {
      read: {
        path: '/sc.game.telemetry.v1.GameTelemetryService/TelemetryStream',
        requestStream: false,
        responseStream: true,
        requestDeserialize: (bytes) => bytes,
        responseSerialize: (bytes) => bytes
      }
    },
    {
      read(call) {
        if (call.metadata.get('authorization')[0] !== 'Bearer ' + phrase || call.request.length) {
          call.emit('error', { code: grpc.status.UNAUTHENTICATED, details: 'refused' })
          return
        }
        call.write(Buffer.from('0a0208011a10120e420c1a0a150000003f1d00000000', 'hex'))
        call.end()
      }
    }
  )
  // Si le port est occupé, ne jamais envoyer la requête à un autre processus.
  await new Promise((ok, fail) =>
    server.bindAsync('127.0.0.1:2942', grpc.ServerCredentials.createInsecure(), (err) =>
      err ? fail(err) : ok()
    )
  )
  const frames = []
  const result = await new Promise((resolve) => {
    const stop = subscribe(phrase, (frame) => frames.push(frame), resolve)
    t.after(stop)
  })
  assert.equal(result, 'Déconnecté')
  assert.equal(frames.length, 1)
  assert.equal(frames[0].vehicle.flight.instruments.hydrogen_fuel, 0.5)
  assert.equal(frames[0].vehicle.flight.instruments.quantum_fuel, 0)
})

test('maquette tactile accessible sans exposer de télémétrie ni de commandes', async (t) => {
  const tablet = createTablet('src/renderer/public/cockpit', () => {
    throw Error('Aucun accès au flux')
  })
  t.after(tablet.close)
  assert.ok(await tablet.open())
  const url = 'http://127.0.0.1:2943/deck/'
  for (const asset of [
    '',
    'deck.js',
    'deck.css',
    'layout.js',
    'shields.js',
    'systems.js',
    'flight.js',
    'themes.js'
  ]) {
    assert.equal((await fetch(url + asset)).status, 200)
  }
  assert.equal((await fetch(url, { method: 'POST' })).status, 403)
  assert.equal((await fetch(url + '../display')).status, 401)
})

test('Un appui USB autorisé produit un seul appel gRPC authentifié', { timeout: 5000 }, async (t) => {
  const { default: grpc } = await import('@grpc/grpc-js')
  const { randomUUID } = await import('node:crypto')
  const phrase = randomUUID()
  const server = new grpc.Server()
  const rpc = (name) => ({
    path: '/sc.game.telemetry.v1.GameTelemetryService/' + name,
    requestStream: false,
    responseStream: name === 'TelemetryStream',
    requestDeserialize: (b) => b,
    responseSerialize: (b) => b
  })
  let count = 0
  server.addService(
    { stream: rpc('TelemetryStream'), list: rpc('ListTriggerableActions'), tap: rpc('TriggerGameAction') },
    {
      stream(call) {
        call.write(Buffer.from('0a0208011a10120e420c1a0a150000003f1d00000000', 'hex'))
      },
      list(call, cb) {
        assert.ok(call.metadata.get('authorization')[0] === 'Bearer ' + phrase)
        cb(null, Buffer.from('0a060a0467656172', 'hex'))
      },
      tap(call, cb) {
        assert.ok(call.metadata.get('authorization')[0] === 'Bearer ' + phrase)
        assert.equal(call.request.toString('hex'), '0a0467656172')
        count++
        cb(null, Buffer.from([8, 1]))
      }
    }
  )
  const session = createSession()
  const tablet = createTablet('src/renderer/public/cockpit', session.snapshot, {
    read: () => session.deck('usb'),
    tap: (cmd) => session.trigger('usb', cmd)
  })
  t.after(() => {
    tablet.close()
    session.disconnect()
    server.forceShutdown()
  })
  await new Promise((ok, fail) =>
    server.bindAsync('127.0.0.1:2942', grpc.ServerCredentials.createInsecure(), (err) =>
      err ? fail(err) : ok()
    )
  )
  const code = await tablet.open()
  assert.ok(code)
  session.start(phrase)
  for (let i = 0; i < 100 && session.snapshot().status !== 'Flux actif'; i++)
    await new Promise((r) => setTimeout(r, 10))
  assert.equal(await session.enable({ keys: '', api: true, usb: true }), '')
  const local = 'http://127.0.0.1:2943'
  const headers = { 'X-Lira-Code': code, Origin: local, 'Content-Type': 'application/json' }
  const state = await (await fetch(local + '/deck-state', { headers })).json()
  assert.ok(!JSON.stringify(state).includes(phrase))
  const body = JSON.stringify({ ticket: state.controls.ticket, kind: 'api', value: 'gear' })
  const send = (extra) => fetch(local + '/tap', { method: 'POST', headers: { ...headers, ...extra }, body })
  assert.equal((await send({ Origin: 'https://example.org' })).status, 403)
  assert.equal((await send({ 'X-Lira-Code': 'wrong' })).status, 401)
  assert.equal(count, 0)
  assert.equal(await (await send()).json(), 'Action acceptée')
  assert.match(await (await send()).json(), /expirée/)
  assert.equal(count, 1)
})

test('Boucliers par face, niveau nul, absence et perte du flux', async () => {
  const { Writer } = (await import('protobufjs')).default
  let time = 0,
    push
  const session = createSession(
    (_, cb) => {
      push = cb
      return () => {}
    },
    () => time
  )
  session.start()
  const bytes = Writer.create()
    .uint32(10)
    .fork()
    .uint32(8)
    .uint64(1)
    .ldelim()
    .uint32(26)
    .fork()
    .uint32(18)
    .fork()
    .uint32(82)
    .fork()
    .uint32(13)
    .float(0.5)
    .uint32(18)
    .fork()
    .float(0)
    .float(1)
    .float(0.25)
    .float(0.75)
    .ldelim()
    .ldelim()
    .uint32(93)
    .float(0.125)
    .ldelim()
    .ldelim()
    .finish()
  push(decode(bytes))
  assert.equal(session.snapshot().shield, 0.5)
  assert.equal(session.snapshot().health, 0.125)
  assert.deepEqual(session.snapshot().faces, [0, 1, 0.25, 0.75])
  time = 2000
  assert.deepEqual(session.snapshot().faces, [])
  assert.equal(session.snapshot().shield, null)
  push({ header: { sequence: 2 }, vehicle: { shields: { level: 0, faces: [0, 1, 1.5] } } })
  assert.equal(session.snapshot().shield, 0)
  assert.deepEqual(session.snapshot().faces, [0, 1, null, null])
  push({ header: { sequence: 3 }, vehicle: { flight: { instruments: {} } } })
  assert.equal(session.snapshot().shield, null)
  assert.deepEqual(session.snapshot().faces, [null, null, null, null])
  session.disconnect()
  assert.deepEqual(session.snapshot().faces, [])
})
