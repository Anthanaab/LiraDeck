import { flightSlope } from './workshop.js'

function signed(n, unit) {
  if (!Number.isFinite(n)) return '—'
  const value = Math.round(n * 10) / 10
  return (value > 0 ? '+' : '') + String(value).replace('.', ',') + unit
}

// Le repère représente la composante verticale du mouvement, quelle que
// soit l'orientation de la coque. La flèche ne reçoit aucun roulis fictif.
export function trajectory(panel) {
  panel.classList.add('trajectory')
  panel.innerHTML = `
    <svg viewBox="-12 0 307 210" role="img">
      <g class="scale"></g>
      <g class="marker"><path d="M56 0 65 -9H78V9H65Z" fill="currentColor"/></g>
      <text x="185" y="24" text-anchor="middle" class="phase"></text>
      <text x="185" y="76" text-anchor="middle" class="slope"></text>
      <text x="185" y="44" text-anchor="middle" class="estimate">PENTE ESTIMÉE</text>
      <path d="M103 145H267" stroke="currentColor" opacity=".42" stroke-dasharray="4 4"/>
      <g class="vector" stroke="currentColor" stroke-width="3" fill="none">
        <circle cx="185" cy="145" r="4"/><path d="M131 145H180 M190 145H239 M227 137 239 145 227 153"/>
      </g>
    </svg>
    <div>V. verticale <b></b></div><div>Vitesse <b></b></div><div>Accél. estimée <b></b></div>`
  const gauge = panel.querySelector('svg')
  const scale = panel.querySelector('.scale')
  const marker = panel.querySelector('.marker')
  const phase = panel.querySelector('.phase')
  const angle = panel.querySelector('.slope')
  const vector = panel.querySelector('.vector')
  const [v, s, a] = panel.querySelectorAll('b')
  let previous
  return (d) => {
    const vertical = d?.verticalSpeed
    const valid = Number.isFinite(vertical)
    const slope = flightSlope(d?.speed, vertical)
    const step =
      [5, 10, 25, 50, 100, 250, 500].find((n) => Math.abs(vertical || 0) <= n * 2) ||
      Math.ceil(Math.abs(vertical) / 2)
    if (previous !== step) {
      previous = step
      scale.innerHTML = Array.from({ length: 9 }, (_, i) => {
        const y = 22 + i * 21
        return (
          '<path d="M' +
          (i % 2 ? 45 : 37) +
          ' ' +
          y +
          'H55" stroke="currentColor"/>' +
          (i % 2
            ? ''
            : '<text x="32" y="' + (y + 5) + '" text-anchor="end">' + ((4 - i) * step) / 2 + '</text>')
        )
      }).join('')
    }
    marker.style.visibility = valid ? 'visible' : 'hidden'
    if (valid) marker.setAttribute('transform', 'translate(0 ' + (106 - (vertical * 42) / step) + ')')
    phase.textContent = !valid
      ? '—'
      : d.speed === 0 && vertical === 0
        ? 'ARRÊT'
        : slope === null
          ? 'INDISPONIBLE'
          : vertical > 0
            ? 'MONTÉE'
            : vertical < 0
              ? 'DESCENTE'
              : 'PALIER'
    angle.textContent = signed(slope, '°')
    gauge.setAttribute('aria-label', phase.textContent + ' · Pente estimée ' + angle.textContent)
    vector.style.visibility = slope === null ? 'hidden' : 'visible'
    if (slope !== null) vector.setAttribute('transform', 'rotate(' + -slope + ' 185 145)')
    v.textContent = signed(vertical, ' m/s')
    s.textContent = Number.isFinite(d?.speed) ? Math.round(d.speed) + ' m/s' : '—'
    a.textContent = signed(d?.acceleration, ' m/s²')
  }
}
