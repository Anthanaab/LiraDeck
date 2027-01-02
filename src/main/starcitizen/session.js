import { characterView, demoCharacter, demoPosture } from './character.js'
import { fuelHistory, autonomy } from '../../renderer/public/deck/systems.js'
import { approach, landingDemo } from '../../renderer/public/deck/approach.js'
import { createControls } from './actions.js'
import { receiveFuel, fuelView } from '../../shared/fuel.js'
import { createImpactTracker } from './impact.js'
import { subscribe } from './stream.js'
import { missionTracker, demoArrival } from './systems.js'
import { demoSystems, demoMission } from '../../renderer/public/deck/tableau.js'

const demo = {
  'En vol': {
    hydrogen_fuel: 0.72,
    quantum_fuel: 0.38,
    speed: 247,
    altitude: 1840,
    heading: 63,
    boost: { reserves: 0.85 }
  },
  Approche: { hydrogen_fuel: 0.61, quantum_fuel: 0.42 },
  'Réservoirs vides': { hydrogen_fuel: 0, quantum_fuel: 0 },
  'Sans réservoir quantique': { hydrogen_fuel: 0.54 },
  'À pied': null,
  EVA: null
}

export function createSession(
  connect = subscribe,
  now = () => performance.now(),
  timers = globalThis,
  log = null,
  posture = null
) {
  let character = null
  let began = 0
  const mission = missionTracker()
  let shaken = -Infinity
  // La vibration va et vient : l’alerte tient deux secondes après la dernière.
  function stallWatch(shaker, time) {
    if (shaker >= 0.2) shaken = time
    return time - shaken < 2000
  }
  const history = fuelHistory()
  const impacts = createImpactTracker()
  let rangeMinutes = null
  let latest = null,
    baseline = null
  let stop
  let generation = 0,
    retry,
    watchdog,
    retryAt,
    attempts = 0
  let started = null,
    moving = 0
  let arrivals = []
  let status = 'Déconnecté'
  let simulation = false
  let mode = ''
  let automatic = false
  let locked = false
  let catalog = null
  // À pied, le jeu n’envoie aucun bloc véhicule : seules les émotes restent possibles.
  function situation() {
    if (!stop || simulation || !latest) return null
    if (fuelView(latest, now()).status === 'Flux actif') return 'vehicle'
    return character && now() - latest.received < 2000 ? 'foot' : null
  }
  const controls = createControls({ now, ready: situation })
  function invalidate() {
    catalog = null
    controls.lock()
  }
  async function enable(options) {
    const attempt = { pending: true, error: '' }
    catalog = attempt
    const error = await controls.enable(options, stop)
    if (catalog === attempt) {
      attempt.pending = false
      attempt.error = error
      if (!error) locked = false
    }
    return error
  }
  function reset(message = 'Déconnecté', reconnecting = false) {
    history(null, now())
    rangeMinutes = null
    if (reconnecting) log?.gap()
    else log?.end()

    if (!reconnecting) {
      started = null
      moving = 0
    }
    generation++
    timers.clearTimeout(retry)
    timers.clearTimeout(watchdog)
    retry = watchdog = retryAt = undefined
    arrivals = []
    invalidate()
    stop?.()
    stop = undefined
    character = null
    posture?.stop()
    mission.reset()
    latest = null
    impacts.reset()
    shaken = -Infinity
    baseline = null
    simulation = false
    mode = ''
    status = message
  }
  function update(frame) {
    const person = characterView(frame.actor)
    // Les détails d’un contrat ne sont transmis qu’une fois : les lire avant tout filtrage.
    mission.push(frame)
    // Pendant un changement de siège, l’état à pied prime sur tout bloc véhicule résiduel.
    if (person) frame = { header: frame.header }
    const next = receiveFuel(latest, frame, now())
    if (!next || next === latest) return
    const walked = !!character
    character = person
    if (!simulation) posture?.follow(person?.mode === 'À pied')
    arrivals.push(next.received)
    while (arrivals.length > 256 || arrivals[0] < next.received - 2000) arrivals.shift()
    const panel = frame.vehicle?.flight?.instruments
    const valid = (value, min, max) => (Number.isFinite(value) && value >= min && value <= max ? value : null)
    // Dans l’espace, le jeu peut envoyer le plus grand nombre possible au lieu de rien.
    // Même limite que l’outil officiel : un million de mètres.
    const height = (value, min) => (Math.abs(value) < 1e6 ? valid(value, min, 1e6) : null)
    if (
      walked !== !!person ||
      (!person && ((!panel && !next.surface) || fuelView(next, now()).status !== 'Flux actif')) ||
      (latest && latest.model !== (frame.vehicle?.model || null)) ||
      (latest && now() - latest.received >= 2000)
    )
      invalidate()
    const shield = frame.vehicle?.shields
    const ratio = (value) => valid(value, 0, 1)
    // Le nombre reçu distingue un total seul des dispositions reconnues par le HUD.
    const reportedFaces = shield ? (shield.faces?.length ?? 0) : null
    // Rate of change of speed, averaged over at least 150 ms. Never bridge a gap.
    const speed = valid(panel?.speed, 0, 1e10)
    const model = frame.vehicle?.model || null
    started ??= next.received
    // Seuls deux échantillons frais et consécutifs du même véhicule attestent
    // du mouvement. Le temps de session, lui, reste continu à la reconnexion.
    const elapsed = next.received - latest?.received
    if (model === latest?.model && elapsed > 0 && elapsed < 2000 && latest.speed > 1 && speed > 1)
      moving += elapsed
    const dt = next.received - baseline?.at
    let acceleration = null
    if (speed === null) baseline = null
    else if (!baseline || baseline.model !== model || dt < 0 || dt > 1000)
      baseline = { speed, model, at: next.received }
    else if (dt >= 150) {
      acceleration = ((speed - baseline.speed) * 1000) / dt
      baseline = { speed, model, at: next.received }
    } else acceleration = latest?.acceleration ?? null
    latest = {
      ...next,
      kind: frame.vehicle?.kind ?? null,
      manufacturer: frame.vehicle?.manufacturer || null,
      model: frame.vehicle?.model || null,
      name: frame.vehicle?.name || frame.vehicle?.model || null,
      indicators: frame.vehicle?.indicators || {},
      shield: ratio(shield?.level),
      reportedFaces,
      faceCount: [1, 2, 4].includes(reportedFaces) ? reportedFaces : 0,
      faces: Array.from({ length: 4 }, (_, i) => ratio(shield?.faces?.[i])),
      health: ratio(frame.vehicle?.health),
      hit: frame.vehicle?.hit ?? null,
      systems: frame.vehicle?.systems ?? null,
      stalling: !next.surface && stallWatch(frame.vehicle?.systems?.shaker, now()),
      speed,
      acceleration,
      altitude: height(panel?.altitude, -1e6),
      radarAltitude: height(panel?.radarAltitude, 0),
      landed: !next.surface && typeof panel?.landed === 'boolean' ? panel.landed : null,
      gearState: panel?.gearState ?? null,
      verticalSpeed: valid(panel?.verticalSpeed, -1e10, 1e10),
      heading: valid(panel?.heading, 0, 360),
      boost: valid(panel?.boost?.reserves, 0, 1)
    }
    if (elapsed >= 2000) history(null, next.received)
    const active = fuelView(latest, next.received).status === 'Flux actif'
    if (active && !simulation) impacts.push(latest)
    else impacts.reset()
    rangeMinutes = autonomy(history(active ? latest : null, next.received))
    if (!simulation) {
      if (active) log?.sample(latest)
      else log?.end()
    }
  }
  function open(phrase, accepted) {
    const id = ++generation
    status = attempts ? 'Reconnexion…' : 'Connexion…'
    retryAt = retry = undefined
    function lost(reason, retryable = true) {
      if (id !== generation) return
      const resume = retryable && !!phrase && reason !== 'Phrase refusée ou renouvelée' && attempts < 5
      reset(reason, resume)
      if (!resume) return
      const delay = [2000, 4000, 8000, 16000, 30000][attempts++]
      const token = generation
      retryAt = now() + delay
      retry = timers.setTimeout(() => {
        if (token === generation) open(phrase, accepted)
      }, delay)
      retry.unref?.()
    }
    try {
      const close = connect(
        phrase,
        (frame) => {
          if (id !== generation) return
          accepted?.()
          accepted = undefined
          const previous = latest
          update(frame)
          if (previous === latest) return
          // Redemander uniquement le catalogue à l’entrée dans un véhicule, en descendant
          // à pied ou au retour du flux. Pas de nouvelle tentative par trame, ni d’action déclenchée ici.
          if (automatic && !locked && !catalog && situation())
            void enable({ api: true })
          attempts = 0
          timers.clearTimeout(watchdog)
          watchdog = timers.setTimeout(() => lost('Flux figé'), 5000)
          watchdog.unref?.()
        },
        lost
      )
      if (id === generation) stop = close
      else close?.()
    } catch {
      if (id === generation) reset('Vérifie la phrase de connexion')
    }
  }
  return {
    enable,
    lock() {
      locked = true
      invalidate()
    },
    trigger: controls.trigger,
    remote: controls.remote,
    deck(source) {
      const view = this.snapshot()
      // Les constantes n’entrent jamais dans la trame réseau, le journal ou les données vocales.
      if (source === 'desktop' && character && view.status === character.mode) {
        view.character = { ...character }
        // simulate() réinitialise la session à chaque clic, même sur le même scénario.
        if (simulation) {
          view.characterDemoId = generation
          if (character.mode === 'À pied') view.character.posture = demoPosture(now() - began)
        } else {
          // Estimation d’après les touches : jamais présentée comme une donnée du jeu.
          const guess = posture?.read()
          if (guess) view.character.posture = guess
        }
      }
      // Lieu, destination et contrat restent sur le PC, comme les constantes.
      if (source === 'desktop' && latest && ['Flux actif', 'À pied', 'EVA'].includes(view.status))
        view.mission = simulation ? demoMission : mission.read()
      const access = controls.info(source)
      if (situation() !== 'foot') return { ...view, controls: access }
      // Émotes : fenêtres de ce PC seulement, jamais le réseau ni la voix.
      return { ...view, controls: null, ...(source === 'desktop' && access ? { emotes: access } : {}) }
    },
    // Pour les annonces de la fenêtre principale : ni lieu, ni titre de contrat.
    cues() {
      const view = simulation || !latest ? null : mission.read()
      return view && { endsAt: view.contract?.endsAt ?? null, armistice: view.armistice }
    },
    disconnect: () => reset(),
    start(phrase, accepted, autoActions = true) {
      reset()
      automatic = autoActions === true
      locked = false
      attempts = 0
      open(phrase, accepted)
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
      const origin = (began = now())
      const tick = () => {
        const approachDemo = name === 'Approche'
        const instruments = approachDemo ? { ...demo[name], ...landingDemo(now() - origin) } : demo[name]
        update({
          header: { sequence: (latest?.sequence ?? 0n) + 1n },
          actor: instruments ? undefined : demoCharacter(name),
          vehicle: instruments && {
            flight: { instruments },
            systems: name === 'En vol' ? demoArrival(demoSystems, now() - origin) : null,
            indicators: approachDemo ? { gear: instruments.gearState === 3 ? true : null } : {}
          }
        })
      }
      tick()
      const timer = setInterval(tick, 200)
      stop = () => clearInterval(timer)
    },
    snapshot() {
      const time = now()
      const view = fuelView(latest, time)
      if (!latest) view.status = status
      const data = view.status === 'Données périmées' ? null : latest
      if (data && character) view.status = character.mode
      return {
        ...view,
        // Une descente en voiture n’est pas une approche.
        approach: view.status === 'Flux actif' && !data.surface ? approach(data, log?.limit) : null,
        rangeMinutes: view.status === 'Flux actif' ? rangeMinutes : null,
        sessionMs: started === null ? null : Math.max(0, time - started),
        movingMs: started === null ? null : moving,
        actionsPending: !!catalog?.pending,
        actionsError: catalog?.error || '',
        manufacturer: data?.manufacturer ?? null,
        kind: data?.kind ?? null,
        model: data?.model ?? null,
        name: data?.name ?? null,
        indicators: data?.indicators ?? {},
        simulation,
        mode,
        active: !!stop,
        retryIn: retryAt == null ? null : Math.max(0, Math.ceil((retryAt - time) / 1000)),
        frameAge: !simulation && data ? Math.round(time - data.received) : null,
        hz:
          !simulation && data && arrivals.length > 1 && data.received > arrivals[0]
            ? Math.round((10000 * (arrivals.length - 1)) / (data.received - arrivals[0])) / 10
            : null,
        recentImpacts: view.status === 'Flux actif' && !simulation ? impacts.summary(time) : null,
        impact: view.status === 'Flux actif' ? impacts.read(time) : null,
        hit: data?.hit ?? null,
        stalling: view.status === 'Flux actif' && data?.stalling === true,
        shield: data?.shield ?? null,
        reportedFaces: data?.reportedFaces ?? null,
        faceCount: data?.faceCount ?? 0,
        faces: data?.faces ?? [],
        health: data?.health ?? null,
        speed: data?.speed ?? null,
        acceleration: data?.acceleration ?? null,
        altitude: data?.altitude ?? null,
        verticalSpeed: data?.verticalSpeed ?? null,
        heading: data?.heading ?? null,
        boost: data?.boost ?? null,
        systems: view.status === 'Flux actif' ? (data?.systems ?? null) : null
      }
    }
  }
}
