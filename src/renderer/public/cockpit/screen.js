const pair = document.querySelector('#pair')
const notice = document.querySelector('#notice')
const image = document.querySelector('#image')
const ctx = image.getContext('2d', { alpha: false })
let painted = '',
  failures = 0,
  staleTimer
const full = document.querySelector('#full')
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clear('En pause')
})
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notice.textContent = 'Plein écran indisponible'
  }
}
document.onfullscreenchange = () => {
  full.textContent = document.fullscreenElement ? 'Quitter' : 'Plein écran'
}
const nav = document.querySelector('nav')
const byId = (id) => document.getElementById(id)
// Les préférences sont locales à ce navigateur. Aucun droit ni jeton dans localStorage.
const prefKey = 'lira-display-prefs-1'
function readPref(key, fallback, min, max) {
  try {
    const value = localStorage.getItem(prefKey + key)
    const n = Number(value)
    if (value !== null && Number.isInteger(n) && n >= min && n <= max) return n
  } catch {}
  return fallback
}
function writePref(key, value) {
  try {
    localStorage.setItem(prefKey + key, String(value))
  } catch {}
}
const normalize = (name) =>
  name
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '')
    .slice(0, 32)
    .trim()
const nickname = byId('nickname'),
  light = byId('light'),
  tint = byId('tint'),
  preferred = byId('preferred')
try {
  nickname.value = normalize(localStorage.getItem(prefKey + 'name') || '')
} catch {}
let label = nickname.value
light.value = readPref('light', 100, 20, 100)
tint.value = readPref('tint', 0, -180, 180)
for (let i = 1; i <= 24; i++) preferred.add(new Option('Page ' + i, i))
let activeSlot = 0,
  restore = true,
  latency = 0
let measuredAt = performance.now(),
  frames = 0,
  rate = 0
function resetMeter() {
  measuredAt = performance.now()
  frames = rate = 0
}
function adjust() {
  const filter = 'brightness(' + light.value + '%) hue-rotate(' + tint.value + 'deg)'
  image.style.filter = filter
  byId('palette').style.filter = filter
  byId('lightValue').value = light.value + ' %'
  byId('tintValue').value = tint.value + '°'
}
adjust()
light.oninput = tint.oninput = adjust
byId('night').onclick = () => {
  const day = Number(light.value) > 45
  writePref(day ? 'day' : 'night', light.value)
  light.value = day ? readPref('night', 35, 20, 45) : readPref('day', 100, 46, 100)
  adjust()
}
byId('neutral').onclick = () => {
  light.value = 100
  tint.value = 0
  adjust()
}
byId('prefs').onclick = () => {
  preferred.disabled = !activeSlot
  preferred.value = readPref('preferred' + activeSlot, -1, -1, 24)
  byId('options').showModal()
}
byId('done').onclick = () => byId('options').close()
byId('options').onclose = () => {
  label = nickname.value = normalize(nickname.value)
  writePref('name', label)
  writePref('tint', tint.value)
  writePref('light', light.value)
  if (!preferred.disabled && activeSlot) {
    writePref('preferred' + activeSlot, preferred.value)
    if (!pin && Number(preferred.value) >= 0 && page !== Number(preferred.value))
      select(Number(preferred.value))
  }
}
function quality(message) {
  byId('latency').textContent = byId('quality').textContent = message
}
let pin = 0,
  immersed = false,
  lastMetric = 0
function immersion(on) {
  immersed = on
  document.body.classList.toggle('immersive', on)
  byId('reveal').hidden = !on
  if (connection) remember()
}
byId('immerse').onclick = () => immersion(true)
byId('reveal').onclick = () => immersion(false)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') immersion(false)
})
let page = 0,
  count = 1
// Only this tab's session survives F5. The host still checks IP, approval and expiry.
const sessionKey = 'lira-deck-screen-v1'
let connection = null
function remember() {
  try {
    if (connection) sessionStorage.setItem(sessionKey, JSON.stringify({ ...connection, page, immersed }))
    else sessionStorage.removeItem(sessionKey)
  } catch {} // Private browsing may disable storage. Live pairing still works.
}
function resume(token, screen, n) {
  connection = { token, screen }
  restore = true
  activeSlot = latency = pin = 0
  quality('Connexion en attente')
  pair.hidden = true
  select(n)
  watch(token, screen)
}
function select(n) {
  page = n
  if (connection) remember()
  byId('gauges').setAttribute('aria-pressed', String(!page))
  byId('cockpit').setAttribute('aria-pressed', String(!!page))
  byId('pages').hidden = !page || count < 2
  byId('position').textContent = page + ' / ' + count
  clear('Chargement…')
}
function choose(n) {
  if (pin || !activeSlot) return
  writePref('last' + activeSlot, n)
  select(n)
}
byId('gauges').onclick = () => choose(0)
byId('cockpit').onclick = () => choose(page || 1)
byId('prev').onclick = () => choose(page === 1 ? count : page - 1)
byId('next').onclick = () => choose(page === count ? 1 : page + 1)
const targets = byId('targets')
const result = byId('result')
let ticket = '',
  layout = '',
  sending = false,
  feedbackTimer
