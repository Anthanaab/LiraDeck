import grpc from '@grpc/grpc-js'
import protobuf from 'protobufjs'

// Projection locale des champs utiles, API 5.0.4 (jeu 5.0.0).
// Pas de fichiers SDK ni de définition des méthodes de commande.
const { root } = protobuf.parse(`
  syntax = "proto3";
  message Packet { Clock clock = 1; Ship ship = 3; }
  message Clock { uint64 index = 1; }
  message Ship { Flight flight = 8; }
  message Flight { Panel panel = 3; }
  message Panel {
    float speed = 1;
    float hydrogen = 2;
    optional float quantum = 3;
    Booster booster = 5;
    optional float altitude = 6;
    float heading = 10;
  }
  message Booster { float reserve = 3; }
`)
const packet = root.lookupType('Packet')

export function decode(bytes) {
  const { clock, ship } = packet.decode(bytes)
  if (!clock) throw new Error('Trame sans en-tête')
  const panel = ship?.flight?.panel
  return {
    header: { sequence: clock.index.toString() },
    vehicle: panel && {
      flight: {
        instruments: {
          hydrogen_fuel: panel.hydrogen,
          quantum_fuel: panel.quantum,
          speed: panel.speed,
          altitude: panel.altitude,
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
  function finish(reason) {
    if (closed) return
    closed = true
    clearTimeout(timer)
    stream?.cancel()
    client.close()
    if (reason) onClose(reason)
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
        error.code === grpc.status.UNAUTHENTICATED
          ? 'Phrase refusée ou renouvelée'
          : 'Flux interrompu ou jeu indisponible'
      )
    )
    stream.on('end', () => finish('Déconnecté'))
  } catch {
    finish('Connexion impossible')
  }
  return () => finish()
}
