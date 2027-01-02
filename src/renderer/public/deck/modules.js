// Page à modules : cinq vues qui suivent le vol, chacune avec sa disposition libre.
// `detail.modules` garde les dispositions ; `screens`, `boxes` et `hidden` en découlent
// pour la vue affichée, ce qui laisse le reste du Deck inchangé.
export const flightViews = {
  vol: 'Vol normal',
  combat: 'Combat',
  saut: 'Saut quantique',
  approche: 'Approche',
  sol: 'Véhicule terrestre'
}
export const cols = 12
export const rows = 8
export const commands = 'cmd'
const strip = 25
const wheel = 32

// Taille à l’ajout puis taille minimale, en cases. Les autres écrans du Deck restent proposés à part.
const sizes = {
  19: [4, 4, 3, 3],
  30: [3, 3, 2, 2],
  33: [3, 3, 2, 2],
  27: [3, 3, 2, 2],
  34: [2, 2, 2, 2],
  35: [2, 2, 2, 2],
  36: [2, 2, 2, 2],
  40: [3, 2, 2, 2],
  26: [3, 3, 3, 2],
  28: [3, 3, 3, 2],
  37: [3, 3, 2, 2],
  38: [2, 2, 2, 2],
  39: [3, 2, 2, 2],
  42: [3, 2, 2, 2],
  43: [3, 3, 2, 3],
  41: [3, 3, 2, 2],
  44: [3, 4, 3, 2],
  45: [3, 4, 2, 2],
  46: [9, 2, 3, 2],
  47: [3, 3, 3, 2],
  48: [3, 4, 3, 3],
  29: [3, 3, 2, 2],
  5: [3, 3, 2, 2],
  6: [3, 3, 2, 2],
  [commands]: [6, 2, 3, 2],
  // Cartes de l’écran à pied (foot.js).
  pulse: [4, 2, 2, 2],
  health: [4, 2, 2, 2],
  oxygen: [4, 2, 2, 2],
  water: [2, 2, 2, 2],
  food: [2, 2, 2, 2],
  temperature: [4, 2, 2, 2],
  intoxication: [4, 2, 2, 2],
  figure: [4, 6, 2, 3],
  emotes: [4, 2, 3, 2],
  mission: [6, 1, 4, 1],
  breathable: [3, 1, 2, 1],
  outside: [2, 1, 2, 1],
  pressure: [2, 1, 2, 1],
  gravity: [2, 1, 2, 1],
  radiation: [3, 1, 2, 1]
}
// Liste d’ajout, par thème. Un écran absent d’ici serait introuvable : un test le vérifie.
export const moduleGroups = {
  'Énergie et carburant': [5, 4, 40, 0, 1, 23, 8],
  Vol: [30, 22, 35, 36, 38, 34, 3, 31, 43, 10, 11],
  'Vaisseau et boucliers': [19, 6, 33, 2, 24, 7, 15, 20, 21],
  Combat: [27],
  'Véhicule terrestre': [45, 46],
  'Voyage et atterrissage': [26, 39, 28, 37, 14, 42],
  Outils: [48, 47, 44, 29, 9, 12, 13, 41]
}
export const isModule = (source) => ![strip, wheel, 16, 17, 18].includes(source)
const sizeOf = (id) => {
  const [w, h, minW, minH] = sizes[id] ?? [3, 3, 2, 2]
  return { w, h, minW, minH }
}

const box = (x, y, w, h) => ({ x, y, w, h })
export function originalViews() {
  const base = { 19: box(3, 0, 6, 6), 30: box(0, 0, 3, 3), [commands]: box(3, 6, 9, 2) }
  return structuredClone({
    vol: { ...base, 40: box(0, 3, 3, 3), 35: box(0, 6, 3, 2), 28: box(9, 0, 3, 3), 39: box(9, 3, 3, 3) },
    combat: { ...base, 5: box(0, 3, 3, 3), 35: box(0, 6, 3, 2), 33: box(9, 0, 3, 3), 27: box(9, 3, 3, 3) },
    saut: { ...base, 40: box(0, 3, 3, 3), 36: box(0, 6, 3, 2), 26: box(9, 0, 3, 4), 28: box(9, 4, 3, 2) },
    approche: { ...base, 38: box(0, 3, 3, 3), 35: box(0, 6, 3, 2), 37: box(9, 0, 3, 4), 39: box(9, 4, 3, 2) },
    // Au volant, les commandes de vol de la page laissent la place à celles du véhicule.
    sol: {
      19: box(3, 0, 6, 6),
      45: box(0, 0, 3, 4),
      36: box(0, 4, 3, 2),
      39: box(0, 6, 3, 2),
      46: box(3, 6, 9, 2),
      33: box(9, 0, 3, 3),
      27: box(9, 3, 3, 3)
    }
  })
}
export const originalModules = () => ({ view: 'vol', lock: null, pins: [], looks: {}, views: originalViews() })

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

