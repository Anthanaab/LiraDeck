// Mémoire glissante privée de chaque Deck. Aucun objet de session ou identifiant de commande.
import { autonomy, consumption } from './systems.js'
import { directions } from './shields.js'

const fields = ['health', 'shield', 'hydrogen', 'quantum']
const fraction = (v) => (Number.isFinite(v) && v >= 0 && v <= 1 ? v : null)
const pct = (v) => (v == null ? '—' : Math.round(100 * v) + ' %')
const span = 60000
export const limits = { shield: 25, health: 75, hydrogen: 15, quantum: 15 }
export function visualLimits(saved) {
  return Object.fromEntries(
    Object.entries(limits).map(([k, v]) => [
      k,
      Number.isInteger(saved?.[k]) && saved[k] >= 1 && saved[k] <= 95 ? saved[k] : v
    ])
  )
}
export function shieldLevel(d) {
  return fraction(d?.shield) ?? (d?.faceCount === 1 ? fraction(d.faces?.[0]) : null)
}

// On ne confond pas la redistribution d'une seule face avec une recharge globale.
export function rechargeDetector() {
  let last, start
  return (d, now) => {
    const value = shieldLevel(d)
    if (
      value == null ||
      !last ||
      last.model !== d.model ||
      last.count !== d.faceCount ||
      now <= last.t ||
      now - last.t >= 2000 ||
      value < last.value
    )
      start = null
    else if (value > last.value) {
      start ??= { t: last.t, value: last.value, rises: 0 }
      start.rises++
    } else if (now - last.rise > 1500) start = null
    const rise = last?.value === value ? last?.rise : now
    last = value == null ? null : { value, model: d.model, count: d.faceCount, t: now, rise }
    return !!start && start.rises >= 2 && now - start.t >= 800 && value - start.value >= 0.01 && value < 1
  }
}

export function recorder() {
  const points = [],
    impacts = []
  let model,
    mode,
    lastId,
    detect,
    current,
    version = 0
  function clear() {
    points.length = impacts.length = 0
    current = lastId = null
    detect = rechargeDetector()
    version++
  }
  clear()
  function push(data, time) {
    if (data?.status !== 'Flux actif' || data.frameAge >= 2000 || !Number.isFinite(time)) {
      if (current) clear()
      return
    }
    const t = time - Math.max(0, data.frameAge || 0)
    if (
      data.model !== model ||
      mode !== !!data.simulation ||
      (current && (t - current.t >= 2000 || t < current.t - 5))
    )
      clear()
    mode = !!data.simulation
    model = data.model
    const impact = data.impact
    const hit = impact && impact.id !== lastId && impact.age < 1400
    if (hit) {
      lastId = impact.id
      impacts.push({
        t: time - Math.max(0, impact.age),
        face:
          [2, 4].includes(data.faceCount) &&
          Number.isInteger(impact.face) &&
          impact.face >= 0 &&
          impact.face < data.faceCount
            ? directions[impact.face]
            : null
      })
    }
    while (impacts.length && (impacts.length > 256 || time - impacts[0].t > span)) impacts.shift()
    while (points.length && time - points[0].t > span) points.shift()
    // À 10 Hz un même instant de la source peut être lu plusieurs fois.
    if (current && t <= current.t + 5 && !hit) return
    const point = {
      t,
      shield: shieldLevel(data),
      health: fraction(data.health),
      hydrogen: fraction(data.hydrogen),
      quantum: fraction(data.quantum)
    }
    const discontinuity =
      current &&
      fields.some(
        (key) =>
          (current[key] == null) !== (point[key] == null) ||
          (['quantum', 'hydrogen'].includes(key) && point[key] > current[key] + 0.0001)
      )
    point.charging = detect(data, t)
    current = point
    if (!points.length || t - points.at(-1).t >= 250 || hit || discontinuity) {
      points.push(point)
      if (points.length > 640) points.shift()
      version++
    }
  }
  return {
    push,
    clear,
    points,
    impacts,
    get current() {
      return current
    },
    get version() {
      return version
    }
  }
}

export function fuelTrend(points, key) {
  const series = []
  for (const p of points) {
    const value = p[key]
    if (value == null || value > series.at(-1)?.value + 0.0001) series.length = 0
    if (value != null) series.push({ t: p.t, value })
  }
  const rate = consumption(series)
  return { rate, minutes: series.at(-1)?.value === 0 ? 0 : rate > 0 ? autonomy(series) : null }
}

export function demoRecorder() {
  const history = recorder()
  for (let i = 0; i <= 60; i++) {
    const shield = i < 13 ? 1 : i < 37 ? Math.min(1, 0.58 + (i - 13) * 0.026) : 0.31 + (i - 37) * 0.02
    history.push(
      {
        status: 'Flux actif',
        simulation: true,
        faceCount: 4,
        shield,
        health: i < 37 ? 1 : 0.98,
        hydrogen: 0.76 - i / 1500,
        quantum: i < 21 ? 0.52 : i < 46 ? 0.45 : 0.38,
        impact: i === 13 || i === 37 ? { id: i, age: 0, face: i === 13 ? null : 1 } : null
      },
      i * 1000
    )
  }
  return history
}

