import test from 'node:test'
import assert from 'node:assert/strict'
import { fuelHistory, autonomy, crewLayout, portable } from '../src/renderer/public/deck/systems.js'
import { prepareLayout } from '../src/renderer/public/deck/layout.js'
import { createControls } from '../src/main/starcitizen/actions.js'
test('Hydrogène · historique borné, remplissage, données absentes et changement de modèle', () => {
  const sample = fuelHistory()
  const frame = (i, value, model = 'A') => sample({ hydrogen: value, model }, i * 1000)
  let data
  for (let i = 0; i < 30; i++) data = frame(i, 1 - i * 0.001)
  assert.equal(autonomy(data), null)
  assert.equal(autonomy(frame(30, 0.97)), 16)
  for (let i = 31; i < 150; i++) data = frame(i, 1 - i * 0.001)
  assert.equal(data.length, 121)
  assert.equal(frame(150, 0.99).length, 1)
  assert.equal(frame(151, 0.99, 'B').length, 1)
  assert.equal(frame(158, 0.9, 'B').length, 1)
  assert.equal(frame(159, null).length, 0)
  assert.equal(frame(160, 0)[0].value, 0)
  assert.equal(
    autonomy([
      { value: 1, t: 0 },
      { value: 1, t: 90000 }
    ]),
    null
  )
})
test('Postes équipage et partage sans image ni commande', () => {
  const layout = prepareLayout(
    {
      pages: [Array(6).fill({ label: 'X', color: 'blue', symbol: 'bolt' })],
      hud: [
        { source: 0, color: 'blue' },
        { source: 1, color: 'blue' }
      ]
    },
    ['Vol']
  )
  const engineer = crewLayout('Ingénieur', layout)
  assert.ok(engineer.pages[0].every((b) => b.mechanism === 'lamp'))
  assert.equal(engineer.details[0].center.source, 20)
  assert.equal(crewLayout('Copilote', layout).details[0].center.source, 9)
  assert.equal(crewLayout('Pilote', layout).details[0].center.source, 6)
  const item = engineer.pages[0][0]
  Object.assign(item, { mechanism: 'selector', steps: 5, positions: { 0: { chord: 'L' } }, picture: 'local' })
  engineer.wallpaper = 'local'
  const clean = portable(engineer, Object.fromEntries(engineer.pages[0].map((b) => [b.symbol, true])), [
    'blue'
  ])
  assert.equal(clean.pages[0][0].steps, 5)
  assert.doesNotMatch(JSON.stringify(clean), /picture|positions|wallpaper|chord/)
})
test('Aucun ticket distant même avec une session locale autorisée', async () => {
  const controls = createControls({ now: () => 1, ready: () => true })
  await controls.enable({ api: true }, { list: async () => [{ name: 'v_invoke_ping' }] })
  const ticket = controls.info('desktop').ticket
  for (const source of ['usb', 'lan', 'lan:a', 'web', 'voice']) {
    assert.equal(controls.info(source), null)
    assert.match(
      await controls.trigger(source, { ticket, kind: 'api', value: 'v_invoke_ping' }),
      /verrouillée/
    )
  }
})
