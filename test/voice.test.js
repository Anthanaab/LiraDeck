import test from 'node:test'
import assert from 'node:assert/strict'
import { createVoice } from '../src/main/starcitizen/voice.js'
import { dictionary, phraseKey } from '../src/shared/deckVoice.js'
import { createControls } from '../src/main/starcitizen/actions.js'
const action = 'v_lights'
const text = 'Allume les phares'
const rows = [{ action, phrase: text }]
test('Correspondance complète, accents et doublons', () => {
  const words = dictionary(rows)
  assert.equal(words.get(phraseKey('ALLUME   les phares.')), action)
  assert.equal(phraseKey("L'éclairage"), phraseKey('l’éclairage !'))
  assert.notEqual(phraseKey('côté'), phraseKey('cote'))
  for (const phrase of [
    '',
    null,
    'allume les phares si…',
    'allume les phares et coupe le moteur',
    '!',
    'allume les phares, puis allume les phares',
    text + ' ' + text
  ]) {
    assert.equal(words.get(phraseKey(phrase)), undefined)
  }
  assert.throws(() => dictionary([...rows, { action: 'v_gear', phrase: 'ALLUME les phares!' }]))
  assert.throws(() => dictionary([...rows, { action, phrase: 'autre phrase' }]))
  assert.throws(() => dictionary([{ action, phrase: '  ' }]))
})
async function setup() {
  let now = 0,
    ready = true
  const sent = []
  const controls = createControls({ now: () => now, ready: () => ready })
  const connect = () =>
    controls.enable(
      { api: true },
      {
        list: async () => [{ name: action }, { name: 'v_fire' }],
        trigger: async (name) => {
          sent.push(name)
          return 1
        }
      }
    )
  await connect()
  const voice = createVoice(controls.remote, () => now)
  const advance = (ms) => {
    now += ms
  }
  return { voice, controls, connect, sent, advance, lose: () => (ready = false) }
}
test('Une seule demande, même en cas de double résultat', async () => {
  const { voice, sent, advance } = await setup()
  assert.equal(voice.begin(), null)
  for (const name of ['v_fire', 'v_unknown', 'N'])
    assert.equal(voice.arm([{ action: name, phrase: text }]), false)
  assert(voice.arm(rows))
  const id = voice.begin()
  advance(800)
  assert(voice.finish(id))
  await Promise.all([voice.submit({ id, text }), voice.submit({ id, text })])
  assert.deepEqual(sent, [action])
})
test('Pas de reprise après changement de session, résultat périmé, partiel ou verrouillage', async () => {
  for (const mode of [
    'session',
    'lock',
    'loss',
    'timeout',
    'prefix',
    'partial',
    'off',
    'new',
    'early',
    'long'
  ]) {
    const { voice, sent, advance, controls, connect, lose } = await setup()
    assert(voice.arm(rows))
    const id = voice.begin()
    advance(mode === 'early' ? 10 : mode === 'long' ? 13000 : 400)
    if (mode !== 'partial') voice.finish(id)
    if (mode === 'session') await connect()
    if (mode === 'lock') controls.lock()
    if (mode === 'loss') lose()
    if (mode === 'timeout') advance(6100)
    if (mode === 'off') voice.disable()
    if (mode === 'new') voice.begin()
    await voice.submit({ id, text: mode === 'prefix' ? text + ' si' : text })
    await voice.submit({ id, text })
    assert.deepEqual(sent, [], mode)
  }
})

test('Chat · différencie la conversation, une phrase incomplète et une action', async () => {
  const { chatIntent } = await import('../src/shared/deckVoice.js')
  const match = (s) => chatIntent(dictionary(rows), 'Nova', s)
  assert.equal(match('Nova, tu vas bien ?'), null)
  assert.equal(match(text), null)
  assert.deepEqual(match('Nova, allume les phares, puis ferme les portes.'), { action: null })
  assert.deepEqual(match('Nova allume les'), { action: null })
  assert.deepEqual(match('Nova, allume les phares'), { action })
})

