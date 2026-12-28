import { flightSlope } from './workshop.js'

export const silhouettes = ['Chasseur', 'Transport', 'Vaisseau mère', 'Industriel']

// Animation d’ambiance, jamais un instrument de navigation. Un virage à droite
// incline l’aile droite. Le cap s’enroule à 360°, y compris près du nord.
export function flightMotion() {
  let previous
  const limit = (v, max) => Math.max(-max, Math.min(max, v))
  return (data, time) => {
    const speed = data?.speed
    const heading = data?.heading
    if (!Number.isFinite(speed) || speed < 3 || data.frameAge >= 2000 || data.approach?.landed === true) {
      previous = null
      return null
    }
    const slope = flightSlope(speed, data.verticalSpeed)
    const valid = Number.isFinite(heading) && heading >= 0 && heading <= 360
    const dt = time - previous?.time
    let bank = null
    if (valid && Number.isFinite(previous?.heading) && previous.model === data.model && dt > 0 && dt < 1200) {
      const delta = ((heading - previous.heading + 540) % 360) - 180
      if (Math.abs(delta) < 90) {
        const rate = (delta * 1000) / dt
        // Un véhicule à roues ne se penche pas dans les virages.
        bank = data.kind === 'ground' ? null : limit(rate * 1.6 * Math.min(1, speed / 60), 32)
      }
    }
    previous = valid ? { time, heading, model: data.model } : null
    if (slope === null && bank === null) return null
    return { pitch: slope === null ? 0 : limit(slope, 25), bank: bank ?? 0 }
  }
}
