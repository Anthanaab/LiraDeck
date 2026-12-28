import { suitView } from './suit.js'
import { cardiacStrip } from './pulse.js'
import { cellBox } from './modules.js'
import { moduleEditor } from './module-editor.js'
import { demoEmotes, emoteCard } from './emotes.js'
import { footCards, footGroups, footModules, footOrigin, footViews, readFoot, writeFoot } from './foot.js'

const glyphs = {
  pulse: 'M12 21 3 12C-1 5 7 1 12 7c5-6 13-2 9 5Z',
  health: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  oxygen: 'M10 3v7L6 14m8-11v7l4 4M8 7C5 7 2 14 2 19c0 3 8 1 8-2v-6m6-4c3 0 6 7 6 12 0 3-8 1-8-2v-6',
  temperature: 'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M12 10v8M18 5h2m-2 4h2',
  water: 'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0C19 11 14 6 12 2ZM8 15q0 3 3 3',
  food: 'M4 3v6q0 3 3 3t3-3V3M7 3v18M19 3q-6 4-5 10h5M19 3v18',
  intoxication: 'M9 2h6M10 2v7L4 19q-1 2 2 2h12q3 0 2-2L14 9V2M8 14h8M11 17h1',
  gravity: 'M12 2v12M7 9l5 5 5-5M9 15c-10 1-9 6 3 6s13-5 3-6',
  pressure: 'M4 19a10 10 0 1 1 16 0ZM12 14l5-6M6 13H5m7-8v2m6 6h1M7 8l1 1',
  radiation:
    'M12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6ZM2 12h5l2-4-2-4Q3 6 2 12ZM22 12h-5l-2-4 2-4q4 2 5 8ZM10 17h4l3 4q-5 2-10 0Z',
  breathable: 'M2 8h13a3 3 0 1 0-3-3M2 12h18a2 2 0 1 0-2-2M5 16h9a3 3 0 1 1-3 3',
  mission: 'M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12ZM9.5 9a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0',
  emotes: 'M10 4a2 2 0 1 1 4 0 2 2 0 1 1-4 0M12 9v7l-3 6m3-6 3 6M12 10l-5 2-2 4M12 10l5-1 2-6',
  edit: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  close: 'M3 12h18M10 5l-7 7 7 7',
  reset: 'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  effects: 'M10 3 8 9l-6 2 6 2 2 6 2-6 6-2-6-2ZM19 2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  walk: 'M13 3a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0M5 12l2-4 6-1-2 7 4 2 2 5m-7-6-1 3-5 3M13 7l3 4h4',
  eva: 'M4 17v-6a8 8 0 0 1 16 0v6l-4 4H8ZM7 9h10v6H7ZM2 12v4m20-4v4M10 18h4'
}
const icon = (key) =>
  '<svg class="bioIcon" aria-hidden="true" viewBox="0 0 24 24"><path d="' + glyphs[key] + '"/></svg>'
