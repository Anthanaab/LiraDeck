import { createControls } from './actions.js'
import { receiveFuel, fuelView } from '../../shared/fuel.js'
import { subscribe } from './stream.js'

const demo = {
  'En vol': {
    hydrogen_fuel: 0.72,
    quantum_fuel: 0.38,
    speed: 247,
    altitude: 1840,
    heading: 63,
    boost: { reserves: 0.85 }
  },
  'Réservoirs vides': { hydrogen_fuel: 0, quantum_fuel: 0 },
  'Sans réservoir quantique': { hydrogen_fuel: 0.54 },
  'À pied': null
}

export function createSession(connect = subscribe, now = () => performance.now()) {
  let latest = null
  let stop
  let status = 'Déconnecté'
  let simulation = false
  let mode = ''
  const controls = createControls({
    now,
    ready: () => !!stop && !simulation && fuelView(latest, now()).status === 'Flux actif'
  })
  function reset(message = 'Déconnecté') {
    controls.lock()
    stop?.()
    stop = undefined
    latest = null
    simulation = false
    mode = ''
    status = message
  }
  function update(frame) {
    const next = receiveFuel(latest, frame, now())
    if (!next || next === latest) return
    const panel = frame.vehicle?.flight?.instruments
    const valid = (value, min, max) => (Number.isFinite(value) && value >= min && value <= max ? value : null)
    if (
      !panel ||
      (latest && latest.model !== (frame.vehicle?.model || null)) ||
      (latest && now() - latest.received >= 2000)
    )
      controls.lock()
    const shield = frame.vehicle?.shields
    const ratio = (value) => valid(value, 0, 1)
    latest = {
      ...next,
      manufacturer: frame.vehicle?.manufacturer || null,
      model: frame.vehicle?.model || null,
      name: frame.vehicle?.name || frame.vehicle?.model || null,
      indicators: frame.vehicle?.indicators || {},
      shield: ratio(shield?.level),
      faceCount: [1, 2, 4].includes(shield?.faces?.length) ? shield.faces.length : 0,
      faces: Array.from({ length: 4 }, (_, i) => ratio(shield?.faces?.[i])),
      health: ratio(frame.vehicle?.health),
      speed: valid(panel?.speed, 0, Infinity),
      altitude: Number.isFinite(panel?.altitude) ? panel.altitude : null,
      verticalSpeed: Number.isFinite(panel?.verticalSpeed) ? panel.verticalSpeed : null,
      heading: valid(panel?.heading, 0, 360),
      boost: valid(panel?.boost?.reserves, 0, 1)
    }
  }
  return {
    enable: (options) => controls.enable(options, stop),
    lock: controls.lock,
    async trigger(source, request) {
      // Une nouvelle trame peut avoir changé le vaisseau depuis l'affichage du HUD.
      if (request?.shieldZone !== undefined) {
        const index = request.shieldZone
        const count = latest?.faceCount
        if (
          ![2, 4].includes(count) ||
          count !== request.faceCount ||
          !Number.isInteger(index) ||
          index < 0 ||
          (index === 4
            ? latest.faces.slice(0, count).some((v) => v === null)
            : index >= count || latest.faces[index] === null)
        )
          return 'Face de bouclier indisponible'
      }
      if (
        request?.circuit !== undefined &&
        (typeof request.circuit !== 'string' || typeof latest?.indicators?.[request.circuit] !== 'boolean')
      )
        return 'Circuit indisponible'
      return controls.trigger(source, request)
    },
    deck(source) {
      return { ...this.snapshot(), controls: controls.info(source) }
    },
    disconnect: () => reset(),
    start(phrase) {
      reset('Connexion…')
      try {
        stop = connect(phrase, update, reset)
      } catch {
        reset('Vérifie la phrase de connexion')
      }
    },
    simulate(name) {
      if (name === 'Figer le flux' && simulation) {
        stop?.()
        mode = name
        return
      }
      if (!Object.hasOwn(demo, name)) return
      reset()
      simulation = true
      mode = name
      const tick = () =>
        update({
          header: { sequence: (latest?.sequence ?? 0n) + 1n },
          vehicle: { flight: { instruments: demo[name] } }
        })
      tick()
      const timer = setInterval(tick, 200)
      stop = () => clearInterval(timer)
    },
    snapshot() {
      const view = fuelView(latest, now())
      if (!latest) view.status = status
      const data = view.status === 'Données périmées' ? null : latest
      return {
        ...view,
        manufacturer: data?.manufacturer ?? null,
        model: data?.model ?? null,
        name: data?.name ?? null,
        indicators: data?.indicators ?? {},
        simulation,
        mode,
        active: !!stop,
        shield: data?.shield ?? null,
        faceCount: data?.faceCount ?? 0,
        faces: data?.faces ?? [],
        health: data?.health ?? null,
        speed: data?.speed ?? null,
        altitude: data?.altitude ?? null,
        verticalSpeed: data?.verticalSpeed ?? null,
        heading: data?.heading ?? null,
        boost: data?.boost ?? null
      }
    }
  }
}
