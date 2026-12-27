import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession } from '../src/main/starcitizen/session.js'
import { demoCharacter } from '../src/main/starcitizen/character.js'
import { demoEmotes, emoteGroups, emoteLabel } from '../src/renderer/public/deck/emotes.js'

test('Émotes · la liste suit le jeu et garde les inconnues à part', () => {
  assert.equal(new Set(demoEmotes.map(({ name }) => name)).size, 34)
  assert.deepEqual(emoteGroups([{ name: 'emote_new_move' }, { name: 'emote_wave' }]), [
    { name: 'Saluts', items: ['emote_wave'] },
    { name: 'Autres', items: ['emote_new_move'] }
  ])
  assert.equal(emoteLabel('emote_new_move'), 'New move')
  assert.deepEqual(emoteGroups(undefined), [])
})

test('Émotes · à pied seulement, sur ce PC seulement, sans aucune commande de vol', async (t) => {
  let push,
    seq = 0,
    now = 0,
    lists = 0
  const sent = []
  const link = Object.assign(() => {}, {
    list: async () => {
      lists++
      return [{ name: 'v_lights' }, { name: 'emote_wave', group: 'player_emotes' }]
    },
    trigger: async (name) => {
      sent.push(name)
      return 1
    }
  })
  const session = createSession((_, frame) => ((push = frame), link), () => now)
  t.after(session.disconnect)
  const send = async (actor, vehicle) => {
    push({ header: { sequence: ++seq }, actor, vehicle })
    await new Promise((resolve) => setImmediate(resolve))
  }
  const walk = demoCharacter('À pied')
  const ship = { flight: { instruments: { hydrogen_fuel: 0.5 } } }
  const tap = (value, ticket) => session.trigger('desktop', { kind: 'api', value, ticket })
  session.start('synthetic')
  await send(walk)
  await send(walk)
  assert.equal(lists, 1)
  const view = session.deck('desktop')
  assert.equal(view.controls, null)
  assert.deepEqual(view.emotes.actions.map(({ name }) => name), ['emote_wave'])
  assert.equal(session.remote(), null)
  for (const outside of [session.snapshot(), session.deck('owner'), session.deck('remote')])
    assert.equal(outside.emotes, undefined)
  assert.match(await tap('v_lights', view.emotes.ticket), /non autorisée/)
  assert.equal(await tap('emote_wave', session.deck('desktop').emotes.ticket), 'Action acceptée')
  // Monter à bord périme le ticket pris à pied et rend les commandes du vaisseau.
  const old = session.deck('desktop').emotes.ticket
  await send(undefined, ship)
  now += 300
  assert.match(await tap('emote_wave', old), /expirée|verrouillée/)
  assert.equal(session.deck('desktop').emotes, undefined)
  assert.equal(session.deck('desktop').controls.actions.length, 2)
  assert.equal(lists, 2)
  await send(walk)
  session.lock()
  await send(walk)
  assert.equal(session.deck('desktop').emotes, undefined)
  assert.equal(lists, 3)
  now += 2000
  assert.equal(await session.enable({ api: true }) === '', false)
  session.simulate('À pied')
  assert.equal(session.deck('desktop').emotes, undefined)
  assert.deepEqual(sent, ['emote_wave'])
})
