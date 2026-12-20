import { createRequire } from 'node:module'

export { parseChord } from '../../renderer/public/deck/chords.js'

// INPUT Windows x64, union alignée à 8 octets. Appuis puis relâchements en ordre inverse.
export function keyEvents(keys, map) {
  const scans = keys.map(map)
  if (scans.some((n) => !n || n > 255)) return null
  const events = [...scans, ...scans.reverse()]
  const bytes = Buffer.alloc(events.length * 40)
  events.forEach((scan, i) => {
    const offset = i * 40
    bytes.writeUInt32LE(1, offset)
    bytes.writeUInt16LE(scan, offset + 10)
    bytes.writeUInt32LE(i < keys.length ? 8 : 10, offset + 12)
  })
  return bytes
}

let native
function windows() {
  const koffi = createRequire(import.meta.url)('koffi')
  const user = koffi.load('user32.dll'),
    kernel = koffi.load('kernel32.dll')
  const foreground = user.func('uintptr_t GetForegroundWindow()')
  const pidOf = user.func('uint32_t GetWindowThreadProcessId(uintptr_t, void *)')
  const open = kernel.func('uintptr_t OpenProcess(uint32_t, int, uint32_t)')
  const query = kernel.func('int QueryFullProcessImageNameW(uintptr_t, uint32_t, void *, void *)')
  const close = kernel.func('int CloseHandle(uintptr_t)')
  const state = user.func('int16_t GetAsyncKeyState(int)')
  const map = user.func('uint32_t MapVirtualKeyW(uint32_t, uint32_t)')
  const send = user.func('uint32_t SendInput(uint32_t, void *, int)')
  function gameWindow() {
    const hwnd = foreground(),
      pid = Buffer.alloc(4)
    if (!hwnd || !pidOf(hwnd, pid)) return null
    const handle = open(0x1000, 0, pid.readUInt32LE())
    if (!handle) return null
    try {
      const file = Buffer.alloc(65536),
        length = Buffer.alloc(4)
      length.writeUInt32LE(file.length / 2)
      if (!query(handle, 0, file, length)) return null
      return /\\StarCitizen\.exe$/i.test(file.toString('utf16le', 0, length.readUInt32LE() * 2)) ? hwnd : null
    } finally {
      close(handle)
    }
  }
  return {
    gameWindow,
    foreground,
    state,
    map: (key) => map(key, 0),
    send: (buf) => send(buf.length / 40, buf, 40)
  }
}

export function pressChord(chord, driver) {
  if (!driver && (process.platform !== 'win32' || process.arch !== 'x64'))
    return 'Clavier réservé à Windows x64'
  const win = driver ?? (native ??= windows())
  const target = win.gameWindow()
  if (!target) return 'Place Star Citizen au premier plan'
  const bytes = keyEvents(chord.keys, win.map)
  if (!bytes) return 'Touche non reconnue'
  if ([16, 17, 18, 91, 92, ...chord.keys].some((k) => win.state(k) < 0))
    return 'Relâche les touches du clavier'
  if (win.foreground() !== target) return 'Star Citizen a perdu le focus'
  const count = win.send(bytes)
  if (count !== bytes.length / 40) {
    if (count > 0) win.send(bytes.subarray(Math.max(count, bytes.length / 40 - count) * 40))
    return 'Saisie refusée par Windows'
  }
  return 'Raccourci envoyé'
}
