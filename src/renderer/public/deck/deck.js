const $ = (id) => document.getElementById(id)
const paths = {
  pilot: 'M3 19 12 3l9 16-9-4zM12 15v6',
  edit: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4M4 20h16',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  gear: 'M4 4h16M8 4l4 5 4-5M12 9v6M7 11h10M6 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  lights: 'M13 5Q2 5 2 12t11 7zM16 7l5-2m-5 5 6-1m-6 5 6 1m-6 2 5 2',
  vtol: 'M3 9l9-6 9 6M3 15l9-6 9 6M12 10v11M3 21h4m10 0h4',
  door: 'M3 20V4h18v16M7 20V8h10v12M12 9v11M2 20h20',
  power: 'M12 2v10M7 5a9 9 0 1 0 10 0',
  scan: 'M12 12 19 5M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11v2',
  shield: 'M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM12 7v10M7 12h10',
  target: 'M5 5h4M5 5v4m14-4h-4m4 0v4M5 19h4m-4 0v-4m14 4h-4m4 0v-4M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  nav: 'M3 11 21 3l-8 18-2-8z',
  system: 'M3 7h3m4 0h11M3 17h11m4 0h3M6 4h4v6H6zM14 14h4v6h-4z',
  fuel: 'M3 21V4h11v17M2 21h13M6 7h5v5H6zM14 13h2q1 0 1 2v2a2 2 0 0 0 4 0V9l-4-4M18 7v3h3',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7'
}
const icon = (name) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>'
const colors = ['blue', 'orange', 'green', 'purple', 'red']
const colorNames = ['Cyan', 'Ambre', 'Menthe', 'Violet', 'Corail']
const symbols = {
  gear: 'Train',
  lights: 'Phares',
  vtol: 'Poussée',
  door: 'Portes',
  power: 'Marche',
  scan: 'Radar',
  shield: 'Bouclier',
  target: 'Cible',
  nav: 'Route',
  bolt: 'Énergie'
}
const pages = [
  ['pilot', 'Vol'],
  ['target', 'Combat'],
  ['nav', 'Navigation'],
  ['system', 'Systèmes']
]
const templates = [
  [
    'Train|gear|N|blue',
    'Phares|lights|L|orange',
    'VTOL|vtol|K|blue',
    'Portes|door|F3|blue',
    'Moteurs|power|I|green',
    'Ping|scan|Tab|blue'
  ],
  [
    'Cible|target|T|red',
    'Boucliers|shield|O|blue',
    'Radar|scan|R|green',
    'Évasion|vtol|H|orange',
    'Armement|bolt|P|red',
    'Énergie|power|U|blue'
  ],
  [
    'Route|nav|F2|blue',
    'Balise|target|B|orange',
    'Scan|scan|V|blue',
    'Décollage|vtol|K|blue',
    'Phares|lights|L|green',
    'Saut|bolt|J|purple'
  ],
  [
    'Puissance|power|U|green',
    'Boucliers|shield|O|blue',
    'Éclairage|lights|L|orange',
    'Soute|door|F3|blue',
    'Radar|scan|R|purple',
    'Boost|bolt|Maj|blue'
  ]
]
const readings = [
  ['Hydrogène', 'fuel', 72, 'Réserve boost', '85 %'],
  ['Quantique', 'bolt', 38, 'Altitude', '1 840 m'],
  ['Boucliers', 'shield', 94, 'Intégrité', '98 %'],
  ['Poussée', 'vtol', 61, 'Vitesse', '247 m/s']
]
const fresh = () => ({
  hud: [
    { source: 0, color: 'blue', style: 'Arc' },
    { source: 1, color: 'orange', style: 'Arc' }
  ],
  pages: templates.map((row) =>
    row.map((str) => {
      const [label, symbol, key, color] = str.split('|')
      return { label, symbol, key, color, mode: 'Clavier', action: Object.keys(symbols).indexOf(symbol) }
    })
  )
})
let config,
  page = 0,
  selected = 0,
  editing = false,
  backup
