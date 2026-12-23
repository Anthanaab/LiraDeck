import test from 'node:test'
import assert from 'node:assert/strict'
import { conflicts, explain, linkShips, matchProfile, presets } from '../src/renderer/public/deck/workshop.js'
import { fleet, shipName } from '../src/renderer/public/deck/fleet.js'
import { createSession } from '../src/main/starcitizen/session.js'

test('Conflits entre pages, crans et molettes, hors voyants', () => {
  const target = { label: 'Train', gameAction: 'G' }
  const layout = {
    pages: [
      [target],
      [
        { label: 'Phares', mechanism: 'dial', minus: { gameAction: 'G' } },
        { label: 'Radio', mechanism: 'selector', positions: { 2: { gameAction: 'G' } } },
        { mechanism: 'lamp', gameAction: 'G' }
      ]
    ],
    details: [{ name: 'A' }, { name: 'B' }]
  }
  assert.deepEqual(conflicts(layout, target), ['B / 1 · Phares / −', 'B / 2 · Radio / Cran 3'])
  assert.match(explain(target, null, 'Flux actif'), /verrouillées/)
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
  await session.enable({ api: true })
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

test('Pente de trajectoire et accélération sans interpolation à travers une coupure', async () => {
  const { flightSlope } = await import('../src/renderer/public/deck/workshop.js')
  assert.equal(flightSlope(40, 0), 0)
  assert.equal(Math.round(flightSlope(40, -20)), -30)
  for (const values of [
    [0, 0],
    [1, 2],
    [4, null],
    [null, 1]
  ])
    assert.equal(flightSlope(...values), null)
  const { calls, advance, session } = setup()
  let sequence = 0
  function sample(speed, model = 'A', ms = 200) {
    advance(ms)
    calls[0].push({
      header: { sequence: ++sequence },
      vehicle: { model, flight: { instruments: { speed, hydrogen_fuel: 0 } } }
    })
    return session.snapshot().acceleration
  }
  assert.equal(sample(0), null)
  assert.equal(sample(1, 'A', 50), null)
  assert.equal(sample(4, 'A', 150), 20)
  assert.equal(sample(4), 0)
  assert.equal(sample(5, 'B'), null)
  assert.equal(sample(0, 'B'), -25)
  assert.equal(sample(3, 'B', 1200), null)
  assert.equal(sample(undefined, 'B'), null)
  assert.equal(sample(3, 'B'), null)
  advance(2500)
  assert.equal(session.snapshot().acceleration, null)
})

test('Liste des vaisseaux · un nom par vaisseau, retrouvé depuis le jeu et les anciens profils', () => {
  const names = fleet.flatMap(([, list]) => list)
  assert.ok(names.length > 200)
  for (const name of names) assert.equal(shipName(name), name)
  for (const [name] of presets) assert.ok(names.includes(name), name)
  for (const [label, name] of [
    ['RSI Aurora MR', 'RSI Aurora Mk I MR'],
    ['RSI_Aurora_MR', 'RSI Aurora Mk I MR'],
    ['Origin M60', 'Origin M60'],
    ['ANVL_Hornet_F7CM_Mk2', 'Anvil F7C-M Super Hornet Mk II'],
    ['ANVL_Hornet_F7C', 'Anvil F7C Hornet Mk I'],
    ['CRUS_Starfighter_Ion', 'Crusader Ares Ion'],
    ['CRUS_Star_Runner', 'Crusader Mercury Star Runner'],
    ['Crusader C2 Hercules Starlifter', 'Crusader C2 Hercules'],
    ['RSI Constellation Mk IV Andromeda', 'RSI Constellation Andromeda'],
    ['RSI_Zeus_CL', 'RSI Zeus Mk II CL'],
    ['AEGS_Idris_M', 'Aegis Idris-M']
  ])
    assert.equal(shipName(label), name)
  assert.equal(shipName('DRAK_Cutlass_Pink'), '')
  assert.equal(shipName('', null, undefined), '')
  // Le nom affiché départage un identifiant interne inconnu.
  const entries = [{ ships: ['MISC Reliant Kore'] }]
  assert.equal(matchProfile(entries, 'MISC_Inconnu', 'MISC Reliant Kore'), 0)
  assert.equal(matchProfile(entries, 'MISC_Inconnu'), -1)
  // Un ancien nom et le nouveau désignent le même vaisseau.
  const pair = [{ ships: ['RSI Aurora MR'] }, {}]
  linkShips(pair, pair[1], ['RSI Aurora Mk I MR'])
  assert.deepEqual(pair, [{}, { ships: ['RSI Aurora Mk I MR'] }])
})
