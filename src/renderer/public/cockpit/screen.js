const pair = document.querySelector('#pair')
const notice = document.querySelector('#notice')
const image = document.querySelector('#image')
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
let page = 0,
  count = 1
function select(n) {
  page = n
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
function clear(message) {
  delete image.dataset.page
  if (image.src) URL.revokeObjectURL(image.src)
  image.removeAttribute('src')
  image.hidden = true
  notice.textContent = message
}
async function watch(token, screen) {
  try {
    const start = performance.now()
    const requested = page
    const response = await fetch(page ? '/display/cockpit/' + page : '/display', {
      headers: { Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(1600),
      redirect: 'error',
      cache: 'no-store'
    })
    if (requested !== page || response.status === 429) return setTimeout(() => watch(token, screen), 60)
    const slot = Number(response.headers.get('X-Lira-Slot'))
    if (slot) {
      nav.hidden = false
      byId('cockpit').textContent = 'Cockpit ' + slot
    }
    if (response.status === 202)
      clear('Confirme l’écran ' + screen + ' sur le PC de jeu dans les deux minutes.')
    else if (response.status === 204) clear('En attente du signal')
    else if (response.status === 200 && response.headers.get('Content-Type') === 'image/jpeg') {
      const blob = await response.blob()
      if (requested !== page) return setTimeout(() => watch(token, screen), 60)
      if (page) {
        const pages = Number(response.headers.get('X-Lira-Pages'))
        if (pages !== count) {
          count = pages
          select(page > count ? 1 : page)
        }
      }
      const previous = image.src
      image.src = URL.createObjectURL(blob)
      if (previous) URL.revokeObjectURL(previous)
      const url = image.src
      try {
        await image.decode()
      } catch (error) {
        if (image.src === url) throw error
      }
      if (image.src !== url) return setTimeout(() => watch(token, screen), 60)
      image.dataset.page = page
      image.hidden = document.hidden
      notice.textContent = ''
    } else throw Error()
    setTimeout(
      () => watch(token, screen),
      response.status === 202 ? 600 : Math.max(0, 60 - (performance.now() - start))
    )
  } catch {
    nav.hidden = true
    count = 1
    select(0)
    clear('Écran déconnecté. Demande un nouveau code sur le PC de jeu.')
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
    watch(token, screen)
  } catch {
    clear('Association refusée. Vérifie le code sur le PC de jeu.')
    pair.hidden = false
  }
}
