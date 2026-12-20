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
byId('gauges').onclick = () => select(0)
byId('cockpit').onclick = () => select(page || 1)
byId('prev').onclick = () => select(page === 1 ? count : page - 1)
byId('next').onclick = () => select(page === count ? 1 : page + 1)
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
function showTargets(response, token) {
  const next = response.headers.get('X-Lira-Ticket')
  const boxes = response.headers.get('X-Lira-Buttons') || '[]'
  const reason = response.headers.get('X-Lira-Read-Only') || 'locked'
  const version = response.headers.get('X-Lira-Layout') || reason
  if (!page || document.hidden) return resetTargets()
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
  resetTargets()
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
async function watch(token, screen) {
  if (document.hidden) return setTimeout(() => watch(token, screen), 400)
  try {
    const start = performance.now()
    const requested = page
    const response = await fetch(page ? '/display/cockpit/' + page : '/display', {
      headers: { Authorization: 'Bearer ' + token, 'X-Lira-Frame': painted },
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
    if (requested !== page || response.status === 429) return setTimeout(() => watch(token, screen), 60)
    if (response.status !== 202) {
      byId('immerse').hidden = false
      if (performance.now() - lastMetric > 800) {
        lastMetric = performance.now()
        byId('latency').hidden = false
        byId('latency').textContent = Math.round(lastMetric - start) + ' ms'
      }
      pin = Number(response.headers.get('X-Lira-Pin'))
      for (const name of ['prev', 'next', 'gauges', 'cockpit']) byId(name).disabled = !!pin
      if (pin && page !== pin) {
        select(pin)
        return setTimeout(() => watch(token, screen), 55)
      }
    }
    const slot = Number(response.headers.get('X-Lira-Slot'))
    if (slot) {
      nav.hidden = false
      byId('cockpit').textContent = 'Cockpit ' + slot
    }
    if (response.status === 202)
      clear('Confirme l’écran ' + screen + ' sur le PC de jeu dans les deux minutes.')
    else if (response.status === 204) {
      if (painted && response.headers.get('X-Lira-Frame') === painted) {
        fresh()
        showTargets(response, token)
      } else if (response.headers.get('X-Lira-Wait') === 'render' && !image.hidden) {
        if (!image.classList.contains('paused')) resetTargets()
      } else if (response.headers.get('X-Lira-Wait') === 'render' && page) clear('Préparation du cockpit…')
      else clear('En attente du signal')
    } else if (response.status === 200 && response.headers.get('Content-Type') === 'image/jpeg') {
      const blob = await response.blob()
      if (requested !== page) return setTimeout(() => watch(token, screen), 60)
      if (page) {
        const pages = Number(response.headers.get('X-Lira-Pages'))
        if (pages !== count || page > pages) {
          count = pages
          select(page > count ? 1 : page)
        }
      }
      // Decode off-screen, then replace the entire frame in one paint.
      const bitmap = await createImageBitmap(blob)
      try {
        if (requested !== page || document.hidden) return setTimeout(() => watch(token, screen), 60)
        ctx.drawImage(bitmap, 0, 0, image.width, image.height)
      } finally {
        bitmap.close()
      }
      painted = response.headers.get('X-Lira-Frame') || ''
      fresh()
      showTargets(response, token)
      image.dataset.page = page
      image.hidden = false
      image.dispatchEvent(new Event('frame'))
      notice.textContent = ''
    } else throw Error()
    failures = 0
    setTimeout(
      () => watch(token, screen),
      response.status === 202 ? 600 : Math.max(0, 60 - (performance.now() - start))
    )
  } catch {
    // Retry only reads. Never replay a press or revive revoked credentials.
    if (!image.classList.contains('paused')) resetTargets()
    if (connection && ++failures <= 8) {
      if (failures >= 4) clear('Réseau interrompu · reconnexion…')
      return setTimeout(() => watch(token, screen), Math.min(1200, 120 * failures))
    }
    failures = 0
    connection = null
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
