import { pilotLayout } from './pilot.js'
import { sectors } from './shields.js'
import { addGroundView, originalModules, showModules } from './modules.js'
import { bar, cardPanels, decimal, figure, finite, heat, line, node, percent, put, shortFaces, trendText, whole } from './cards.js'
import { starFleetCard } from './starfleet.js'
import { waitingCard } from './timers.js'
import { miningCard } from './mining.js'
import { driveCard, driveKeysCard } from './drive.js'

// Les identifiants suivent ceux du poste pilote et sont enregistrés dans les profils.
export const tableauReadings = [
  ['Voyants', 'system'],
  ['Saut quantique', 'orbit'],
  ['Armement', 'target'],
  ['Contrat suivi', 'cargo'],
  ['Journal de vol', 'clock'],
  ['Vitesse et boost', 'vtol'],
  ['Mesures de vol', 'nav'],
  ['Roue de commandes', 'orbit'],
  ['État des boucliers', 'shield'],
  ['Force G', 'pilot'],
  ['Altitude', 'nav'],
  ['Cap', 'nav'],
  ['Hauteur du sol', 'gear'],
  ['Vitesse verticale', 'vtol'],
  ['Lieu', 'nav'],
  ['Carburant', 'fuel'],
  ['Serveur', 'com'],
  ['Recherche et loi', 'lock'],
  ['Aides au vol', 'pilot'],
  ['Star Fleet', 'cargo'],
  ['Conduite', 'turbine'],
  ['Commandes du véhicule', 'system'],
  ['En attente', 'clock'],
  ['Minage', 'target']
]

// Le tableau reprend les mécanismes du poste pilote avec un habillage plus dense.
export const pilotFrame = (detail) => detail?.bezel === 'pilot' || detail?.bezel === 'tableau'

export function tableauLayout(theme = 'auto') {
  const layout = pilotLayout(theme)
  const screen = (source) => ({
    source,
    mfdKeys: [...new Set([source, 19, 26, 31])].slice(0, 3),
    color: 'blue',
    style: 'Arc'
  })
  const strip = { x: 0, y: 0, w: 100, h: 8.4 }
  const wide = [
    { x: 0, w: 24.4 },
    { x: 25.4, w: 48.2 },
    { x: 74.6, w: 25.4 }
  ].map((box) => ({ ...box, y: 9.6, h: 74 }))
  const row = Array.from({ length: 6 }, (_, i) => ({
    x: i * 16.8,
    y: 85,
    w: 16,
    h: 15
  }))
  // « Verrous » passe en dernier : la page Vol s’en passe sans décaler les autres commandes.
  layout.pages = layout.pages.map((page) => [
    ...page.filter((b) => b.symbol !== 'lock'),
    ...page.filter((b) => b.symbol === 'lock')
  ])
  layout.details.forEach((detail, page) => {
    detail.bezel = 'tableau'
    detail.screens = [25, ...[[], [31, 14, 19], [4, 20, 24]][page]].map(screen)
    detail.boxes = [...row, strip, ...wide]
    layout.pages[page].forEach((button) => (button.mechanism = 'key'))
  })
  const flight = layout.details[0]
  layout.pages[0] = layout.pages[0].filter((b) => b.symbol !== 'lock')
  flight.modules = originalModules()
  showModules(flight, layout.pages[0].length)
  // La vue « Approche » de la première page remplace l’ancienne page du même nom.
  layout.pages.splice(1, 1)
  layout.details.splice(1, 1)
  return layout
}

