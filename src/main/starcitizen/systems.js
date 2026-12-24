// Voyants, saut quantique, armes et mission. Une valeur absente ou incohérente reste nulle.
const states = [null, 'ok', 'off', 'minor', 'minor', 'major', 'major']
const keys = [
  'power',
  'weapons',
  'thrusters',
  'shields',
  'cooling',
  'quantum',
  'radar',
  'proximity',
  'hit',
  'missile'
]
const drives = [null, 'off', 'idle', 'align', 'travel', 'cooldown']
const modes = [null, 'NAV', 'SCM', 'FURTIF']
const ratio = (n) => (Number.isFinite(n) && n >= 0 && n <= 1 ? n : null)
// Au-delà, c’est le nombre démesuré que le jeu envoie parfois à la place d’une absence.
const sane = (n, max) => (Number.isFinite(n) && Math.abs(n) <= max ? n : null)
const positive = (n, max = 1e6) => (n >= 0 ? sane(n, max) : null)
const text = (value, size = 120) => (typeof value === 'string' && value.trim().slice(0, size)) || null

const assists = ['coupled', 'stability', 'gsafe', 'gravity', 'cruise', 'limiter', 'proximity']

// Présent seulement si l’option « Game Telemetry Debug Info » du jeu est active.
export function serverView(debug) {
  if (!debug) return null
  return {
    fps: positive(debug.host?.fps ?? NaN),
    ping: positive(debug.link?.ping ?? NaN),
    loss: positive(debug.link?.loss ?? NaN),
    shard: text(debug.shard, 40)
  }
}

export function systemsView(ship, arms, feedback) {
  if (!ship) return null
  const { warnings, mode, drive } = ship
  const force = ship.flight?.panel?.force
  const travel = drive?.state === 4
  const booster = ship.flight?.panel?.booster
  const settings = ship.flight?.settings
  const pods = (type) =>
    arms?.pods.some((p) => p.type === type)
      ? arms.pods.reduce((sum, p) => sum + (p.type === type ? p.amount : 0), 0)
      : null
  return {
    signals: warnings ? Object.fromEntries(keys.map((key) => [key, states[warnings[key]] ?? null])) : null,
    master: modes[mode?.mode] ?? null,
    // Vibration du manche : le jeu prévient ainsi d’un décrochage proche.
    shaker: feedback ? ratio(feedback.shaker) : null,
    boost: booster ? { engaged: booster.engaged, critical: booster.critical } : null,
    // Une aide absente du vaisseau reste nulle.
    assists: settings
      ? Object.fromEntries(
          assists.map((key) => {
            const aid = settings[key]
            return [key, aid?.enabled || aid?.active ? aid.active : null]
          })
        )
      : null,
    gforce: force
      ? {
          value: sane(force.value, 1e3),
          peak: sane(force.limit, 1e3)
        }
      : null,
    quantum: drive
      ? {
          state: drives[drive.state] ?? null,
          spool: ratio(drive.spool),
          calibration: ratio(drive.calibration),
          eta: travel ? positive(drive.eta ?? NaN) : null,
          distance: travel ? positive(drive.distance ?? NaN, 1e14) : null
        }
      : null,
    arms: arms
      ? {
          group: text(arms.preset, 60),
          items: arms.weapons.slice(0, 24).map((w) => ({
            name: text(w.name, 60) ?? 'Arme',
            ready: w.powered && w.ready,
            active: w.grouped
          })),
          decoys: pods(1),
          noise: pods(2)
        }
      : null
  }
}

// Le jeu n’envoie les détails d’un contrat qu’à chaque révision. Les garder jusqu’à
// la suivante, et les oublier dès que le contrat n’est plus suivi.
export function missionTracker() {
  let revision = null,
    contract = null,
    view = null
  function reset() {
    revision = contract = view = null
  }
  return {
    reset,
    push({ actor, vehicle, server }) {
      const state = actor?.state
      if (!state) return
      const tracked = state.contract
      if (!tracked) revision = contract = null
      else {
        if (tracked.revision !== revision) {
          revision = tracked.revision
          contract = null
        }
        const job = tracked.details
        if (job) {
          const ends = job.ends == null ? NaN : Number(String(job.ends))
          contract = {
            title: text(job.title) ?? 'Contrat',
            objective: text(job.goal?.text, 200),
            completed: job.completed,
            total: job.total,
            endsAt: ends > 0 ? ends : null
          }
        }
      }
      const path = (state.place?.path ?? []).map((p) => text(p.label, 60)).filter(Boolean)
      view = {
        place: path.length ? [...new Set([path[0], ...path.slice(-2)])].join(' › ') : null,
        destination: text(vehicle?.destination, 60),
        law: text(state.place?.law?.label, 60),
        // Sans lieu connu, un zéro ne prouve pas l’absence de recherche.
        crime: state.place || state.crime ? Math.min(5, state.crime ?? 0) : null,
        server: server ?? null,
        armistice: state.place ? state.place.armistice === true : null,
        contract
      }
    },
    read: () => view
  }
}

// Le saut de démonstration avance puis recommence.
export function demoArrival(systems, elapsed) {
  const { eta, distance } = systems.quantum
  const left = 1 - ((elapsed / 1000) % eta) / eta
  return {
    ...systems,
    quantum: { ...systems.quantum, eta: eta * left, distance: distance * left }
  }
}
