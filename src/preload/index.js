import { drawGauges } from './gauges.js'
import { contextBridge, ipcRenderer } from 'electron'

// Pont sécurisé entre le renderer (React) et le main process (Node).
// Le renderer n'a jamais accès direct à Node : tout passe par cette API.
// La voix du cockpit est réservée à la fenêtre principale. Le Deck local peut demander les actions API seules.
ipcRenderer.on('sc:draw', (_,id,data) => {
  ipcRenderer.send('sc:image',id,drawGauges(data))
})
// Seule la validation physique du texte visible peut servir, une fois, pendant l’événement.
let typedGesture
for (const name of ['keydown', 'click']) {
  window.addEventListener(name, event => {
    typedGesture = null
    if (!event.isTrusted) return
    const input = document.querySelector('textarea[data-game-chat]:enabled')
    if (!input) return
    if (name === 'keydown') {
      if (event.target !== input || event.key !== 'Enter' || event.repeat || event.shiftKey || event.isComposing) return
    } else if (!event.target.closest?.('button[data-game-send]:enabled')) return
    typedGesture = { event, text: input.value.trim() }
  }, true)
}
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
    studioEdit: slot => ipcRenderer.invoke('sc:studioEdit', slot),
    micStatus: active => ipcRenderer.invoke('sc:micStatus', active),
    submitChatAction: request => {
      const gesture = typedGesture
      typedGesture = null
      if (!gesture?.event.eventPhase || !gesture.text || gesture.text !== request?.text)
        return Promise.resolve('Commande non envoyée')
      return ipcRenderer.invoke('sc:submitChatAction', request)
    },
    voiceState: () => ipcRenderer.invoke('sc:voiceState'),
    voiceChat: (rows, wake, model) => voiceGesture('record') ? ipcRenderer.invoke('sc:voiceChat', { rows, wake, model }) : Promise.resolve(null),
    voiceArm: rows => voiceGesture('arm') ? ipcRenderer.invoke('sc:voiceArm', rows) : Promise.resolve(false),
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
    patch: (patch) => ipcRenderer.invoke('settings:patch', patch),
    export: () => ipcRenderer.invoke('settings:export'),
    import: () => ipcRenderer.invoke('settings:import')
  },
  localApi: {
    status: () => ipcRenderer.invoke('localapi:status')
  },
  external: {
    // Reçu quand le serveur local (VoiceAttack…) envoie une phrase à dire à l'IA.
    onAsk: (cb) => {
      const fn = (_e, payload) => cb(payload)
      ipcRenderer.on('external:ask', fn)
      return () => ipcRenderer.removeListener('external:ask', fn)
    }
  },
  conv: {
    list: (personaId) => ipcRenderer.invoke('conv:list', personaId),
    messages: (personaId, cid) => ipcRenderer.invoke('conv:messages', personaId, cid),
    saveMessages: (personaId, cid, messages) =>
      ipcRenderer.invoke('conv:saveMessages', personaId, cid, messages),
    create: (personaId) => ipcRenderer.invoke('conv:create', personaId),
    rename: (personaId, cid, title) => ipcRenderer.invoke('conv:rename', personaId, cid, title),
    delete: (personaId, cid) => ipcRenderer.invoke('conv:delete', personaId, cid),
    setActive: (personaId, cid) => ipcRenderer.invoke('conv:setActive', personaId, cid),
    export: (payload) => ipcRenderer.invoke('conv:export', payload)
  },
  models: {
    list: (draftSettings) => ipcRenderer.invoke('models:list', draftSettings)
  },
  dialog: {
    pickImage: () => ipcRenderer.invoke('dialog:pick-image'),
    pickModel: () => ipcRenderer.invoke('dialog:pick-model')
  },
  persona: {
    export: (persona) => ipcRenderer.invoke('persona:export', persona),
    import: () => ipcRenderer.invoke('persona:import')
  },
  tools: {
    run: (name, args) => ipcRenderer.invoke('tools:run', { name, args })
  },
  uex: {
    verify: (apiKey) => ipcRenderer.invoke('uex:verify', apiKey)
  },
  spotify: {
    authStart: (clientId) => ipcRenderer.invoke('spotify:authStart', clientId),
    status: () => ipcRenderer.invoke('spotify:status'),
    disconnect: () => ipcRenderer.invoke('spotify:disconnect')
  },
  hue: {
    discover: () => ipcRenderer.invoke('hue:discover'),
    pair: (bridgeIp) => ipcRenderer.invoke('hue:pair', bridgeIp),
    status: () => ipcRenderer.invoke('hue:status'),
    unpair: () => ipcRenderer.invoke('hue:unpair')
  },
  ha: {
    status: () => ipcRenderer.invoke('ha:status')
  },
  command: {
    run: (action) => ipcRenderer.invoke('command:run', action)
  },
  image: {
    generate: (prompt) => ipcRenderer.invoke('image:generate', prompt),
    models: () => ipcRenderer.invoke('image:models'),
    sdOptions: (draftSettings) => ipcRenderer.invoke('image:sdOptions', draftSettings),
    log: () => ipcRenderer.invoke('image:log'),
    clearLog: () => ipcRenderer.invoke('image:clearLog')
  },
  app: {
    version: () => ipcRenderer.invoke('app:version'),
    gpuInfo: () => ipcRenderer.invoke('app:gpuInfo')
  },
  gallery: {
    list: () => ipcRenderer.invoke('gallery:list'),
    delete: (id) => ipcRenderer.invoke('gallery:delete', id),
    clear: () => ipcRenderer.invoke('gallery:clear')
  },
  expression: {
    classify: (text, emotions) => ipcRenderer.invoke('expression:classify', { text, emotions })
  },
  stt: {
    onToggle: (cb) => {
      const fn = () => cb()
      ipcRenderer.on('stt:toggle', fn)
      return () => ipcRenderer.removeListener('stt:toggle', fn)
    },
    onGlobalStatus: (cb) => {
      const fn = (_e, status) => cb(status)
      ipcRenderer.on('stt:globalStatus', fn)
      return () => ipcRenderer.removeListener('stt:globalStatus', fn)
    },
    transcribeCloud: (wavBuffer, options) => ipcRenderer.invoke('stt:transcribeCloud', wavBuffer, options)
  },
  usage: {
    get: () => ipcRenderer.invoke('usage:get'),
    reset: () => ipcRenderer.invoke('usage:reset')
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
    voices: () => ipcRenderer.invoke('tts:voices'),
    speak: (text, voice) => ipcRenderer.invoke('tts:speak', { text, voice })
  },
  chat: {
    send: (messages, opts) => ipcRenderer.send('chat:send', messages, opts),
    abort: () => ipcRenderer.send('chat:abort'),
    onChunk: (cb) => {
      const fn = (_e, chunk) => cb(chunk)
      ipcRenderer.on('chat:chunk', fn)
      return () => ipcRenderer.removeListener('chat:chunk', fn)
    },
    onDone: (cb) => {
      const fn = (_e, full) => cb(full)
      ipcRenderer.on('chat:done', fn)
      return () => ipcRenderer.removeListener('chat:done', fn)
    },
    onError: (cb) => {
      const fn = (_e, msg) => cb(msg)
      ipcRenderer.on('chat:error', fn)
      return () => ipcRenderer.removeListener('chat:error', fn)
    },
    onTool: (cb) => {
      const fn = (_e, evt) => cb(evt)
      ipcRenderer.on('chat:tool', fn)
      return () => ipcRenderer.removeListener('chat:tool', fn)
    },
    onUsage: (cb) => {
      const fn = (_e, u) => cb(u)
      ipcRenderer.on('chat:usage', fn)
      return () => ipcRenderer.removeListener('chat:usage', fn)
    },
    onImage: (cb) => {
      const fn = (_e, payload) => cb(payload)
      ipcRenderer.on('chat:image', fn)
      return () => ipcRenderer.removeListener('chat:image', fn)
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
