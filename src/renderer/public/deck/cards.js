import { approach } from './approach.js'
import { sectors } from './shields.js'
import { autonomy, clockText, consumption, powerNames } from './measures.js'
import { flightSlope } from './workshop.js'

// Cartes du tableau de vol. Les anciens écrans du Deck y prennent la même forme que les
// modules : titre en haut à gauche, état en haut à droite, un chiffre lisible, puis le détail.
export const finite = Number.isFinite
export const whole = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
export const decimal = (value, digits = 1) => value.toFixed(digits).replace('.', ',')

export const node = (tag, name, parent) => {
  const el = document.createElement(tag)
  if (name) el.className = name
  parent?.append(el)
  return el
}
// N’écrire que les changements évite de relancer la traduction à chaque trame.
export const put = (el, text) => {
  if ((globalThis.liraEnglish?.source(el) ?? el.textContent) !== text) el.textContent = text
}
export function bar(parent, tint) {
  const track = node('div', 'tabBar', parent)
  if (tint) track.dataset.tint = tint
  const fill = node('i', '', track)
  return (value) => {
    track.classList.toggle('unknown', !finite(value))
    fill.style.transform = 'scaleX(' + (finite(value) ? Math.min(1, Math.max(0, value)) : 0) + ')'
  }
}
// `short` remplace le nom quand la carte est étroite.
export function line(parent, label, short) {
  const row = node('div', 'tabLine', parent)
  const name = node('span', '', row)
  name.textContent = label
  if (short) {
    name.className = 'tabLong'
    node('span', 'tabShort', row).textContent = short
  }
  return node('b', '', row)
}
export const percent = (v) => (finite(v) ? Math.round(v * 100) + ' %' : '—')

export const heat = (v) => (!finite(v) ? '' : v <= 0.25 ? 'bad' : v <= 0.5 ? 'warm' : '')
export const trendText = (rate) => (!finite(rate) ? '' : rate > 0.5 ? 'Montée' : rate < -0.5 ? 'Descente' : 'Stable')
// Un seul chiffre, lisible de loin.
export function figure(root, unit) {
  const big = node('div', 'tabBig', root)
  const value = node('b', '', big)
  const suffix = node('small', '', big)
  suffix.textContent = unit
  return (text, note = unit) => {
    put(value, text)
    put(suffix, note)
    // Place prise par le texte : un long nombre rétrécit au lieu de sortir de la carte.
    big.style.setProperty('--span', (0.9 * text.length + 0.28 * note.length + 0.2).toFixed(2))
  }
}

const drawing = (parent, name, box, content) => {
  const holder = node('div', name, parent)
  holder.innerHTML = '<svg viewBox="' + box + '" fill="none" aria-hidden="true">' + content + '</svg>'
  return holder.firstChild
}
const headingText = (v) => (finite(v) ? String(((Math.round(v) % 360) + 360) % 360).padStart(3, '0') + '°' : '—')
const speedText = (v) => (finite(v) ? whole.format(v) + ' m/s' : '—')
export const signed = (v, unit) =>
  finite(v) ? (v > 0 ? '+' : '') + decimal(v).replace('-', '−') + (unit === '°' ? '' : ' ') + unit : '—'
const altitudeText = (v) =>
  !finite(v) ? '—' : Math.abs(v) >= 1e5 ? whole.format(v / 1000) + ' km' : whole.format(v) + ' m'
const gearText = (down) => (down === true ? 'Sorti' : down === false ? 'Rentré' : '—')

