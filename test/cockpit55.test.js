import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { alertSettings, flightAlerts, contextAlerts } from '../src/shared/flightAlerts.js'
import { fleetStats, flightCurve } from '../src/shared/debrief.js'
import { flightLog } from '../src/main/starcitizen/flightLog.js'
import { scenes } from '../src/main/starcitizen/scenes.js'
import { validBox } from '../src/renderer/public/deck/layout.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { fresh, upgrade, colors, symbols, identifyControls } from '../src/renderer/public/deck/profiles.js'
import {
  uniqueName,
  allScreens,
  addScreen,
  removeScreen,
  gridLayout,
  restoreImages,
  archiveImages,
  stepState,
  procedures
} from '../src/renderer/public/deck/cockpit.js'
function storage(t) {
  const dir = mkdtempSync(join(tmpdir(), 'lira-test55-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return join(dir, 'local.json')
}
test('Mes profils · ancien profil et affectation intacts, modèle copié indépendant et non ambigu', () => {
  const original = upgrade(fresh())
  original.pages[0][0].gameAction = 'v_lights'
  const { entries } = identifyControls({
    entries: [{ layout: original, name: 'Minage', model: 'MISC_Prospector' }]
  })
  assert.equal(uniqueName('  minage ', entries), 'minage (2)')
  const copy = portable(original, symbols, colors)
  assert.equal(copy.pages[0][0].gameAction, undefined)
  copy.pages[0][0].label = 'Autre'
  assert.equal(entries[0].layout.pages[0][0].gameAction, 'v_lights')
  assert.notEqual(entries[0].layout.pages[0][0].label, 'Autre')
  assert.equal(entries[0].model, 'MISC_Prospector')
})
test('MFD · ajouts, suppression, verrouillage, groupes et transfert sans accès ni actions', () => {
  const layout = upgrade(fresh()),
    d = layout.details[0]
  const initial = { ...d.boxes[8], locked: true }
  d.boxes[8].locked = true
  const h = {
    source: 18,
    caption: 'PROPULSION',
    cluster: 4,
    tint: '#0099ff',
    font: 'mono',
    night: true,
    color: 'blue',
    gameAction: 'v_lights'
  }
  d.bezel = 'physical'
  for (let i = 0; i < 5; i++) assert(addScreen(d, h))
  assert.deepEqual(initial, d.boxes[8])
  assert(d.boxes.every(validBox))
  d.hidden = [0, 10, 12]
  assert(!removeScreen(d, 8))
  assert(removeScreen(d, 10))
  assert.deepEqual(d.hidden, [0, 11])
  const data = portable(layout, symbols, colors)
  const copy = data.details[0]
  assert.equal(allScreens(copy).length, 7)
  assert.deepEqual(copy.extra[0], {
    ...Object.fromEntries(Object.entries(h).filter(([k]) => k !== 'gameAction')),
    style: 'Arc'
  })
  assert.equal(copy.bezel, 'physical')
  const img = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
  layout.wallpaper = layout.pages[0][0].picture = img
  restoreImages(data, archiveImages(layout))
  assert.equal(data.pages[0][0].picture, img)
  assert.equal(data.wallpaper, img)
  assert.throws(() => restoreImages(data, { wallpaper: 'https://example.com/image' }))
  assert.throws(() => restoreImages(data, { icons: [['data:text/html;base64,QQ==']] }))
  d.extra[0].source = 99
  assert.throws(() => portable(layout, symbols, colors))
})
test('Grille de 0 à 48 boutons et de 4 à 48 instruments sans débordement', () => {
  for (const format of ['portrait', 'wide', 'normal']) {
    for (let n = 0; n <= 48; n++)
      for (let m = 4; m <= 48; m++) {
        const boxes = gridLayout(n, n + m, format)
        assert.equal(boxes.length, n + m)
        assert(boxes.every(validBox), format + ' ' + n + ' ' + m)
      }
  }
})
test('Checklist · les cases manuelles restent indépendantes du jeu, le train ne prouve pas le contact', () => {
  const [, , landing] = procedures
  assert.equal(stepState(landing[1], {}), 'manual')
  assert.equal(stepState(landing[3], { approach: { gear: 'en sortie' } }), 'waiting')
  assert.equal(stepState(landing[3], { approach: { gear: 'sorti' } }), 'ok')
  assert.equal(stepState(landing[4], { approach: { gear: 'sorti' } }), 'unknown')
  assert.equal(stepState(landing[4], { approach: { landed: true } }), 'ok')
  assert.equal(stepState(landing[5], { indicators: { engines: false } }), 'ok')
  assert.equal(stepState(landing[5], null), 'unknown')
})
test('Annonces à bord · transitions confirmées seulement, seuil personnalisé, aucune reprise après coupure', () => {
  const say = flightAlerts()
  const options = alertSettings({
    enabled: true,
    ...Object.fromEntries(Object.keys(contextAlerts).map((k) => [k, { on: true }]))
  })
  options.welcome.text = 'Bienvenue à bord, Antha.'
  options.hull.limit = 42
  const initial = {
    model: 'Mustang',
    status: 'Flux actif',
    health: 0.8,
    indicators: { gear: true, reactors: false },
    approach: { landed: false }
  }
  assert.deepEqual(say({ ...initial, simulation: true }, options, 0), [])
  assert.equal(say(initial, options, 100)[0].text, 'Bienvenue à bord, Antha.')
  assert.deepEqual(say({ ...initial, indicators: { reactors: false, gear: null } }, options, 200), [])
  const next = { ...initial, indicators: { gear: false, reactors: true }, health: 0.42 }
  const alerts = say(next, options, 400)
  assert.deepEqual(alerts.map((a) => a.key).sort(), ['gearUp', 'hull', 'reactors'])
  assert.match(alerts.find((a) => a.key === 'hull').text, /42 %/)
  assert.deepEqual(say(next, options, 500), [])
  assert.deepEqual(
    say({ ...next, approach: { landed: true } }, options, 600).map((a) => a.key),
    ['touchdown']
  )
  say(initial, options, 800)
  say({ ...initial, status: 'Données périmées' }, options, 900)
  assert.deepEqual(
    say({ ...next, health: 0.9, approach: { landed: true } }, options, 40000).map((a) => a.key),
    ['link']
  )
  assert.deepEqual(
    say({ ...next, model: 'Drake', health: 0.9 }, options, 41000).map((a) => a.key),
    ['welcome']
  )
})
test('Rappel par modèle · consentement, flux réel, édition, changement et reconnexion sans réarmement', (t) => {
  const file = storage(t)
  const sent = [],
    monitor = { id: 1, workArea: { x: 0, y: 0, width: 900, height: 500 } }
  const panel = {
    isDestroyed: () => false,
    getBounds: () => monitor.workArea,
    isFullScreen: () => false,
    isMaximized: () => false,
    setBounds: () => {},
    webContents: { isLoadingMainFrame: () => false, send: (_, v) => sent.push(v) }
  }
  const view = {
    profile: 3,
    page: 8,
    role: 'Pilote',
    live: true,
    brightness: 45,
    accent: '#aabbcc',
    secret: 'exclure'
  }
  const data = { status: 'Flux actif', active: true, model: 'Mustang' }
  const deps = {
    lan: { current: () => null },
    screen: { getDisplayMatching: () => monitor, getAllDisplays: () => [monitor] },
    open: (_slot, _id, auto) => {
      assert(auto)
      return panel
    },
    overlay: () => {},
    decks: new Map([[1, { view, panel }]]),
    gauges: () => null,
    snapshot: () => data
  }
  let manage = scenes(file, deps)
  const change = (op, model = 'Mustang') => manage({ op, model, name: 'Simu' }).items[0]?.model
  change('save')
  assert.equal(change('link', 'autre'), null)
  data.simulation = true
  assert.equal(change('link'), null)
  data.simulation = false
  assert.equal(change('link'), 'Mustang')
  assert.doesNotMatch(readFileSync(file, 'utf8'), /exclure/)
  manage = scenes(file, deps)
  const observe = () => {
    manage.observe()
    manage.observe()
    manage.observe()
  }
  view.editing = true
  observe()
  assert.equal(sent.length, 0)
  view.editing = false
  observe()
  assert.equal(sent[0].brightness, 45)
  assert.equal(sent[0].accent, '#aabbcc')
  observe()
  data.status = 'Données périmées'
  observe()
  data.status = 'Flux actif'
  observe()
  assert.equal(sent.length, 1)
  data.model = 'Autre'
  observe()
  data.model = 'Mustang'
  observe()
  assert.equal(sent.length, 2)
  change('unlink')
  data.model = 'Autre'
  observe()
  data.model = 'Mustang'
  observe()
  assert.equal(sent.length, 2)
})
test('Bilan · zéro, altitude négative, consommation hors pleins, trou de mesure, ancien format et cumuls', (t) => {
  const file = storage(t)
  let time = 10
  const log = flightLog(file, () => time)
  log.manage({ enabled: true })
  function sample(hydrogen, speed, altitude) {
    time += 1000
    log.sample({ model: 'Vulture', received: time, hydrogen, speed, altitude, shield: 1, health: 0.8 })
  }
  sample(1, 0, -12)
  sample(0.75, 60, null)
  sample(1, 30, 1250)
  log.gap()
  sample(0.1, 90, 1200)
  log.end()
  sample(0.3, 8, 2)
  sample(0.25, 0, 1)
  log.end()
  const flights = flightLog(file).manage().flights
  const first = flights[1]
  assert.equal(first.samples[0].speed, 0)
  assert.equal(first.samples[2].hydrogen, 25)
  assert.equal(first.hydrogen, 0.25)
  assert.equal(flightCurve(first, 'altitude').low, -12)
  assert.equal(flightCurve(first, 'speed').path.split('M').length, 3)
  assert.equal(flightCurve({ samples: [{ at: 0, shield: 0 }], duration: 0 }, 'speed'), null)
  const [stat] = fleetStats(flights)
  assert.equal(stat.count, 2)
  assert.equal(stat.maxSpeed, 90)
  assert.equal(stat.quantum, null)
  assert.equal(stat.hydrogen, 0.3)
})
