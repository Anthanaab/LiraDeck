import test from 'node:test'
import assert from 'node:assert/strict'
import {
  recorder,
  demoRecorder,
  fuelTrend,
  rechargeDetector,
  visualLimits,
  limits
} from '../src/renderer/public/deck/engineering.js'
import { flightAlerts, alertSettings } from '../src/shared/flightAlerts.js'
import { personaOptions, scriptFor, styles } from '../src/shared/flightPersona.js'
import { warnings, portable } from '../src/renderer/public/deck/systems.js'
import {
  changeButtons,
  setGrid,
  pack,
  validBox,
  grids,
  fits,
  arrange
} from '../src/renderer/public/deck/layout.js'
import { addScreen, allScreens, gridLayout } from '../src/renderer/public/deck/cockpit.js'
import { fresh, upgrade, colors, symbols, readings } from '../src/renderer/public/deck/profiles.js'
import { presets, matchProfile } from '../src/renderer/public/deck/workshop.js'

const base = {
  status: 'Flux actif',
  model: 'A',
  faceCount: 2,
  health: 0.9,
  shield: 0.5,
  hydrogen: 0.7,
  quantum: 0.1
}

test('Boîte noire · 60 s au plus, pas de secrets, impacts uniques et bornés, zéro distinct d’une absence', () => {
  const box = recorder()
  for (let i = 0; i <= 700; i++) {
    box.push(
      {
        ...base,
        controls: { ticket: 'private' },
        name: 'private',
        impact: {
          id: Math.floor(i / 10),
          face: i === 700 ? 3 : 1,
          age: (i % 10) * 100
        }
      },
      i * 100
    )
  }
  assert(box.points[0].t >= 10000)
  assert.equal(box.impacts.length, 61)
  assert.equal(box.impacts.at(-1).face, null)
  assert.equal(box.impacts[0].face, 'Arrière')
  assert(!JSON.stringify(box).includes('private'))
  box.push({ ...base, faceCount: 1, faces: [0], shield: null, health: 0, hydrogen: null, quantum: 0 }, 70300)
  assert.equal(box.current.health, 0)
  assert.equal(box.current.hydrogen, null)
  assert.equal(box.current.shield, 0)
  assert.equal(fuelTrend(box.points, 'quantum').minutes, 0)
  for (const sample of [null, { ...base, status: 'Données périmées' }, { ...base, frameAge: 2000 }]) {
    box.push(sample, 70400)
    assert.equal(box.current, null)
    assert.equal(box.points.length, 0)
    assert.equal(box.impacts.length, 0)
    box.push(base, 70450)
  }
  box.push({ ...base, model: 'B' }, 70500)
  assert.equal(box.points.length, 1)
  box.push({ ...base, model: 'B' }, 73000)
  assert.equal(box.points.length, 1)
  box.push({ ...base, model: 'B', simulation: true }, 73500)
  assert.equal(box.points.length, 1)
})

test('Ingénierie · autonomie sur les consommations continues, invalidée lors du plein et à l’arrêt', () => {
  const book = demoRecorder()
  assert.equal(book.impacts.length, 2)
  assert.equal(fuelTrend(book.points, 'hydrogen').minutes, 18)
  assert.equal(fuelTrend(book.points, 'quantum').minutes, null)
  const box = recorder()
  for (let i = 0; i <= 30; i++)
    box.push({ ...base, hydrogen: 0.91 - i / 1000, quantum: 0.8 - i / 1000 }, i * 1000)
  assert.equal(fuelTrend(box.points, 'hydrogen').minutes, 15)
  assert.equal(fuelTrend(box.points, 'quantum').minutes, 13)
  box.push({ ...base, hydrogen: 1, quantum: null }, 31000)
  for (const key of ['hydrogen', 'quantum'])
    assert.deepEqual(fuelTrend(box.points, key), { rate: null, minutes: null })
  assert.deepEqual(visualLimits({ shield: 0, health: 120, quantum: '1' }), limits)
  assert.deepEqual(warnings({ ...base, faces: [0.4, 0.6] }, { shield: 40, quantum: 8 }), ['Boucliers'])
  assert.deepEqual(warnings(null, limits), [])
})

test('Copilote · recharge globale durable, coupure, réarmement et aucune répétition à chaque trame', () => {
  const say = flightAlerts()
  const opts = alertSettings({
    enabled: true,
    recharge: { on: true },
    quantum: { on: false },
    link: { on: false }
  })
  const read = (ms, shield, extra = {}) => say({ ...base, shield, ...extra }, opts, ms).map((a) => a.key)
  assert.equal(alertSettings({ enabled: true }).recharge.on, false)
  assert.deepEqual(read(0, 0.5, { faces: [0.3, 0.7] }), [])
  assert.deepEqual(read(500, 0.5, { faces: [0.5, 0.5] }), [])
  assert.deepEqual(read(900, 0.51), [])
  assert.deepEqual(read(1300, 0.53), ['recharge'])
  assert.deepEqual(read(1800, 0.57), [])
  assert.deepEqual(read(2200, 0.44), [])
  assert.deepEqual(read(2600, 0.51), [])
  assert.deepEqual(read(3100, 0.52), [])
  assert.deepEqual(read(4000, 0.55, { simulation: true }), [])
  assert.deepEqual(read(4200, 0.58), [])
  assert.deepEqual(read(4700, 0.59, { status: 'Données périmées' }), [])
  assert.deepEqual(read(5100, 0.61), [])
  assert.deepEqual(read(5600, 0.7, { model: 'B' }), [])
  assert.deepEqual(read(6700, 0.72, { model: 'B', frameAge: 2200 }), [])
  assert.deepEqual(read(7500, 0.81, { model: 'B' }), [])
  const check = rechargeDetector()
  assert.equal(check(base, 0), false)
  assert.equal(check({ ...base, shield: 1 }, 1000), false)
  assert.equal(check({ ...base, shield: 0 }, 1200), false)
  assert.equal(check({ ...base, shield: 0.5 }, 1300), false)
  assert.equal(check({ ...base, shield: null }, 2300), false)
})

