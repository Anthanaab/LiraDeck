import { createRequire } from 'node:module'

// Electron fournit uniquement l'appui global. Pendant le maintien on vérifie
// exclusivement le relâchement de la touche micro choisie, sans écrire de touche.
function virtualKey(shortcut) {
  const key = shortcut.split('+').at(-1)
  if (/^[A-Z0-9]$/.test(key)) return key.charCodeAt(0)
  if (/^F([1-9]|1\d|2[0-4])$/.test(key)) return 111 + Number(key.slice(1))
  if (/^num\d$/.test(key)) return 96 + Number(key.slice(-1))
  const other = {
    Up: 38,
    Down: 40,
    Left: 37,
    Right: 39,
    Space: 32,
    Return: 13,
    Tab: 9,
    Backspace: 8,
    Delete: 46,
    Insert: 45,
    Home: 36,
    End: 35,
    PageUp: 33,
    PageDown: 34
  }
  return Object.hasOwn(other, key) ? other[key] : null
}
let keyState
function windowsReader() {
  if (process.platform !== 'win32') throw Error('Maintien global disponible sous Windows.')
  keyState ??= createRequire(import.meta.url)('koffi')
    .load('user32.dll')
    .func('short __stdcall GetAsyncKeyState(int vKey)')
  return (key) => !!(keyState(key) & 0x8000)
}
export function micShortcut(key, hold, send, read, timers = globalThis) {
  if (!hold) return { press: () => send('toggle'), dispose() {} }
  const code = virtualKey(key)
  if (!code) throw Error('Touche non prise en charge.')
  read ??= windowsReader()
  let timer,
    active = false,
    disposed = false
  function end(edge) {
    timers.clearInterval(timer)
    timer = null
    if (active) send(edge)
    active = false
  }
  function press() {
    if (disposed || timer) return
    try {
      if (!read(code)) return
      active = true
      send('down')
      timer = timers.setInterval(() => {
        try {
          if (!read(code)) end('up')
        } catch {
          end('cancel')
        }
      }, 20)
    } catch {
      end('cancel')
    }
  }
  return {
    press,
    dispose() {
      disposed = true
      end('cancel')
    }
  }
}