// Place libre la plus proche, à la même taille puis plus petite.
export function freeCell(view, id, want) {
  const { minW, minH } = sizeOf(id)
  const shapes = []
  for (let w = want.w; w >= minW; w--) for (let h = want.h; h >= minH; h--) shapes.push([w, h])
  shapes.sort((a, b) => b[0] * b[1] - a[0] * a[1])
  const taken = Object.values(view)
  for (const [w, h] of shapes) {
    let best = null
    let gap = Infinity
    for (let y = 0; y + h <= rows; y++)
      for (let x = 0; x + w <= cols; x++) {
        const next = box(x, y, w, h)
        const far = Math.abs(x - want.x) + Math.abs(y - want.y)
        if (far < gap && !taken.some((other) => hit(next, other))) {
          best = next
          gap = far
        }
      }
    if (best) return best
  }
  return null
}

// Le module prend sa place, ceux qu’il recouvre se rangent autour.
function settle(view, id, want, pins) {
  const next = {}
  const moved = []
  for (const other of Object.keys(view))
    if (other !== id) hit(view[other], want) ? moved.push(other) : (next[other] = view[other])
  if (moved.some((other) => pins.includes(other))) return null
  next[id] = want
  for (const other of moved) {
    const place = freeCell(next, other, view[other])
    if (!place) return null
    next[other] = place
  }
  return next
}

// Sans place libre, le plus grand module non épinglé se réduit juste assez.
export function putModule(view, id, want, pins) {
  const direct = settle(view, id, want, pins)
  if (direct) return direct
  const largest = Object.keys(view)
    .filter((other) => other !== id && !pins.includes(other))
    .sort((a, b) => view[b].w * view[b].h - view[a].w * view[a].h)[0]
  if (!largest) return null
  const from = view[largest]
  const { minW, minH } = sizeOf(largest)
  const smaller = []
  for (let w = minW; w <= from.w; w++)
    for (let h = minH; h <= from.h; h++)
      for (let x = from.x; x + w <= from.x + from.w; x++)
        for (let y = from.y; y + h <= from.y + from.h; y++) smaller.push(box(x, y, w, h))
  smaller.sort((a, b) => b.w * b.h - a.w * a.h)
  for (const reduced of smaller) {
    const next = settle({ ...view, [largest]: reduced }, id, want, pins)
    if (next) return next
  }
  return null
}

export function inside(id, want) {
  const { minW, minH } = sizeOf(id)
  const w = Math.max(minW, Math.min(cols, want.w))
  const h = Math.max(minH, Math.min(rows, want.h))
  return box(Math.max(0, Math.min(cols - w, want.x)), Math.max(0, Math.min(rows - h, want.y)), w, h)
}

