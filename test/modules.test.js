import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addModule,
  adoptScreens,
  flightViews,
  flightWatch,
  moveModule,
  originalModules,
  pinModule,
  removeModule,
  resetModules,
  resetView,
  showModules
} from '../src/renderer/public/deck/modules.js'
import { adoptModules, tableauLayout } from '../src/renderer/public/deck/tableau.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { colors, readings, symbols } from '../src/renderer/public/deck/profiles.js'
import { overlaps } from '../src/renderer/public/deck/studio.js'
import { validBox } from '../src/renderer/public/deck/layout.js'

const names = Object.keys(flightViews)
const board = () => portable(tableauLayout(), symbols, colors)
function sound({ views }) {
  for (const view of names) {
    const cells = new Set()
    for (const { x, y, w, h } of Object.values(views[view])) {
      assert(x >= 0 && y >= 0 && x + w <= 12 && y + h <= 8)
      for (let i = x; i < x + w; i++)
        for (let j = y; j < y + h; j++) {
          assert(!cells.has(i + '/' + j), view)
          cells.add(i + '/' + j)
        }
    }
  }
}

test('Modules · quatre vues d’origine valables, avec 0 à 40 commandes', () => {
  sound(originalModules())
  for (const count of [0, 1, 5, 6, 12, 40])
    for (const view of names) {
      const detail = { modules: originalModules() }
      showModules(detail, count, view)
      assert.equal(detail.boxes.length, count + detail.screens.length)
      assert(detail.boxes.every(validBox), count + ' ' + view)
      assert.equal(overlaps(detail).size, 0, count + ' ' + view)
    }
})

test('Modules · déplacer range les voisins, sans jamais superposer', () => {
  let modules = originalModules()
  let seed = 7
  const random = (n) => (seed = (seed * 16807) % 2147483647) % n
  for (let i = 0; i < 400; i++) {
    const view = names[random(4)]
    const ids = Object.keys(modules.views[view])
    const id = ids[random(ids.length)]
    const want = { x: random(14) - 1, y: random(10) - 1, w: 1 + random(7), h: 1 + random(6) }
    const step = i % 40 === 9 ? pinModule(modules, view, id) : moveModule(modules, view, id, want)
    if (step.full) assert(names.includes(step.full))
    else modules = step
    sound(modules)
    for (const pin of modules.pins) {
      const places = names.map((name) => JSON.stringify(modules.views[name][pin]))
      assert.equal(new Set(places).size, 1, pin)
    }
  }
  for (const view of names) sound({ views: { ...modules.views, [view]: resetView(modules, view).views[view] } })
  assert.deepEqual(resetModules(modules).views, originalModules().views)
})

test('Modules · épingler vaut pour toutes les vues, ajouter et retirer pour la vue ouverte', () => {
  const start = originalModules()
  const pinned = pinModule(start, 'combat', '33')
  assert(names.every((view) => pinned.views[view][33]))
  assert.equal(start.views.vol[33], undefined)
  assert(names.every((view) => !removeModule(pinned, 'vol', '33').views[view][33]))
  const less = removeModule(start, 'vol', '28')
  const more = addModule(less, 'vol', '29')
  assert(more.views.vol[29] && !more.views.saut[29])
  sound(more)
  assert.equal(addModule(start, 'vol', '29').full, 'vol')
})

test('Modules · un écran changé dans le Studio reste à sa place, réglages gardés d’une vue à l’autre', () => {
  const detail = board().details[0]
  const place = detail.modules.views.vol[35]
  const index = detail.screens.findIndex((h) => h.source === 35)
  detail.screens[index] = { source: 36, color: 'orange', style: 'Arc' }
  adoptScreens(detail)
  assert.deepEqual(detail.modules.views.vol[36], place)
  assert.equal(detail.modules.views.vol[35], undefined)
  showModules(detail, 5, 'saut')
  assert.equal(detail.screens.find((h) => h.source === 36).color, 'orange')
  adoptScreens(detail)
  assert.deepEqual(Object.keys(detail.modules.looks), ['36'])
})

test('Modules · copie portable stable, disposition trafiquée refusée', () => {
  const layout = board()
  assert.deepEqual(portable(structuredClone(layout), symbols, colors), layout)
  for (const spoil of [
    (m) => (m.views.vol[19].x = 0),
    (m) => (m.views.vol[19].w = 40),
    (m) => (m.views.vol[99] = { x: 0, y: 0, w: 2, h: 2 }),
    (m) => delete m.views.combat,
    (m) => (m.looks[30] = { source: 31, color: 'blue' })
  ]) {
    const bad = structuredClone(layout)
    spoil(bad.details[0].modules)
    assert.throws(() => portable(bad, symbols, colors))
  }
  const odd = structuredClone(layout)
  Object.assign(odd.details[0].modules, { lock: 'toString', pins: ['99', '19', '19'], view: '__proto__' })
  const { lock, pins, view } = portable(odd, symbols, colors).details[0].modules
  assert.deepEqual([lock, pins, view], [null, ['19'], 'vol'])
})