const metrics = {
  pulse: ['Pouls', 'BPM', 0],
  health: ['Santé', '%', 0],
  oxygen: ['O₂ sanguin', '%', 0],
  temperature: ['Temp. corporelle', '°C', 1],
  water: ['Hydratation', '%', 0],
  food: ['Nutrition', '%', 0],
  intoxication: ['Intoxication', '/ 3', 0]
}
function metric(key) {
  const [label, unit] = metrics[key]
  const value = '<div class="bioValue"><b>—</b><small>' + unit + '</small></div>'
  const title = '<div class="bioLabel">' + icon(key) + label + '</div>'
  const shell = '<div class="bioStat" data-id="' + key + '" data-card="' + key + '">'
  if (key === 'pulse')
    return (
      shell +
      '<div class="bioRow">' +
      title +
      value +
      '</div>' +
      '<div class="bioGraph"><svg viewBox="0 0 320 96" preserveAspectRatio="none" aria-hidden="true"><path class="bioWave" vector-effect="non-scaling-stroke"/></svg><span></span></div>' +
      '<div class="bioLegend"><span>Tracé simulé</span><span>3,2 s</span></div></div>'
    )
  if (key === 'food' || key === 'water')
    return (
      shell +
      '<div class="bioDial"><svg viewBox="0 0 120 102" aria-hidden="true">' +
      '<path d="M22 93A50 50 0 1 1 98 93" pathLength="100" class="track"/>' +
      '<path d="M22 93A50 50 0 1 1 98 93" pathLength="100" class="arc"/>' +
      '<path d="M30 86A40 40 0 1 1 90 86" pathLength="100" stroke-dasharray="0.85 2.45" class="ticks"/></svg>' +
      icon(key) +
      value +
      '</div><div class="bioLabel">' +
      label +
      '</div></div>'
    )
  const meter =
    key === 'temperature'
      ? '<div class="bioThermal"><i></i></div><div class="bioLegend"><span>30°</span><span>37°</span><span>44°</span></div>'
      : key === 'intoxication'
        ? '<div class="bioToxin"><i></i><i></i><i></i></div>'
        : '<div class="bioMeter"><i></i></div>'
  return shell + '<div class="bioRow">' + title + value + '</div>' + meter + '</div>'
}
function environment(key, label, symbol = key) {
  return '<div data-card="' + key + '">' + icon(symbol) + '<div>' + label + '<b data-key="' + key + '">—</b></div></div>'
}
function scanner() {
  return (
    '<svg class="bioScanner" aria-hidden="true" viewBox="-200 -200 400 400">' +
    '<g fill="none" stroke="currentColor"><circle r="176" opacity=".22"/><circle r="161" stroke-dasharray="2 7" opacity=".6"/>' +
    '<circle r="144" opacity=".12"/><circle r="135" opacity=".12" stroke-dasharray="45 18 2 4"/>' +
    '<g class="bioOrbit"><circle r="175" stroke-width="3" stroke-dasharray="68 27 3 9 3 9 3 153" opacity=".75"/>' +
    '<circle r="183" stroke-width="2" stroke-dasharray="6 76" opacity=".46"/></g>' +
    '<path d="M-190 0H190M0 -190V190" opacity=".4" stroke-dasharray="2 4"/>' +
    '<path d="M-184 -111v-15h15M184 -111v-15h-15M-184 111v15h15M184 111v15h-15" opacity=".55" stroke-width="2"/></g></svg>'
  )
}

