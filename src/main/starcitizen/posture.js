import { createRequire } from 'node:module'
import { footActions, footSettings, windowsKey } from '../../shared/footKeys.js'

// Lecture seule de l’état des touches réglées, uniquement à pied et quand la fenêtre du
// jeu est au premier plan. Rien n’est enregistré, envoyé ni simulé.
let system
function windowsKeyboard() {
  if (process.platform !== 'win32') return null
  if (system) return system
  const user = createRequire(import.meta.url)('koffi').load('user32.dll')
  const state = user.func('short __stdcall GetAsyncKeyState(int vKey)')
  const fromScan = user.func('uint32_t __stdcall MapVirtualKeyW(uint32_t code, uint32_t type)')
  const front = user.func('void* __stdcall GetForegroundWindow()')
  const title = user.func('int __stdcall GetWindowTextW(void* window, void* text, int size)')
  const text = Buffer.alloc(256)
  return (system = {
    pressed: (key) => !!(state(key) & 0x8000),
    // 3 : place vers touche, en distinguant la gauche de la droite.
    fromScan: (scan) => fromScan(scan, 3),
    title() {
      const window = front()
      const length = window ? title(window, text, text.length / 2) : 0
      return text.toString('utf16le', 0, length * 2)
    }
  })
}

const holsterHold = 350
const moves = ['forward', 'back', 'left', 'right']

export function createPosture({
  settings,
  keyboard = windowsKeyboard,
  timers = globalThis,
  now = () => performance.now()
}) {
  let timer = null,
    fed = 0,
    read = -Infinity,
    options = null,
    device = null,
    keys = {},
    held = {},
    state = null
  function stop() {
    if (timer !== null) timers.clearInterval(timer)
    timer = state = null
    held = {}
    read = -Infinity
  }
  function load(time) {
    if (time - read < 2000) return
    read = time
    options = footSettings(settings())
    device = options.enabled ? keyboard() : null
    if (!device) return
    keys = Object.fromEntries(
      Object.keys(footActions).map((id) => [id, windowsKey(options[id], device.fromScan)])
    )
  }
  function check() {
    const time = now()
    if (time - fed > 2000) return stop()
    try {
      load(time)
      if (!device) return stop()
      if (device.title().trim() !== 'Star Citizen') {
        // Hors du jeu, une touche tapée ailleurs ne compte pas. Accroupi et arme restent.
        held = {}
        state.walking = state.running = false
        return
      }
      const first = !Object.keys(held).length
      const was = held
      held = {}
      for (const [id, key] of Object.entries(keys))
        held[id] = key && device.pressed(key) ? was[id] || time : 0
      const tapped = (id) => !first && held[id] && !was[id]
      const [forward, back, left, right] = moves.map((id) => !!held[id])
      state.walking = forward !== back || left !== right
      if (tapped('crouch')) state.crouched = !state.crouched
      if (tapped('jump')) state.crouched = false
      // On ne court ni accroupi ni à reculons.
      state.running = state.walking && !!held.sprint && !state.crouched && (forward || !back)
      if (['weapon1', 'weapon2', 'weapon3'].some(tapped)) state.armed = true
      if (tapped('unarmed') || (held.holster && time - held.holster >= holsterHold)) state.armed = false
    } catch {
      device = null
      stop()
    }
  }
  return {
    // Appelé à chaque trame du jeu. Quitter la marche à pied remet la posture debout.
    follow(onFoot) {
      if (!onFoot) return stop()
      fed = now()
      if (timer !== null) return
      load(fed)
      if (!device) return
      state = { walking: false, running: false, crouched: false, armed: false }
      timer = timers.setInterval(check, 15)
      timer?.unref?.()
    },
    read: () => (state ? { ...state } : null),
    stop
  }
}