// Chaque changement rend de nouveaux modules, ou la vue où la place manque.
export function moveModule(modules, view, id, want) {
  const next = structuredClone(modules)
  for (const name of modules.pins.includes(id) ? Object.keys(modules.views) : [view]) {
    const placed = putModule(next.views[name], id, inside(id, want), next.pins)
    if (!placed) return { full: name }
    next.views[name] = placed
  }
  return next
}
export function addModule(modules, view, id) {
  const { w, h } = sizeOf(id)
  const place = freeCell(modules.views[view], id, box(cols - w, 0, w, h))
  if (!place) return { full: view }
  const next = structuredClone(modules)
  next.views[view][id] = place
  return next
}
export function removeModule(modules, view, id) {
  const next = structuredClone(modules)
  for (const name of modules.pins.includes(id) ? Object.keys(modules.views) : [view]) delete next.views[name][id]
  next.pins = next.pins.filter((pin) => pin !== id)
  return next
}
export function pinModule(modules, view, id) {
  const next = structuredClone(modules)
  if (next.pins.includes(id)) {
    next.pins = next.pins.filter((pin) => pin !== id)
    return next
  }
  next.pins.push(id)
  return moveModule(next, view, id, modules.views[view][id])
}
// Les modules épinglés gardent leur place, sauf si la disposition d’origine ne peut pas les accueillir.
export function resetView(modules, view, origin = originalViews()) {
  const next = structuredClone(modules)
  let fresh = origin[view]
  for (const id of modules.pins) {
    const kept = modules.views[view][id]
    if (!kept) continue
    const settled = next.pins.filter((pin) => pin !== id && fresh[pin] && modules.views[view][pin] === fresh[pin])
    const placed = putModule(fresh, id, kept, settled)
    if (placed) fresh = placed
    else next.pins = next.pins.filter((pin) => pin !== id)
  }
  next.views[view] = fresh
  return next
}
// Un tableau enregistré avant la vue « Véhicule terrestre » la reçoit, modules épinglés compris.
export function addGroundView(modules) {
  if (modules.views.sol) return modules
  const sol = {}
  for (const pin of modules.pins) if (modules.views.vol[pin]) sol[pin] = modules.views.vol[pin]
  return resetView({ ...modules, views: { ...modules.views, sol } }, 'sol')
}
export const resetModules = (modules, views = originalViews()) => ({ ...modules, pins: [], views })

// Cases vers pourcentages, sous la ligne d’alerte. L’écran à pied n’a pas cette ligne : `top` y vaut 0.
const gapX = 0.8
const gapY = 1.4
const under = 9.6
const stepX = (100 + gapX) / cols
const stepY = (top) => (100 - top + gapY) / rows
export const cellBox = (b, top = under) => ({
  x: b.x * stepX,
  y: top + b.y * stepY(top),
  w: b.w * stepX - gapX,
  h: b.h * stepY(top) - gapY
})
export const cellsMoved = (dx, dy, top = under) => [Math.round(dx / stepX), Math.round(dy / stepY(top))]

// Les commandes de la page et la roue se partagent le module « Commandes ».
function keyBoxes(area, count) {
  const maxCols = Math.max(1, Math.floor((area.w + gapX) / (100 / 16 + gapX)))
  const maxRows = Math.max(1, Math.floor((area.h + gapY) / (100 / 12 + gapY)))
  let best = null
  for (let across = 1; across <= maxCols; across++) {
    const down = Math.ceil(Math.min(count, maxCols * maxRows) / across)
    if (down > maxRows) continue
    const w = (area.w + gapX) / across - gapX
    const h = (area.h + gapY) / down - gapY
    // Sur un écran 16/9, une touche presque carrée se lit le mieux.
    const score = Math.min(w * 1.6, h) - (across * down - count) * 0.6
    if (!best || score > best.score) best = { score, across, down, w, h }
  }
  return Array.from({ length: count }, (_, i) => {
    const shown = i < best.across * best.down
    const at = shown ? i : 0
    return {
      hidden: !shown,
      box: {
        x: area.x + (at % best.across) * (best.w + gapX),
        y: area.y + Math.floor(at / best.across) * (best.h + gapY),
        w: best.w,
        h: best.h
      }
    }
  })
}

const order = (view) =>
  Object.keys(view)
    .filter((id) => id !== commands)
    .sort((a, b) => view[a].y - view[b].y || view[a].x - view[b].x)
const look = (modules, source) => modules.looks[source] ?? { source, color: 'blue', style: 'Arc' }

export function showModules(detail, count, name = detail.modules.view) {
  const { modules } = detail
  modules.view = name
  const view = modules.views[name]
  const ids = order(view)
  const keys = keyBoxes(cellBox(view[commands] ?? box(3, 6, 9, 2)), count + 1)
  const absent = !view[commands]
  detail.screens = [strip, ...ids.map(Number), wheel].map((source) => ({ ...look(modules, source) }))
  detail.boxes = [
    ...keys.slice(0, count).map((key) => key.box),
    { x: 0, y: 0, w: 100, h: 8.4 },
    ...ids.map((id) => cellBox(view[id])),
    keys[count].box
  ]
  detail.hidden = detail.boxes.flatMap((_, i) => {
    const key = i < count ? keys[i] : i === detail.boxes.length - 1 ? keys[count] : null
    return key && (absent || key.hidden) ? [i] : []
  })
  delete detail.grid
  delete detail.compact
}

