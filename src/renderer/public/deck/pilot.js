// Les identifiants sont enregistrés dans les profils et les exports.
export const pilotReadings = [
  ['Instruments de vol', 'pilot'],
  ['Réserves', 'fuel'],
  ['Intégrité', 'shield']
]

export function pilotLayout(theme = 'drake') {
  const commands = [
    ['Train', 'gear', 'gear'],
    ['Phares', 'lights', 'lights'],
    ['VTOL', 'vtol', 'vtol'],
    ['Portes', 'door', 'doors'],
    ['Verrous', 'lock', ''],
    ['Moteurs', 'power', 'engines']
  ]
  const views = [
    ['Vol', [22, 14, 10], [19, 20, 6], [23, 24, 4]],
    ['Approche', [22, 10, 9], [14, 19, 20], [19, 23, 24]],
    ['Systèmes', [4, 5, 20], [19, 20, 6], [24, 23, 21]]
  ]
  return {
    theme,
    snap: true,
    pages: views.map(() =>
      commands.map(([label, symbol, signal]) => ({
        label,
        symbol,
        signal,
        color: 'blue',
        mechanism: ['gear', 'vtol', 'power'].includes(symbol) ? 'lever' : 'key'
      }))
    ),
    details: views.map(([name, ...sources]) => ({
      name,
      bezel: 'pilot',
      screens: sources.map((mfdKeys) => ({ source: mfdKeys[0], mfdKeys, color: 'blue', style: 'Arc' })),
      boxes: [
        ...commands.map((_, i) => ({ x: i * 16.8, y: 80, w: 16, h: 20 })),
        { x: 0, y: 0, w: 25, h: 77 },
        { x: 25, y: 0, w: 50, h: 77 },
        { x: 75, y: 0, w: 25, h: 77 }
      ]
    }))
  }
}

// Le choix rapide échange les sources visibles. Les réglages de la zone
// (couleur, luminosité, géométrie) restent en place, comme sur un MFD physique.
export function otherZone(detail, screens, index, source) {
  const start = detail.boxes.length - screens.length
  if (!['pilot', 'tableau'].includes(detail.bezel) || screens[index].source === source) return -1
  return screens.findIndex(
    (h, i) => h.source === source && !detail.hidden?.includes(start + i) && !detail.boxes[start + i].locked
  )
}

export function changeSource(detail, screens, index, source) {
  const other = otherZone(detail, screens, index, source)
  if (other !== -1) screens[other].source = screens[index].source
  screens[index].source = source
}

const finite = Number.isFinite
const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const unit = (value, suffix) => (finite(value) ? number.format(value) + ' ' + suffix : '—')
const vertical = (value) =>
  finite(value) ? (value > 0 ? '+' : '') + value.toFixed(1).replace('.', ',') + ' m/s' : '—'
const line = (label) => '<div class="pilotLine"><span>' + label + '</span><b></b></div>'
const point = (angle, radius) => {
  const a = (angle * Math.PI) / 180
  return [(radius * Math.sin(a)).toFixed(2), (-radius * Math.cos(a)).toFixed(2)]
}