const storageName = (real) => (real ? 'lira-deck-game-v1' : 'lira-deck-demo-v1')
function loadLayout(real) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageName(real)))
    if (
      saved?.pages.length === 4 &&
      saved.pages.every(
        (row) =>
          row.length === 6 &&
          row.every(
            (b) =>
              Object.hasOwn(symbols, b.symbol) &&
              colors.includes(b.color) &&
              typeof b.label === 'string' &&
              typeof b.key === 'string'
          )
      ) &&
      saved.hud.length === 2 &&
      saved.hud.every((h) => Number.isInteger(h.source) && readings[h.source] && colors.includes(h.color))
    )
      return saved
  } catch {}
  return fresh()
}
config = loadLayout(false)
const layouts = [config, loadLayout(true)]
const states = new WeakSet([config.pages[0][1], config.pages[0][4]])
const svg = (d, attrs = '') => '<path d="' + d + '" ' + attrs + '/>'
// Le mode démo reste isolé des commandes du jeu, même après rechargement.
let live = false,
  telemetry = null,
  usbCode = '',
  epoch = 0,
  pending = false
const controls = () => telemetry?.controls
const info = () =>
  !live
    ? 'Aucun envoi au jeu'
    : controls()
      ? 'Choisis les commandes en édition'
      : telemetry?.status === 'Flux actif'
        ? 'Commandes verrouillées sur le PC'
        : telemetry?.status || 'Connexion…'
function binding(item) {
  const keyboard = item.method === 'Clavier'
  const value = keyboard ? item.chord : item.gameAction
  const list = controls()
  if (
    !value ||
    !list ||
    (keyboard ? !list.keys.includes(value) : !list.actions.some((a) => a.name === value))
  )
    return null
  return { kind: keyboard ? 'key' : 'api', value }
}
function actionSelect(item) {
  const keyboard = item.method === 'Clavier'
  const prop = keyboard ? 'chord' : 'gameAction'
  const label = document.createElement('label')
  label.textContent = keyboard ? 'Raccourci autorisé sur le PC' : 'Action proposée par le jeu'
  const select = document.createElement('select')
  select.add(new Option('Aucune affectation', ''))
  if (keyboard) {
    for (const key of controls()?.keys || []) select.add(new Option(key, key))
  } else {
    for (const a of controls()?.actions || [])
      select.add(new Option([a.group, a.name].filter(Boolean).join(' · '), a.name))
  }
  select.value = binding(item)?.value || ''
  select.disabled = select.length === 1
  select.onchange = () => {
    item[prop] = select.value
    paint()
  }
  label.append(select)
  if (select.disabled) label.append('Active cette méthode sur le PC.')
  $('fields').append(label)
}
async function request(command) {
  if (window.liraDeck) return command ? window.liraDeck.tap(command) : window.liraDeck.read()
  const res = await fetch(command ? '/tap' : '/deck-state', {
    method: command ? 'POST' : 'GET',
    headers: { 'X-Lira-Code': usbCode, ...(command ? { 'Content-Type': 'application/json' } : {}) },
    body: command ? JSON.stringify(command) : undefined,
    signal: AbortSignal.timeout(command ? 3000 : 1500),
    cache: 'no-store',
    redirect: 'error'
  })
  if (!res.ok) throw Error(res.status === 429 ? 'Réessaie dans 30 secondes' : 'Code refusé ou partage arrêté')
  return res.json()
}
async function press(item, button) {
  const action = binding(item)
  if (!action || pending || !controls()?.ticket) return
  const ticket = controls().ticket
  const origin = epoch
  pending = true
  button.classList.add('on')
  $('feedback').textContent = 'Envoi…'
  try {
    const result = await request({ ...action, ticket })
    if (origin === epoch) $('feedback').textContent = result
  } catch {
    if (origin === epoch) $('feedback').textContent = 'Résultat inconnu · vérifie dans le jeu'
  } finally {
    pending = false
    button.classList.remove('on')
  }
}
function source(next, reason) {
  epoch++
  if (editing) finish(false)
  layouts[Number(live)] = config
  live = next
  config = layouts[Number(live)]
  selected = page = 0
  telemetry = null
  if (!live) usbCode = ''
  $('source').textContent = live ? 'Simulation' : 'Jeu local'
  document.querySelector('.shipname').textContent = live ? 'STAR CITIZEN' : 'ARV–07  /  ALTAÏR'
  document.querySelector('.sim').textContent = live ? 'Lecture seule' : 'Simulation'
  window.liraDeck?.edit(!live)
  render()
  if (reason) $('feedback').textContent = reason
  if (live) poll(epoch)
}
async function poll(origin) {
  try {
    const data = await request()
    if (origin !== epoch) return
    if (data.simulation) {
      source(false, 'Active le jeu sur le PC')
      return
    }
    const previous = telemetry
    telemetry = data
    const changed =
      !previous ||
      !!previous.controls !== !!data.controls ||
      previous.status !== data.status ||
      JSON.stringify([previous.controls?.keys, previous.controls?.actions]) !==
        JSON.stringify([data.controls?.keys, data.controls?.actions])
    if (changed) {
      document.querySelector('.sim').textContent = controls() ? 'Jeu · actif' : 'Lecture seule'
      render()
    } else if (!editing) paintHud()
    setTimeout(() => poll(origin), 300)
  } catch (error) {
    if (origin === epoch)
      source(
        false,
        error.message === 'Réessaie dans 30 secondes' ? error.message : 'Liaison perdue ou code refusé'
      )
  }
}
$('source').onclick = () => {
  if (live || window.liraDeck) source(!live)
  else $('pair').showModal()
}
$('pairForm').onsubmit = (event) => {
  event.preventDefault()
  usbCode = $('usb').value
  $('usb').value = ''
  $('pair').close()
  source(true)
}
$('closePair').onclick = () => {
  $('usb').value = ''
  $('pair').close()
}
function measured(key, unit) {
  const value = telemetry?.[key]
  return Number.isFinite(value) ? Math.round(unit === '%' ? value * 100 : value) + unit : '—'
}