// Première page du tableau avant les modules. Laissée telle quelle par le joueur, elle
// prend la nouvelle disposition ; une page retouchée ne change pas.
const formerSources = [25, 30, 31, 19, 26, 23, 27, 28, 29, 32]
const formerBoxes = [
  [0, 0, 100, 8.4],
  [0, 9.6, 21, 26.6],
  [0, 37.4, 21, 38.6],
  [22, 9.6, 54, 66.4],
  [77, 9.6, 23, 36.4],
  [77, 47.2, 23, 28.8],
  [0, 77.2, 21, 22.8],
  [22, 77.2, 26.5, 22.8],
  [49.5, 77.2, 26.5, 22.8],
  [92.6, 89, 7.4, 11]
]
export function adoptModules(layout) {
  for (const page of layout.details) if (page.modules) page.modules = addGroundView(page.modules)
  const detail = layout.details[0]
  const count = layout.pages[0].length
  if (detail.bezel !== 'tableau' || detail.modules || count !== 5) return
  const same = (box, [x, y, w, h]) =>
    !box.locked && [box.x - x, box.y - y, box.w - w, box.h - h].every((gap) => Math.abs(gap) < 0.01)
  const key = (i) => [77 + (i % 3) * 7.8, i < 3 ? 77.2 : 89, 7.4, 11]
  if (
    detail.hidden?.length ||
    detail.screens?.length !== formerSources.length ||
    !detail.screens.every((h, i) => h.source === formerSources[i] && !h.tint && !h.caption && !h.silhouette) ||
    !detail.boxes.every((box, i) => same(box, i < count ? key(i) : formerBoxes[i - count]))
  )
    return
  detail.modules = originalModules()
  showModules(detail, count)
}

export const signalNames = {
  power: ['ALIM', 'Alimentation'],
  weapons: ['ARMES', 'Armes'],
  thrusters: ['PROP', 'Propulseurs'],
  shields: ['BOUCL', 'Boucliers'],
  cooling: ['REFR', 'Refroidissement'],
  quantum: ['QUANT', 'Moteur quantique'],
  radar: ['RADAR', 'Radar'],
  proximity: ['PROX', 'Proximité'],
  hit: ['IMPACT', 'Impact'],
  missile: ['MISSILE', 'Missile en approche']
}
export const alarmed = (state) => state === 'minor' || state === 'major'
// Voyant missile du jeu : « mineur » pour un simple verrouillage, « majeur » quand le missile est tiré.
export const missileFired = (signals) => signals?.missile === 'major'

export const demoSystems = {
  signals: {
    power: 'ok',
    weapons: 'ok',
    thrusters: 'ok',
    shields: 'ok',
    cooling: 'ok',
    quantum: 'ok',
    radar: 'ok',
    proximity: 'off',
    hit: 'off',
    missile: 'off'
  },
  master: 'NAV',
  shaker: 0,
  boost: { engaged: false, critical: false },
  assists: {
    coupled: true,
    stability: true,
    gsafe: true,
    gravity: true,
    cruise: false,
    limiter: false,
    proximity: true
  },
  gforce: { value: 1.2, peak: 5.1 },
  quantum: {
    state: 'travel',
    spool: 1,
    calibration: 1,
    eta: 134,
    distance: 18.4e9,
    total: 51e9
  },
  arms: {
    group: 'Toutes les armes',
    items: [
      { name: 'Badger CF-227', ready: true, active: true },
      { name: 'Badger CF-227', ready: true, active: true },
      { name: 'Panther CF-337', ready: false, active: true }
    ],
    decoys: 24,
    noise: 5
  }
}
export const demoMission = {
  place: 'Stanton › Hurston',
  destination: 'Port Tressler',
  armistice: false,
  law: 'UEE',
  crime: 0,
  server: { fps: 28, ping: 41, loss: 0, shard: 'EU 010' },
  contract: {
    title: 'Livraison prioritaire',
    objective: 'Déposer la caisse au dépôt 12',
    completed: 3,
    total: 5,
    endsAt: null
  }
}
export const demoJournal = [
  ['21:07', 'Saut quantique engagé'],
  ['21:04', 'Train rentré'],
  ['21:03', 'Réacteurs allumés'],
  ['21:02', 'À bord']
].map(([time, label]) => ({ time, label }))

export function distanceText(metres) {
  if (!finite(metres) || metres < 0) return '—'
  for (const [size, unit] of [
    [1e9, 'Gm'],
    [1e6, 'Mm'],
    [1e3, 'km']
  ])
    if (metres >= size) return decimal(metres / size) + ' ' + unit
  return whole.format(metres) + ' m'
}
export function countdown(seconds) {
  if (!finite(seconds) || seconds < 0) return '—'
  const total = Math.ceil(seconds)
  const pair = (n) => String(n).padStart(2, '0')
  const hours = Math.floor(total / 3600)
  return (hours ? hours + ':' : '') + pair(Math.floor(total / 60) % 60) + ':' + pair(total % 60)
}

