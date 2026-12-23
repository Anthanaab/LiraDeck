import { BrowserWindow } from 'electron'
import { join } from 'node:path'

const width = 1280
const height = 720

// Une disposition enregistrée, un modèle ou un brouillon, tel que la fenêtre principale l’affiche.
export function shotRequest(request) {
  const { layout, page, accent = '' } = request || {}
  const { pages, details } = layout || {}
  if (!Array.isArray(pages) || !Array.isArray(details) || pages.length > 24 || details.length !== pages.length) return null
  if (!Number.isInteger(page) || !pages[page] || !details[page]) return null
  if (accent !== '' && !/^#[a-f0-9]{6}$/i.test(accent)) return null
  const text = [layout, page, accent].map((value) => JSON.stringify(value)).join()
  return text.length <= 16 * 1024 * 1024 ? text : null
}

// Image d’un tableau fermé, dessinée par le vrai Deck dans une fenêtre cachée : valeurs de
// démonstration, aucun pont vers l’application, donc ni télémétrie, ni commande, ni réglage.
// Une seule fenêtre, gardée quelques secondes pour enchaîner les images, puis fermée.
export function createBoardShots(directory, cockpitContents) {
  let window,
    ready,
    idle,
    waiting = 0,
    queue = Promise.resolve()
  function close() {
    clearTimeout(idle)
    if (window && !window.isDestroyed()) window.destroy()
    window = null
  }
  function open() {
    if (window && !window.isDestroyed()) return window
    window = new BrowserWindow({
      width,
      height,
      enableLargerThanScreen: true,
      useContentSize: true,
      show: false,
      backgroundColor: '#060e16',
      webPreferences: {
        offscreen: true,
        backgroundThrottling: false,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    window.setContentSize(width, height)
    cockpitContents.add(window.webContents)
    window.webContents.setAudioMuted(true)
    window.webContents.setFrameRate(20)
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event) => event.preventDefault())
    ready = window.loadFile(join(directory, '../deck/index.html'), { query: { apercu: '1', image: '1' } })
    ready.catch(() => {})
    return window
  }
  async function draw(text) {
    const contents = open().webContents
    await ready
    await contents.executeJavaScript('window.liraDraw(' + text + ')')
    const image = await new Promise((resolve) => {
      contents.once('paint', (_event, _dirty, painted) => resolve(painted))
      contents.invalidate()
    })
    if (image.isEmpty()) return null
    const small = image.resize({ width: 960, height: 540, quality: 'good' })
    return 'data:image/jpeg;base64,' + small.toJPEG(82).toString('base64')
  }
  function take(request) {
    const text = shotRequest(request)
    if (!text || waiting >= 200) return null
    waiting++
    clearTimeout(idle)
    const shot = queue.then(async () => {
      let timer
      try {
        const late = new Promise((_, reject) => {
          timer = setTimeout(() => reject(Error('Aperçu trop long')), 8000)
        })
        return await Promise.race([draw(text), late])
      } catch {
        close()
        return null
      } finally {
        clearTimeout(timer)
        if (!--waiting) idle = setTimeout(close, 4000)
      }
    })
    queue = shot
    return shot
  }
  return { take, close }
}
