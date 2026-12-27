import { drawGauges } from './gauges.js'
import { contextBridge, ipcRenderer } from 'electron'

// Pont sécurisé entre le renderer (React) et le main process (Node).
// Le renderer n'a jamais accès direct à Node : tout passe par cette API.
// La voix du cockpit est réservée à la fenêtre principale. Le Deck local peut demander les actions API seules.
ipcRenderer.on('sc:draw', (_,id,data) => {
  ipcRenderer.send('sc:image',id,drawGauges(data))
})
let voiceClick
let micEdge = false
function voiceGesture(name) {
  if (name === 'record' && micEdge) {
    micEdge = false
    return true
  }
  if (!voiceClick?.eventPhase || voiceClick.target.closest('[data-sc-voice]')?.dataset.scVoice !== name) return false
  voiceClick = null
  return true
}
let slotChange
window.addEventListener('change', event => {
  slotChange = event.isTrusted && event.target.matches?.('select[data-sc-slot]:enabled') ? event : null
}, true)
let sceneClick
let screenActions
let approveScreen
let networkConsent
let consent
let connectionClick
for (const name of ['pointerdown', 'pointerup', 'keydown', 'keyup']) {
  window.addEventListener(name, event => {
    voiceClick = event.isTrusted && !event.repeat && event.target.closest?.('button[data-sc-voice=record][data-hold]:enabled') ? event : null
  }, true)
}
window.addEventListener('click', event => {
  sceneClick = event.isTrusted && event.target.closest?.('button[data-sc-scene]:enabled') ? event : null
  voiceClick = event.isTrusted && event.target.closest?.('button[data-sc-voice]:enabled:not([data-hold])') ? event : null
  screenActions = event.isTrusted && event.target.closest?.('button[data-sc-remote]:enabled') ? event : null
  approveScreen = event.isTrusted && event.target.closest?.('button[data-sc-screen]:enabled') ? event : null
  networkConsent = event.isTrusted && event.target.closest?.('button[data-sc-share]:enabled') ? event : null
  connectionClick = event.isTrusted && event.target.closest?.('button[data-sc-connect]:enabled') ? event : null
  consent = event.isTrusted && event.target.closest?.('button[data-sc-enable]:enabled') ? event : null
}, true)
const api = {
  starCitizen: {
    scene: (change) => {
      if (change?.op !== 'list') {
        if (!sceneClick?.eventPhase || sceneClick.target.closest('[data-sc-scene]')?.dataset.scScene !== change?.op)
          return Promise.reject(Error('Clic local requis'))
        sceneClick = null
      }
      return ipcRenderer.invoke('sc:scene', change)
    },
    flightLog: (change) => ipcRenderer.invoke('sc:flightLog', change),
    instruments: () => ipcRenderer.invoke('sc:instruments'),
    onRig: cb=>{
      const fn=(_,payload)=>cb(payload)
      ipcRenderer.on('sc:applyRig',fn)
      return ()=>ipcRenderer.removeListener('sc:applyRig',fn)
    },
    rigDone:(id,ok)=>ipcRenderer.invoke('sc:rigDone',{id,ok}),
    studioScreens:()=>ipcRenderer.invoke('sc:studioScreens'),
    deckShot:(slot)=>ipcRenderer.invoke('sc:deckShot',slot),
    seenShips:()=>ipcRenderer.invoke('sc:seenShips'),
    boardShot:(board)=>ipcRenderer.invoke('sc:boardShot',board),
    studioEdit: slot => ipcRenderer.invoke('sc:studioEdit', slot),
    micStatus: active => ipcRenderer.invoke('sc:micStatus', active),
    voiceState: () => ipcRenderer.invoke('sc:voiceState'),
    // Sans clic, l’activation n’aboutit que si le joueur l’a choisie une fois pour toutes.
    voiceArm: (rows, wake) => ipcRenderer.invoke('sc:voiceArm', { rows, wake, auto: !voiceGesture('arm') }),
    voiceAuto: (value) => value === true && !voiceGesture('arm') ? Promise.resolve(false) : ipcRenderer.invoke('sc:voiceAuto', value),
    voiceBegin: () => voiceGesture('record') ? ipcRenderer.invoke('sc:voiceBegin') : Promise.resolve(null),
    voiceFinish: id => voiceGesture('record') ? ipcRenderer.invoke('sc:voiceFinish', id) : Promise.resolve(false),
    voiceSubmit: (id, text) => ipcRenderer.invoke('sc:voiceSubmit', { id, text }),
    voiceOff: () => ipcRenderer.invoke('sc:voiceOff'),
    voiceCancel: id => ipcRenderer.invoke('sc:voiceCancel', id),
    onVoiceMic: cb => {
      const fn = (_, edge = 'toggle') => {
        micEdge = edge !== 'cancel'
        try { cb(edge) } finally { micEdge = false }
      }
      ipcRenderer.on('stt:toggle', fn)
      return () => ipcRenderer.removeListener('stt:toggle', fn)
    },
    snapshot: () => ipcRenderer.invoke('sc:snapshot'),
    start: (phrase, remember=false, autoActions=false) => {
      if (!connectionClick?.eventPhase) return Promise.resolve(false)
      connectionClick = null
      return ipcRenderer.invoke('sc:start', { phrase, remember, autoActions })
    },
    forgetPhrase: () => ipcRenderer.invoke('sc:forgetPhrase'),
    lanActions: id => {
      const button=screenActions?.target.closest('[data-sc-remote]')
      if(!screenActions?.eventPhase || button?.dataset.scRemote!==id)return Promise.resolve(false)
      screenActions=null
      return ipcRenderer.invoke('sc:lanActions',{id,enable:button.dataset.enable==='true',activate:button.dataset.activate==='true'})
    },
    disconnect: () => ipcRenderer.invoke('sc:disconnect'),
    simulate: name => ipcRenderer.invoke('sc:simulate', name),
    enable: () => {
      if (!consent?.eventPhase) return Promise.resolve('Confirmation locale requise')
      consent = null
      return ipcRenderer.invoke('sc:enable', { api: true })
    },
    lock: ()=>ipcRenderer.invoke('sc:lock'),
    onOpenStudio: (callback) => {
      const receive = (_, request) => callback(request)
      ipcRenderer.on('sc:openStudio', receive)
      return () => ipcRenderer.removeListener('sc:openStudio', receive)
    },
    studioOverlay: (slot, show) => ipcRenderer.invoke('sc:studioOverlay', {slot, show}),
    openDeck: (slot) => ipcRenderer.invoke('sc:openDeck',slot),
    deckGroup: (change) => ipcRenderer.invoke('sc:deckGroup',change),
    openGroup: () => ipcRenderer.invoke('sc:openGroup'),
    openPanel: displayId => ipcRenderer.invoke('sc:openPanel',displayId),
    screens: () => ipcRenderer.invoke('sc:screens'),
    lanList: () => ipcRenderer.invoke('sc:lanList'),
    lanPreviews: () => ipcRenderer.invoke('sc:lanPreviews'),
    lanConfigure: (id, settings) => {
      if (settings.slot !== undefined) {
        const input = slotChange?.target
        if (!slotChange?.eventPhase || input.dataset.scSlot !== id || Number(input.value) !== settings.slot)
          return Promise.resolve(false)
        slotChange = null
      }
      return ipcRenderer.invoke('sc:lanConfigure', { ...settings, id })
    },
    lanAssign: (id, page) => ipcRenderer.invoke('sc:lanAssign', { id, page }),
    lanApprove: id => {
      if(!approveScreen?.eventPhase || approveScreen.target.closest('[data-sc-screen]').dataset.scScreen!==id) return Promise.resolve(false)
      approveScreen=null
      return ipcRenderer.invoke('sc:lanApprove',id)
    },
    lanStart: (address, slot=0) => {
      if(!networkConsent?.eventPhase) return Promise.resolve(null)
      networkConsent=null
      return ipcRenderer.invoke('sc:lanStart', {address, slot})
    },
    lanStop: () => ipcRenderer.invoke('sc:lanStop'),
    lanInvite: () => ipcRenderer.invoke('sc:lanInvite'),
    lanRevoke: (id) => ipcRenderer.invoke('sc:lanRevoke', id),
    lanReset: () => ipcRenderer.invoke('sc:lanReset')
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (next) => ipcRenderer.invoke('settings:set', next),
    patch: (patch) => ipcRenderer.invoke('settings:patch', patch)
  },
  starFleet: {
    status: (force) => ipcRenderer.invoke('starfleet:status', force === true),
    login: (form) => ipcRenderer.invoke('starfleet:login', form),
    logout: () => ipcRenderer.invoke('starfleet:logout')
  },
  app: {
    version: () => ipcRenderer.invoke('app:version')
  },
  stt: {
    onGlobalStatus: (cb) => {
      const fn = (_e, status) => cb(status)
      ipcRenderer.on('stt:globalStatus', fn)
      ipcRenderer.invoke('stt:globalStatus').then(cb)
      return () => ipcRenderer.removeListener('stt:globalStatus', fn)
    },
    // Prochain bouton de joystick pressé, jusqu'à l'arrêt renvoyé.
    captureStick: (cb) => {
      const fn = (_e, key) => cb(key)
      ipcRenderer.on('stt:stick', fn)
      ipcRenderer.send('stt:captureStick', true)
      return () => {
        ipcRenderer.removeListener('stt:stick', fn)
        ipcRenderer.send('stt:captureStick', false)
      }
    },
    windowsCheck: () => ipcRenderer.invoke('stt:windowsCheck'),
    windowsMicrophone: () => ipcRenderer.invoke('stt:windowsMicrophone'),
    windowsLanguages: () => ipcRenderer.invoke('stt:windowsLanguages'),
    transcribeCloud: (wavBuffer, options) => ipcRenderer.invoke('stt:transcribeCloud', wavBuffer, options)
  },
  update: {
    install: () => ipcRenderer.invoke('update:install'),
    check: () => ipcRenderer.invoke('update:check'),
    onAvailable: (cb) => {
      const fn = (_e, info) => cb(info)
      ipcRenderer.on('update:available', fn)
      return () => ipcRenderer.removeListener('update:available', fn)
    },
    onNone: (cb) => {
      const fn = () => cb()
      ipcRenderer.on('update:none', fn)
      return () => ipcRenderer.removeListener('update:none', fn)
    },
    onProgress: (cb) => {
      const fn = (_e, info) => cb(info)
      ipcRenderer.on('update:progress', fn)
      return () => ipcRenderer.removeListener('update:progress', fn)
    },
    onReady: (cb) => {
      const fn = (_e, info) => cb(info)
      ipcRenderer.on('update:ready', fn)
      return () => ipcRenderer.removeListener('update:ready', fn)
    },
    onError: (cb) => {
      const fn = (_e, msg) => cb(msg)
      ipcRenderer.on('update:error', fn)
      return () => ipcRenderer.removeListener('update:error', fn)
    }
  },
  tts: {
    speak: (lines, voice, language) => ipcRenderer.invoke('tts:speak', { lines, voice, language })
  }
}

contextBridge.exposeInMainWorld('api', api)
