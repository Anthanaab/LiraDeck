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
function clear(message) {
  if (image.src) URL.revokeObjectURL(image.src)
  image.removeAttribute('src')
  image.hidden = true
  notice.textContent = message
}
async function watch(token, screen) {
  try {
    const response = await fetch('/display', {
      headers: { Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(1600),
      redirect: 'error',
      cache: 'no-store'
    })
    if (response.status === 202)
      clear('Confirme l’écran ' + screen + ' sur le PC de jeu dans les deux minutes.')
    else if (response.status === 204) clear('En attente du signal')
    else if (response.status === 200 && response.headers.get('Content-Type') === 'image/jpeg') {
      const blob = await response.blob()
      const previous = image.src
      image.src = URL.createObjectURL(blob)
      if (previous) URL.revokeObjectURL(previous)
      image.hidden = document.hidden
      notice.textContent = ''
    } else throw Error()
    setTimeout(() => watch(token, screen), response.status === 202 ? 600 : 125)
  } catch {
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
