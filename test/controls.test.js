import test from 'node:test'
import assert from 'node:assert/strict'
import { createControls } from '../src/main/starcitizen/actions.js'
import { createSession } from '../src/main/starcitizen/session.js'

import { parseChord, pressChord } from '../src/main/starcitizen/keyboard.js'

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
test('Une seule combinaison Windows, avec contrôle du premier plan et relâchement', () => {
  for (const bad of ['Alt+F4', 'Alt+Tab', 'Ctrl+Alt+G', 'Win+R', 'N,N', 'N+G', 'F13', 'A;B', 'Ctrl+Ctrl+G'])
    assert.equal(parseChord(bad), null)
  const chord = parseChord('Maj + ctrl + g')
  assert.equal(chord.name, 'CTRL+SHIFT+G')
  const writes = []
  const win = {
    gameWindow: () => 1,
    foreground: () => 1,
    state: () => 0,
    map: (k) => k,
    send: (b) => {
      writes.push(b)
      return b.length / 40
    }
  }
  assert.match(pressChord(chord, { ...win, gameWindow: () => null }), /premier plan/)
  assert.match(pressChord(chord, { ...win, foreground: () => 2 }), /focus/)
  assert.match(pressChord(chord, { ...win, state: () => -1 }), /Relâche/)
  assert.equal(writes.length, 0)
  assert.match(pressChord(chord, win), /envoyé/)
  assert.equal(writes.length, 1)
  assert.deepEqual(
    Array.from({ length: 6 }, (_, i) => [
      writes[0].readUInt16LE(i * 40 + 10),
      writes[0].readUInt32LE(i * 40 + 12)
    ]),
    [
      [17, 8],
      [16, 8],
      [71, 8],
      [71, 10],
      [16, 10],
      [17, 10]
    ]
  )
})
test('Clavier local sur consentement distinct, une frappe sans repli ni répétition', async () => {
  let time = 0
  const sent = []
  const c = createControls({ ready: () => true, now: () => time, sendKey: (chord) => sent.push(chord.name) })
  const rpc = { list: async () => [{ name: gear }], trigger: async () => 7 }
  const cmd = (kind, value) => ({ kind, value, ticket: c.info('desktop').ticket })
  for (const manualKeys of ['', 'G,ALT+TAB', 'G;L', Array(25).fill('N').join(',')]) {
    assert.ok(await c.enable({ api: true, manualKeys }, rpc))
    assert.equal(c.info('desktop'), null)
  }
  assert.equal(await c.enable({ api: true, manualKeys: 'N, Ctrl+G, n' }, rpc), '')
  assert.deepEqual(c.info('desktop').manualKeys, ['N', 'CTRL+G'])
  assert.match(await c.trigger('desktop', cmd('api', gear)), /bloquée/)
  assert.deepEqual(sent, [])
  time += 300
  assert.match(await c.trigger('desktop', cmd('key', 'G')), /non autorisée/)
  const tap = cmd('key', 'CTRL+G')
  assert.match(await c.trigger('lan', tap), /verrouillée/)
  await c.trigger('desktop', tap)
  time += 300
  assert.match(await c.trigger('desktop', tap), /expirée/)
  const old = cmd('key', 'N')
  c.lock()
  assert.equal(await c.enable({ api: false, manualKeys: 'N' }, {}), '')
  assert.match(await c.trigger('desktop', old), /expirée/)
  assert.match(await c.trigger('desktop', cmd('api', gear)), /non autorisée/)
  await c.trigger('desktop', cmd('key', 'N'))
  assert.deepEqual(sent, ['CTRL+G', 'N'])
})