// Ce dialogue appartient uniquement à la fenêtre locale. Le profil de vol n'est pas modifié.
// `atelier` : même écran dans le Studio (foot-studio.js), sans jeu ni bouton de fenêtre. Les
// retouches lui sont rendues au lieu d’être enregistrées ; `still` en fait une image fixe.
export function characterHud(slot, atelier) {
  const panel = document.createElement('dialog')
  panel.id = 'characterHud'
  panel.setAttribute('aria-label', 'HUD personnage')
  const launch = document.createElement('button')
  launch.hidden = true
  launch.textContent = 'Personnage'
  const status = document.getElementById('commandStatus')
  status?.after(launch)
  panel.classList.toggle('bioAtelier', !!atelier)
  panel.innerHTML =
    '<div class="bioTop"><strong><svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 2 34 23 18 33 2 23Z M18 12 26 22 18 27 10 22Z M18 19V33"/></svg>LIRA <em>DECK</em></strong>' +
    '<div class="bioContext">' +
    icon('walk') +
    icon('eva') +
    '<span class="bioMode"></span><span class="bioPose">' +
    ['Debout', 'Marche', 'En course', 'Accroupi', 'Arme en main', 'Estimé']
      .map((pose) => '<span data-pose="' + pose + '" hidden>' + pose + '</span>')
      .join('') +
    '</span></div><span class="bioLive"></span>' +
    '<button class="bioEdit" title="Déplacer, agrandir, retirer ou ajouter les cartes de cet écran">' +
    icon('edit') +
    '<span>Modifier</span></button>' +
    '<button class="bioVfx" aria-label="Effets animés" title="Effets animés">' +
    icon('effects') +
    'VFX</button>' +
    '<button class="bioFull" title="Plein écran" aria-label="Plein écran">' +
    icon('full') +
    '</button>' +
    '<button class="bioClose">' +
    icon('close') +
    '<span>Cockpit</span></button></div>' +
    '<div class="bioTools" hidden></div><div class="bioBoard">' +
    '<div class="bioMission" data-card="mission" hidden><div><small>Lieu</small><strong translate="no" data-mission="place"></strong></div>' +
    '<div><small>Contrat suivi</small><strong translate="no" data-mission="title"></strong>' +
    '<span translate="no" data-mission="objective"></span></div><em data-mission="count"></em></div>' +
    '<div class="bioGrid"><div class="bioStack">' +
    metric('pulse') +
    metric('health') +
    metric('oxygen') +
    '</div>' +
    '<div class="bioMiddle"><div class="bioFigure" data-card="figure">' +
    scanner() +
    '<div class="bioBeam"></div><div class="bioBase"><i></i></div>' +
    '<canvas tabindex="0" aria-label="Silhouette 3D illustrative. Glisse pour tourner ou utilise les flèches."></canvas>' +
    '<div class="bioTurn"><button class="bioLeft" aria-label="Tourner à gauche">' +
    icon('left') +
    '</button><button class="bioReset">' +
    icon('reset') +
    'Recentrer</button><button class="bioRight" aria-label="Tourner à droite">' +
    icon('right') +
    '</button></div></div>' +
    '<div class="bioEmotes" data-card="emotes"><div class="emoteHead"><div class="bioLabel">' +
    icon('emotes') +
    'Émotes</div></div></div></div>' +
    '<div class="bioStack"><div class="bioSupplies">' +
    metric('water') +
    metric('food') +
    '</div>' +
    metric('temperature') +
    metric('intoxication') +
    '</div></div>' +
    '<div class="bioEnv">' +
    environment('breathable', 'Atmosphère') +
    environment('outside', 'Extérieur', 'temperature') +
    environment('pressure', 'Pression') +
    environment('gravity', 'Gravité') +
    environment('radiation', 'Rayonnement') +
    '</div></div>'
  document.body.append(panel)
  const find = (s) => panel.querySelector(s)
  const wave = find('.bioWave')
  const graph = find('.bioGraph')
  const heart = find('[data-id="pulse"] .bioIcon')
  let strip = null,
    rate
  function setRate(value) {
    if (rate === value) return
    rate = value
    strip = cardiacStrip(value)
    wave.setAttribute('d', strip?.path ?? '')
    graph.querySelector('span').textContent = strip ? '' : value === 0 ? '0 BPM' : 'Tracé indisponible'
    if (!strip) {
      heart.style.removeProperty('transform')
      wave.removeAttribute('transform')
    }
  }
  const suit = suitView(find('canvas'), (phase, beat) => {
    if (!strip) return
    wave.setAttribute('transform', 'translate(' + strip.offset(phase).toFixed(2) + ' 0)')
    heart.style.transform = 'scale(' + (1 + beat * 0.24) + ')'
  })
  const effectKey = 'lira-deck-personal-effects-' + slot
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const vfx = find('.bioVfx')
  let motion = localStorage.getItem(effectKey) !== 'off'
  function applyMotion() {
    const enabled = motion && !reduced.matches && !atelier?.still
    vfx.disabled = reduced.matches
    vfx.setAttribute('aria-pressed', String(enabled))
    vfx.title = reduced.matches ? 'Animations réduites dans le système' : 'Effets animés'
    panel.classList.toggle('bioMoving', enabled)
    suit.animate(enabled)
  }
  vfx.onclick = () => {
    motion = !motion
    try {
      localStorage.setItem(effectKey, motion ? 'on' : 'off')
    } catch {}
    applyMotion()
  }
  reduced.addEventListener('change', applyMotion)
  applyMotion()
  find('.bioLeft').onclick = () => suit.rotate(-Math.PI / 6)
  find('.bioRight').onclick = () => suit.rotate(Math.PI / 6)
  // Disposition du joueur. `foot` reste vide tant qu’il n’a rien changé.
  const layoutKey = 'lira-deck-personal-layout-' + slot
  const board = find('.bioBoard')
  let foot = readFoot(localStorage.getItem(layoutKey))
  let arranging = false
  function arrangeCards() {
    const free = arranging || !!foot
    panel.classList.toggle('bioFree', free)
    panel.classList.toggle('bioArranging', arranging)
    find('.bioEdit').hidden = arranging
    const modules = foot ?? footModules()
    const cells = modules.views[arranging ? modules.view : current?.mode === 'EVA' ? 'eva' : 'pied']
    for (const card of board.querySelectorAll('[data-card]')) {
      const cell = free && cells[card.dataset.card]
      card.classList.toggle('bioAway', free && !cell)
      const place = cell ? cellBox(cell, 0) : {}
      for (const [side, key] of Object.entries({ left: 'x', top: 'y', width: 'w', height: 'h' }))
        card.style[side] = cell ? place[key] + '%' : ''
    }
  }
  const editor = moduleEditor({
    board,
    bar: find('.bioTools'),
    readings: footCards,
    names: footViews,
    groups: footGroups,
    origin: footOrigin,
    top: 0,
    symbol: icon,
    host: {
      saves: !atelier,
      undo: true,
      active: () => arranging,
      modules: () => (foot ??= footModules()),
      apply(modules, save) {
        foot = modules
        arrangeCards()
        const text = save && writeFoot(foot)
        if (atelier) return atelier.edited(foot.view, text)
        if (!save) return
        try {
          text ? localStorage.setItem(layoutKey, text) : localStorage.removeItem(layoutKey)
        } catch {
          stored = false
        }
      },
      done: () => arrange(false)
    }
  })
  let stored = true
  function arrange(on) {
    if (arranging === on) return
    arranging = on
    if (on) {
      stored = true
      foot = { ...(foot ?? footModules()), view: current?.mode === 'EVA' ? 'eva' : 'pied' }
    } else if (stored) foot = readFoot(localStorage.getItem(layoutKey))
    editor.draw()
    if (on) editor.say('Glisse un module pour le déplacer, tire son coin pour l’agrandir.')
    show()
  }
  find('.bioEdit').onclick = () => arrange(true)
  // Disposition enregistrée depuis le Studio ou une autre fenêtre.
  window.addEventListener('storage', (event) => {
    if (event.key !== layoutKey || arranging) return
    foot = readFoot(event.newValue)
    if (panel.open) show()
  })

  const emotes = emoteCard(find('.bioEmotes'), {
    async send(value) {
      if (arranging) return 'Édition en cours'
      if (current?.simulation) return 'Démonstration · aucun envoi au jeu'
      const ticket = current?.emotes?.ticket
      return ticket ? window.liraDeck.tap({ kind: 'api', value, ticket }) : 'Commande expirée ou verrouillée'
    },
    enable: () => window.liraDeck.authorizeApi()
  })
  const pref = 'lira-deck-personal-auto-' + slot
  let auto = localStorage.getItem(pref) !== 'off',
    dismissedDemo = null,
    current = null,
    suspended = false,
    expiry
  function preference(value) {
    if (!current) return
    // Fermer un essai ne suspend ni le prochain essai ni la bascule en jeu.
    if (current.simulation) {
      dismissedDemo = value ? null : current.demoId
    } else {
      auto = value
      try {
        localStorage.setItem(pref, value ? 'on' : 'off')
      } catch {}
    }
    show()
  }
  launch.onclick = () => preference(true)
  find('.bioClose').onclick = () => preference(false)
  panel.oncancel = (e) => {
    e.preventDefault()
    arranging ? arrange(false) : preference(false)
  }
  find('.bioFull').onclick = () => document.getElementById('full')?.click()
  find('.bioReset').onclick = suit.reset
  panel.addEventListener('close', () => {
    if (!panel.open) suit.update(null)
  })
  const fmt = (n, d = 0, unit = '') => (Number.isFinite(n) ? n.toFixed(d).replace('.', ',') + unit : '—')
  function show() {
    const visible = current && !suspended
    launch.hidden = !visible
    if (status) status.hidden = !!visible
    const enabled = current?.simulation ? current.demoId !== dismissedDemo : auto
    if (!visible || !enabled || document.querySelector('dialog[open]:not(#characterHud)')) {
      if (panel.open) panel.close()
      arrange(false)
      suit.update(null)
      emotes.clear()
      for (const field of panel.querySelectorAll('b, [data-mission]')) field.textContent = '—'
      setRate(null)
      for (const meter of panel.querySelectorAll('.bioStat')) meter.style.removeProperty('--level')
      for (const arc of panel.querySelectorAll('.arc')) arc.setAttribute('stroke-dasharray', '0 101')
      for (const bar of panel.querySelectorAll('.bioToxin i')) bar.classList.remove('on')
      return
    }
    if (!panel.open) atelier ? panel.show() : panel.showModal()
    const eva = current.mode === 'EVA'
    panel.classList.toggle('bioEva', eva)
    arrangeCards()
    find('.bioMode').textContent = current.mode
    const { posture } = current
    const poses = {
      Debout: posture && !posture.walking && !posture.crouched,
      Marche: posture?.walking && !posture.running,
      'En course': posture?.running,
      Accroupi: posture?.crouched,
      'Arme en main': posture?.armed,
      Estimé: posture && !current.simulation
    }
    for (const label of find('.bioPose').children) label.hidden = !poses[label.dataset.pose]
    find('.bioLive').textContent = current.simulation ? 'SIMULATION' : 'JEU LOCAL'
    find('.bioFull').title = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran'
    find('.bioFull').setAttribute('aria-label', find('.bioFull').title)
    for (const [key, [, , decimals]] of Object.entries(metrics)) {
      const target = find('[data-id="' + key + '"]'),
        value = current[key]
      const b = target.querySelector('b')
      const text = fmt(value, decimals)
      if (b.textContent !== text) b.textContent = text
      const valid = Number.isFinite(value)
      target.classList.toggle('bioUnknown', !valid)
      if (key === 'health' || key === 'oxygen') target.style.setProperty('--level', (valid ? value : 0) + '%')
      if (key === 'water' || key === 'food')
        target.querySelector('.arc').setAttribute('stroke-dasharray', (valid ? value : 0) + ' 101')
      if (key === 'temperature')
        target.style.setProperty(
          '--level',
          (valid ? Math.max(0, Math.min(100, ((value - 30) * 100) / 14)) : 0) + '%'
        )
      if (key === 'intoxication')
        target.querySelectorAll('i').forEach((bar, i) => bar.classList.toggle('on', valid && value > i))
    }
    // Lieu et contrat viennent du jeu : texte brut, jamais de HTML ni de traduction.
    const { place, contract } = current.mission ?? {}
    find('.bioMission').hidden = !place && !contract && !panel.classList.contains('bioFree')
    for (const [key, text] of Object.entries({
      place: place || '—',
      title: contract?.title || '—',
      objective: contract?.objective || '',
      count: contract?.total ? contract.completed + ' / ' + contract.total : ''
    })) {
      const field = find('[data-mission="' + key + '"]')
      if (field.textContent !== text) field.textContent = text
    }
    setRate(current.pulse)
    emotes.update({
      actions: current.simulation ? demoEmotes : current.emotes?.actions,
      pending: current.actionsPending,
      error: current.actionsError
    })
    const air = find('[data-key="breathable"]')
    air.textContent = current.breathable == null ? '—' : current.breathable ? 'Respirable' : 'Irrespirable'
    air.parentElement.parentElement.classList.toggle('unsafe', current.breathable === false)
    find('[data-key="outside"]').textContent = fmt(current.outside, 1, ' °C')
    find('[data-key="pressure"]').textContent = fmt(current.pressure, 2, ' atm')
    find('[data-key="gravity"]').textContent = fmt(current.gravity, 2, ' G')
    find('[data-key="radiation"]').textContent = fmt(current.radiation, 3)
    suit.update(current)
  }
  function update(data, busy = false) {
    clearTimeout(expiry)
    if (!data?.character && !current) return
    suspended = busy
    if (data?.character && current?.simulation !== data.simulation) {
      launch.title = data.simulation
        ? 'Revoir le personnage en démonstration'
        : 'Afficher automatiquement le personnage sur ce poste à pied et en EVA'
      find('.bioClose').title = data.simulation
        ? 'Revenir au cockpit pour cette démonstration'
        : 'Revenir au cockpit et suspendre la bascule automatique sur ce poste'
    }
    current = data?.character
      ? {
          ...data.character,
          mission: data.mission,
          emotes: data.emotes,
          actionsPending: data.actionsPending,
          actionsError: data.actionsError,
          simulation: data.simulation,
          demoId: data.characterDemoId
        }
      : null
    if (current && !atelier) expiry = setTimeout(() => update(null), Math.max(0, 2000 - (data.frameAge || 0)))
    show()
  }
  return atelier ? { update, arrange } : update
}
