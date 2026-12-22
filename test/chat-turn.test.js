import test from 'node:test'
import assert from 'node:assert/strict'
import { createTurns } from '../src/renderer/src/lib/chatTurn.js'

function setup(history = {}) {
  const on = {}
  const sent = []
  const listen = (name) => (handler) => (on[name] = handler)
  const turns = createTurns({
    chat: {
      onChunk: listen('chunk'),
      onDone: listen('done'),
      onError: listen('error'),
      onImage: listen('image'),
      onTool: listen('tool'),
      send: (...args) => sent.push(args)
    },
    conv: {
      messages: async (persona, conv) => history[conv] || [],
      saveMessages: (persona, conv, messages) => (history[conv] = structuredClone(messages))
    }
  })
  const question = { role: 'user', content: 'Où va-t-on ?' }
  const start = (extra) =>
    turns.start({ personaId: 'lira', convId: 'a', messages: [question], prompt: [question], ...extra })
  return { on, sent, turns, history, question, start }
}
const reply = (content) => ({ role: 'assistant', content })

test('La question est enregistrée dès l’envoi, sans bulle vide', () => {
  const { history, question, sent, start } = setup()
  assert.equal(start(), true)
  assert.deepEqual(history.a, [question])
  assert.equal(sent.length, 1)
})

test('La réponse s’enregistre sans écran Chat ouvert', () => {
  const { on, turns, history, question, start } = setup()
  start()
  on.chunk('Vers ')
  on.chunk('la station')
  assert.equal(turns.of('lira', 'a').messages.at(-1).content, 'Vers la station')
  on.done('Vers la station.')
  assert.deepEqual(history.a, [question, reply('Vers la station.')])
  assert.equal(turns.busy(), false)
})

test('La réponse reste dans sa conversation et une seule tourne à la fois', () => {
  const { on, turns, history, start } = setup({ b: [reply('Autre sujet')] })
  start()
  assert.equal(start({ convId: 'b' }), false)
  assert.equal(turns.of('lira', 'b'), null)
  on.done('Fini')
  assert.deepEqual(history.b, [reply('Autre sujet')])
})

test('Un arrêt garde le texte reçu, une erreur garde la question', () => {
  const stopped = setup()
  stopped.start()
  stopped.on.chunk('Début')
  stopped.on.done(null)
  assert.deepEqual(stopped.history.a, [stopped.question, reply('Début')])

  const failed = setup()
  failed.start()
  failed.on.error('Clé refusée')
  assert.deepEqual(failed.history.a, [failed.question])
  assert.equal(failed.turns.of('lira', 'a').error, 'Clé refusée')
  assert.equal(failed.turns.busy(), false)
})

test('Supprimer un message pendant la réponse ne modifie pas une réponse précédente', async () => {
  const { on, turns, history, question, start } = setup()
  start({ messages: [reply('Ancienne'), question] })
  await turns.change('lira', 'a', (messages) => messages.filter((m) => !m.live))
  on.chunk('Perdu')
  on.done('Perdu')
  assert.deepEqual(history.a, [reply('Ancienne'), question])
})

test('Une image tardive rejoint sa conversation d’origine', async () => {
  const { turns, history } = setup({ b: [reply('Je dessine')] })
  await turns.change('lira', 'b', (messages) => [...messages, { role: 'image', content: 'Vaisseau' }])
  assert.equal(history.b.length, 2)
})

test('La lecture vocale suit la réponse jusqu’au bout', () => {
  const { on, start, turns } = setup()
  const calls = []
  const speech = { push: (t) => calls.push(t), flush: () => calls.push('fin'), cancel: () => calls.push('stop') }
  start({ speech, onReply: (text) => calls.push('réponse ' + text) })
  on.chunk('Oui.')
  on.done('Oui.')
  assert.deepEqual(calls, ['Oui.', 'fin', 'réponse Oui.'])
  start({ speech })
  turns.silence()
  on.done('Non.')
  assert.deepEqual(calls.slice(3), ['stop'])
})