// Le journal reste en mémoire dans la fenêtre. Rien n’est écrit sur le disque.
export function flightJournal(clock = () => new Date()) {
  let entries = [],
    last = null
  const add = (label) => {
    const at = clock()
    const time = [at.getHours(), at.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
    entries = [{ time, label }, ...entries].slice(0, 30)
  }
  return {
    get entries() {
      return entries
    },
    clear() {
      entries = []
      last = null
    },
    push(data) {
      if (!data || data.status !== 'Flux actif') {
        last = null
        return
      }
      const now = {
        model: data.model,
        gear: data.indicators?.gear,
        reactors: data.indicators?.reactors,
        landed: data.approach?.landed,
        quantum: data.systems?.quantum?.state,
        missile: missileFired(data.systems?.signals),
        impact: data.impact?.id,
        stall: data.stalling === true,
        boost: data.systems?.boost?.critical,
        shields: Number.isFinite(data.shield) ? data.shield <= 0.25 : undefined
      }
      const before = last
      last = now
      if (!before || before.model !== now.model) return add('À bord')
      const turned = (key, value) => before[key] === !value && now[key] === value
      if (turned('reactors', true)) add('Réacteurs allumés')
      if (turned('reactors', false)) add('Réacteurs coupés')
      if (turned('gear', true)) add('Train sorti')
      if (turned('gear', false)) add('Train rentré')
      if (turned('landed', true)) add('Vaisseau posé')
      if (turned('landed', false)) add('Vaisseau en vol')
      if (turned('shields', true)) add('Boucliers faibles')
      if (turned('missile', true)) add('Missile en approche')
      if (turned('stall', true)) add('Risque de décrochage')
      if (turned('boost', true)) add('Boost critique')
      if (now.impact != null && now.impact !== before.impact) add('Impact')
      if (before.quantum && now.quantum && before.quantum !== now.quantum) {
        if (now.quantum === 'align') add('Alignement quantique')
        if (now.quantum === 'travel') add('Saut quantique engagé')
        if (before.quantum === 'travel') add('Fin du saut quantique')
      }
    }
  }
}

// Une seule ligne : l’état général, puis seulement ce qui demande attention.
function alertStrip(root, { onTest, flags }) {
  root.classList.add('tabAlert')
  const state = node('strong', '', root)
  state.setAttribute('role', 'alert')
  const list = node('div', 'tabIssues', root)
  const stock = node('span', 'tabStock', root)
  if (onTest) {
    const test = node('button', 'tabTest', root)
    test.textContent = 'Essayer l’alerte missile'
    test.onclick = onTest
  }
  let drawn
  return (data) => {
    const signals = data?.systems?.signals
    const values = Object.values(signals ?? {})
    const missile = missileFired(signals)
    const fire = missile || alarmed(signals?.hit)
    const extra = (flags?.() ?? []).filter((flag) => flag !== 'Missile en approche')
    const issues = [
      ...Object.entries(signalNames)
        .filter(([key]) => key !== 'missile' && alarmed(signals?.[key]))
        .map(([key, [, full]]) => ({ text: full, state: signals[key] })),
      ...extra.map((text) => ({ text, state: text === 'Risque de décrochage' ? 'major' : 'minor' }))
    ].filter(({ text }, i, all) => all.findIndex((other) => other.text === text) === i)
    const level = fire || values.includes('major') || issues.some((issue) => issue.state === 'major')
      ? 'major'
      : issues.length
        ? 'minor'
        : values.some(Boolean)
          ? 'ok'
          : 'unknown'
    root.dataset.state = level
    put(
      state,
      missile
        ? 'Missile en approche'
        : fire
          ? 'Sous le feu'
          : {
              major: 'Alerte',
              minor: 'À surveiller',
              ok: 'Systèmes nominaux',
              unknown: 'Sans donnée'
            }[level]
    )
    const arms = fire ? data?.systems?.arms : null
    put(
      stock,
      finite(arms?.decoys) && finite(arms?.noise) ? arms.decoys + ' leurres · ' + arms.noise + ' bruits' : ''
    )
    const key = JSON.stringify(issues)
    if (key === drawn) return
    drawn = key
    list.replaceChildren()
    for (const issue of issues) {
      const chip = node('span', '', list)
      chip.dataset.state = issue.state
      chip.textContent = issue.text
    }
  }
}

const drive = {
  off: 'Éteint',
  idle: 'Prêt',
  align: 'Alignement',
  travel: 'En route',
  cooldown: 'Refroidissement'
}
function quantumPanel(root) {
  const state = node('em', 'tabState', root)
  const place = node('strong', 'tabTitle', root)
  const eta = node('div', 'tabBig warm', root)
  const level = bar(root, 'warm')
  const distance = line(root, 'Distance restante')
  const aligned = line(root, 'Alignement')
  aligned.parentNode.dataset.extra = ''
  // Le jeu ne donne que la distance restante : le début du saut sert de repère.
  let start = null
  return (data) => {
    const q = data?.systems?.quantum
    if (q?.state !== 'travel') start = null
    else if (finite(q.distance)) start = Math.max(start ?? q.total ?? 0, q.distance)
    put(state, drive[q?.state] ?? '—')
    const moving = q?.state === 'travel' || q?.state === 'align'
    place.setAttribute('translate', data?.mission?.destination ? 'no' : 'yes')
    put(place, data?.mission?.destination || (moving ? 'Destination non affichée' : 'Aucune destination'))
    put(eta, q?.state === 'travel' ? countdown(q.eta) : q?.state === 'align' ? percent(q.spool) : '—')
    level(
      q?.state === 'travel'
        ? start && finite(q.distance)
          ? 1 - q.distance / start
          : null
        : moving
          ? q.calibration
          : null
    )
    put(distance, q?.state === 'travel' ? distanceText(q.distance) : '—')
    put(aligned, moving ? percent(q.calibration) : '—')
  }
}

function armsPanel(root) {
  const group = node('em', 'tabState', root)
  group.translate = false
  const list = node('div', 'tabList', root)
  const stock = node('div', 'tabPair', root)
  const decoys = line(stock, 'Leurres')
  const noise = line(stock, 'Bruit')
  let drawn = ''
  return (data) => {
    const arms = data?.systems?.arms
    put(group, arms?.group || '—')
    put(decoys, finite(arms?.decoys) ? String(arms.decoys) : '—')
    put(noise, finite(arms?.noise) ? String(arms.noise) : '—')
    const key = JSON.stringify(arms?.items ?? null)
    if (key === drawn) return
    drawn = key
    list.replaceChildren()
    if (!arms?.items?.length) {
      node('span', 'tabEmpty', list).textContent = arms ? 'Aucune arme' : 'Sans donnée'
      return
    }
    // Les armes du groupe actif d’abord, puis les autres.
    for (const item of [...arms.items].sort((a, b) => Number(b.active) - Number(a.active))) {
      const row = node('div', 'tabRow', list)
      row.dataset.ready = String(item.ready)
      const name = node('span', '', row)
      name.translate = false
      name.textContent = item.name
      node('small', '', row).textContent = item.ready ? 'Prête' : 'Indisponible'
    }
  }
}

function contractPanel(root) {
  const left = node('em', 'tabState warm', root)
  const title = node('strong', 'tabTitle', root)
  const goal = node('p', 'tabGoal', root)
  const level = bar(root, 'warm')
  const count = line(root, 'Objectifs')
  return (data) => {
    const contract = data?.mission?.contract
    title.setAttribute('translate', contract ? 'no' : 'yes')
    goal.setAttribute('translate', contract ? 'no' : 'yes')
    // Un écran réseau ne reçoit pas le contrat : le dire plutôt que d’annoncer son absence.
    const hidden = data && data.mission === undefined
    put(title, contract?.title || (hidden ? 'Visible sur le PC de jeu' : 'Aucun contrat suivi'))
    put(
      goal,
      contract
        ? contract.objective || ''
        : hidden
          ? ''
          : 'Suis un contrat dans le mobiGlas pour l’afficher ici.'
    )
    put(left, contract?.endsAt ? countdown(Math.max(0, (contract.endsAt - Date.now()) / 1000)) : '')
    level(contract?.total ? contract.completed / contract.total : null)
    put(count, contract?.total ? contract.completed + ' / ' + contract.total : '—')
  }
}

function journalPanel(root, { journal }) {
  const list = node('div', 'tabList', root)
  let drawn
  return () => {
    const entries = journal()
    if (entries === drawn) return
    drawn = entries
    list.replaceChildren()
    if (!entries.length) node('span', 'tabEmpty', list).textContent = 'Aucun événement'
    for (const { time, label } of entries) {
      const row = node('div', 'tabEvent', list)
      node('small', '', row).textContent = time
      node('span', '', row).textContent = label
    }
  }
}

function speedPanel(root) {
  const mode = node('em', 'tabState', root)
  const show = figure(root, 'm/s')
  const boost = line(root, 'Boost')
  const level = bar(root)
  return (data) => {
    put(mode, data?.systems?.master ?? '')
    show(finite(data?.speed) ? whole.format(data.speed) : '—')
    put(boost, percent(data?.boost))
    level(data?.boost)
    root.lastChild.dataset.tint = data?.systems?.boost?.critical ? 'bad' : ''
  }
}

function measuresPanel(root) {
  root.classList.add('tabCells')
  const cell = (label, unit, second) => {
    const box = node('div', 'tabCell', root)
    node('span', '', box).textContent = label
    const value = node('div', 'tabValue', box)
    const number = node('b', '', value)
    node('small', '', value).textContent = unit
    return [number, second ? line(box, second) : node('div', 'tabLine', box)]
  }
  const [sea, radar] = cell('Alt. mer', 'm', 'Radar')
  const [climb, trend] = cell('Verticale', 'm/s')
  const [force, peak] = cell('Force G', 'G', 'Pic')
  const [gear, vtol] = cell('Train', '', 'VTOL')
  return (data) => {
    put(sea, finite(data?.altitude) ? whole.format(data.altitude) : '—')
    const height = data?.approach?.radar ?? data?.radarAltitude
    put(radar, finite(height) ? whole.format(height) + ' m' : '—')
    const rate = data?.verticalSpeed
    put(climb, finite(rate) ? (rate > 0 ? '+' : '') + decimal(rate) : '—')
    put(trend, !finite(rate) ? '' : rate > 0.5 ? 'Montée' : rate < -0.5 ? 'Descente' : 'Stable')
    const g = data?.systems?.gforce
    put(force, finite(g?.value) ? decimal(g.value) : '—')
    put(peak, finite(g?.peak) ? decimal(g.peak) : '—')
    const down = data?.indicators?.gear
    put(gear, down === true ? 'Sorti' : down === false ? 'Rentré' : '—')
    const lift = data?.indicators?.vtol
    put(vtol, lift === true ? 'Oui' : lift === false ? 'Non' : '—')
  }
}

function wheelPanel(root, { onWheel, icon }) {
  const button = node('button', 'tabWheel', root)
  button.innerHTML = icon('orbit')
  node('span', '', button).textContent = 'Roue'
  button.title = 'Ouvrir la roue de commandes'
  button.disabled = !onWheel
  if (onWheel) button.onclick = onWheel
  return () => {}
}

const metres = (v) => (finite(v) ? whole.format(v) : '—')
function shieldPanel(root) {
  const total = node('em', 'tabState', root)
  const faces = node('div', 'tabFaces', root)
  const hull = line(root, 'Coque')
  const level = bar(root)
  let drawn = -1
  return (data) => {
    const count = data?.faceCount ?? 0
    const values = data?.faces ?? []
    const global = data?.shield ?? (count === 1 ? values[0] : null)
    put(total, percent(global))
    const weakest = Math.min(...values.filter(finite), finite(global) ? global : 1)
    total.dataset.heat = heat(global)
    root.dataset.heat = weakest <= 0.25 ? 'bad' : ''
    if (count !== drawn) {
      drawn = count
      faces.replaceChildren()
      const names = sectors(count)
      if (!names.length) node('span', 'tabEmpty', faces).textContent = 'Sans donnée'
      for (const { name, index } of names) line(faces, name, count > 1 ? shortFaces[index] : '')
    }
    sectors(count).forEach(({ index }, i) => {
      const row = faces.children[i]
      row.dataset.heat = heat(values[index])
      put(row.lastChild, percent(values[index]))
    })
    put(hull, percent(data?.health))
    root.lastChild.dataset.tint = heat(data?.health)
    level(data?.health)
  }
}
function forcePanel(root) {
  const show = figure(root, 'G')
  const peak = line(root, 'Pic')
  return (data) => {
    const g = data?.systems?.gforce
    show(finite(g?.value) ? decimal(g.value) : '—')
    put(peak, finite(g?.peak) ? decimal(g.peak) : '—')
  }
}
function altitudePanel(root) {
  const show = figure(root, 'm')
  return (data) => {
    const high = data?.altitude
    if (finite(high) && Math.abs(high) >= 1e5) show(whole.format(high / 1000), 'km')
    else show(metres(high), finite(high) ? 'm' : 'Hors portée')
  }
}
function headingPanel(root) {
  const show = figure(root, '')
  return (data) => {
    const heading = finite(data?.heading) ? Math.round(((data.heading % 360) + 360) % 360) % 360 : null
    show(
      heading === null ? '—' : String(heading).padStart(3, '0') + '°',
      heading === null ? '' : ['Nord', 'Nord-est', 'Est', 'Sud-est', 'Sud', 'Sud-ouest', 'Ouest', 'Nord-ouest'][Math.round(heading / 45) % 8]
    )
  }
}
function groundPanel(root) {
  const trend = node('em', 'tabState', root)
  const show = figure(root, 'm')
  const level = bar(root)
  const gear = line(root, 'Train')
  return (data) => {
    const height = data?.approach?.radar ?? data?.radarAltitude
    show(finite(height) ? metres(height) : '—', finite(height) ? 'm' : 'Hors portée')
    level(finite(height) ? height / 300 : null)
    put(trend, trendText(data?.verticalSpeed))
    const down = data?.indicators?.gear
    put(gear, down === true ? 'Sorti' : down === false ? 'Rentré' : '—')
  }
}
function climbPanel(root) {
  const trend = node('em', 'tabState', root)
  const show = figure(root, 'm/s')
  return (data) => {
    const rate = data?.verticalSpeed
    show(finite(rate) ? (rate > 0 ? '+' : '') + decimal(rate).replace('-', '−') : '—')
    put(trend, trendText(rate))
  }
}
function placePanel(root) {
  const title = node('strong', 'tabTitle', root)
  const destination = line(root, 'Destination')
  const zone = line(root, 'Zone d’armistice')
  return (data) => {
    const mission = data?.mission
    title.setAttribute('translate', mission?.place ? 'no' : 'yes')
    destination.setAttribute('translate', mission?.destination ? 'no' : 'yes')
    // Un écran réseau ne reçoit pas le lieu.
    put(title, mission?.place || (data && mission === undefined ? 'Visible sur le PC de jeu' : 'Lieu inconnu'))
    put(destination, mission?.destination || '—')
    put(zone, mission?.armistice === true ? 'Oui' : mission?.armistice === false ? 'Non' : '—')
  }
}
function fuelPanel(root) {
  const tank = (label) => {
    const value = line(root, label)
    const level = bar(root)
    const track = root.lastChild
    return (v) => {
      put(value, percent(v))
      track.dataset.tint = finite(v) && v <= 0.15 ? 'bad' : finite(v) && v <= 0.4 ? 'warm' : ''
      level(v)
    }
  }
  const hydrogen = tank('Hydrogène')
  const quantum = tank('Quantique')
  return (data) => {
    hydrogen(data?.hydrogen)
    quantum(data?.quantum)
  }
}

function serverPanel(root) {
  const shard = node('em', 'tabState', root)
  shard.translate = false
  const show = figure(root, 'images/s')
  const ping = line(root, 'Latence')
  const loss = line(root, 'Pertes')
  const hint = node('p', 'tabGoal', root)
  return (data) => {
    const server = data?.mission?.server
    put(shard, server?.shard || '')
    show(finite(server?.fps) ? whole.format(server.fps) : '—')
    root.querySelector('.tabBig').dataset.heat = !finite(server?.fps) ? '' : server.fps < 10 ? 'bad' : server.fps < 20 ? 'warm' : ''
    // Sans ces mesures, la place revient à l’explication.
    for (const value of [ping, loss]) value.parentNode.hidden = !server
    put(ping, finite(server?.ping) ? whole.format(server.ping) + ' ms' : '—')
    put(loss, finite(server?.loss) ? decimal(server.loss) + ' %' : '—')
    // Le jeu n’envoie ces mesures que si cette option est active.
    put(
      hint,
      server
        ? ''
        : data && data.mission === undefined
          ? 'Visible sur le PC de jeu'
          : 'Active « Game Telemetry Debug Info » dans les options du jeu.'
    )
  }
}
function lawPanel(root) {
  const law = node('em', 'tabState', root)
  const state = node('strong', 'tabTitle', root)
  const zone = line(root, 'Zone d’armistice')
  return (data) => {
    const mission = data?.mission
    const crime = mission?.crime
    law.setAttribute('translate', mission?.law ? 'no' : 'yes')
    put(law, mission?.law || (mission?.place ? 'Hors juridiction' : ''))
    root.dataset.heat = crime > 0 ? 'bad' : ''
    put(
      state,
      data && mission === undefined
        ? 'Visible sur le PC de jeu'
        : !finite(crime)
          ? 'Sans donnée'
          : crime
            ? 'CrimeStat ' + crime
            : 'Non recherché'
    )
    put(zone, mission?.armistice === true ? 'Oui' : mission?.armistice === false ? 'Non' : '—')
  }
}
const assistNames = {
  coupled: 'Vol couplé',
  stability: 'Stabilité',
  gsafe: 'Protection G',
  gravity: 'Gravité',
  cruise: 'Croisière',
  limiter: 'Limiteur',
  proximity: 'Proximité'
}
function assistPanel(root) {
  const list = node('div', 'tabFaces', root)
  const rows = Object.entries(assistNames).map(([key, name]) => [key, line(list, name)])
  return (data) => {
    const aids = data?.systems?.assists
    for (const [key, value] of rows) {
      const on = aids?.[key]
      put(value, on === true ? 'Oui' : on === false ? 'Non' : '—')
      value.parentNode.dataset.on = String(on ?? '')
    }
  }
}

const panels = {
  25: alertStrip,
  26: quantumPanel,
  27: armsPanel,
  28: contractPanel,
  29: journalPanel,
  30: speedPanel,
  31: measuresPanel,
  32: wheelPanel,
  33: shieldPanel,
  34: forcePanel,
  35: altitudePanel,
  36: headingPanel,
  37: groundPanel,
  38: climbPanel,
  39: placePanel,
  40: fuelPanel,
  41: serverPanel,
  42: lawPanel,
  43: assistPanel,
  44: starFleetCard,
  45: driveCard,
  46: driveKeysCard,
  47: waitingCard,
  48: miningCard
}
// Une carte trop petite pour son contenu l’allège par paliers (data-tight dans tableau.css)
// au lieu de le couper. Vaut pour toute taille, police ou langue.
const fitting = new Set()
const sizes = globalThis.ResizeObserver
  ? new ResizeObserver((entries) => {
      if (!fitting.size) requestAnimationFrame(fitAll)
      for (const { target } of entries) fitting.add(target.closest('.tabPanel'))
    })
  : null
function fitAll() {
  for (const root of fitting) {
    if (!root?.isConnected) continue
    delete root.dataset.tight
    for (let level = 1; level <= 4 && root.scrollHeight > root.clientHeight + 1; level++) root.dataset.tight = level
  }
  fitting.clear()
}
export function tableauInstrument(root, source, options) {
  root.classList.add('tabPanel')
  const update = (panels[source] ?? cardPanels[source])(root, options)
  for (const el of [root, ...root.children]) sizes?.observe(el)
  return update
}