function resetTargets() {
  ticket = layout = ''
  targets.replaceChildren()
  clearTimeout(feedbackTimer)
  result.textContent = ''
}
// A viewer enlarges its own JPEG only. No command, no change to other viewers.
let panels = [],
  enlarged = null,
  lastTouch = null,
  pointer = null
const backToDeck = byId('backToDeck')
function focusPanel(rect) {
  resetTargets()
  enlarged = rect
  painted = ''
  lastTouch = null
  backToDeck.hidden = !rect
  image.classList.toggle('magnified', !!rect)
}
backToDeck.onclick = () => focusPanel(null)
window.addEventListener('keydown', (e) => {
  if (enlarged && e.key === 'Escape') focusPanel(null)
})
image.onpointerdown = (e) => {
  if (e.isPrimary && e.button === 0)
    pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() }
}
image.onpointerup = (e) => {
  const start = pointer
  pointer = null
  if (
    !start ||
    !page ||
    start.id !== e.pointerId ||
    performance.now() - start.t > 350 ||
    Math.hypot(start.x - e.clientX, start.y - e.clientY) > 12
  )
    return
  const r = image.getBoundingClientRect()
  const x = ((e.clientX - r.left) * 10000) / r.width,
    y = ((e.clientY - r.top) * 10000) / r.height
  const hit = panels.findLast(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h)
  if (!hit && !enlarged) return
  if (
    lastTouch &&
    start.t - lastTouch.t < 420 &&
    Math.hypot(start.x - lastTouch.x, start.y - lastTouch.y) < 32
  )
    focusPanel(enlarged ? null : hit)
  else lastTouch = start
}
function receivePanels(response) {
  const next = JSON.parse(response.headers.get('X-Lira-Panels') || '[]')
  if (enlarged && !next.some((box) => box.join() === enlarged.join())) focusPanel(null)
  panels = next
}
function drawPanel(bitmap) {
  if (!enlarged) return ctx.drawImage(bitmap, 0, 0)
  const [x, y, w, h] = enlarged.map((n, i) => (n * (i % 2 ? bitmap.height : bitmap.width)) / 10000)
  const scale = Math.min(image.width / w, image.height / h)
  ctx.fillStyle = '#06101a'
  ctx.fillRect(0, 0, image.width, image.height)
  ctx.drawImage(
    bitmap,
    x,
    y,
    w,
    h,
    (image.width - w * scale) / 2,
    (image.height - h * scale) / 2,
    w * scale,
    h * scale
  )
}
function showTargets(response, token) {
  const next = response.headers.get('X-Lira-Ticket')
  const boxes = response.headers.get('X-Lira-Buttons') || '[]'
  const reason = response.headers.get('X-Lira-Read-Only') || 'locked'
  const version = response.headers.get('X-Lira-Layout') || reason
  if (!page || document.hidden || enlarged) return resetTargets()
  if (layout !== version) {
    resetTargets()
    layout = version
    const buttons = JSON.parse(boxes)
    result.textContent = !next
      ? {
          simulation: 'Simulation · lecture seule',
          editing: 'Sur le PC, termine l’édition du cockpit',
          approval: 'Sur le PC, choisis « Autoriser les actions sur cet écran »',
          locked: 'Sur le PC, choisis « Activer l’API et autoriser cet écran »'
        }[reason] || 'Lecture seule'
      : buttons.length
        ? 'API · boutons encadrés'
        : 'Associe une action du jeu à un poussoir ou levier visible sur le PC'
    buttons.forEach(([x, y, w, h], index) => {
      const button = document.createElement('button')
      button.setAttribute('aria-label', 'Action API ' + (index + 1))
      button.textContent = 'API'
      Object.assign(button.style, {
        left: x / 100 + '%',
        top: y / 100 + '%',
        width: w / 100 + '%',
        height: h / 100 + '%'
      })
      button.onclick = async (event) => {
        if (
          !event.isTrusted ||
          event.detail !== 1 ||
          !ticket ||
          document.hidden ||
          sending ||
          !button.isConnected
        )
          return
        const current = ticket
        ticket = ''
        sending = true
        result.textContent = 'Envoi…'
        let message = 'Résultat inconnu · vérifie dans le jeu'
        try {
          const answer = await fetch('/press', {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + token,
              'Content-Type': 'application/json',
              'X-Lira-Ticket': current,
              'X-Lira-Button': String(index)
            },
            redirect: 'error',
            cache: 'no-store',
            signal: AbortSignal.timeout(2200)
          })
          if (answer.ok) message = (await answer.json()).message
          else if (answer.status === 403) message = 'Commande expirée ou verrouillée'
        } catch {
        } finally {
          sending = false
        }
        if (!button.isConnected) return
        result.textContent = message
        const mark = message === 'Action acceptée' ? '✓' : /inconnu|absente/.test(message) ? '?' : '×'
        button.textContent = mark
        button.classList.add('answered')
        setTimeout(() => {
          if (button.isConnected) {
            button.classList.remove('answered')
            button.textContent = 'API'
          }
        }, 950)
        clearTimeout(feedbackTimer)
        feedbackTimer = setTimeout(() => {
          result.textContent = 'API · boutons encadrés'
        }, 2300)
      }
      targets.append(button)
    })
  }
  ticket = next || ''
}
function clear(message) {
  panels = []
  focusPanel(null)
  painted = ''
  delete image.dataset.page
  clearTimeout(staleTimer)
  image.classList.remove('paused')
  ctx.clearRect(0, 0, image.width, image.height)
  image.hidden = true
  notice.textContent = message
}
function fresh() {
  clearTimeout(staleTimer)
  image.classList.remove('paused')
  staleTimer = setTimeout(() => {
    if (!page) return clear('Signal interrompu · reconnexion…')
    resetTargets()
    image.classList.add('paused')
    result.textContent = 'Image figée · reprise en cours'
    staleTimer = setTimeout(() => clear('Signal interrompu · reconnexion…'), 3200)
  }, 1100)
}
let retry
function schedule(delay) {
  clearTimeout(retry)
  retry = setTimeout(() => {
    retry = null
    if (connection) watch(connection.token, connection.screen)
  }, delay)
}
function resumeReads() {
  if (connection && retry && !document.hidden) schedule(0)
}
window.addEventListener('online', resumeReads)
window.addEventListener('pageshow', resumeReads)
window.addEventListener('offline', () => {
  resetTargets()
  resetMeter()
  quality('Hors ligne · reconnexion…')
})
document.addEventListener('visibilitychange', resetMeter)
document.addEventListener('visibilitychange', resumeReads)
async function watch(token, screen) {
  if (document.hidden) return schedule(400)
  try {
    const start = performance.now()
    const requested = page,
      requestedZoom = enlarged
    const response = await fetch(page ? '/display/cockpit/' + page : '/display', {
      headers: {
        Authorization: 'Bearer ' + token,
        'X-Lira-Frame': painted,
        'X-Lira-Size': innerWidth + 'x' + innerHeight,
        'X-Lira-Latency': String(Math.round(latency)),
        'X-Lira-Rate': String(rate),
        'X-Lira-Name': encodeURIComponent(label)
      },
      signal: AbortSignal.timeout(1600),
      redirect: 'error',
      cache: 'no-store'
    })
    if (response.status === 401 || response.status === 403) {
      connection = null
      remember()
      failures = 5
      throw Error()
    }
    if (requested !== page || response.status === 429) return schedule(60)
    if (response.ok && response.status !== 202) {
      const elapsed = performance.now() - start
      latency = latency ? 0.8 * latency + 0.2 * elapsed : elapsed
      byId('immerse').hidden = false
      if (performance.now() - lastMetric > 800) {
        lastMetric = performance.now()
        if (lastMetric - measuredAt >= 800) {
          rate = Math.round((frames * 1000) / (lastMetric - measuredAt))
          measuredAt = lastMetric
          frames = 0
        }
        byId('latency').hidden = false
        quality(
          (latency < 80 ? 'Fluide' : latency < 200 ? 'Variable' : 'Lent') +
            ' · ' +
            Math.round(latency) +
            ' ms · ' +
            rate +
            ' i/s · ' +
            (response.headers.get('X-Lira-Quality') === 'eco' ? 'Éco' : 'Standard')
        )
      }
      pin = Number(response.headers.get('X-Lira-Pin'))
      for (const name of ['prev', 'next', 'gauges', 'cockpit']) byId(name).disabled = !!pin
      if (pin && page !== pin) {
        select(pin)
        return schedule(55)
      }
    }
    const slot = Number(response.headers.get('X-Lira-Slot'))
    if (slot && response.headers.has('X-Lira-Page') && !pin) {
      activeSlot = slot
      restore = false
      const dest = Number(response.headers.get('X-Lira-Page'))
      if (Number.isInteger(dest) && dest >= 0 && dest <= 24 && page !== dest) {
        select(dest)
        return schedule(55)
      }
    }
    if (slot) {
      if (activeSlot && activeSlot !== slot) {
        restore = true
        activeSlot = slot
        select(pin || 1)
        return schedule(65)
      }
      activeSlot = slot
      nav.hidden = false
      byId('cockpit').textContent = 'Cockpit ' + slot
      if (restore) {
        restore = false
        const preferredPage = readPref('preferred' + slot, -1, -1, 24)
        const target = preferredPage === -1 ? readPref('last' + slot, page, 0, 24) : preferredPage
        if (!pin && page !== target) {
          select(target)
          return schedule(55)
        }
      }
    }
    if (response.status === 202)
      clear('Confirme l’écran ' + screen + ' sur le PC de jeu dans les deux minutes.')
    else if (response.status === 204) {
      if (painted && response.headers.get('X-Lira-Frame') === painted) {
        receivePanels(response)
        fresh()
        showTargets(response, token)
      } else if (response.headers.get('X-Lira-Wait') === 'render' && !image.hidden) {
        if (!image.classList.contains('paused')) resetTargets()
      } else if (response.headers.get('X-Lira-Wait') === 'render' && page) clear('Préparation du cockpit…')
      else clear('En attente du signal')
    } else if (response.status === 200 && response.headers.get('Content-Type') === 'image/jpeg') {
      const blob = await response.blob()
      if (requested !== page) return schedule(60)
      if (page) {
        const pages = Number(response.headers.get('X-Lira-Pages'))
        if (pages !== count || page > pages) {
          count = pages
          if (page > count) {
            select(1)
            return schedule(60)
          }
          select(page)
        }
      }
      // Decode off-screen, then replace the entire frame in one paint.
      const bitmap = await createImageBitmap(blob)
      try {
        if (requested !== page || requestedZoom !== enlarged || document.hidden) return schedule(60)
        if (bitmap.width !== image.width || bitmap.height !== image.height) {
          image.width = bitmap.width
          image.height = bitmap.height
          byId('surface').style.setProperty('--aspect', String(bitmap.width / bitmap.height))
        }
        receivePanels(response)
        drawPanel(bitmap)
      } finally {
        bitmap.close()
      }
      painted = response.headers.get('X-Lira-Frame') || ''
      fresh()
      showTargets(response, token)
      if (
        image.dataset.page &&
        Number(image.dataset.page) !== page &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        image.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 160 })
      image.dataset.page = page
      image.hidden = false
      frames++
      image.dispatchEvent(new Event('frame'))
      notice.textContent = ''
    } else throw Error()
    failures = 0
    const interval = Number(response.headers.get('X-Lira-Interval')) || 63
    schedule(response.status === 202 ? 600 : Math.max(0, interval - (performance.now() - start)))
  } catch {
    // Retry only reads. Never replay a press or revive revoked credentials.
    if (!image.classList.contains('paused')) resetTargets()
    if (connection && ++failures <= 900) {
      quality('Reconnexion · ' + failures)
      lastMetric = latency = 0
      resetMeter()
      if (failures >= 4) clear('Réseau interrompu · reconnexion…')
      return schedule(Math.min(1000, 60 * 2 ** Math.min(5, failures - 1)))
    }
    failures = 0
    connection = null
    remember()
    activeSlot = 0
    quality('Écran déconnecté')
    immersion(false)
    byId('latency').hidden = byId('immerse').hidden = true
    nav.hidden = true
    count = 1
    select(0)
    clear('Écran déconnecté. Actualise la page si le partage est toujours actif ou demande un nouveau code.')
    pair.hidden = false
  }
}
pair.onsubmit = async (event) => {
  event.preventDefault()
  if (pair.hidden) return
  pair.hidden = true
  const input = pair.querySelector('input')
  const code = input.value
  input.value = ''
  try {
    const response = await fetch('/pair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Lira-Code': code },
      signal: AbortSignal.timeout(3000),
      redirect: 'error'
    })
    if (!response.ok) throw Error()
    const { token, screen } = await response.json()
    resume(token, screen, 0)
  } catch {
    clear('Association refusée. Vérifie le code sur le PC de jeu.')
    pair.hidden = false
  }
}

try {
  const saved = JSON.parse(sessionStorage.getItem(sessionKey))
  if (
    saved &&
    /^[a-zA-Z0-9_-]{43}$/.test(saved.token) &&
    /^[a-f0-9]{8}$/.test(saved.screen) &&
    Number.isInteger(saved.page) &&
    saved.page >= 0 &&
    saved.page <= 24
  ) {
    resume(saved.token, saved.screen, saved.page)
    if (saved.immersed === true) immersion(true)
  } else if (saved) remember()
} catch {
  remember()
}