// Cadran : la valeur est écrite dans le dessin, elle ne peut donc ni glisser ni le recouvrir.
export function dial(root, unit) {
  root.classList.add('tabDialCard')
  const at = (angle, radius) => {
    const a = (angle * Math.PI) / 180
    return (radius * Math.sin(a)).toFixed(1) + ' ' + (-radius * Math.cos(a)).toFixed(1)
  }
  const arc = 'M' + at(-120, 86) + 'A86 86 0 1 1 ' + at(120, 86)
  let marks = ''
  for (let i = 0; i <= 40; i++)
    marks += 'M' + at(-120 + i * 6, 76) + 'L' + at(-120 + i * 6, i % 10 ? 72 : 67)
  const svg = drawing(
    root,
    'tabDial',
    '-94 -94 188 146',
    '<path class="tabTrack" d="' +
      arc +
      '" stroke-width="10"/><path class="tabLevel" d="' +
      arc +
      '" stroke="currentColor" stroke-width="10" pathLength="100"/><path class="tabMarks" d="' +
      marks +
      '" stroke="currentColor"/><text y="14"></text><text class="tabUnit" y="40"></text>'
  )
  const level = svg.querySelector('.tabLevel')
  const [value, suffix] = svg.querySelectorAll('text')
  suffix.textContent = unit
  const detail = node('div', 'tabDetail', root)
  const show = (text, ratio, tint = '') => {
    put(value, text)
    value.style.fontSize = (text.length > 5 ? 28 : text.length > 3 ? 38 : 52) + 'px'
    const known = finite(ratio) && ratio > 0
    level.setAttribute('visibility', known ? 'visible' : 'hidden')
    level.setAttribute('stroke-dasharray', (known ? Math.min(1, ratio) * 100 : 0) + ' 101')
    svg.dataset.heat = tint
  }
  return [show, detail]
}
export const low = (v) => (!finite(v) ? '' : v <= 0.15 ? 'bad' : v <= 0.4 ? 'warm' : '')

function tankCard(key, label, read) {
  return (root) => {
    const [show, detail] = dial(root, '%')
    const second = line(detail, label)
    return (data) => {
      const value = data?.[key]
      show(finite(value) ? String(Math.round(value * 100)) : '—', value, low(value))
      put(second, read(data))
    }
  }
}
function accelerationCard(root) {
  const show = figure(root, 'm/s²')
  const speed = line(root, 'Vitesse')
  const boost = line(root, 'Réserve boost')
  const level = bar(root)
  return (data) => {
    const value = data?.acceleration
    show(finite(value) ? (value > 0 ? '+' : '') + decimal(value).replace('-', '−') : '—')
    put(speed, speedText(data?.speed))
    put(boost, percent(data?.boost))
    level(data?.boost)
  }
}
function airspeedCard(root) {
  const [show, detail] = dial(root, 'm/s')
  const sea = line(detail, 'Altitude')
  const climb = line(detail, 'Vitesse verticale')
  const heading = line(detail, 'Cap')
  return (data) => {
    const v = data?.speed
    show(finite(v) ? whole.format(v) : '—', finite(v) ? v / (v > 400 ? 2000 : 400) : null)
    put(sea, altitudeText(data?.altitude))
    put(climb, signed(data?.verticalSpeed, 'm/s'))
    put(heading, headingText(data?.heading))
  }
}