// Un écran changé, ajouté ou retiré par un autre outil du Deck devient un module.
export function adoptScreens(detail) {
  const { modules } = detail
  const view = modules.views[modules.view]
  const before = order(view)
  const screens = (detail.screens ?? []).filter((screen) => isModule(screen.source))
  for (const screen of detail.screens ?? []) {
    const plain = Object.entries(screen).every(
      ([key, value]) => key === 'source' || (key === 'color' && value === 'blue') || (key === 'style' && value === 'Arc')
    )
    if (plain) delete modules.looks[screen.source]
    else modules.looks[screen.source] = { ...screen }
  }
  const now = [...new Set(screens.map((screen) => String(screen.source)))]
  const gone = before.filter((id) => !now.includes(id))
  const added = now.filter((id) => !before.includes(id))
  for (const id of gone) {
    const next = added.shift()
    if (next) view[next] = view[id]
    delete view[id]
    modules.pins = modules.pins.filter((pin) => pin !== id)
  }
  for (const id of added) {
    const { w, h } = sizeOf(id)
    const place = freeCell(view, id, box(cols - w, 0, w, h))
    if (place) view[id] = place
  }
}

const fail = () => {
  throw Error('Disposition invalide')
}
export function checkedViews(value, names, ids) {
  const views = {}
  for (const name of names) {
    const view = value?.[name]
    if (!view || typeof view !== 'object') fail()
    views[name] = {}
    const placed = []
    for (const [id, b] of Object.entries(view)) {
      if (!ids.has(id) || ![b?.x, b?.y, b?.w, b?.h].every(Number.isInteger)) fail()
      const clean = inside(id, b)
      if (clean.x !== b.x || clean.y !== b.y || clean.w !== b.w || clean.h !== b.h) fail()
      if (placed.some((other) => hit(other, clean))) fail()
      placed.push(clean)
      views[name][id] = clean
    }
  }
  return views
}
// Contenu importé ou reçu : tout ce qui n’est pas une disposition valable est refusé.
export function checkedModules(value, known, cleanLook) {
  const ids = new Set([commands])
  for (let source = 0; source < known; source++) if (isModule(source)) ids.add(String(source))
  const names = Object.keys(flightViews).filter((name) => name !== 'sol' || value.views?.sol)
  const views = checkedViews(value.views, names, ids)
  const looks = {}
  for (const [id, screen] of Object.entries(value.looks ?? {})) {
    if (String(screen?.source) !== id) fail()
    looks[id] = cleanLook(screen)
  }
  return addGroundView({
    view: Object.hasOwn(flightViews, value.view) ? value.view : 'vol',
    lock: typeof value.lock === 'string' && Object.hasOwn(flightViews, value.lock) ? value.lock : null,
    pins: [...new Set(Array.isArray(value.pins) ? value.pins : [])].filter(
      (id) => ids.has(id) && Object.values(views).some((view) => view[id])
    ),
    looks,
    views
  })
}

export const onSurface = (kind) => ['ground', 'gravlev', 'boat'].includes(kind)
const alarm = (state) => state === 'minor' || state === 'major'
// Moment du vol, d’après les mesures. Change seulement ce qui est affiché.
export function flightWatch({ now = () => performance.now(), calm = 20000, dwell = 4000 } = {}) {
  let view = 'vol'
  let since = -Infinity
  let danger = -Infinity
  let impact
  return (data) => {
    const t = now()
    const signals = data?.systems?.signals
    if (alarm(signals?.missile) || alarm(signals?.hit)) danger = t
    const id = data?.impact?.id
    if (id != null && id !== impact) danger = t
    impact = id ?? impact
    const drive = data?.systems?.quantum?.state
    const height = data?.approach?.radar ?? data?.radarAltitude
    const wanted = !data
      ? view
      : onSurface(data.kind)
        ? 'sol'
          : t - danger < calm
        ? 'combat'
        : drive === 'align' || drive === 'travel'
          ? 'saut'
          : data.indicators?.gear === true || (Number.isFinite(height) && height < 300)
            ? 'approche'
            : 'vol'
    // Une mesure qui hésite ne doit pas faire clignoter le tableau. Un tir passe tout de suite.
    // Monter dans un véhicule terrestre ou en descendre est sans ambiguïté.
    if (wanted !== view && ([wanted, view].includes('sol') || wanted === 'combat' || t - since >= dwell)) {
      view = wanted
      since = t
    }
    return view
  }
}
