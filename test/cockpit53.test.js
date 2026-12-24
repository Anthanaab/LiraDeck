import { keepOwnLines } from '../src/shared/oldAlertLines.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { alertSettings, flightAlerts } from '../src/shared/flightAlerts.js'
import { arrange, validBox, moveCluster } from '../src/renderer/public/deck/layout.js'
import {
  fuelHistory,
  consumption,
  autonomy,
  clockText,
  portable
} from '../src/renderer/public/deck/systems.js'
import { fresh, upgrade, symbols, colors } from '../src/renderer/public/deck/profiles.js'
import { silhouette } from '../src/renderer/public/deck/ships.js'
import { createSession } from '../src/main/starcitizen/session.js'

test('Portrait et ultralarge restent dans le cadre, sans recouvrement, de 0 à 48 boutons', () => {
  for (const format of ['portrait', 'wide'])
    for (let n = 0; n <= 48; n++) {
      const boxes = arrange(n, format)
      assert.equal(boxes.length, n + 3)
      for (const [i, b] of boxes.entries()) {
        assert.ok(validBox(b), format + ' ' + n)
        for (const r of boxes.slice(0, i))
          assert.ok(b.x + b.w <= r.x || b.x >= r.x + r.w || b.y + b.h <= r.y || b.y >= r.y + r.h)
      }
    }
})
test('Le groupe se déplace ensemble, s’aligne et bute sur le bord sans se déformer', () => {
  const keys = [0, 24, 55].map((x) => ({ x, y: 12, w: 20, h: 30 }))
  const next = moveCluster(keys, [0, 1], [], 10.4, 8, false)
  assert.equal(next[0].x, 10.4)
  assert.equal(next[1].x, 34.4)
  assert.deepEqual(
    moveCluster(keys, [0, 1], [], 100, -100, true).map((k) => [k.x, k.y]),
    [
      [56, 0],
      [80, 0]
    ]
  )
  assert.equal(moveCluster(keys, [0], [], 54.4, 1, true)[0].x, 55)
  assert.equal(moveCluster(keys, [0], [2], 54.4, 1, true)[0].x, 54)
})
test('Le profil partagé garde la géométrie, les cadres et les instruments, sans clé, droit, image ni commande', () => {
  const layout = upgrade(fresh())
  Object.assign(layout, { secret: 'sensible', background: 'sensible', mic: 'sensible' })
  Object.assign(layout.pages[0][0], {
    cluster: 5,
    gameAction: 'sensible',
    image: 'sensible',
    authorization: 'sensible'
  })
  layout.details[0].bezel = 'corners'
  layout.details[0].hud[1].source = 13
  const safe = portable(layout, symbols, colors)
  assert.equal(safe.details[0].bezel, 'corners')
  assert.equal(safe.details[0].hud[1].source, 13)
  assert.equal(safe.pages[0][0].cluster, 5)
  assert.doesNotMatch(JSON.stringify(safe), /sensible/)
})
function spokenAlerts() {
  const alerts = flightAlerts()
  return (...args) =>
    alerts(...args)
      .map((event) => event.text)
      .join(' ')
}
test('Annonces · opt-in, zéro, seuils personnalisés, hystérésis, délai et changement de vaisseau', () => {
  const opts = alertSettings({ hydrogen: { limit: 12, text: 'H2 {niveau}' } })
  const run = spokenAlerts()
  const data = { status: 'Flux actif', model: 'A', hydrogen: 0 }
  assert.equal(run(data, opts, 0), '')
  opts.enabled = true
  assert.equal(run({ ...data, simulation: true }, opts, 0), '')
  assert.equal(run({ ...data, hydrogen: null }, opts, 0), '')
  assert.equal(run(data, opts, 0), 'H2 0')
  for (const [t, h] of [
    [5, 0.15],
    [30, 0.12],
    [100, 0.4],
    [1000, 0.1],
    [31000, 0.1],
    [32000, 0.17]
  ])
    assert.equal(run({ ...data, hydrogen: h }, opts, t), '')
  assert.equal(run({ ...data, hydrogen: 0.12 }, opts, 33000), 'H2 12')
  assert.equal(run({ ...data, model: 'B' }, opts, 33005), 'H2 0')
})
test('Annonces · face mesurée, bulle commune, train et liaison sans faux déploiement', () => {
  const opts = alertSettings({ enabled: true, shield: { text: '{face} {niveau}' }, quantum: { on: false } })
  const alerts = spokenAlerts()
  const frame = { status: 'Flux actif', faceCount: 4, shield: 0.2, faces: [1, null, 0.2, 1], quantum: 0 }
  const run = (extra, t = 0) => alerts({ ...frame, ...extra }, opts, t)
  assert.equal(run({ indicators: { gear: false } }), 'gauche 20')
  assert.equal(run({}), '')
  assert.match(run({ indicators: { gear: true } }), /déployé/)
  assert.equal(run({ status: 'Données périmées' }), '')
  assert.match(run({ indicators: { gear: true } }), /^Liaison[^.]+\.$/)
  assert.equal(run({ faceCount: 1, faces: [0] }), 'global 0')
  assert.equal(run({ status: 'Déconnecté' }), '')
  assert.equal(run({ faceCount: 0, faces: [], shield: null }), '')
})
test('Débit et autonomie · fenêtres distinctes, arrêt, plein, perte et changement de modèle', () => {
  const update = fuelHistory()
  let series = update({ hydrogen: 0.8, model: 'a' }, 0)
  assert.equal(consumption(series), null)
  for (let i = 1; i <= 30; i++) series = update({ hydrogen: 0.8 - i / 1000, model: 'a' }, 1000 * i)
  assert.ok(Math.abs(consumption(series) - 6) < 0.0001)
  assert.equal(autonomy(series), 13)
  for (let i = 31; i <= 36; i++) series = update({ hydrogen: 0.77, model: 'a' }, 1000 * i)
  assert.equal(consumption(series), 0)
  assert.equal(consumption(update({ hydrogen: 0.99, model: 'a' }, 37000)), null)
  assert.equal(consumption(update({ hydrogen: 0.5, model: 'b' }, 38000)), null)
  assert.equal(consumption(update(null, 39000)), null)
})
test('Temps en mouvement · deux mesures consécutives, pas de saut de temps en cas de perte', () => {
  let t = 0,
    next,
    i = 0
  const session = createSession(
    (_, cb) => {
      next = cb
      return () => {}
    },
    () => t
  )
  try {
    session.start('', undefined, false)
    const update = (time, speed, model = 'A') => {
      t = time
      next({
        header: { sequence: ++i },
        vehicle: { model, flight: { instruments: { hydrogen_fuel: 0.5, speed } } }
      })
    }
    update(0, 20)
    update(900, 20)
    update(1790, 0)
    update(1900, 10)
    update(4800, 10)
    update(5000, 10, 'B')
    update(5300, 10, 'B')
    assert.equal(session.snapshot().movingMs, 1200)
    assert.equal(session.snapshot().sessionMs, 5300)
    assert.equal(clockText(3661200), '01:01:01')
    assert.equal(clockText(null), '—')
  } finally {
    session.disconnect()
  }
  assert.equal(session.snapshot().movingMs, null)
})
test('Silhouettes originales adaptées au modèle, repli sur le dessin générique', () => {
  assert.equal(silhouette('CNOU_Mustang_Gamma').kind, 'intercepteur')
  assert.equal(silhouette(null, 'Drake Vulture').kind, 'fourche')
  assert.equal(silhouette('ORIG_400i').kind, 'delta')
  assert.equal(silhouette('inconnu'), null)
})