function shieldRing(root) {
  const total = node('em', 'tabState', root)
  root.classList.add('tabDialCard')
  const svg = drawing(root, 'tabDial tabRing', '-150 -150 300 300', '')
  const detail = node('div', 'tabDetail', root)
  const hull = line(detail, 'Coque')
  const level = bar(detail)
  let drawn = -1
  return (data) => {
    const count = data?.faceCount ?? 0
    const parts = sectors(count)
    const all = data?.shield ?? (count === 1 ? data?.faces?.[0] : null)
    if (count !== drawn) {
      drawn = count
      // Les pourcentages se lisent à l’intérieur de l’anneau, jamais par-dessus.
      const spots = [
        [0, -90],
        [0, 107],
        [-91, 8],
        [91, 8]
      ]
      svg.innerHTML =
        parts
          .map(
            ({ index, angle, arc }) =>
              '<g><path class="tabTrack" d="' +
              arc +
              '" stroke-width="14" transform="rotate(' +
              angle +
              ')"/><path class="tabLevel" d="' +
              arc +
              '" stroke="currentColor" stroke-width="14" pathLength="100" transform="rotate(' +
              angle +
              ')"/>' +
              (count > 1 ? '<text class="tabFace" x="' + spots[index][0] + '" y="' + spots[index][1] + '"></text>' : '') +
              '</g>'
          )
          .join('') +
        (parts.length ? '' : '<circle class="tabTrack" r="135" stroke-width="14"/>') +
        '<text class="tabTotal" y="16"></text>'
    }
    parts.forEach(({ index, short }, i) => {
      const group = svg.children[i]
      const value = data?.faces?.[index]
      group.dataset.heat = heat(value)
      const path = group.querySelector('.tabLevel')
      const known = finite(value) && value > 0
      path.setAttribute('visibility', known ? 'visible' : 'hidden')
      path.setAttribute('stroke-dasharray', (known ? Math.min(1, value) * 100 : 0) + ' 101')
      const text = group.querySelector('text')
      if (text) put(text, short + ' ' + (finite(value) ? Math.round(value * 100) : '—'))
    })
    put(svg.lastChild, percent(all))
    put(total, count === 1 ? 'Bulle' : count ? count + ' faces' : '')
    put(hull, percent(data?.health))
    detail.lastChild.dataset.tint = heat(data?.health)
    level(data?.health)
  }
}

// Noms des faces dans une carte étroite.
export const shortFaces = ['Av.', 'Arr.', 'Gau.', 'Dr.']
const shortNames = { coolers: 'Refroid.', generators: 'Génér.' }
// Un voyant par circuit. Le nom suffit : la couleur dit marche ou arrêt, l’info-bulle aussi.
function lamps(root, keys, onTap) {
  const box = node('div', 'tabLamps', root)
  const cells = keys.map((key) => {
    const cell = node(onTap ? 'button' : 'span', '', box)
    cell.dataset.circuit = key
    cell.textContent = shortNames[key] ?? powerNames[key]
    if (onTap) cell.onclick = (event) => event.isTrusted && event.detail === 1 && onTap(key)
    return cell
  })
  return (states) => {
    for (const cell of cells) {
      const on = states?.[cell.dataset.circuit]
      cell.dataset.state = String(on)
      cell.title =
        powerNames[cell.dataset.circuit] + ' · ' + (on === true ? 'En marche' : on === false ? 'Coupé' : 'Inconnu')
    }
  }
}
function circuitCard(root, { power }) {
  const state = node('em', 'tabState', root)
  const show = lamps(root, Object.keys(powerNames), power?.demo ? power.toggle : null)
  root.lastChild.classList.add('tabFill')
  return (data) => {
    const values = Object.keys(powerNames).map((key) => data?.indicators?.[key])
    const off = values.filter((value) => value === false).length
    put(state, !values.some((value) => typeof value === 'boolean') ? '—' : off ? off + (off > 1 ? ' coupés' : ' coupé') : 'Tout en marche')
    show(data?.indicators)
  }
}

