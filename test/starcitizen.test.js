import test from 'node:test'
import assert from 'node:assert/strict'
import { decode } from '../src/main/starcitizen/stream.js'
import { systemsView } from '../src/main/starcitizen/systems.js'
import { flightCurve } from '../src/shared/debrief.js'
import { createSession } from '../src/main/starcitizen/session.js'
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

test('Espace · un nombre démesuré du jeu devient une donnée absente', () => {
  let push
  const session = createSession(
    (_, data) => {
      push = data
      return () => {}
    },
    () => 0
  )
  session.start()
  const read = (sequence, altitude, radarAltitude) => {
    push({
      header: { sequence },
      vehicle: { flight: { instruments: { hydrogen_fuel: 0.5, speed: 500, verticalSpeed: -8, altitude, radarAltitude } } }
    })
    const { approach, ...data } = session.snapshot()
    return [data.altitude, approach.radar, approach.near]
  }
  assert.deepEqual(read(1, 1840, 312), [1840, 312, false])
  for (const [i, huge] of [3.4028234663852886e38, 3.123e23, 1e6, Infinity].entries())
    assert.deepEqual(read(i + 2, huge, huge), [null, null, false])
  assert.deepEqual(read(9, 999999, 12), [999999, 12, true])
  const view = systemsView({
    drive: { state: 4, eta: 3.4e38, distance: 1e308 },
    flight: { panel: { force: { value: 3.4e38, limit: 5 } } }
  })
  assert.deepEqual([view.quantum.eta, view.quantum.distance], [null, null])
  assert.deepEqual(view.gforce, { value: null, peak: 5 })
  const flight = { duration: 2, samples: [{ at: 0, altitude: 900 }, { at: 1, altitude: 3.4e38 }, { at: 2, altitude: 950 }] }
  assert.equal(flightCurve(flight, 'altitude').high, 950)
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

test('Un appui local autorisé produit un seul appel gRPC authentifié', { timeout: 5000 }, async (t) => {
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
  const name = 'v_deploy_landing_system'
  const encoded = Buffer.from([10, name.length, ...Buffer.from(name)])
  let count = 0
  server.addService(
    { stream: rpc('TelemetryStream'), list: rpc('ListTriggerableActions'), tap: rpc('TriggerGameAction') },
    {
      stream(call) {
        call.write(Buffer.from('0a0208011a10120e420c1a0a150000003f1d00000000', 'hex'))
      },
      list(call, cb) {
        assert.ok(call.metadata.get('authorization')[0] === 'Bearer ' + phrase)
        cb(null, Buffer.from([10, encoded.length, ...encoded]))
      },
      tap(call, cb) {
        assert.ok(call.metadata.get('authorization')[0] === 'Bearer ' + phrase)
        assert.deepEqual(call.request, encoded)
        count++
        cb(null, Buffer.from([8, 1]))
      }
    }
  )
  const session = createSession()
  t.after(() => {
    session.disconnect()
    server.forceShutdown()
  })
  await new Promise((ok, fail) =>
    server.bindAsync('127.0.0.1:2942', grpc.ServerCredentials.createInsecure(), (err) =>
      err ? fail(err) : ok()
    )
  )
  session.start(phrase)
  for (let i = 0; i < 100 && session.snapshot().status !== 'Flux actif'; i++)
    await new Promise((r) => setTimeout(r, 10))
  assert.equal(await session.enable({ api: true }), '')
  const state = session.deck('desktop')
  assert.ok(!JSON.stringify(state).includes(phrase))
  const cmd = { ticket: state.controls.ticket, kind: 'api', value: name }
  assert.match(await session.trigger('usb', cmd), /verrouillée/)
  assert.equal(count, 0)
  assert.equal(await session.trigger('desktop', cmd), 'Action acceptée')
  assert.match(await session.trigger('desktop', cmd), /expirée/)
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

test('Boucliers · le nombre de mesures suit la trame du jeu, même sans changement de modèle', async () => {
  const { Writer } = (await import('protobufjs')).default
  let push,
    sequence = 0,
    time = 0
  const session = createSession(
    (_, cb) => {
      push = cb
      return () => {}
    },
    () => time
  )
  session.start()
  try {
    for (const values of [[0], [1, 1], [1, 0, 0.25, 0.75], [0, 1, 0.75, 0.25], [0.5], [], [0, 0, 0], null]) {
      const w = Writer.create()
        .uint32(10)
        .fork()
        .uint32(8)
        .uint64(++sequence)
        .ldelim()
        .uint32(26)
        .fork()
        .uint32(18)
        .fork()
        .uint32(18)
        .string('TEST')
      if (values) {
        w.uint32(82).fork().uint32(13).float(0.5)
        // Le même champ répété peut être transmis valeur par valeur.
        for (const value of values) w.uint32(21).float(value)
        w.ldelim()
      }
      push(decode(w.ldelim().ldelim().finish()))
      const view = session.snapshot()
      const count = values?.length ?? null
      assert.equal(view.reportedFaces, count)
      assert.equal(view.faceCount, [1, 2, 4].includes(count) ? count : 0)
      assert.equal(view.shield, values ? 0.5 : null)
      if (values) assert.deepEqual(view.faces.slice(0, values.length), values)
    }
    push({ header: { sequence: ++sequence }, vehicle: { model: 'TEST', shields: { faces: [1], level: 1 } } })
    time += 2001
    assert.equal(session.snapshot().reportedFaces, null)
    assert.equal(session.snapshot().faceCount, 0)
    assert.deepEqual(session.snapshot().faces, [])
  } finally {
    session.disconnect()
  }
})
