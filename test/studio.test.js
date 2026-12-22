import test from 'node:test'
import assert from 'node:assert/strict'
import { resizeGroup, overlaps, arrangeSelection, appearance } from '../src/renderer/public/deck/studio.js'
import { validBox } from '../src/renderer/public/deck/layout.js'
import { fresh, upgrade, symbols, colors, paths } from '../src/renderer/public/deck/profiles.js'
import { portable } from '../src/renderer/public/deck/systems.js'
import { createImpactTracker } from '../src/main/starcitizen/impact.js'
import { displayIntent, reportIntent, flightReport } from '../src/shared/flightReports.js'

const rect = (x, y) => ({ x, y, w: 20, h: 18 })
test('Studio · agrandissement du groupe borné, espacement, alignement, calques stables', () => {
  const d = { boxes: [rect(2, 4), rect(35, 12), rect(80, 40)] }
  const indices = [2, 0, 1]
  for (const n of [-200, 200]) {
    const scaled = resizeGroup(d.boxes, indices, n, n)
    assert(scaled.every(validBox))
    assert.equal(scaled[1].x, 2)
    assert.equal(scaled[0].w, scaled[2].w)
  }
  assert(arrangeSelection(d, indices, 'top'))
  assert.deepEqual(
    d.boxes.map((b) => b.y),
    [4, 4, 4]
  )
  assert(arrangeSelection(d, indices, 'spaceX'))
  assert.deepEqual(
    d.boxes.map((b) => b.x),
    [2, 41, 80]
  )
  assert(arrangeSelection(d, [1], 'front'))
  assert.equal(d.boxes[1].z, 3)
  assert(arrangeSelection(d, [1], 'back'))
  assert.equal(d.boxes[1].z, 1)
  d.boxes[1].locked = true
  const before = structuredClone(d)
  assert(!arrangeSelection(d, indices, 'left'))
  assert.deepEqual(d, before)
})
test('Studio · la correction préserve verrous, cartes masquées et géométrie en cas d’échec', () => {
  const d = { boxes: [rect(0, 0), { ...rect(0, 0), locked: true }, rect(0, 0)], hidden: [2] }
  assert.equal(overlaps(d).size, 2)
  assert(arrangeSelection(d, [], 'resolve'))
  assert.equal(overlaps(d).size, 0)
  assert.equal(d.boxes[1].x, 0)
  assert.equal(d.boxes[2].x, 0)
  d.boxes[0] = { x: 0, y: 0, w: 100, h: 100 }
  const before = structuredClone(d)
  assert(!arrangeSelection(d, [], 'resolve'))
  assert.deepEqual(d, before)
})
test('Studio · apparence et aperçu sans actions ni images', () => {
  const b = upgrade(fresh())
  Object.assign(b.pages[0][0], {
    symbol: 'turbine',
    shape: 'hex',
    blockedColor: '#ABC123',
    glow: 0,
    opacity: 0,
    gameAction: 'PRIVATE',
    picture: 'PRIVATE'
  })
  b.details[0].boxes[0].z = 42
  const clean = portable(b, symbols, colors)
  assert.equal(clean.details[0].boxes[0].z, 42)
  assert.equal(clean.pages[0][0].opacity, 0)
  assert.equal(clean.pages[0][0].shape, 'hex')
  assert(!JSON.stringify(clean).includes('PRIVATE'))
  assert.deepEqual(
    appearance({ glow: 101, shape: 'constructor', opacity: -1, activeColor: 'url(test)', chord: 'A' }),
    {}
  )
  assert.equal(Object.keys(symbols).length, 36)
  for (const name of Object.keys(symbols)) assert(paths[name])
})
test('Copilote · phrases précises, une destination locale, aucun enchaînement', () => {
  assert.equal(reportIntent('Lira', 'Lira, quel est l’état de mon vaisseau ?'), 'status')
  assert.equal(reportIntent('Lira', 'combien de temps je peux encore voler, Lira ?'), 'range')
  assert.equal(reportIntent('Lira', 'Lira, résume-moi les derniers impacts.'), 'impacts')
  assert.equal(displayIntent('Lira', 'Lira, affiche l’ingénierie sur l’écran deux.'), 2)
  assert.equal(displayIntent('Nova', "Affiche l'ingénierie sur le cockpit 8, Nova"), 8)
  assert.equal(displayIntent('Lira', 'affiche l’ingénierie sur l’écran deux'), 2)
  for (const s of [
    'Lira affiche l’ingénierie sur l’écran 9',
    'Lira affiche l’ingénierie sur l’écran 2 et allume les phares'
  ])
    assert.equal(displayIntent('Lira', s), null)
})
test('Copilote · historique court, indicateur absent, expiration et déconnexion', () => {
  const tracker = createImpactTracker()
  const report = (summary) => flightReport('impacts', { status: 'Flux actif', recentImpacts: summary })
  assert.match(report(tracker.summary(0)), /indisponible/)
  const push = (received, hit) => tracker.push({ model: 'essai', received, hit, faceCount: 1 })
  push(10, false)
  push(20, true)
  push(160, true)
  assert.match(report(tracker.summary(200)), /1 impact.*indéterminée/)
  assert.match(report(tracker.summary(60100)), /Aucun impact/)
  assert.match(report({ count: 2, face: 0 }), /2 impacts.*probable, avant/)
  push(190, null)
  assert.equal(tracker.summary(200), null)
  assert.match(
    flightReport('impacts', { status: 'Données périmées', recentImpacts: { count: 2 } }),
    /indisponible/
  )
})
