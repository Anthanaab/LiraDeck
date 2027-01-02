// Les touches de façade ne sélectionnent que des instruments. Aucun identifiant d'action.
const banks = [
  [22, 14, 10],
  [19, 20, 6],
  [23, 24, 4]
]
const legends = [
  'H₂',
  'QT',
  'BOUCL.',
  'BOOST',
  'ALIM.',
  'ÉNER.',
  'VAIS.',
  'MAINT.',
  'AUTO.',
  'LISTE',
  'NAV',
  'TRAJ.',
  'CHRONO',
  'COM',
  'APP.',
  'DIAG.',
  null,
  null,
  null,
  'HOLO',
  'INGÉ',
  'HIST.',
  'VOL',
  'RÉS.',
  'ÉTAT',
  'VOY.',
  'SAUT',
  'ARMES',
  'CONTRAT',
  'JOURNAL',
  'VIT.',
  'MES.',
  'ROUE',
  'BOUCL.',
  'FORCE G',
  'ALT.',
  'CAP',
  'SOL',
  'VERT.',
  'LIEU',
  'CARB.',
  'SERV.',
  'LOI',
  'AIDES',
  'FLOTTE',
  'ROUTE',
  'CMD',
  'ATTENTE',
  'MINAGE'
]
export const isInstrument = (id) => Number.isInteger(id) && !!legends[id]
export function shortcuts(item, index) {
  const keys = item.mfdKeys
  return Array.isArray(keys) && keys.length === 3 && keys.every(isInstrument) && new Set(keys).size === 3
    ? [...keys]
    : [...banks[index % banks.length]]
}
export function assignShortcut(item, index, key, source) {
  if (!isInstrument(source) || !Number.isInteger(key) || key < 0 || key > 2) return
  const group = shortcuts(item, index)
  const other = group.indexOf(source)
  if (other !== -1) group[other] = group[key]
  group[key] = source
  item.mfdKeys = group
}
export function shortcutRail(item, index, readings, activate) {
  const group = document.createElement('div')
  group.className = 'flightKeys'
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', 'Raccourcis du MFD ' + (index + 1))
  for (const id of shortcuts(item, index)) {
    const key = document.createElement('button')
    key.type = 'button'
    key.textContent = legends[id]
    key.title = readings[id][0]
    key.setAttribute('aria-label', key.title)
    key.setAttribute('aria-pressed', String(item.source === id))
    key.onclick = () => activate(id)
    group.append(key)
  }
  return group
}

export function addStation(layout, kind) {
  if (layout.pages.length >= 24 || !['console', 'blank'].includes(kind)) return false
  const empty = kind === 'blank'
  const controls = empty
    ? []
    : [
        ['Réacteurs', 'power', 'guard', 'reactors'],
        ['Moteurs', 'power', 'lever', 'engines'],
        ['Refroid.', 'fan', 'lever', 'coolers'],
        ['Boucliers', 'shield', 'lever', 'generators'],
        ['Puissance', 'bolt', 'dial', ''],
        ['Capteurs', 'scan', 'dial', ''],
        ['Phares', 'lights', 'lever', 'lights'],
        ['Portes', 'door', 'guard', 'doors']
      ]
  const base = empty ? 'Page libre' : 'Console'
  let name = base
  for (let n = 2; layout.details.some((d) => d.name === name); n++) name = base + ' ' + n
  layout.pages.push(
    controls.map(([label, symbol, mechanism, signal]) => ({
      label,
      symbol,
      mechanism,
      signal,
      color: 'blue'
    }))
  )
  layout.details.push({
    name,
    bezel: 'pilot',
    screens: empty ? [] : [{ source: 4, color: 'blue', style: 'Arc', mfdKeys: [4, 20, 24] }],
    boxes: empty
      ? []
      : [
          ...controls.map((_, i) => ({ x: 40 + (i % 4) * 15, y: i >= 4 ? 50 : 0, w: 15, h: 50 })),
          { x: 0, y: 0, w: 40, h: 100 }
        ]
  })
  return true
}

