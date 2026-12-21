import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { approach, landingDemo } from '../src/renderer/public/deck/approach.js'
import { flightReport, reportIntent, questions } from '../src/shared/flightReports.js'
import { alertSettings, flightAlerts } from '../src/shared/flightAlerts.js'
import { createSession } from '../src/main/starcitizen/session.js'
import { flightLog } from '../src/main/starcitizen/flightLog.js'
import { scenes } from '../src/main/starcitizen/scenes.js'
import { decode } from '../src/main/starcitizen/stream.js'
import { guides } from '../src/renderer/public/deck/workbench.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { fresh, upgrade, symbols, colors } from '../src/renderer/public/deck/profiles.js'

function storage(t) {
  const dir = mkdtempSync(join(tmpdir(), 'cockpit-54-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return join(dir, 'local.json')
}
function feed(t, log) {
  let push,
    now = 0,
    index = 0
  const session = createSession(
    (_, cb) => {
      push = cb
      return () => {}
    },
    () => now,
    globalThis,
    log
  )
  t.after(() => session.disconnect())
  session.start(undefined, undefined, false)
  return {
    session,
    read: (ms, panel) => {
      now = ms
      if (panel)
        push({
          header: { sequence: ++index },
          vehicle: { flight: { instruments: { hydrogen_fuel: 0.6, ...panel } } }
        })
      return session.deck('desktop')
    }
  }
}
test('Approche · mer 1250 m, radar 12 m, sortie, perte radar, posé indépendant, péremption', (t) => {
  const { read } = feed(t)
  const alert = flightAlerts()
  const cfg = alertSettings({ enabled: true, terrain: { on: true }, sink: { on: true } })
  for (const stage of [0, 1, 2, 3]) {
    const data = read(stage * 250, landingDemo(stage * 3000))
    assert.equal(data.altitude, 1250)
    const a = data.approach
    assert.equal(a.radar, stage < 2 ? 12 : null)
    assert.equal(a.gear, stage ? 'sorti' : 'en sortie')
    assert.equal(a.near, stage < 2)
    assert.equal(a.landed, stage === 3)
    assert.equal(a.label, stage === 3 ? 'Posé' : 'Descente rapide')
    assert.deepEqual(
      alert(data, cfg, stage * 250).map((n) => n.key),
      [['terrain'], ['sink'], [], []][stage]
    )
    assert.ok(!data.controls)
  }
  assert.equal(read(900, { ...landingDemo(0), radarAltitude: 0 }).approach.radar, 0)
  const stale = read(2900)
  assert.equal(stale.approach, null)
  assert.equal(stale.altitude, null)
  assert.deepEqual(alert(stale, cfg, 55000), [])
  const noRadar = read(2950, { verticalSpeed: -4, altitude: 12, gearState: 3 })
  assert.equal(noRadar.approach.landed, null)
  assert.equal(noRadar.approach.near, false)
  assert.deepEqual(
    alert(noRadar, cfg, 60000).map((n) => n.key),
    ['link']
  )
  assert.equal(approach({ landed: false, verticalSpeed: -0.2 }).stable, true)
  assert.equal(approach(landingDemo(0), 7).rapid, false)
  assert.equal(approach({ ...landingDemo(0), radarAltitude: -1 }).near, false)
})
test('Décodage des champs de vol sur le fil · hauteur absente et zéro restent distincts', () => {
  function message(tag, bytes) {
    return [tag, bytes.length, ...bytes]
  }
  const value = (tag, n) => {
    const a = Buffer.alloc(5)
    a[0] = tag
    a.writeFloatLE(n, 1)
    return [...a]
  }
  for (const radar of [null, 0, 12]) {
    const panel = [...value(53, 1250), ...(radar === null ? [] : value(61, radar)), ...value(69, -6)]
    const flight = [...message(10, [8, 0, 16, 2]), ...message(26, panel)]
    const frame = decode(Buffer.from([10, 0, ...message(26, message(18, message(66, flight)))]))
    const d = frame.vehicle.flight.instruments
    assert.equal(d.radarAltitude, radar)
    assert.equal(d.altitude, 1250)
    assert.equal(d.verticalSpeed, -6)
    assert.equal(d.gearState, 2)
    assert.equal(d.landed, false)
    assert.equal(frame.vehicle.indicators.gear, null)
  }
})
test('Copilote · questions exactes avec mot en tête ou en fin, aucune déduction ni donnée ancienne', () => {
  for (const [key, lines] of Object.entries(questions))
    for (const phrase of lines) {
      assert.equal(reportIntent('Lira', 'Lira, ' + phrase + ' ?'), key, phrase)
      assert.equal(reportIntent('Nova', phrase + ', Nova.'), key)
      assert.equal(reportIntent('Lira', phrase), null)
      assert.equal(reportIntent('Lira', 'Lira ' + phrase + ' et sors le train'), null)
    }
  const d = { status: 'Flux actif', hydrogen: 0, quantum: null, faceCount: 2, faces: [0, 0.8] }
  assert.match(flightReport('fuel', d), /0 %.*indisponible/)
  assert.match(flightReport('shields', d), /0 %.*80 %/)
  assert.match(flightReport('fuel', { ...d, status: 'Données périmées' }), /^Télémétrie indisponible/)
  assert.match(flightReport('range', d), /vide/)
  assert.match(flightReport('status', { ...d, simulation: true }), /^Simulation/)
})
test('Autonomie après 30 s, invalidée lors du plein et de la perte de signal', (t) => {
  const { read } = feed(t)
  for (let i = 0; i < 30; i++)
    assert.equal(read(1000 * i, { hydrogen_fuel: 0.9 - i * 0.01 }).rangeMinutes, null)
  assert.equal(read(30000, { hydrogen_fuel: 0.6 }).rangeMinutes, 1)
  assert.equal(read(31000, { hydrogen_fuel: 1 }).rangeMinutes, null)
  assert.equal(read(33000).rangeMinutes, null)
})
test('Boîte noire locale · opt-in, pas de simulation, utilisation hors coupure, rétention, effacement', (t) => {
  let time = 0
  const path = storage(t)
  const log = flightLog(path, () => time)
  const sample = (hydrogen, shield, health) => {
    time += 500
    log.sample({
      model: 'Gamma',
      received: time,
      hydrogen,
      shield,
      health,
      speed: time / 100,
      passphrase: 'exclure',
      actions: ['exclure']
    })
  }
  sample(1, 1, 1)
  assert.equal(existsSync(path), false)
  log.manage({ enabled: true })
  const { session } = feed(t, log)
  session.simulate('Approche')
  assert.equal(session.snapshot().approach.radar, 12)
  session.disconnect()
  assert.equal(log.manage().flights.length, 0)
  sample(1, 1, 1)
  sample(0.75, 0.2, 0.5)
  sample(1, 1, 1)
  log.gap()
  sample(0.05, 0, 0.2)
  log.end()
  const [rec] = flightLog(path).manage().flights
  assert.equal(rec.hydrogen, 0.25)
  assert.equal(rec.damage, 0.5)
  assert.equal(rec.maxSpeed, 25)
  assert.ok(rec.events.some((e) => e.label.includes('Boucliers') && e.at === 500))
  assert.equal(rec.samples.at(-1).gap, true)
  assert.doesNotMatch(readFileSync(path, 'utf8'), /exclure/)
  for (let i = 0; i < 25; i++) {
    sample(1, 1, 1)
    log.end()
  }
  assert.equal(log.manage().flights.length, 20)
  log.manage('clear')
  assert.equal(flightLog(path).manage().flights.length, 0)
})
test('Édition · guides alignés, positions verrouillées et MFD transférables sans action', () => {
  const b = { x: 2, y: 4, w: 10, h: 14 }
  assert.deepEqual(
    guides([b, { ...b, x: 35 }], [0], []).map((g) => g.pos),
    [4, 11, 18]
  )
  assert.deepEqual(guides([b, b], [0], [1]), [])
  const layout = upgrade(fresh())
  layout.details[0].boxes[6].locked = true
  layout.details[0].hud[0].source = 14
  const d = portable(layout, symbols, colors).details[0]
  assert.equal(d.hud[0].source, 14)
  assert.equal(d.boxes[6].locked, true)
})
test('Rappel des écrans · pas de partage activé ni de permission restaurée, absents et doublons ignorés', (t) => {
  const path = storage(t),
    events = []
  const client = {
    approved: true,
    id: 'exclure',
    peer: 'exclure',
    actions: true,
    name: 'Tablette',
    slot: 2,
    page: 1,
    pin: 3,
    format: 'wide',
    fps: 12,
    quality: 'eco'
  }
  let clients = [client]
  const panel = {
    isDestroyed: () => false,
    getBounds: () => ({ x: 10, y: 15, width: 800, height: 450 }),
    isFullScreen: () => false,
    isMaximized: () => false,
    setBounds: (b) => events.push(b),
    webContents: { isLoadingMainFrame: () => false, send: (_, value) => events.push(value) }
  }
  const monitor = { id: 1, workArea: { x: 0, y: 0, width: 900, height: 500 } }
  let displays = [monitor]
  const deps = {
    screen: { getDisplayMatching: () => monitor, getAllDisplays: () => displays },
    lan: {
      current: () => ({ clients, slot: 1 }),
      authorize: (v) => events.push(v),
      configure: (v) => events.push(v),
      assign: (v) => events.push(v)
    },
    decks: new Map([
      [2, { panel, view: { profile: 5, page: 3, role: 'Ingénieur', live: true, secret: 'exclure' } }]
    ]),
    gauges: () => null,
    open: () => panel,
    overlay: () => {}
  }
  scenes(path, deps)({ op: 'save', name: 'Simu' })
  assert.doesNotMatch(readFileSync(path, 'utf8'), /exclure|actions/)
  const restore = () => scenes(path, deps)({ op: 'restore', name: 'Simu' })
  assert.match(restore().message, /2 écran/)
  assert.equal(events[0].enable, false)
  assert.equal(events[2].role, 'Ingénieur')
  assert.equal(events.at(-1).page, 3)
  events.length = 0
  displays = []
  clients = [client, { ...client, id: 'doublon' }]
  assert.match(restore().message, /0 écran.*absent.*ambigu/)
  assert.ok(events.every((e) => e.enable === false))
  clients = [{ ...client, actions: false, approved: false }]
  assert.match(restore().message, /0 écran/)
})