function gauge(h) {
  let [name, symbol, value, aux, amount] = readings[h.source]
  if (live) {
    const metric = ['hydrogen', 'quantum', null, null][h.source]
    value = Number.isFinite(telemetry?.[metric]) ? Math.round(telemetry[metric] * 100) : null
    amount = [measured('boost', '%'), measured('altitude', ' m'), '—', measured('speed', ' m/s')][h.source]
  }
  const arc = 'M36 164 A93 93 0 1 1 184 164'
  let marks = ''
  for (let i = 0; i <= 44; i++) {
    const major = i % 4 === 0
    marks +=
      '<path d="M110 27v' +
      (major ? 10 : 4) +
      '" transform="rotate(' +
      (i * 5.7 - 125.4) +
      ' 110 108)" stroke="' +
      (value > 0 && i / 44 <= value / 100 ? 'currentColor' : '#405460') +
      '" stroke-width="' +
      (major ? 2 : 1) +
      '"/>'
  }
  const dial =
    h.style === 'Arc'
      ? svg(arc, 'stroke="#243947" stroke-width="8"') +
        svg(
          arc,
          'stroke="currentColor" stroke-width="8" pathLength="100" stroke-dasharray="' +
            (value || 0) +
            ' 100"'
        ) +
        marks
      : Array.from({ length: 25 }, (_, i) =>
          svg(
            'M' + (13 + i * 8) + ' 152v18',
            'stroke-width="5" stroke="' + (i * 4 < value ? 'currentColor' : '#334651') + '"'
          )
        ).join('')
  return (
    '<span class="hudLabel">' +
    icon(symbol) +
    name +
    '</span><div class="dial"><svg viewBox="0 0 220 190" fill="none">' +
    dial +
    '</svg><div class="number">' +
    (value ?? '—') +
    '<span>%</span></div></div><div class="aux">' +
    aux +
    '<b>' +
    amount +
    '</b></div>'
  )
}