// Le capot est propre à une tuile. Le second appui doit être distinct et volontaire.
export function safetyCover(button, feedback) {
  const message = 'Capot ouvert · confirme sous 4 s'
  // En anglais, le texte affiché n’est plus celui écrit ici.
  const shown = () => globalThis.window?.liraEnglish?.source(feedback) ?? feedback.textContent
  let opened = 0,
    timer
  function shut() {
    clearTimeout(timer)
    opened = 0
    if (button.isConnected && button.classList.contains('openGuard') && shown() === message)
      feedback.textContent = 'Capot refermé · aucun envoi'
    button.classList.remove('openGuard')
    button.removeAttribute('aria-description')
  }
  button.addEventListener('pointercancel', shut)
  button.addEventListener('blur', shut)
  button.addEventListener('closeguard', shut)
  return () => {
    const now = performance.now()
    if (opened && button.classList.contains('openGuard') && now - opened < 4000) {
      if (now - opened < 350) return false
      shut()
      return true
    }
    clearTimeout(timer)
    opened = now
    button.classList.add('openGuard')
    button.setAttribute('aria-description', message)
    feedback.textContent = message
    timer = setTimeout(shut, 4000)
    return false
  }
}

// Signature de synthèse locale par constructeur. Les sons explicites d'une tuile restent prioritaires.
const voices = {
  lira: [1, 'sine'],
  drake: [0.72, 'triangle'],
  anvil: [0.85, 'square'],
  argo: [0.79, 'triangle'],
  rsi: [1.13, 'sine'],
  aegis: [1.07, 'triangle'],
  origin: [1.26, 'sine'],
  crusader: [1.18, 'sine'],
  esperia: [1.21, 'triangle'],
  banu: [1.03, 'sine'],
  gatac: [1.1, 'triangle'],
  misc: [0.96, 'sine'],
  mirai: [1.16, 'triangle'],
  co: [0.88, 'triangle'],
  tumbril: [0.81, 'square'],
  kruger: [1.09, 'sine'],
  aopoa: [1.23, 'triangle']
}
export function timbre(brand) {
  const [ratio, wave] = Object.hasOwn(voices, brand) ? voices[brand] : voices.lira
  return { ratio, wave }
}
export function clack(ctx, kind, brand, volume) {
  const { ratio } = timbre(brand)
  const pitch = { lever: 1200, dial: 2400, guard: 800, selector: 1840 }[kind] || 1600
  const duration = kind === 'guard' ? 0.052 : 0.03
  const samples = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate)
  const data = samples.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / data.length)
  const start = ctx.currentTime
  for (const [offset, scale] of [
    [0, 1],
    [duration * 0.8, 0.44]
  ]) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    source.buffer = samples
    filter.type = 'bandpass'
    filter.frequency.value = ratio * pitch * (offset ? 0.6 : 1)
    filter.Q.value = 1.6
    gain.gain.value = volume * scale * 0.48
    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start(start + offset)
  }
}

// Les réglages de lumière sont locaux et indépendants de la source affichée.
export function mfdTools(root, item, onChange) {
  root.innerHTML = `<label class="mfdDimmer">
    <i aria-hidden="true"></i><span>Rétroéclairage <output></output></span>
    <input type="range" min="20" max="100" step="1" aria-label="Rétroéclairage du MFD"/>
    </label><button type="button" aria-label="Mode nuit du MFD"></button>`
  const level = root.querySelector('input'),
    night = root.querySelector('button')
  function refresh() {
    level.value = item.brightness ?? 100
    root.querySelector('output').textContent = level.value + ' %'
    root.style.setProperty('--rotation', (Number(level.value) - 60) * 3 + 'deg')
    night.setAttribute('aria-pressed', String(!!item.night))
    night.textContent = item.night ? 'Nuit · active' : 'Nuit'
  }
  level.oninput = () => {
    item.brightness = +level.value
    refresh()
    onChange(true)
  }
  level.onchange = () => onChange(false)
  night.onclick = () => {
    item.night = !item.night
    refresh()
    onChange(false)
  }
  refresh()
}
