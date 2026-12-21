// Ne jamais remplacer la hauteur radar par l’altitude mer ou déduire le contact du train.
export function approach(d, limit = 5) {
  const { verticalSpeed: v, landed, gearState, radarAltitude } = d
  const radar = Number.isFinite(radarAltitude) && radarAltitude >= 0 ? radarAltitude : null
  const gear =
    [null, 'rentré', 'en sortie', 'sorti', 'en rentrée'][gearState] ??
    (typeof d.indicators?.gear === 'boolean' ? (d.indicators.gear ? 'sorti' : 'rentré') : null)
  const rapid = landed !== true && Number.isFinite(v) && v < -limit
  const near = landed !== true && radar !== null && radar <= 30 && Number.isFinite(v) && v < -0.5
  const stable = landed === false && Number.isFinite(v) && Math.abs(v) <= 0.5
  const label =
    landed === true
      ? 'Posé'
      : !Number.isFinite(v)
        ? 'Vitesse inconnue'
        : rapid
          ? 'Descente rapide'
          : stable
            ? 'Verticale stable'
            : v < -0.5
              ? 'Descente'
              : v > 0.5
                ? 'Montée'
                : 'Vitesse faible'
  return { gear, landed, radar, rapid, near, stable, label, limit }
}

export function landingDemo(ms) {
  const stage = Math.floor(ms / 3000) % 4
  return {
    altitude: 1250,
    radarAltitude: stage >= 2 ? null : 12,
    gearState: stage ? 3 : 2,
    landed: stage === 3,
    verticalSpeed: stage === 3 ? 0 : -6,
    speed: stage === 3 ? 0 : 14
  }
}

export function landingPanel(panel, data) {
  if (!panel.children.length) {
    panel.classList.add('landing')
    panel.innerHTML =
      '<div><span>Altitude mer <b></b></span><span>Radar terrain <b></b></span></div><div>Vitesse verticale <b></b></div><div class="variometer"><i></i></div><div>Train <b></b></div><div class="phase"></div><div class="proximity">⚠ Terrain proche</div>'
  }
  const state = data?.approach
  const v = state ? data.verticalSpeed : null
  const [sea, ground, vertical, gear] = panel.querySelectorAll('b')
  const metres = (value) => (Number.isFinite(value) ? Math.round(value) + ' m' : '—')
  sea.textContent = metres(state ? data.altitude : null)
  ground.textContent = metres(state?.radar)
  vertical.textContent = Number.isFinite(v)
    ? (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',') + ' m/s'
    : '—'
  gear.textContent = state?.gear ?? '—'
  const needle = panel.querySelector('i')
  needle.hidden = !Number.isFinite(v)
  needle.style.left = 50 + Math.min(49, Math.max(-49, v * 5)) + '%'
  const phase = panel.querySelector('.phase')
  phase.textContent = state?.label ?? 'En attente du flux'
  phase.classList.toggle('rapid', !!state?.rapid)
  panel.querySelector('.proximity').hidden = !state?.near
}