// Le jeu transmet seulement marche ou arrêt : aucun niveau n’est inventé.
export const powerKeys = {
  reactors: ['Général', 'power', 'v_power_toggle'],
  engines: ['Moteurs', 'vtol', 'v_power_toggle_thrusters'],
  generators: ['Boucliers', 'shield', 'v_power_toggle_shields'],
  weapons: ['Armes', 'target', 'v_power_toggle_weapons']
}
// Répartition (les « pips »). Ces commandes existent dans le jeu, mais l’Alpha 5.0 ne les
// propose pas encore aux applications. Les touches se montrent seulement quand sa liste les
// contient, et jamais avec un niveau : le jeu ne le transmet pas.
const assign = 'v_engineering_assignment_'
export const pipKeys = {
  weapons: ['Armes', assign + 'weapons_decrease', assign + 'weapons_increase'],
  engines: ['Moteurs', assign + 'engine_decrease', assign + 'engine_increase'],
  shields: ['Boucliers', assign + 'shields_decrease', assign + 'shields_increase']
}
export const pipReset = assign + 'reset'
function pipRow(root, { icon, power }) {
  const box = node('div', 'tabPips', root)
  const keys = []
  const key = (parent, action, label, face) => {
    const button = node('button', '', parent)
    button.type = 'button'
    button.dataset.pip = action
    button.setAttribute('aria-label', label)
    button.innerHTML = face
    button.onclick = (event) => {
      if (event.isTrusted && event.detail === 1) power.press(null, action, button)
    }
    keys.push(button)
  }
  for (const [name, less, more] of Object.values(pipKeys)) {
    const cell = node('div', '', box)
    node('b', '', cell).textContent = name
    key(cell, less, 'Moins d’énergie · ' + name, '−')
    key(cell, more, 'Plus d’énergie · ' + name, icon('plus'))
  }
  const cell = node('div', '', box)
  node('b', '', cell).textContent = 'Égaliser'
  key(cell, pipReset, 'Répartition égale', icon('system'))
  return () => {
    for (const button of keys) button.disabled = !power?.can(button.dataset.pip)
    box.hidden = !power || power.demo || keys.every((button) => button.disabled)
    root.toggleAttribute('data-pips', !box.hidden)
  }
}
function powerCard(root, { icon, power }) {
  const state = node('em', 'tabState', root)
  const box = node('div', 'tabPower', root)
  let armed = null
  let timer
  const release = () => {
    clearTimeout(timer)
    if (armed) delete armed.dataset.armed
    armed = null
  }
  const cells = Object.entries(powerKeys).map(([key, [name, symbol, action]]) => {
    const cell = node('button', '', box)
    cell.type = 'button'
    cell.dataset.power = key
    cell.innerHTML = icon(symbol)
    node('b', '', cell).textContent = name
    node('small', '', cell)
    cell.onclick = (event) => {
      if (!event.isTrusted || event.detail !== 1) return
      // Couper le vaisseau ou ses moteurs en vol demande un deuxième appui.
      const risky = (key === 'reactors' || key === 'engines') && cell.dataset.state !== 'false'
      if (risky && armed !== cell) {
        release()
        armed = cell
        cell.dataset.armed = ''
        put(cell.querySelector('small'), 'Confirmer')
        timer = setTimeout(() => {
          release()
          label(cell)
        }, 3000)
        return
      }
      release()
      label(cell)
      power.press(key, action, cell)
    }
    return cell
  })
  function label(cell) {
    if (cell !== armed)
      put(cell.querySelector('small'), { true: 'En marche', false: 'Coupé' }[cell.dataset.state] ?? '—')
  }
  const rest = lamps(root, ['coolers', 'support', 'gravity', 'sensors'])
  const pips = pipRow(root, { icon, power })
  return (data) => {
    pips()
    const ready = cells.map((cell) => !!power?.can(powerKeys[cell.dataset.power][2]))
    put(state, ready.some(Boolean) ? '' : 'Lecture seule')
    cells.forEach((cell, i) => {
      cell.dataset.state = String(data?.indicators?.[cell.dataset.power])
      cell.disabled = !ready[i]
      if (!ready[i] && cell === armed) release()
      label(cell)
    })
    rest(data?.indicators)
  }
}

