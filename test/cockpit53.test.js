import {
  personaOptions,
  scriptFor,
  matchingPack,
  makePack,
  clipKey,
  pickClip
} from '../src/shared/flightPersona.js'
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

test('Voix du persona · ne prépare que les textes fixes et toutes les faces, jamais la mesure', async () => {
  assert.equal(personaOptions().usePersona, false)
  const opts = personaOptions({ style: 'officer', lines: { hydrogen: 'Ravitaillement, commandant ?' } })
  const script = scriptFor(opts)
  const sent = []
  const voice = 'fr-FR-DeniseNeural'
  const pack = await makePack(
    { voice, script, clean: true },
    async (text, name) => {
      sent.push({ text, name })
      return { ok: true, dataUrl: 'data:audio/mp3;base64,' + Buffer.from(text).toString('base64') }
    },
    new AbortController().signal,
    () => {}
  )
  assert.equal(sent.length, 9)
  assert(sent.every((c) => c.name === voice && !/\d|%/.test(c.text)))
  assert(matchingPack(pack, voice, script, true))
  assert(!matchingPack(pack, 'Autre', script, true))
  assert(!matchingPack(pack, voice, script, false))
  assert(!matchingPack(pack, voice, { ...script, hydrogen: 'Autre phrase' }, true))
  const notices = flightAlerts()(
    { status: 'Flux actif', faceCount: 4, faces: [1, 0.11, 1, 1], hydrogen: 0.07 },
    alertSettings({ enabled: true }),
    500
  )
  assert.deepEqual(
    notices.map((e) => e.level),
    [7, 11]
  )
  assert.deepEqual(
    notices.map((e) => script[clipKey(e.key, e.face)]),
    [opts.lines.hydrogen, 'Alerte, bouclier arrière sous le seuil de sécurité.']
  )
  assert.equal(sent.length, 9)
  const updated = []
  await makePack(
    { voice, script: { ...script, gear: 'Train verrouillé.' }, clean: true, previous: pack },
    async (text) => {
      updated.push(text)
      return { ok: true, dataUrl: 'data:audio/mp3;base64,YQ==' }
    },
    new AbortController().signal,
    () => {}
  )
  assert.deepEqual(updated, ['Train verrouillé.'])
  pack.clips.gear = 'https://invalid.invalid/clip'
  assert(!matchingPack(pack, voice, script, true))
  assert.equal(scriptFor(personaOptions({ lines: { hydrogen: '{niveau}' } })), null)
})

test('Voix du persona · une annulation ou un refus arrête la préparation, aucun renvoi', async () => {
  const config = { voice: 'test', script: scriptFor(personaOptions()), clean: true }
  const job = new AbortController()
  let calls = 0
  await assert.rejects(
    makePack(
      config,
      async () => {
        calls++
        return { ok: false, error: '403', fallbackText: 'Autre voix' }
      },
      job.signal,
      () => {}
    ),
    /403/
  )
  assert.equal(calls, 1)
  await assert.rejects(
    makePack(
      config,
      async () => {
        calls++
        job.abort()
        return { ok: true, dataUrl: 'data:audio/mp3;base64,YQ==' }
      },
      job.signal,
      () => {}
    ),
    { name: 'AbortError' }
  )
  assert.equal(calls, 2)
})

test('Les variantes tournent par alerte, les essais restent indépendants et les anciennes répliques restent valides', async () => {
  const legacy = personaOptions({ lines: { gear: 'Train verrouillé.' } })
  assert.deepEqual(legacy.variants.gear, [])
  assert.equal(legacy.lines.gear, 'Train verrouillé.')
  const opts = personaOptions({
    ...legacy,
    variants: { shield: ['Attention à la face {face}.'], gear: ['Train ouvert.', 'Atterrissage en vue.'] }
  })
  const script = scriptFor(opts)
  const pos = new Map()
  const gear = { key: 'gear' }
  const shield = { key: 'shield', face: 'avant' }
  assert.equal(Object.keys(script).length, 16)
  assert.equal(script[pickClip(opts, pos, gear)], 'Train verrouillé.')
  assert.equal(script[pickClip(opts, pos, shield)], opts.lines.shield.replace('{face}', 'avant'))
  assert.equal(script[pickClip(opts, pos, gear, 2)], 'Atterrissage en vue.')
  assert.equal(script[pickClip(opts, pos, gear)], 'Train ouvert.')
  assert.equal(script[pickClip(opts, pos, { ...shield, face: 'arrière' })], 'Attention à la face arrière.')
  assert.equal(script[pickClip(opts, pos, gear)], 'Atterrissage en vue.')
  assert.equal(script[pickClip(opts, pos, gear)], 'Train verrouillé.')
  for (const text of ['{niveau}', ' ', 'TRAIN VERROUILLÉ.']) {
    assert.equal(scriptFor(personaOptions({ ...legacy, variants: { gear: [text] } })), null)
  }
  assert.equal(personaOptions({ variants: { gear: Array(8).fill('a') } }).variants.gear.length, 5)
  const config = { voice: 'test', script, clean: true }
  const signal = new AbortController().signal
  const pack = await makePack(
    config,
    async () => ({ ok: true, dataUrl: 'data:audio/mp3;base64,YQ==' }),
    signal,
    () => {}
  )
  assert(!matchingPack(pack, 'test', scriptFor(legacy), true))
  const shorter = scriptFor(personaOptions({ ...legacy, variants: { gear: ['Atterrissage en vue.'] } }))
  const reused = await makePack(
    { ...config, script: shorter, previous: pack },
    () => assert.fail('texte déjà enregistré'),
    signal,
    () => {}
  )
  assert(matchingPack(reused, 'test', shorter, true))
  await assert.rejects(
    makePack(
      { ...config, voice: { engine: 'windows' } },
      () => assert.fail(),
      signal,
      () => {}
    ),
    /indisponible/
  )
})