test('Chat · nom personnalisé à la fin, sans accepter deux déclencheurs ou une commande partielle', async () => {
  const { chatIntent } = await import('../src/shared/deckVoice.js')
  const words = dictionary([
    { ...rows[0], aliases: ['Nova décolle', 'Décolle Nova', 'Allume Nova les phares'] }
  ])
  const match = (s) => chatIntent(words, 'Nova', s)
  assert.deepEqual(match('Allume les phares, Nova !'), { action })
  assert.deepEqual(match('Allume les, Nova'), { action: null })
  assert.deepEqual(match('Allume les phares puis rentre, Nova'), { action: null })
  assert.deepEqual(match('Nova décolle Nova'), { action: null })
  assert.deepEqual(match('Allume Nova les phares Nova'), { action: null })
  assert.equal(match('Tu vas bien, Nova ?'), null)
})

test('Conversation · découpe la commande au milieu sans perdre la question', async () => {
  const { chatIntent } = await import('../src/shared/deckVoice.js')
  const words = dictionary([
    { action, phrase: text, aliases: ['Active les feux'] },
    { action: 'gear', phrase: 'Sors le train' }
  ])
  const match = (line) => chatIntent(words, 'Lira', line, true)
  assert.deepEqual(match('On arrive à la station, sors le train, et tu en penses quoi ?'), {
    action: 'gear',
    remainder: 'On arrive à la station et tu en penses quoi ?'
  })
  assert.deepEqual(match('Il fait nuit active les feux et on va où ?'), {
    action,
    remainder: 'Il fait nuit et on va où ?'
  })
  assert.deepEqual(match('Lira, on approche, ALLUME LES PHARES, dis-moi ce que tu vois.'), {
    action,
    remainder: 'Lira, on approche, dis-moi ce que tu vois.'
  })
  assert.equal(match('Les phares sont en panne'), null)
  assert.equal(match('Je sors le trainard du garage'), null)
  for (const line of [
    'Je sors le train',
    'Ne sors le train que si on approche',
    'Je ne dis pas allume les phares',
    'Sors le train si on est assez bas',
    'Quand je dis sors le train tu fais quoi ?',
    'Tu connais la phrase « allume les phares » ?',
    'Il dit allume les phares et il part',
    'On arrive, sors le train puis active les feux',
    'Sors le train, sors le train',
    'Allume les phares et coupe le moteur',
    'On arrive allume les phares non attends',
    'On arrive, sors le train, annule',
    'Allume les phares et active les feux'
  ])
    assert.equal(match(line)?.action, null, line)
})

test('Prise du Deck · mot d’appel et politesse facultatifs, une seule commande sans autre phrase', async () => {
  const { voice, advance, sent, controls } = await setup()
  const phrases = [{ ...rows[0], aliases: ['Éclairage', 'Active les feux'] }]
  assert(voice.arm(phrases, 'Nova'))
  async function take(line) {
    const id = voice.begin()
    advance(500)
    assert(voice.finish(id))
    const result = await voice.submit({ id, text: line })
    await voice.submit({ id, text: line })
    advance(900)
    return result
  }
  for (const line of [
    'Novation ' + text,
    text + ' Lira',
    'Nova ' + text + ' Nova',
    text + ' si possible',
    'Ne ' + text,
    text + ' et ' + text,
    'Dis Nova ' + text,
    'Nova, comment tu vas ?',
    'On approche, allume les phares, et on va où ?',
    'Il fait nuit, active les feux'
  ])
    assert.equal(await take(line), 'Phrase non reconnue', line)
  assert.deepEqual(sent, [])
  const lines = [text, 'NOVA, allume les phares.', 'éclairage, nova !', 'Active les feux s’il te plaît']
  for (const line of lines) assert.equal(await take(line), 'Action acceptée', line)
  assert.deepEqual(
    sent,
    lines.map(() => action)
  )
  controls.lock()
  assert.equal(voice.begin(), null)
})
