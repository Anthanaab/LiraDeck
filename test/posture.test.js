import test from 'node:test'
import assert from 'node:assert/strict'
import { createPosture } from '../src/main/starcitizen/posture.js'
import { createSession } from '../src/main/starcitizen/session.js'
import { demoCharacter } from '../src/main/starcitizen/character.js'
import { defaultFoot, footActions, footKey, footSettings, windowsKey } from '../src/shared/footKeys.js'

function bench(options = {}) {
  let time = 0,
    tick = null,
    title = 'Star Citizen '
  const down = new Set()
  const read = new Set()
  const posture = createPosture({
    settings: () => ({ ...defaultFoot, enabled: true, ...options }),
    keyboard: () => ({ pressed: (key) => (read.add(key), down.has(key)), fromScan: (scan) => scan, title: () => title }),
    timers: { setInterval: (fn) => ((tick = fn), 1), clearInterval: () => (tick = null) },
    now: () => time
  })
  const run = (ms) => {
    for (let i = 0; i < ms; i += 15) {
      time += 15
      tick?.()
    }
    return posture.read()
  }
  const key = (id) => windowsKey(options[id] ?? defaultFoot[id], (scan) => scan)
  return {
    posture,
    run,
    down: (id) => down.add(key(id)),
    up: (id) => down.delete(key(id)),
    tap(id, ms = 60) {
      down.add(key(id))
      run(ms)
      down.delete(key(id))
      return run(30)
    },
    focus: (name) => (title = name),
    active: () => tick !== null,
    read
  }
}

test('Posture · marche, accroupi, arme sortie, rechargée puis rangée', () => {
  const b = bench()
  b.posture.follow(true)
  assert.deepEqual(b.run(30), { walking: false, running: false, crouched: false, armed: false })
  b.down('forward')
  assert.equal(b.run(30).walking, true)
  b.down('back')
  assert.equal(b.run(30).walking, false)
  b.up('back')
  b.up('forward')
  assert.equal(b.tap('crouch').crouched, true)
  assert.equal(b.tap('crouch').crouched, false)
  b.tap('crouch')
  assert.equal(b.tap('jump').crouched, false)
  assert.equal(b.tap('weapon2').armed, true)
  assert.equal(b.tap('holster', 90).armed, true)
  assert.equal(b.tap('holster', 600).armed, false)
  b.tap('weapon1')
  assert.equal(b.tap('unarmed').armed, false)
  assert.equal(b.read.size, Object.keys(footActions).length)
})
test('Posture · course avec la touche tenue, jamais à l’arrêt, à reculons ou accroupi', () => {
  const b = bench()
  b.posture.follow(true)
  b.run(30)
  b.down('sprint')
  assert.equal(b.run(30).running, false)
  b.down('forward')
  assert.deepEqual(b.run(30), { walking: true, running: true, crouched: false, armed: false })
  assert.equal(b.tap('crouch').running, false)
  assert.equal(b.tap('jump').running, true)
  b.up('forward')
  b.down('back')
  assert.deepEqual([b.run(30).walking, b.posture.read().running], [true, false])
  b.up('back')
  b.down('left')
  assert.equal(b.run(30).running, true)
  b.focus('Autre fenêtre')
  assert.equal(b.run(30).running, false)
  b.focus('Star Citizen ')
  b.up('sprint')
  assert.deepEqual([b.run(30).walking, b.posture.read().running], [true, false])
})
test('Posture · rien n’est lu hors du jeu, hors de la marche, flux arrêté ou option coupée', () => {
  const b = bench()
  b.posture.follow(true)
  b.focus('Star Citizen - Navigateur')
  b.down('crouch')
  assert.deepEqual(b.run(60), { walking: false, running: false, crouched: false, armed: false })
  assert.equal(b.read.size, 0)
  // Une touche déjà enfoncée au retour dans le jeu n’est pas un appui.
  b.focus('Star Citizen ')
  assert.equal(b.run(60).crouched, false)
  b.up('crouch')
  b.run(30)
  assert.equal(b.tap('crouch').crouched, true)
  b.posture.follow(false)
  assert.equal(b.active(), false)
  assert.equal(b.posture.read(), null)
  b.posture.follow(true)
  assert.equal(b.posture.read().crouched, false)
  b.run(2100)
  assert.equal(b.active(), false)
  const off = bench({ enabled: false })
  off.posture.follow(true)
  assert.equal(off.active(), false)
  assert.equal(off.posture.read(), null)
})
test('Posture · réglages coupés par défaut, touches inconnues remplacées', () => {
  assert.equal(footSettings(undefined).enabled, false)
  const saved = footSettings({ enabled: true, crouch: 'KeyC', jump: 'Inconnue', autre: 'KeyP' })
  assert.deepEqual(saved, { ...defaultFoot, enabled: true, crouch: 'KeyC' })
  for (const [, code] of Object.values(footActions)) assert.ok(footKey(code))
  const place = (code) => windowsKey(code, (scan) => scan)
  assert.deepEqual(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'ControlLeft', 'Digit1', 'Digit0', 'Space', 'F10'].map(place), [
    0x11, 0x1e, 0x1f, 0x20, 0x13, 0x1d, 0x02, 0x0b, 0x39, 0x44
  ])
  assert.equal(place('ArrowUp'), 38)
})
test('Posture · seulement sur le poste local, à pied, jamais sur le réseau', () => {
  let push
  const follows = []
  const posture = { follow: (on) => follows.push(on), read: () => ({ walking: true }), stop() {} }
  const session = createSession(
    (_, data) => ((push = data), Object.assign(() => {}, { list: async () => [] })),
    () => 0,
    undefined,
    null,
    posture
  )
  session.start()
  push({ header: { sequence: 1 }, actor: demoCharacter('À pied') })
  assert.deepEqual(session.deck('desktop').character.posture, { walking: true })
  for (const view of [session.snapshot(), session.deck('owner'), session.deck('remote')])
    assert.ok(!JSON.stringify(view, (_, v) => (typeof v === 'bigint' ? String(v) : v)).includes('walking'))
  push({ header: { sequence: 2 }, actor: demoCharacter('EVA') })
  assert.deepEqual(follows, [true, false])
  session.disconnect()
})