test('Missile et saut quantique · une annonce au changement d’état, sans répétition', () => {
  const read = flightAlerts()
  const options = alertSettings({ enabled: true, jump: { on: true } })
  const at = (time, missile, state) =>
    read(
      { status: 'Flux actif', model: 'A', systems: { signals: { missile }, quantum: { state } } },
      options,
      time
    ).map((n) => n.key)
  assert.deepEqual(at(0, 'ok', 'idle'), [])
  assert.deepEqual(at(400, 'major', 'align'), ['missile'])
  assert.deepEqual(at(800, 'minor', 'align'), [])
  assert.deepEqual(at(1200, 'ok', 'travel'), ['jump'])
  assert.deepEqual(at(1600, 'ok', 'travel'), [])
  // Un verrouillage seul reste muet, le tir qui suit est annoncé.
  assert.deepEqual(at(8600, 'minor', 'cooldown'), [])
  assert.deepEqual(at(9000, 'major', 'cooldown'), ['missile'])
  // Se connecter en plein saut n’annonce pas un départ.
  assert.deepEqual(flightAlerts()({ status: 'Flux actif', model: 'A', systems: { quantum: { state: 'travel' } } }, options, 0), [])
  assert.equal(alertSettings().missile.on, true)
  assert.equal(alertSettings().jump.on, false)
})

test('Ancien profil Lira · retiré, seuls les textes écrits par le joueur sont repris', () => {
  const defaults = alertSettings()
  const values = alertSettings({ enabled: true, hydrogen: { on: false, limit: 40 }, gear: { text: 'Mon train.' } })
  const saved = {
    usePersona: true,
    style: 'officer',
    lines: {
      hydrogen: 'Commandant, la réserve d’hydrogène est faible.',
      quantum: 'Une escale, Commandant ?',
      gear: 'Train verrouillé.',
      autre: 'ignoré'
    }
  }
  const kept = keepOwnLines(values, defaults, saved)
  assert.deepEqual(kept.hydrogen, values.hydrogen)
  assert.equal(kept.quantum.text, 'Une escale, Commandant ?')
  assert.equal(kept.gear.text, 'Mon train.')
  assert.equal(kept.autre, undefined)
  assert.equal(keepOwnLines(values, defaults, { ...saved, usePersona: false }), values)
})

test('Annonces · décrochage par défaut, boost au choix, une fois par épisode', () => {
  const process = flightAlerts()
  const options = { ...alertSettings(), enabled: true }
  const at = (time, stalling, critical) =>
    process(
      { status: 'Flux actif', model: 'A', stalling, systems: { boost: { critical } } },
      options,
      time
    ).map((line) => line.key)
  assert.equal(options.boost.on, false)
  assert.deepEqual(at(0, false, false), [])
  assert.deepEqual(at(100, true, true), ['stall'])
  assert.deepEqual(at(200, true, true), [])
  options.boost.on = true
  assert.deepEqual(at(40000, false, false), [])
  assert.deepEqual(at(40100, true, true), ['stall', 'boost'])
})