// Page telle qu’enregistrée avant les modules.
function former() {
  const layout = board()
  const detail = layout.details[0]
  delete detail.modules
  const key = (i) => ({ x: 77 + (i % 3) * 7.8, y: i < 3 ? 77.2 : 89, w: 7.4, h: 11 })
  detail.hidden = []
  detail.screens = [25, 30, 31, 19, 26, 23, 27, 28, 29, 32].map((source) => ({ source, color: 'blue', style: 'Arc' }))
  detail.boxes = [
    ...[0, 1, 2, 3, 4].map(key),
    { x: 0, y: 0, w: 100, h: 8.4 },
    { x: 0, y: 9.6, w: 21, h: 26.6 },
    { x: 0, y: 37.4, w: 21, h: 38.6 },
    { x: 22, y: 9.6, w: 54, h: 66.4 },
    { x: 77, y: 9.6, w: 23, h: 36.4 },
    { x: 77, y: 47.2, w: 23, h: 28.8 },
    { x: 0, y: 77.2, w: 21, h: 22.8 },
    { x: 22, y: 77.2, w: 26.5, h: 22.8 },
    { x: 49.5, y: 77.2, w: 26.5, h: 22.8 },
    key(5)
  ]
  return layout
}
test('Modules · l’ancien tableau intact prend les modules, un tableau retouché ne change pas', () => {
  const layout = former()
  layout.pages[0][0].gameAction = 'v_lights'
  adoptModules(layout)
  assert.deepEqual(layout.details[0].modules, originalModules())
  assert.equal(layout.pages[0][0].gameAction, 'v_lights')
  for (const touch of [
    (d) => (d.boxes[6].x += 2),
    (d) => (d.screens[3].tint = '#ff0000'),
    (d) => (d.screens[2].source = 14),
    (d) => (d.hidden = [2])
  ]) {
    const kept = former()
    touch(kept.details[0])
    const before = structuredClone(kept)
    adoptModules(kept)
    assert.deepEqual(kept, before)
  }
})

test('Vue du vol · combat immédiat, retour au calme, saut, approche, sans clignoter', () => {
  let t = 0
  const watch = flightWatch({ now: () => t })
  const at = (time, data) => {
    t = time
    return watch(data)
  }
  const flying = { systems: { signals: { missile: 'off' }, quantum: { state: 'idle' } }, indicators: { gear: false } }
  const fire = { ...flying, systems: { signals: { missile: 'major' } } }
  const jump = { ...flying, systems: { ...flying.systems, quantum: { state: 'align' } } }
  assert.equal(at(0, flying), 'vol')
  assert.equal(at(100, fire), 'combat')
  assert.equal(at(15000, flying), 'combat')
  assert.equal(at(20200, flying), 'vol')
  assert.equal(at(21000, jump), 'vol')
  assert.equal(at(24300, jump), 'saut')
  // Liaison coupée : la vue reste celle affichée.
  assert.equal(at(60000, null), 'saut')
  assert.equal(at(61000, { ...flying, indicators: { gear: true } }), 'approche')
  assert.equal(at(70000, { ...flying, approach: { radar: 250 } }), 'approche')
  assert.equal(at(80000, { ...flying, approach: { radar: 900 } }), 'vol')
  assert.equal(at(80100, { ...flying, impact: { id: 4 } }), 'combat')
  assert.equal(at(99000, { ...flying, impact: { id: 4 } }), 'combat')
  assert.equal(at(100200, { ...flying, impact: { id: 4 } }), 'vol')
})

test('Modules · chaque module proposé a un nom', () => {
  for (const id of Object.keys(originalModules().views.combat)) assert(id === 'cmd' || readings[id])
})

test('Véhicule terrestre · la vue s’affiche dès l’entrée, même sous le feu, et se quitte aussitôt', () => {
  let t = 0
  const watch = flightWatch({ now: () => t })
  const at = (time, data) => {
    t = time
    return watch(data)
  }
  assert.equal(at(0, { kind: 'spaceship', indicators: { gear: true } }), 'approche')
  assert.equal(at(100, { kind: 'ground', radarAltitude: 1 }), 'sol')
  assert.equal(at(200, { kind: 'ground', systems: { signals: { missile: 'major' } } }), 'sol')
  assert.equal(at(300, null), 'sol')
  assert.equal(at(30000, { kind: 'spaceship', indicators: { gear: true } }), 'approche')
  assert.equal(at(30100, { kind: 'gravlev' }), 'sol')
})

test('Véhicule terrestre · un tableau enregistré avant cette vue la reçoit sans rien perdre', () => {
  const layout = board()
  const before = pinModule(moveModule(layout.details[0].modules, 'vol', '30', { x: 9, y: 0, w: 3, h: 3 }), 'vol', '30')
  delete before.views.sol
  layout.details[0].modules = structuredClone(before)
  const read = portable(layout, symbols, colors).details[0].modules
  adoptModules(layout)
  for (const modules of [read, layout.details[0].modules]) {
    sound(modules)
    for (const view of ['vol', 'combat', 'saut', 'approche']) assert.deepEqual(modules.views[view], before.views[view])
    assert.deepEqual(modules.pins, ['30'])
    assert.deepEqual(modules.views.sol[30], before.views.vol[30])
    assert(modules.views.sol[45] && modules.views.sol[46])
  }
})