function gauges(root, entries) {
  const rows = entries.map(([label, key, tint]) => {
    const row = node('div', 'tabGauge', root)
    const value = line(row, label)
    const level = bar(row)
    return (data) => {
      const v = data?.[key]
      put(value, percent(v))
      row.lastChild.dataset.tint = tint(v)
      level(v)
    }
  })
  return (data) => rows.forEach((row) => row(data))
}
function reserveCard(root) {
  return gauges(root, [
    ['Hydrogène', 'hydrogen', low],
    ['Quantique', 'quantum', low],
    ['Boost', 'boost', low]
  ])
}
function integrityCard(root) {
  const show = gauges(root, [
    ['Coque', 'health', heat],
    ['Boucliers', 'shield', heat]
  ])
  const box = node('div', 'tabFaces', root)
  let drawn = -1
  return (data) => {
    show(data)
    const parts = data?.faceCount > 1 ? sectors(data.faceCount) : []
    if (parts.length !== drawn) {
      drawn = parts.length
      box.replaceChildren()
      for (const { name, index } of parts) line(box, name, shortFaces[index])
    }
    parts.forEach(({ index }, i) => {
      const value = data.faces?.[index]
      box.children[i].dataset.heat = heat(value)
      put(box.children[i].lastChild, percent(value))
    })
  }
}
function upkeepCard(root) {
  root.classList.add('tabSplit')
  const show = gauges(root, [
    ['Coque', 'health', heat],
    ['Boucliers', 'shield', heat],
    ['Boost', 'boost', low]
  ])
  const circuits = lamps(root, Object.keys(powerNames))
  return (data) => {
    show(data)
    circuits(data?.indicators)
  }
}
function diagnosticCard(root, { hull }) {
  root.classList.add('tabDialCard')
  const svg = drawing(root, 'tabDial tabHull', '-126 -122 252 244', hull())
  const detail = node('div', 'tabDetail', root)
  const health = line(detail, 'Coque')
  const shield = line(detail, 'Boucliers')
  const circuits = lamps(detail, ['reactors', 'engines', 'coolers', 'support', 'generators', 'sensors'])
  return (data) => {
    svg.dataset.heat = heat(data?.health)
    put(health, percent(data?.health))
    put(shield, percent(data?.shield))
    circuits(data?.indicators)
  }
}

