import grpc from '@grpc/grpc-js'
import protobuf from 'protobufjs'
import { serverView, systemsView } from './systems.js'

// Projection locale des champs utiles, API 5.0.4 (jeu 5.0.0).
// Pas de fichiers SDK embarqués.
const { root } = protobuf.parse(`
  syntax = "proto3";
  message Choice { string name = 1; string group = 2; bool holdable = 3; }
  message Catalog { repeated Choice entries = 1; }
  message Tap { string name = 1; optional uint32 hold = 2; }
  message Result { int32 status = 1; }
  message Packet {
    Clock clock = 1; Ship ship = 3; Arms arms = 4; Character actor = 6;
    optional Feedback feedback = 7; Session session = 9;
  }
  message Feedback { float shaker = 5; }
  message Session { optional Debug debug = 5; }
  message Debug { optional Link link = 7; optional Host host = 8; optional string shard = 11; }
  message Link { float ping = 1; float loss = 2; }
  message Host { float fps = 1; }
  message Arms { string preset = 3; repeated Weapon weapons = 4; repeated Pod pods = 5; }
  message Weapon { string name = 1; bool powered = 2; bool ready = 3; bool grouped = 4; }
  message Pod { int32 type = 1; uint32 amount = 2; }
  message Character { Body body = 1; Movement state = 2; Atmosphere air = 3; }
  message Movement {
    int32 motion = 1; optional Whereabouts place = 6; optional Tracked contract = 7; uint32 crime = 8;
  }
  message Named { string label = 2; }
  message Whereabouts { repeated Named path = 1; optional Named law = 2; bool armistice = 3; }
  message Tracked { uint32 revision = 1; optional Job details = 2; }
  message Job {
    string title = 2; optional Goal goal = 4; uint32 completed = 5; uint32 total = 6;
    optional int64 ends = 7;
  }
  message Goal { string text = 1; }
  message Reading { float value = 1; float limit = 2; }
  message Body {
    Reading health = 1; Reading oxygen = 2; Reading food = 3; Reading water = 4;
    Reading temperature = 5; float pulse = 7; float gravity = 8; float pressure = 9;
    int32 intoxication = 10;
  }
  message Atmosphere { float outside = 1; float radiation = 2; bool breathable = 3; }
  message Clock { uint64 index = 1; }
  message Ship { Systems systems = 2; }
  message Systems {
    string name = 1; string model = 2; string manufacturer = 3; int32 kind = 4; bool lights = 5; Doors doors = 6;
    Warnings warnings = 7; Flight flight = 8; Power power = 9;
    Protection shields = 10; optional float health = 11;
    optional Mode mode = 12; optional Drive drive = 13; }
  message Mode { int32 mode = 1; bool ready = 2; }
  message Drive {
    int32 state = 1; float spool = 2; float calibration = 3; optional Named target = 4;
    optional float eta = 5; optional double distance = 6;
  }
  message Warnings {
    int32 power = 1; int32 weapons = 2; int32 thrusters = 3; int32 shields = 4; int32 cooling = 5;
    int32 quantum = 6; int32 radar = 7; int32 proximity = 8; int32 hit = 9; int32 missile = 10;
  }
  message Protection { float level = 1; repeated float faces = 2; }
  message Flight { Mechanical state = 1; Settings settings = 2; Panel panel = 3; }
  message Assist { bool enabled = 1; bool active = 2; }
  message Settings {
    Assist coupled = 1; Assist gravity = 3; Assist gsafe = 4; Assist cruise = 5;
    Assist limiter = 7; Assist proximity = 8; Assist stability = 10;
  }
  message Mechanical { bool landed = 1; optional int32 gear = 2; optional int32 vtol = 3; }
  message Doors { int32 position = 1; }
  message Power {
    bool reactors = 1; bool engines = 2; bool weapons = 3; bool coolers = 4;
    bool support = 5; bool gravity = 6; bool sensors = 7; bool generators = 8; bool emitters = 9;
  }
  message Panel {
    float speed = 1;
    float hydrogen = 2;
    optional float quantum = 3;
    optional Reading force = 4;
    Booster booster = 5;
    optional float altitude = 6;
    optional float radarAltitude = 7;
    float verticalSpeed = 8;
    float heading = 10;
  }
  message Booster { bool engaged = 1; float reserve = 3; bool critical = 4; }
`)
const packet = root.lookupType('Packet')
const kinds = [null, 'spaceship', 'ground', 'gravlev', 'boat']