// Deux échelles fixes, les chiffres ne sont jamais bornés par le cadran.
export function airspeed(v) {
  const known = finite(v) && v >= 0
  const max = v > 400 ? 2000 : 400
  return { max, value: known ? number.format(v) : '—', fraction: known ? Math.min(1, v / max) : null }
}
function flightPanel(root) {
  const path = 'M' + point(-130, 123) + ' A123 123 0 1 1 ' + point(130, 123)
  let ticks = ''
  for (let i = 0; i <= 80; i++) {
    const a = -130 + i * 3.25,
      major = i % 10 === 0
    ticks +=
      '<path d="M' +
      point(a, 113) +
      'L' +
      point(a, major ? 103 : 109) +
      '" stroke="currentColor" opacity="' +
      (major ? 1 : 0.52) +
      '" stroke-width="' +
      (major ? 2 : 1) +
      '"/>'
    if (major) {
      const [x, y] = point(a, 87)
      ticks += '<text x="' + x + '" y="' + (+y + 4) + '"></text>'
    }
  }
  root.innerHTML =
    `<svg class="airspeed" viewBox="-145 -146 290 258" aria-label="Vitesse en mètres par seconde">
    <g fill="none" stroke="currentColor"><path d="${path}" opacity=".17" stroke-width="10"/>
      <path class="speedArc" d="${path}" pathLength="100" stroke-width="10"/></g>
    <g class="scaleMarks">${ticks}</g>
    <path class="speedIndex" d="M-7 -144H7L0 -130Z" fill="currentColor"/>
    <text class="speedValue" y="13"></text><text class="speedUnit" y="42">m/s</text>
    <text class="speedLegend" y="97">VITESSE</text></svg>` +
    line('Alt. mer') +
    line('V. verticale')
  const [sea, climb] = root.querySelectorAll('b')
  const [arc, pointer, digits] = ['.speedArc', '.speedIndex', '.speedValue'].map((s) => root.querySelector(s))
  const labels = root.querySelectorAll('.scaleMarks text')
  let scale
  return (d) => {
    const { value, fraction, max } = airspeed(d?.speed)
    const smooth = scale === max && fraction > 0
    if (scale !== max) labels.forEach((text, i) => (text.textContent = (i * max) / 8))
    scale = fraction === null ? null : max
    digits.textContent = value
    digits.style.fontSize = (value.length > 5 ? 28 : value.length > 3 ? 39 : 62) + 'px'
    for (const node of [arc, pointer]) {
      node.classList.toggle('pilotSmooth', smooth)
      node.setAttribute('visibility', fraction === null ? 'hidden' : 'visible')
    }
    arc.setAttribute('stroke-dasharray', (fraction ?? 0) * 100 + ' 101')
    pointer.style.transform = 'rotate(' + (-130 + 260 * (fraction ?? 0)) + 'deg)'
    sea.textContent = unit(d?.altitude, 'm')
    climb.textContent = vertical(d?.verticalSpeed)
  }
}
function reservesPanel(root, integrity) {
  const labels = integrity ? ['Coque', 'Boucliers'] : ['Hydrogène', 'Quantique', 'Boost']
  root.innerHTML =
    labels
      .map(
        (label) =>
          '<div class="pilotBar"><div>' + label + '<b></b></div><div class="pilotTrack"><i></i></div></div>'
      )
      .join('') + (integrity ? line('Face G.') + line('Face D.') : '')
  const values = root.querySelectorAll('b'),
    bars = root.querySelectorAll('i')
  return (d) => {
    const metrics = integrity ? [d?.health, d?.shield] : [d?.hydrogen, d?.quantum, d?.boost]
    metrics.forEach((v, i) => {
      const known = finite(v) && v >= 0 && v <= 1
      values[i].textContent = known ? unit(v * 100, '%') : '—'
      const bar = bars[i]
      if (!bar) return
      bar.classList.toggle('pilotSmooth', known && v > 0 && !bar.parentElement.hidden)
      bar.parentElement.hidden = !known
      bar.style.transform = 'scaleX(' + (known ? v : 0) + ')'
    })
    if (integrity) {
      const ids = d?.faceCount === 2 ? [0, 1] : [2, 3]
      for (const [i, index] of ids.entries()) {
        const entry = values[i + 2]
        entry.previousElementSibling.textContent = ['Avant', 'Arrière', 'Gauche', 'Droite'][index]
        const ratio = d?.faces?.[index]
        entry.textContent = finite(ratio) && ratio >= 0 && ratio <= 1 ? unit(ratio * 100, '%') : '—'
        entry.parentElement.hidden = !(d?.faceCount === 2 || d?.faceCount === 4)
      }
    }
  }
}

function approachPanel(root) {
  let grid = ''
  for (let i = 0; i <= 12; i++) {
    const y = i * 1.7 + i * i * 0.62
    grid += 'M' + (-48 - y * 2.35) + ' ' + y + 'H' + (48 + y * 2.35)
  }
  for (let i = -5; i <= 5; i++) grid += 'M' + i * 9.6 + ' 0L' + i * 65 + ' 114'
  root.innerHTML =
    `<div class="pilotRadar"><span>Hauteur radar</span><output></output>
    <svg viewBox="-300 0 600 115" preserveAspectRatio="none" aria-hidden="true">
      <path d="${grid}" fill="none" stroke="currentColor" opacity=".53"/>
      <path d="M-112 52H-33L0 65L33 52H112M0 45V66" stroke="currentColor" stroke-width="4" fill="none"/>
    </svg><span></span></div>` +
    line('V. verticale') +
    line('Train')
  const height = root.querySelector('output'),
    phase = root.querySelector('.pilotRadar span:last-child')
  const [climb, gear] = root.querySelectorAll('b')
  return (d) => {
    const a = d?.approach
    height.textContent = unit(a?.radar, 'm')
    root.querySelector('svg').style.visibility = finite(a?.radar) ? 'visible' : 'hidden'
    phase.textContent = a?.near && finite(a.radar) ? '⚠ Terrain proche' : (a?.label ?? 'En attente du flux')
    phase.classList.toggle('alert', !!((a?.near && finite(a.radar)) || a?.rapid))
    climb.textContent = vertical(d?.verticalSpeed)
    gear.textContent = a?.gear ?? '—'
  }
}

export function pilotInstrument(root, source) {
  root.classList.add('pilotMeter')
  if (source === 22) return flightPanel(root)
  if (source === 14) return approachPanel(root)
  root.classList.add('pilotBars')
  return reservesPanel(root, source === 24)
}

// Seuls les poussoirs homologues encore libres peuvent recevoir une copie.
// Les pages restent indépendantes après validation dans le Studio.
export function pilotCopies(layout, page, index) {
  const item = layout.pages[page][index]
  const current = layout.details[page]
  if (
    !['pilot', 'tableau'].includes(current.bezel) ||
    !['key', 'lever', 'guard'].includes(item?.mechanism) ||
    !item.label
  )
    return []
  const box = current.boxes[index]
  return layout.details.flatMap((detail, i) => {
    const dest = layout.pages[i][index]
    const rect = detail.boxes[index]
    if (
      i === page ||
      !['pilot', 'tableau'].includes(detail.bezel) ||
      !rect ||
      rect.locked ||
      detail.hidden?.includes(index) ||
      dest?.mechanism !== item.mechanism ||
      dest.gameAction ||
      item.label !== dest.label ||
      item.symbol !== dest.symbol ||
      item.signal !== dest.signal ||
      !['x', 'y', 'w', 'h'].every((k) => box[k] === rect[k])
    )
      return []
    return [{ name: detail.name, dest }]
  })
}