function rangeCard(root, { fuel }) {
  const tank = node('em', 'tabState', root)
  const show = figure(root, 'min')
  const svg = drawing(root, 'tabCurve', '0 0 200 60', '<polyline stroke="currentColor" stroke-width="2"/>')
  svg.setAttribute('preserveAspectRatio', 'none')
  const rate = line(root, 'Consommation')
  const quantum = line(root, 'Quantique')
  quantum.parentNode.dataset.extra = ''
  return (data) => {
    const series = fuel()
    const minutes = autonomy(series)
    const used = consumption(series)
    put(tank, 'H₂ ' + percent(data?.hydrogen))
    show(minutes === null ? '—' : minutes ? '≈ ' + whole.format(minutes) : '< 1', minutes === null ? 'Calcul en vol' : 'min')
    put(rate, used === null ? '—' : used.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %/min')
    put(quantum, percent(data?.quantum))
    const values = series.map((s) => s.value)
    const top = Math.max(...values, 0)
    const span = Math.max(0.0001, top - Math.min(...values, 1))
    const time = Math.max(1, (series.at(-1)?.t ?? 0) - (series[0]?.t ?? 0))
    svg.firstChild.setAttribute(
      'points',
      series
        .map((s) => (((s.t - series[0].t) * 200) / time).toFixed(1) + ',' + (4 + ((top - s.value) * 52) / span).toFixed(1))
        .join(' ')
    )
  }
}
function navigationCard(root) {
  const rows = [
    ['Vitesse', (d) => speedText(d?.speed)],
    ['Cap', (d) => headingText(d?.heading)],
    ['Altitude', (d) => altitudeText(d?.altitude)],
    ['Vitesse verticale', (d) => signed(d?.verticalSpeed, 'm/s')],
    ['Pente estimée', (d) => signed(flightSlope(d?.speed, d?.verticalSpeed), '°')]
  ].map(([label, read]) => [line(root, label), read])
  root.classList.add('tabRows')
  root.lastChild.dataset.extra = ''
  return (data) => rows.forEach(([value, read]) => put(value, read(data)))
}
function slopeCard(root) {
  const phase = node('em', 'tabState', root)
  const show = figure(root, 'pente estimée')
  const svg = drawing(
    root,
    'tabSlope',
    '-100 -42 200 84',
    '<path class="tabTrack" d="M-96 0H96" stroke-width="2" stroke-dasharray="5 5"/><g stroke="currentColor" stroke-width="4"><circle r="6"/><path d="M-70 0H-7M7 0H70M58 -10 71 0 58 10"/></g>'
  )
  const climb = line(root, 'Vitesse verticale')
  const speed = line(root, 'Vitesse')
  return (data) => {
    const vertical = data?.verticalSpeed
    const slope = flightSlope(data?.speed, vertical)
    put(phase, trendText(vertical))
    show(finite(slope) ? (slope > 0 ? '+' : '') + decimal(slope).replace('-', '−') + '°' : '—')
    svg.lastChild.setAttribute('visibility', finite(slope) ? 'visible' : 'hidden')
    if (finite(slope)) svg.lastChild.setAttribute('transform', 'rotate(' + Math.max(-24, Math.min(24, -slope)) + ')')
    put(climb, signed(vertical, 'm/s'))
    put(speed, speedText(data?.speed))
  }
}
function clockCard(root, { clock }) {
  const show = figure(root, '')
  const session = line(root, 'Session')
  node('p', 'tabGoal', root).textContent = 'En mouvement, au-dessus de 1 m/s'
  return () => {
    const { moving, total } = clock()
    show(clockText(moving), '')
    put(session, clockText(total))
  }
}
function radioCard(root, { demo }) {
  const voice = node('em', 'tabState', root)
  const mic = node('strong', 'tabTitle', root)
  const last = line(root, 'Dernière réponse')
  return (data) => {
    put(mic, demo ? 'Micro en démonstration' : data?.mic ? 'Micro à l’écoute' : data?.mic === false ? 'Micro au repos' : 'Micro inconnu')
    mic.dataset.on = String(data?.mic === true)
    put(voice, data?.voiceActive ? 'Voix active' : 'Voix inactive')
    put(last, data?.lastConfirmation || '—')
  }
}
function landingCard(root) {
  const phase = node('em', 'tabState', root)
  const show = figure(root, 'm')
  let grid = ''
  for (let i = 0; i <= 8; i++) {
    const y = i * 3 + i * i * 0.9
    grid += 'M' + (-40 - y * 2.6) + ' ' + y + 'H' + (40 + y * 2.6)
  }
  for (let i = -5; i <= 5; i++) grid += 'M' + i * 8 + ' 0L' + i * 50 + ' 81'
  const svg = drawing(
    root,
    'tabGround',
    '-250 0 500 82',
    '<path class="tabTrack" d="' + grid + '"/><path d="M-90 38H-26L0 50L26 38H90" stroke="currentColor" stroke-width="4"/>'
  )
  svg.setAttribute('preserveAspectRatio', 'none')
  const climb = line(root, 'Vitesse verticale')
  const gear = line(root, 'Train')
  return (data) => {
    const a = data ? approach(data) : null
    const height = data?.approach?.radar ?? a?.radar
    const close = a?.near && finite(height)
    show(finite(height) ? whole.format(height) : '—', finite(height) ? 'm' : 'Hors portée')
    put(phase, close ? 'Terrain proche' : (a?.label ?? '—'))
    phase.dataset.heat = close || a?.rapid ? 'warm' : ''
    put(climb, signed(data?.verticalSpeed, 'm/s'))
    put(gear, gearText(data?.indicators?.gear))
  }
}

// Restent dans leur forme d’origine, avec l’habillage du tableau : vaisseau, checklist,
// hologramme, ingénierie et boîte noire.
export const cardPanels = {
  0: tankCard('hydrogen', 'Réserve boost', (data) => percent(data?.boost)),
  1: tankCard('quantum', 'Altitude', (data) => altitudeText(data?.altitude)),
  2: shieldRing,
  3: accelerationCard,
  4: circuitCard,
  5: powerCard,
  7: upkeepCard,
  8: rangeCard,
  10: navigationCard,
  11: slopeCard,
  12: clockCard,
  13: radioCard,
  14: landingCard,
  15: diagnosticCard,
  22: airspeedCard,
  23: reserveCard,
  24: integrityCard
}
