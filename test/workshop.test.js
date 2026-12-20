import test from 'node:test'
import assert from 'node:assert/strict'
import {
  captureKey,
  conflicts,
  explain,
  matchProfile,
  presets
} from '../src/renderer/public/deck/workshop.js'
import { createSession } from '../src/main/starcitizen/session.js'

test('Saisie directe, combinaisons protégées et répétitions', () => {
  assert.equal(captureKey({ key: 'g', ctrlKey: true }), 'CTRL+G')
  assert.equal(captureKey({ key: '&', code: 'Digit1' }), '1')
  assert.equal(captureKey({ key: 'F4', altKey: true }), null)
  assert.equal(captureKey({ key: 'g', repeat: true }), undefined)
  assert.equal(captureKey({ key: 'g', metaKey: true }), null)
})
test('Conflits entre pages, crans et molettes, hors voyants', () => {
  const target = { label: 'Train', manualKey: 'G' }
  const layout = {
    pages: [
      [target],
      [
        { label: 'Phares', mechanism: 'dial', minus: { manualKey: 'G' } },
        { label: 'Radio', mechanism: 'selector', positions: { 2: { manualKey: 'G' } } },
        { mechanism: 'lamp', manualKey: 'G' }
      ]
    ],
    details: [{ name: 'A' }, { name: 'B' }]
  }
  assert.deepEqual(conflicts(layout, target), ['B / 1 · Phares / −', 'B / 2 · Radio / Cran 3'])
  assert.match(explain(target, null, 'Flux actif'), /verrouillées/)
  assert.match(explain(target, { manualKeys: [] }, 'Flux actif'), /non autorisée/)
  assert.match(explain({ gameAction: 'gear' }, { actions: [] }, 'Flux actif'), /absente/)
})
test('Profils par modèle, priorité aux associations du joueur', () => {
  const entries = presets.map(([autoShip]) => ({ autoShip }))
  for (const [i, [name]] of presets.entries()) assert.equal(matchProfile(entries, name), i)
  assert.equal(matchProfile(entries, 'DRAK_Cutlass_Black'), 0)
  assert.equal(matchProfile(entries, 'DRAK_Cutlass_Red'), -1)
  entries.push({ model: 'DRAK_Cutlass_Black' })
  assert.equal(matchProfile(entries, 'DRAK_Cutlass_Black'), entries.length - 1)
})
function setup() {
  let now = 0
  const jobs = new Set(),
    calls = []
  const timers = {
    setTimeout(fn, delay) {
      const job = { fn, delay }
      jobs.add(job)
      return job
    },
    clearTimeout(job) {
      jobs.delete(job)
    }
  }
  const session = createSession(
    (phrase, push, close) => {
      calls.push({ push, close })
      return Object.assign(() => {}, { list: async () => [{ name: 'v_lights' }] })
    },
    () => now,
    timers
  )
  const frame = (index, seq) =>
    calls[index].push({
      header: { sequence: seq },
      vehicle: { flight: { instruments: { hydrogen_fuel: 0 } } }
    })
  const advance = (ms) => {
    now += ms
  }
  function run(delay) {
    const [job] = jobs
    assert.equal(job.delay, delay)
    jobs.delete(job)
    advance(delay)
    job.fn()
  }
  session.start('synthetic')
  return { calls, session, jobs, advance, frame, run }
}
test('Fréquence, âge, coupure, reconnexion et rejet des anciens tickets', async () => {
  const { calls, session, jobs, advance, frame, run } = setup()
  frame(0, 1)
  advance(100)
  frame(0, 2)
  advance(20)
  assert.equal(session.snapshot().hz, 10)
  assert.equal(session.snapshot().frameAge, 20)
  await session.enable({ api: true, manualKeys: 'N' })
  const old = session.deck('desktop').controls.ticket
  calls[0].close('Interruption')
  assert.equal(session.snapshot().retryIn, 2)
  assert.equal(session.snapshot().hydrogen, null)
  assert.equal(session.deck('desktop').controls, null)
  run(2000)
  frame(0, 3)
  assert.equal(session.snapshot().frameAge, null)
  frame(1, 1)
  assert.equal(session.snapshot().hydrogen, 0)
  assert.equal(session.deck('desktop').controls, null)
  assert.match(await session.trigger('desktop', { ticket: old, kind: 'key', value: 'N' }), /expirée/)
  run(5000)
  assert.equal(session.snapshot().retryIn, 2)
  session.disconnect()
  assert.equal(jobs.size, 0)
})
test('Arrêt sur refus, limite des essais et annulation en simulation', () => {
  const { calls, session, jobs, run } = setup()
  calls[0].close('Phrase refusée ou renouvelée', false)
  assert.equal(jobs.size, 0)
  session.start('synthetic')
  for (const delay of [2000, 4000, 8000, 16000, 30000]) {
    calls.at(-1).close('Interruption')
    run(delay)
  }
  calls.at(-1).close('Interruption')
  assert.equal(jobs.size, 0)
  session.start('new')
  calls.at(-1).close('Interruption')
  session.simulate('En vol')
  assert.equal(jobs.size, 0)
  session.disconnect()
})
