import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { scenes } from '../src/main/starcitizen/scenes.js'
import { cleanViews, destinations, placement } from '../src/main/starcitizen/rigs.js'
import {
  captureViews,
  snapshot,
  applyViews,
  archive,
  unpack,
  makeCopy
} from '../src/renderer/public/deck/rig-library.js'
import { moveCluster } from '../src/renderer/public/deck/layout.js'
import { guides } from '../src/renderer/public/deck/workbench.js'

function storage(t) {
  const db = new Map()
  global.window = {}
  global.localStorage = {
    getItem: (key) => db.get(key) ?? null,
    setItem: (key, value) => db.set(key, String(value)),
    removeItem: (key) => db.delete(key)
  }
  t.after(() => {
    delete global.window
    delete global.localStorage
  })
  return db
}
test('Simulateur · les huit postes changent ensemble, profil manquant ou stockage plein sans modification partielle', (t) => {
  const db = storage(t)
  const initial = captureViews()
  assert.equal(initial.length, 8)
  const views = initial.map((v, i) => ({ ...v, brightness: 45 + i, hz: i % 2 ? 8 : 16 }))
  const missing = structuredClone(views)
  missing[7].page = 99999
  assert.throws(() => applyViews(missing))
  assert.equal(db.size, 0)
  const set = localStorage.setItem
  localStorage.setItem = (key, val) => {
    if (key === 'lira-display-8-hz') throw Error('quota')
    set(key, val)
  }
  assert.throws(() => applyViews(views))
  assert.equal(db.size, 0)
  localStorage.setItem = set
  applyViews(views)
  assert.deepEqual(captureViews(), views)
  assert.equal(cleanViews(views.slice(1)), null)
  assert.equal(cleanViews([...views.slice(1), { ...views[0], hz: 27 }]), null)
})
test('Copie de huit profils locaux · nouvelles références, original intact et annulation', (t) => {
  const db = storage(t)
  const { book, bookKey, entry } = snapshot(2)
  entry.layout.pages[0][0].action = 914
  localStorage.setItem(bookKey, JSON.stringify(book))
  const before = new Map(db)
  const copy = makeCopy('Vulture', { views: captureViews() })
  const list = snapshot(2).book.entries
  const other = list.at(-1)
  assert.equal(other.name, 'Vulture')
  assert.equal(other.layout.pages[0][0].action, 914)
  assert.notEqual(other.localId, entry.localId)
  assert.notEqual(other.layout.pages[0][0].localId, entry.layout.pages[0][0].localId)
  assert.notEqual(other.layout.details[0].localId, entry.layout.details[0].localId)
  assert.equal(snapshot(2).entry.localId, entry.localId)
  copy.rollback()
  assert.deepEqual(db, before)
})
test('Fichier du simulateur · aucune action, autorisation, image, liaison au modèle ou identité du réseau importée', (t) => {
  storage(t)
  const { book, bookKey, entry } = snapshot(1)
  Object.assign(entry.layout.pages[0][0], {
    action: 8914,
    image: 'exclure',
    positions: [{ action: 9081 }],
    sound: 'relay',
    volume: 26
  })
  localStorage.setItem(bookKey, JSON.stringify(book))
  const windows = [
    { slot: 1, x: 1, y: 2, width: 905, height: 566, id: 123, view: { role: 'Copilote', live: true } }
  ]
  const clients = [
    {
      name: 'exclure',
      format: 'landscape',
      slot: 1,
      fps: 12,
      pin: 0,
      page: 3,
      quality: 'auto',
      secret: 'exclure',
      actions: true
    }
  ]
  const json = archive({
    model: 'exclure',
    views: captureViews(),
    placement: placement({ windows, clients }, [{ id: 123 }])
  })
  assert.doesNotMatch(json, /exclure|8914|9081|localId|secret|actions|image|live/)
  const file = JSON.parse(json)
  file.posts[0].layout.pages[0][0].action = 8914
  Object.assign(file.placement.windows[0], { live: true, overlay: true })
  Object.assign(file.placement.clients[0], { name: 'exclure', actions: true })
  const imported = unpack(JSON.stringify(file))
  const copy = makeCopy('Importé', imported, true)
  applyViews(copy.views)
  const button = snapshot(1).entry.layout.pages[0][0]
  assert.equal(button.action, 0)
  assert.equal(button.sound, 'relay')
  assert.equal(button.volume, 26)
  const target = destinations(imported.placement, [{ id: 7 }], [{ name: 'Tablette' }], copy.views)
  assert.equal(target.windows[0].id, 7)
  assert.equal(target.windows[0].view.live, false)
  assert.equal(target.windows[0].overlay, false)
  assert.equal(target.clients[0].name, 'Tablette')
  assert.equal(target.clients[0].actions, undefined)
  assert.deepEqual(destinations(imported.placement, [], [], copy.views), { windows: [], clients: [] })
  file.placement.windows.push(file.placement.windows[0])
  assert.throws(() => destinations(file.placement, [], [], copy.views))
  file.posts.pop()
  assert.throws(() => unpack(JSON.stringify(file)))
})
test('Rappel par vaisseau · un seul rappel après édition, huit postes et deux navigateurs avec des pages différentes', (t) => {
  storage(t)
  const dir = mkdtempSync(join(tmpdir(), 'lira-rig-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'scenes.json')
  const data = { active: true, status: 'Flux actif', simulation: false, model: 'Mustang' }
  const applied = [],
    sent = [],
    assigned = [],
    locks = []
  const monitor = { id: 1, workArea: { x: 0, y: 0, width: 1200, height: 800 } }
  const decks = new Map(
    [1, 2].map((slot) => [
      slot,
      {
        panel: {
          isDestroyed: () => false,
          getBounds: () => monitor.workArea,
          isFullScreen: () => false,
          isMaximized: () => false,
          setBounds: () => {},
          webContents: { isLoadingMainFrame: () => false, send: (_, v) => sent.push([slot, v]) }
        },
        view: { role: slot === 1 ? 'Pilote' : 'Ingénieur', live: true, page: 2, profile: 1 }
      }
    ])
  )
  const clients = [1, 2].map((id) => ({
    id,
    approved: true,
    name: 'Test ' + id,
    slot: id,
    page: id + 1,
    pin: id === 1 ? 2 : 0,
    actions: true,
    format: 'wide',
    fps: 16,
    quality: 'standard'
  }))
  let busy = false
  const deps = {
    decks,
    gauges: () => null,
    open: (slot) => decks.get(slot).panel,
    overlay: () => {},
    screen: { getDisplayMatching: () => monitor, getAllDisplays: () => [monitor] },
    busy: () => busy,
    snapshot: () => data,
    lan: {
      current: () => ({ clients, slot: 1 }),
      configure: () => true,
      assign: (v) => !!assigned.push(v),
      authorize: (v) => {
        locks.push(v)
        clients[v.id - 1].actions = false
      }
    },
    applyViews: (value) => applied.push(value)
  }
  let manage = scenes(file, deps)
  const views = captureViews().map((v, i) => ({ ...v, hz: i === 7 ? 4 : 8, phrase: 'exclure' }))
  manage({ op: 'store', name: 'Pilote', views })
  manage({ op: 'link', name: 'Pilote', model: 'Mustang' })
  assert.doesNotMatch(readFileSync(file, 'utf8'), /exclure|actions/)
  manage = scenes(file, deps)
  const tick = () => {
    manage.observe()
    manage.observe()
    manage.observe()
  }
  assert(manage.hasRig('Mustang'))
  busy = true
  tick()
  assert.equal(applied.length, 0)
  busy = false
  tick()
  assert.equal(applied.length, 1)
  assert.equal(sent.length, 0)
  assert.deepEqual(locks, [
    { id: 1, enable: false },
    { id: 2, enable: false }
  ])
  assert.equal(applied[0].views[7].hz, 4)
  manage.complete({ id: applied[0].id, ok: true })
  manage.complete({ id: applied[0].id, ok: true })
  tick()
  assert.equal(sent.length, 2)
  assert.equal(sent[1][1].role, 'Ingénieur')
  assert.deepEqual(assigned, [
    { id: 1, page: 2 },
    { id: 2, page: 0, initialPage: 3 }
  ])
  data.model = 'Autre'
  tick()
  data.model = 'Mustang'
  tick()
  manage.complete({ id: applied[1].id, ok: false })
  assert.equal(sent.length, 2)
})
test('Aimantation · bords opposés et repère de centrage du cockpit', () => {
  const boxes = [
    { x: 1, y: 1, w: 12, h: 12 },
    { x: 30, y: 31, w: 10, h: 10 }
  ]
  const [result] = moveCluster(boxes, [0], [], 17.4, 42.6, true)
  assert.equal(result.x, 18)
  assert.equal(result.y, 44)
  const lines = guides([result, boxes[1]], [0], [])
  assert(lines.some((l) => l.axis === 'x' && l.pos === 30))
  assert(lines.some((l) => l.axis === 'y' && l.pos === 50))
})

test('Studio · une configuration hors jeu peut être associée au modèle détecté puis actualisée hors connexion', (t) => {
  storage(t)
  const dir = mkdtempSync(join(tmpdir(), 'lira-studio-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'scenes.json')
  const monitor = { id: 1, workArea: { x: 0, y: 0, width: 1200, height: 800 } }
  const panel = {
    isDestroyed: () => false,
    getBounds: () => monitor.workArea,
    isFullScreen: () => false,
    isMaximized: () => false
  }
  const data = { active: true, status: 'Flux actif', simulation: true, model: 'Mustang' }
  const view = { role: 'Pilote', live: false, page: 2, profile: 1 }
  const deps = {
    decks: new Map([[1, { view, panel }]]),
    gauges: () => null,
    lan: { current: () => null },
    screen: { getDisplayMatching: () => monitor, getAllDisplays: () => [monitor] },
    snapshot: () => data
  }
  const manage = scenes(file, deps)
  const store = { op: 'store', name: 'Mon poste', views: captureViews() }
  const link = { op: 'link', name: store.name, model: 'Mustang' }
  assert.equal(manage(store).items[0].local, 1)
  assert.equal(manage(link).items[0].model, null)
  data.simulation = false
  data.status = 'Données périmées'
  assert.equal(manage(link).items[0].model, null)
  data.status = 'Flux actif'
  assert.equal(manage({ ...link, model: 'Vulture' }).items[0].model, null)
  assert.equal(manage(link).items[0].model, 'Mustang')
  data.status = 'Déconnecté'
  data.active = false
  store.views[0].hz = 4
  const updated = manage({ ...store, replace: true }).items[0]
  assert.equal(updated.views[0].hz, 4)
  assert.equal(updated.model, 'Mustang')
  assert(scenes(file, deps).hasRig('Mustang'))
})