// Plan original en symétrie axiale. Le dessin est décoratif.
function airframe() {
  const wing =
    [
      [
        'M0 -116 12 -82 18 -34 39 -5 54 -31 65 -25 66 -4 116 38 123 67 72 49 67 78 46 86 31 63 21 96 0 85Z',
        '#163d51'
      ],
      ['M18 -33 42 3 43 50 21 65 9 16Z', '#225770'],
      ['M65 -4 117 40 122 65 67 42Z', '#204b61'],
      ['M71 11 107 41 110 49 71 33Z', '#0c2433'],
      ['M74 43 118 63 102 48 73 37Z', '#3c7184'],
      ['M45 -3 53 -34 63 -29 70 -4 69 65 63 78 44 78 39 61Z', '#0e293b'],
      ['M48 1 55 -20 62 0 62 53 48 53Z', '#28566c'],
      ['M47 58H64L62 73H48Z', '#448499'],
      ['M0 -116 11 -77 14 -33 24 12 17 75 0 87Z', '#25617a'],
      ['M0 -79 8 -58 12 -29 0 -12Z', '#0a1a2e'],
      ['M0 -6 15 -22 18 18 0 37Z', '#113040'],
      ['M0 40 20 24 18 61 14 75 0 70Z', '#0a2233'],
      ['M24 26 39 13 34 80 20 96Z', '#2e657a'],
      [
        'M93 19V-10M90 22V2M100 28V12M50 10H60M50 16H60M50 22H60M50 28H60M50 34H60M50 40H60M3 48H14M3 54H14M3 60H14',
        'none'
      ]
    ]
      .map(([d, c]) => svg(d, 'fill="' + c + '"'))
      .join('') + svg('M47 80H62M3 85H14', 'stroke="#8afbff" stroke-width="4"')
  return (
    '<g stroke="#86ddf7" stroke-width="1" stroke-linejoin="round">' +
    wing +
    '<g transform="scale(-1 1)">' +
    wing +
    '</g></g>'
  )
}
function radar() {
  let ticks = ''
  for (let i = 0; i < 80; i++)
    ticks += svg('M0 -128v' + (i % 5 === 0 ? 8 : 3), 'transform="rotate(' + i * 4.5 + ')"')
  const speed = live ? measured('speed', '') : '247'
  const heading = live ? measured('heading', '°') : '063°'
  return (
    '<span class="unit">' +
    (live ? 'SC' : 'ARV–07') +
    '</span><span class="status">' +
    (live ? (controls() ? 'ACTIF' : 'VERROUILLÉ') : 'NOMINAL') +
    '</span><svg viewBox="-250 -158 500 316" fill="none"><g stroke="#315568"><circle r="104" stroke-dasharray="3 6"/><circle r="130"/>' +
    ticks +
    svg('M-205 0H205M0 -150V150', 'stroke-dasharray="4 7"') +
    '</g>' +
    svg(
      'M-145 -68A160 160 0 0 0 -145 68M145 -68A160 160 0 0 1 145 68M-55 -130H-88L-126 -92M55 -130H88L126 -92',
      'stroke="#4a8ba6"'
    ) +
    svg('M-8 -145H8L0 -135Z', 'fill="#62eaff"') +
    airframe() +
    '<g text-anchor="middle" font-family="monospace"><g fill="#a2c3d6" font-size="12"><text x="-204" y="-25">VITESSE</text><text x="204" y="-25">CAP</text></g><g fill="#edfaff" font-size="28"><text x="-204" y="12">' +
    speed +
    '</text><text x="204" y="12">' +
    heading +
    '</text></g><g fill="#62eaff" font-size="13"><text x="-204" y="34">m/s</text><text x="204" y="34">' +
    (live ? '' : 'ENE') +
    '</text></g></g></svg>'
  )
}
function selectItem(i) {
  selected = i
  render()
  if (matchMedia('(max-width:880px)').matches)
    document.querySelector('aside').scrollIntoView({ behavior: 'smooth' })
}
function paintHud() {
  $('hud').replaceChildren()
  for (const i of [0, null, 1]) {
    const h = config.hud[i]
    const tile = document.createElement(editing && h ? 'button' : 'div')
    tile.className = 'instrument ' + (h ? h.color : 'radar blue')
    tile.innerHTML = h ? gauge(h) : radar()
    if (editing && h) {
      tile.classList.toggle('selected', selected === 6 + i)
      tile.onclick = () => selectItem(6 + i)
    }
    $('hud').append(tile)
  }
}
function paint() {
  paintHud()
  $('pads').replaceChildren()
  config.pages[page].forEach((item, i) => {
    const button = document.createElement('button')
    button.className = 'pad ' + item.color
    button.classList.toggle('on', !live && states.has(item))
    button.classList.toggle('selected', editing && selected === i)
    button.setAttribute('aria-pressed', editing ? selected === i : !live && states.has(item))
    button.innerHTML = icon(item.symbol) + '<span class="keyname"></span><kbd></kbd>'
    button.querySelector('span').textContent = item.label || 'Sans nom'
    button.querySelector('kbd').textContent = item.mode === 'Clavier' ? item.key || '—' : 'API'
    if (live) {
      const assigned = binding(item)
      button.disabled = !editing && !assigned
      button.querySelector('kbd').textContent = assigned
        ? assigned.kind === 'key'
          ? assigned.value
          : 'API'
        : '—'
      button.title = assigned?.value || 'À affecter en édition'
    }
    button.onclick = (event) => {
      if (editing) return selectItem(i)
      if (live) {
        if (event.isTrusted && event.detail === 1) press(item, button)
        return
      }
      if (states.has(item)) states.delete(item)
      else states.add(item)
      button.classList.toggle('on', !live && states.has(item))
      button.setAttribute('aria-pressed', states.has(item))
      $('feedback').textContent =
        ((item.mode === 'API' ? Object.values(symbols)[item.action] : item.label) || 'Bouton') +
        ' · ' +
        (states.has(item) ? 'Activé' : 'Désactivé') +
        ' en simulation'
    }
    $('pads').append(button)
  })
}
function row(title, items, value, change) {
  const field = document.createElement('div')
  field.className = 'field'
  field.textContent = title
  const line = document.createElement('div')
  line.className = 'row'
  items.forEach(([id, label, html]) => {
    const button = document.createElement('button')
    button.title = label
    button.setAttribute('aria-label', label)
    button.setAttribute('aria-pressed', id === value)
    if (html) button.innerHTML = html
    else button.textContent = label
    button.onclick = () => {
      change(id)
      render()
    }
    line.append(button)
  })
  field.append(line)
  $('fields').append(field)
}
function input(title, item, prop, options) {
  const label = document.createElement('label')
  label.textContent = title
  const field = document.createElement(options ? 'select' : 'input')
  if (options) options.forEach((v, i) => field.add(new Option(v, i)))
  else field.maxLength = prop === 'label' ? 13 : 10
  field.value = item[prop]
  field.oninput = () => {
    item[prop] = options ? Number(field.value) : field.value
    paint()
  }
  label.append(field)
  $('fields').append(label)
}
function inspector() {
  const isHud = selected >= 6
  const items = isHud ? config.hud : config.pages[page]
  const index = isHud ? selected - 6 : selected
  const item = items[index]
  $('type').textContent = (isHud ? 'HUD' : 'Bouton') + ' / 0' + (index + 1)
  $('fields').replaceChildren()
  if (isHud) {
    input(
      'Donnée affichée',
      item,
      'source',
      readings.map((r) => r[0])
    )
    row(
      'Indicateur',
      [
        ['Arc', 'Cadran'],
        ['Bar', 'Segments']
      ],
      item.style,
      (v) => (item.style = v)
    )
  } else {
    input('Nom du bouton', item, 'label')
    const symbolsList = Object.entries(symbols).map(([id, name]) => [id, name, icon(id)])
    row('Icône', symbolsList, item.symbol, (v) => (item.symbol = v))
    $('fields').lastChild.lastChild.classList.add('symbols')
    row(
      live ? 'Commande du jeu' : 'Commande simulée',
      [
        ['Clavier', 'Clavier'],
        ['API', 'API du jeu']
      ],
      live ? item.method || 'API' : item.mode,
      (v) => (item[live ? 'method' : 'mode'] = v)
    )
    if (live) actionSelect(item)
    else if (item.mode === 'Clavier') input('Raccourci affiché', item, 'key')
    else input('Action de démonstration', item, 'action', Object.values(symbols))
  }
  row(
    'Couleur',
    colors.map((c, i) => [c, colorNames[i], '<span class="swatch ' + c + '"></span>']),
    item.color,
    (v) => (item.color = v)
  )
  row(
    'Position',
    [
      [-1, 'Déplacer à gauche', icon('left')],
      [1, 'Déplacer à droite', icon('right')]
    ],
    null,
    (dir) => {
      const dest = (index + dir + items.length) % items.length
      ;[items[index], items[dest]] = [items[dest], items[index]]
      selected = dest + (isHud ? 6 : 0)
    }
  )
}
function render() {
  document.body.classList.toggle('editing', editing)
  document.querySelector('aside').hidden = !editing
  $('edit').setAttribute('aria-pressed', editing)
  $('pilot').setAttribute('aria-pressed', !editing)
  $('heading').textContent = editing
    ? 'Sélectionne un HUD ou un bouton'
    : 'Commandes de ' + pages[page][1].toLowerCase()
  $('feedback').textContent = info()
  $('source').disabled = editing
  $('pages').replaceChildren()
  pages.forEach(([sym, name], i) => {
    const tab = document.createElement('button')
    tab.innerHTML = icon(sym) + name
    tab.setAttribute('aria-pressed', page === i)
    tab.onclick = () => {
      page = i
      selected = 0
      render()
    }
    $('pages').append(tab)
  })
  paint()
  if (editing) inspector()
}
function finish(save) {
  if (!editing) return
  if (!save) config = backup
  editing = false
  if (live) window.liraDeck?.edit(false)
  render()
  if (save) {
    try {
      localStorage.setItem(storageName(live), JSON.stringify(config))
      $('feedback').textContent = 'Disposition enregistrée'
    } catch {
      $('feedback').textContent = 'Modifications pour cette session'
    }
  }
  window.scrollTo(0, 0)
}
$('edit').innerHTML = icon('edit') + 'Édition'
$('pilot').innerHTML = icon('pilot') + 'Pilotage'
$('full').innerHTML = icon('full')
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  if (
    event.key === 'F11' ||
    (event.key === 'Escape' && document.fullscreenElement && !document.querySelector('dialog[open]'))
  ) {
    event.preventDefault()
    $('full').click()
  }
})
document.onfullscreenchange = () => {
  const label = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran'
  $('full').title = label
  $('full').setAttribute('aria-label', label)
  $('full').setAttribute('aria-pressed', !!document.fullscreenElement)
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('feedback').textContent = 'Plein écran indisponible'
  }
}
$('edit').onclick = () => {
  if (!editing) {
    backup = config
    config = structuredClone(config)
    backup.pages.flat().forEach((b, i) => {
      if (states.has(b)) states.add(config.pages.flat()[i])
    })
    editing = true
    if (live) window.liraDeck?.edit(true)
    render()
  }
}
$('cancel').onclick = () => finish(false)
$('pilot').onclick = $('save').onclick = () => finish(true)
$('reset').onclick = () => {
  config = fresh()
  render()
}
render()
