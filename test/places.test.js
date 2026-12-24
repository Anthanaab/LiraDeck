import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as pause } from 'node:timers/promises'
import { createPlaces, findMonitor, fit } from '../src/main/starcitizen/places.js'

const monitor = (id, x, label = 'M' + id, width = 1920, height = 1080) => ({
  id,
  label,
  bounds: { x, y: 0, width, height },
  workArea: { x, y: 0, width, height: height - 40 }
})
function desk(t) {
  const folder = mkdtempSync(join(tmpdir(), 'lira-places-'))
  const screen = new EventEmitter()
  screen.list = [monitor(1, 0), monitor(2, 1920)]
  screen.getAllDisplays = () => screen.list
  screen.getDisplayMatching = ({ x }) =>
    screen.list.find(({ bounds }) => x >= bounds.x && x < bounds.x + bounds.width) ?? screen.list[0]
  const opened = []
  const start = () => {
    const places = createPlaces(join(folder, 'places.json'), { screen, wait: 5, calm: 15 })
    opened.push(places)
    return places
  }
  t.after(() => {
    opened.forEach((places) => places.dispose())
    rmSync(folder, { recursive: true, force: true })
  })
  return { screen, start, path: join(folder, 'places.json') }
}
function fakePanel(bounds) {
  const panel = new EventEmitter()
  let full = false,
    max = false
  return Object.assign(panel, {
    now: bounds,
    isDestroyed: () => false,
    isMinimized: () => false,
    isVisible: () => true,
    isFullScreen: () => full,
    isMaximized: () => max,
    getBounds: () => panel.now,
    getNormalBounds: () => panel.now,
    setBounds: (next) => {
      panel.now = next
      panel.emit('move')
    },
    setFullScreen: (value) => {
      full = value
      panel.emit(value ? 'enter-full-screen' : 'leave-full-screen')
    },
    maximize: () => {
      max = true
      panel.emit('maximize')
    },
    unmaximize: () => {
      max = false
      panel.emit('unmaximize')
    }
  })
}
const spot = { x: 2000, y: 50, width: 900, height: 600 }

test('Chaque cockpit retrouve son moniteur, sa place et sa vue après un redémarrage', async (t) => {
  const { start } = desk(t)
  const places = start()
  assert.equal(places.bounds(2), null)
  const panel = fakePanel({ x: 0, y: 0, width: 1050, height: 680 })
  places.watch(2, panel)
  panel.setBounds(spot)
  panel.setFullScreen(true)
  places.note(2, { immersed: true })
  places.note(2, { overlay: true })
  await pause(30)
  const again = start()
  assert.deepEqual(again.bounds(2), spot)
  assert.deepEqual(again.look(2), { immersed: true, overlay: true })
  assert.deepEqual(again.look(3), { immersed: false, overlay: false })
  const reopened = fakePanel(again.bounds(2))
  again.watch(2, reopened)
  again.apply(2)
  assert.equal(reopened.isFullScreen(), true)
})

test('Une fermeture juste après un déplacement garde la dernière place', (t) => {
  const { start } = desk(t)
  const places = start()
  const panel = fakePanel(spot)
  places.watch(1, panel)
  panel.emit('close')
  assert.deepEqual(start().bounds(1), spot)
})

test('Moniteur débranché · la place reste en mémoire et la fenêtre y revient', async (t) => {
  const { screen, start } = desk(t)
  const places = start()
  const panel = fakePanel(spot)
  places.watch(1, panel)
  await pause(20)
  const [first, second] = screen.list
  screen.list = [first]
  screen.emit('display-removed')
  panel.setBounds({ x: 10, y: 10, width: 900, height: 600 })
  await pause(40)
  assert.equal(places.bounds(1), null)
  panel.setBounds({ x: 30, y: 10, width: 900, height: 600 })
  await pause(20)
  screen.list = [first, second]
  screen.emit('display-added')
  await pause(40)
  assert.deepEqual(panel.now, spot)
  // Un déplacement fait à la main sans ce moniteur devient la nouvelle place.
  screen.list = [first]
  screen.emit('display-removed')
  await pause(40)
  panel.emit('will-move')
  panel.setBounds({ x: 60, y: 20, width: 900, height: 600 })
  await pause(20)
  assert.deepEqual(places.bounds(1), { x: 60, y: 20, width: 900, height: 600 })
})

test('Moniteur renuméroté par Windows, moniteurs identiques et résolution réduite', () => {
  const saved = { id: 2, label: 'Dell', x: 1920, y: 0, width: 1920, height: 1080, areaWidth: 1920, areaHeight: 1040 }
  assert.equal(findMonitor(saved, [monitor(1, 0), monitor(9, -1920, 'Dell')])?.id, 9)
  const twins = [monitor(8, 0, 'Dell'), monitor(9, 1920, 'Dell')]
  assert.equal(findMonitor(saved, twins)?.id, 9)
  // Le jumeau d’un autre cockpit n’est pas pris pour le moniteur absent.
  assert.equal(findMonitor(saved, [monitor(8, 0, 'Dell')], [8]), null)
  assert.equal(findMonitor(saved, [monitor(1, 0, 'Autre')]), null)
  const place = { x: 1000, y: 500, width: 900, height: 540, monitor: saved }
  assert.deepEqual(fit(place, { x: 1920, y: 0, width: 1280, height: 680 }), { x: 2300, y: 140, width: 900, height: 540 })
  // Une fenêtre ancrée par Windows déborde de quelques pixels : elle reste telle quelle.
  assert.equal(fit({ ...place, x: -7 }, { x: 1920, y: 0, width: 1920, height: 1040 }).x, 1913)
})

test('Cockpits ouverts ensemble · choix gardé, valeurs invalides et fichier abîmé ignorés', (t) => {
  const { start, path } = desk(t)
  const places = start()
  assert.deepEqual(places.group(), { slots: [], launch: false })
  places.group({ slots: [3, 1, 3, 12, '2'] })
  places.group({ launch: true })
  assert.deepEqual(start().group(), { slots: [1, 3], launch: true })
  writeFileSync(path, '{"places":{"1":{"x":1}},"group":"tous"')
  assert.deepEqual(start().group(), { slots: [], launch: false })
  writeFileSync(path, '{"places":{"1":{"x":1}},"group":"tous","launch":1}')
  assert.equal(start().bounds(1), null)
  assert.deepEqual(start().group(), { slots: [], launch: false })
})