export function decode(bytes) {
  const { clock, ship, arms, actor, feedback, session } = packet.decode(bytes)
  if (!clock) throw new Error('Trame sans en-tête')
  const systems = ship?.systems
  const panel = systems?.flight?.panel
  const mechanical = systems?.flight?.state
  const deployed = (n) => (n === 1 ? false : n === 3 ? true : null)
  const door = systems?.doors?.position
  const hit = systems?.warnings?.hit
  const power = systems?.power ? root.lookupType('Power').toObject(systems.power, { defaults: true }) : {}
  return {
    actor,
    server: serverView(session?.debug),
    header: { sequence: clock.index.toString() },
    vehicle: ship && {
      systems: systemsView(systems, arms, feedback),
      destination: systems?.drive?.target?.label || null,
      kind: kinds[systems?.kind] ?? null,
      manufacturer: systems?.manufacturer,
      model: systems?.model || systems?.name,
      name: systems?.name,
      indicators: {
        ...power,
        lights: systems?.lights ?? null,
        gear: deployed(mechanical?.gear),
        vtol: deployed(mechanical?.vtol),
        doors: door === 1 ? true : door === 2 ? false : null
      },
      // RSI · nominal, ou alerte mineure/majeure, fixe ou clignotante.
      hit: hit === 1 ? false : hit >= 3 && hit <= 6 ? true : null,
      shields: ship.systems?.shields,
      health: ship.systems?.health,
      flight: panel && {
        instruments: {
          hydrogen_fuel: panel.hydrogen,
          quantum_fuel: panel.quantum,
          speed: panel.speed,
          altitude: panel.altitude,
          radarAltitude: panel.radarAltitude,
          landed: mechanical?.landed,
          gearState: mechanical?.gear,
          verticalSpeed: panel.verticalSpeed,
          heading: panel.heading,
          boost: panel.booster && { reserves: panel.booster.reserve }
        }
      }
    }
  }
}

export function subscribe(passphrase, onFrame, onClose) {
  if (typeof passphrase !== 'string' || !/^[ -~]{1,128}$/.test(passphrase) || !passphrase.trim()) {
    throw new Error('Phrase invalide')
  }
  const client = new grpc.Client('ipv4:127.0.0.1:2942', grpc.credentials.createInsecure(), {
    'grpc.enable_http_proxy': 0,
    'grpc.enable_retries': 0,
    'grpc.max_receive_message_length': 1024 * 1024
  })
  const metadata = new grpc.Metadata()
  metadata.set('authorization', 'Bearer ' + passphrase)
  let stream
  let closed = false
  const timer = setTimeout(() => finish('Jeu sans réponse'), 8000)
  function finish(reason, retryable = true) {
    if (closed) return
    closed = true
    clearTimeout(timer)
    stream?.cancel()
    client.close()
    if (reason) onClose(reason, retryable)
  }
  try {
    stream = client.makeServerStreamRequest(
      '/sc.game.telemetry.v1.GameTelemetryService/TelemetryStream',
      () => Buffer.alloc(0),
      decode,
      {},
      metadata
    )
    stream.on('data', (frame) => {
      clearTimeout(timer)
      if (!closed) onFrame(frame)
    })
    stream.on('error', (error) =>
      finish(
        [grpc.status.UNAUTHENTICATED, grpc.status.PERMISSION_DENIED].includes(error.code)
          ? 'Phrase refusée ou renouvelée'
          : 'Flux interrompu ou jeu indisponible',
        [
          grpc.status.UNAVAILABLE,
          grpc.status.DEADLINE_EXCEEDED,
          grpc.status.CANCELLED,
          grpc.status.UNKNOWN,
          grpc.status.INTERNAL
        ].includes(error.code)
      )
    )
    stream.on('end', () => finish('Déconnecté'))
  } catch {
    finish('Connexion impossible')
  }
  function unary(method, bytes, type) {
    return new Promise((resolve, reject) => {
      if (closed) return reject(new Error('Déconnecté'))
      client.makeUnaryRequest(
        '/sc.game.telemetry.v1.GameTelemetryService/' + method,
        (value) => value,
        (data) => root.lookupType(type).decode(data),
        bytes,
        metadata,
        { deadline: Date.now() + 2000 },
        (error, response) => (error ? reject(new Error('Appel refusé')) : resolve(response))
      )
    })
  }
  return Object.assign(() => finish(), {
    async list() {
      const catalog = await unary('ListTriggerableActions', Buffer.alloc(0), 'Catalog')
      return catalog.entries
        .filter((a) => a.name.length > 0 && a.name.length <= 160)
        .map((a) => ({ name: a.name, group: a.group.slice(0, 80), holdable: a.holdable }))
    },
    // Le jeu presse puis relâche lui-même après `hold` millisecondes.
    async trigger(name, hold) {
      const bytes = root.lookupType('Tap').encode(hold ? { name, hold } : { name }).finish()
      return (await unary('TriggerGameAction', bytes, 'Result')).status
    }
  })
}