function path(points, end, field) {
  let line = '',
    connected = false
  for (const p of points) {
    if (p[field] == null) {
      connected = false
      continue
    }
    line +=
      (connected ? 'L' : 'M') + (300 + (p.t - end) / 200).toFixed(1) + ' ' + (98 - p[field] * 96).toFixed(1)
    connected = true
  }
  return line
}
const labels = ['Coque', 'Boucliers', 'H₂', 'QT']
function eventLabel(hit) {
  return hit.face ? 'Impact · ' + hit.face + ' ?' : 'Impact · zone inconnue'
}
function fuelText(trend) {
  const rate =
    trend.rate == null ? '—' : trend.rate.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %/min'
  const time = trend.minutes == null ? '—' : '≈ ' + trend.minutes + ' min'
  return rate + ' · ' + time
}
export function engineering(panel, history, review, interactive, demo) {
  const tile = panel.parentElement
  tile.classList.add('telemetryCard')
  panel.classList.add('telemetryPlot')
  panel.innerHTML = `
    <div class="trendBar"><span></span><b></b></div>
    <div class="trendRows">${fields
      .map(
        (field, i) => `
      <div data-curve="${field}">
        <div><span>${labels[i]}</span><b></b></div>
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
          <path fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
        </svg><small></small>
      </div>`
      )
      .join('')}</div>
    <div class="trendFooter"></div>`
  const bar = panel.firstElementChild,
    rows = [...panel.children[1].children],
    footer = panel.lastElementChild
  let selected = null,
    version = -1,
    seek,
    reset,
    activeLimits = limits
  if (review && interactive) {
    footer.innerHTML =
      '<input aria-label="Revoir les dernières secondes" type="range" min="0" step="1"/><button>Direct</button>'
    seek = footer.firstChild
    reset = footer.lastChild
    seek.oninput = () => {
      selected = history.points[Number(seek.value)]?.t ?? null
      update()
    }
    reset.onclick = () => {
      selected = null
      update()
    }
  }
  function update(thresholds) {
    if (thresholds) activeLimits = thresholds
    const { points, impacts, current } = history
    panel.classList.toggle('noTelemetry', !current)
    if (!current || selected < points[0]?.t || selected > current?.t) selected = null
    const index = selected === null ? points.length - 1 : points.findLastIndex((p) => p.t <= selected)
    const p = selected === null ? current : points[index]
    const end = points.at(-1)?.t ?? 0
    const age = Math.max(0, Math.round((end - p?.t) / 1000))
    const hit = impacts.findLast((h) => h.t <= p?.t + 100)
    const secondsSinceHit = hit && Math.max(0, Math.round((end - hit.t) / 1000))
    bar.firstChild.textContent = !p
      ? 'Sans signal'
      : (demo ? 'SIM · ' : '') +
        (selected == null
          ? (review ? 'Direct' : 'Suivi') + ' · ' + Math.round((end - points[0].t) / 1000) + ' s'
          : age
            ? 'Relecture · −' + age + ' s'
            : 'Relecture · fin')
    bar.lastChild.textContent = !p
      ? '—'
      : review
        ? impacts.length + ' impact' + (impacts.length === 1 ? '' : 's')
        : p.charging
          ? '↑ Recharge'
          : p.shield == null
            ? '—'
            : 'Boucliers ' + pct(p.shield)
    if (seek) {
      seek.disabled = points.length < 2
      seek.max = Math.max(1, points.length - 1)
      seek.value = Math.max(0, index)
      seek.setAttribute('aria-valuetext', bar.firstChild.textContent)
      reset.disabled = selected === null
    } else
      footer.textContent = hit
        ? eventLabel(hit) + (secondsSinceHit ? ' · −' + secondsSinceHit + ' s' : ' · À cet instant')
        : p
          ? 'Aucun impact détecté'
          : 'En attente de télémétrie'
    for (const [i, row] of rows.entries()) {
      const field = fields[i],
        value = p?.[field]
      row.querySelector('b').textContent = pct(value)
      row.dataset.low = value != null && Math.round(value * 100) <= activeLimits[field]
      if (history.version !== version) {
        const svg = row.querySelector('svg')
        svg.firstElementChild.setAttribute('d', path(points, end, field))
        if (review && i < 2) {
          svg.querySelectorAll('line').forEach((el) => el.remove())
          for (const h of impacts) {
            const marker = document.createElementNS(svg.namespaceURI, 'line')
            const x = 300 + (h.t - end) / 200
            marker.setAttribute('x1', x)
            marker.setAttribute('x2', x)
            marker.setAttribute('y2', 100)
            marker.setAttribute('stroke', '#ff805d')
            svg.append(marker)
          }
        }
        if (!review && i >= 2) row.querySelector('small').textContent = fuelText(fuelTrend(points, field))
      }
      if (review) {
        row.querySelector('small').textContent =
          i === 0
            ? hit
              ? eventLabel(hit)
              : 'Aucun impact'
            : i === 1
              ? hit
                ? p.t - hit.t < 500
                  ? 'À cet instant'
                  : 'Il y a ' + Math.round((p.t - hit.t) / 1000) + ' s'
                : '—'
              : ''
        row.style.setProperty('--cursor', p ? 100 - (end - p.t) / 600 + '%' : '100%')
        row.classList.toggle('seeking', selected !== null)
      } else if (i < 2)
        row.querySelector('small').textContent =
          value == null
            ? '—'
            : i === 0
              ? row.dataset.low === 'true'
                ? 'Intégrité faible'
                : 'Intégrité'
              : p.charging
                ? 'Recharge en cours'
                : 'Charge globale'
    }
    version = history.version
  }
  return update
}
