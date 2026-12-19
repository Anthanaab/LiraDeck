import test from 'node:test'
import assert from 'node:assert/strict'
import { createControls } from '../src/main/starcitizen/actions.js'
import { parseChord, pressChord } from '../src/main/starcitizen/keyboard.js'
import { createSession } from '../src/main/starcitizen/session.js'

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
test('Commandes explicites, isolées, éphémères et sans repli clavier', async () => {
  let time = 0
  const calls = []
  const c = createControls({ ready: () => true, now: () => time, sendKey: (k) => calls.push(k.name) })
  const rpc = {
    list: async () => [{ name: 'gear' }],
    trigger: async (name) => {
      calls.push(name)
      return 7
    }
  }
  assert.equal(c.info('desktop'), null)
  assert.equal(await c.enable({ api: true, keys: 'N' }, rpc), '')
  assert.equal(c.info('usb'), null)
  const cmd = (kind = 'api', value = 'gear') => ({ kind, value, ticket: c.info('desktop').ticket })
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
  assert.deepEqual(calls, ['gear', 'N'])
  const pending = c.enable({ api: true, keys: '' }, rpc)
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
      return () => {}
    },
    () => time
  )
  t.after(session.disconnect)
  session.start()
  const frame = () =>
    push({ header: { sequence: ++seq }, vehicle: { flight: { instruments: { hydrogen_fuel: 0 } } } })
  const enable = async () => {
    frame()
    assert.equal(await session.enable({ keys: 'N' }), '')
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
  assert.ok(await session.enable({ keys: 'N' }))
  assert.equal(session.deck('desktop').controls, null)
})