test('Les styles préparent des textes fixes facultatifs et conservent les répliques personnalisées', () => {
  for (const style of ['calm', 'technical', 'friendly', 'officer', 'brief']) {
    const options = personaOptions({ style, variants: { recharge: ['Les niveaux remontent.'] } })
    assert.equal(scriptFor(options).recharge, undefined)
    const script = scriptFor(options, true)
    assert.equal(script.recharge, styles[style].recharge)
    assert.equal(script['recharge-v1'], 'Les niveaux remontent.')
    assert(!Object.values(script).some((text) => /[0-9%{}]/.test(text)))
  }
})

test('Grille de 16 × 12 · 96 panneaux et 96 boutons sans chevauchement, sans perte au transfert', () => {
  const config = upgrade(fresh()),
    d = config.details[0]
  const before = structuredClone(d.boxes)
  d.boxes[1].locked = true
  assert(!setGrid(d, 6, 16))
  delete d.boxes[1].locked
  assert.deepEqual(d.boxes, before)
  assert(setGrid(d, 6, 16, true))
  for (let i = 3; i < 96; i++) assert(addScreen(d, { source: i % 2 ? 20 : 21, color: 'blue' }))
  assert(!addScreen(d, { source: 20, color: 'blue' }))
  for (let i = 6; i < 96; i++)
    assert(changeButtons(config, 0, i, { label: 'Test', symbol: 'bolt', color: 'blue' }))
  assert(!changeButtons(config, 0, 96, {}))
  assert(!setGrid(d, 96, 12))
  assert.equal(d.boxes.length, 192)
  assert(d.boxes.every(validBox))
  assert(d.boxes.every((b, i) => d.boxes.slice(i + 1).every((a) => fits(a, b))))
  assert.equal(allScreens(d).length, 96)
  const output = portable(config, symbols, colors)
  assert.deepEqual(output.details[0].boxes, d.boxes)
  assert.equal(output.details[0].grid, 16)
  assert.equal(readings[20][0], 'Ingénierie')
  assert.equal(readings[21][0], 'Boîte noire')
  for (const [cols, rows] of Object.entries(grids)) {
    const demo = upgrade(fresh())
    const detail = demo.details[0]
    assert(setGrid(detail, 6, +cols))
    if (cols === '4') {
      for (let i = 9; i < +cols * rows; i++) assert(addScreen(detail, { source: 0 }))
      assert(!addScreen(detail, { source: 0 }))
      assert(!changeButtons(demo, 0, 6, {}))
    }
  }
  for (const format of ['wide', 'portrait', 'free']) {
    for (let i = 0; i <= 96; i++) {
      assert(pack(i).every(validBox))
      assert(arrange(i, format).every(validBox))
      assert(gridLayout(i, i + 96, format).every(validBox))
    }
  }
})
test('Mustang Gamma et Caterpillar · association fiable, variante inconnue sans association', () => {
  const entries = presets.map(([autoShip]) => ({ autoShip }))
  for (const [model, theme, career] of [
    ['CNOU_Mustang_Gamma', 'co', 'Course'],
    ['DRAK_Caterpillar', 'drake', 'Transport']
  ]) {
    const index = matchProfile(entries, model)
    assert.equal(presets[index][1], theme)
    assert.equal(presets[index][2], career)
  }
  assert.equal(matchProfile(entries, 'CNOU_Mustang_Alpha'), -1)
  assert.equal(matchProfile(entries, 'DRAK_Caterpillar_Pirate'), -1)
  assert.equal(matchProfile(entries, ''), -1)
})

test('Grille adaptée · les grands MFD occupent plusieurs cases, le redimensionnement respecte la maille', async () => {
  const { gridDelta, transform } = await import('../src/renderer/public/deck/layout.js')
  const config = upgrade(fresh()),
    d = config.details[0]
  assert(setGrid(d, 6, 16))
  const b = d.boxes[6]
  assert.equal(b.w, 25)
  assert.equal(b.h, 50)
  const [dx, dy] = gridDelta(d, b, true, 7, 9)
  const moved = transform(b, dx, dy, true)
  assert.equal(moved.w, 31.25)
  assert(Math.abs(moved.h - 700 / 12) < 1e-8)
  const [sx, sy] = gridDelta(d, b, true, -100, -100)
  assert(validBox(transform(b, sx, sy, true)))
  assert(setGrid(d, 6, 0))
  assert.equal(d.grid, undefined)
  assert.equal(d.compact, undefined)
  assert.deepEqual(d.boxes[6], b)
})
