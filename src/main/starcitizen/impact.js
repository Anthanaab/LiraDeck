// Le voyant HIT ne contient ni angle ni position. Les faces sont ordonnées
// avant, arrière, gauche, droite. On refuse toute attribution ambiguë.
const before = 250
const after = 100
const lifetime = 1400
const minimumLoss = 0.005

function likelyFace(samples) {
  const first = samples[0]
  if (!first?.model || first.hit !== false || ![2, 4].includes(first.faceCount)) return null
  let index = null
  for (const [j, sample] of samples.entries()) {
    if (
      sample.model !== first.model ||
      sample.faceCount !== first.faceCount ||
      sample.hit == null ||
      !(sample.shield > 0) ||
      (j && sample.sequence !== samples[j - 1].sequence + 1n)
    )
      return null
    if (j && sample.shield > samples[j - 1].shield) return null
    for (let i = 0; i < first.faceCount; i++) {
      const current = sample.faces[i]
      if (!Number.isFinite(current)) return null
      if (!j) continue
      const previous = samples[j - 1]
      // Même une petite hausse simultanée peut signaler une redistribution.
      if (current > previous.faces[i]) return null
      if (current < previous.faces[i]) {
        if (index !== null && index !== i) return null
        index = i
      }
    }
  }
  const last = samples.at(-1)
  if (index === null || last.shield >= first.shield || first.faces[index] - last.faces[index] < minimumLoss)
    return null
  return index
}

// Suivre les trames à la source pour ne pas manquer un voyant plus court
// que la période de lecture du Deck. Un front = un seul événement par session.
export function createImpactTracker() {
  let hits = [],
    recent = [],
    event = null,
    serial = 0
  function reset() {
    hits = []
    recent = []
    event = null
  }
  function settle() {
    if (!event?.samples) return
    event.face = likelyFace(event.samples)
    if (hits.at(-1)?.id === event.id) hits.at(-1).face = event.face
    event.samples = null
  }
  return {
    reset,
    push(frame) {
      const last = recent.at(-1)
      if (frame.hit == null) return reset()
      if (
        last &&
        (frame.model !== last.model ||
          frame.received - last.received > before ||
          frame.received < last.received ||
          frame.reportedFaces !== last.reportedFaces)
      )
        reset()
      recent = recent.filter((s) => frame.received - s.received <= before)
      if (frame.hit && !last?.hit) {
        // Deux impacts rapprochés ne permettent pas d'attribuer une baisse au second.
        event = {
          id: ++serial,
          at: frame.received,
          samples: recent.some((s) => s.hit) ? null : [...recent],
          face: null
        }
      }
      if (event && hits.at(-1)?.id !== event.id) {
        hits.push({ id: event.id, at: event.at, face: event.face })
        hits = hits.filter((hit) => frame.received - hit.at <= 60000).slice(-256)
      }
      recent.push(frame)
      if (event?.samples) {
        if (frame.received - event.at <= after) event.samples.push(frame)
        if (frame.received - event.at >= after) settle()
      }
    },
    summary(time) {
      if (!recent.length) return null
      const seen = hits.filter((hit) => time - hit.at >= after && time - hit.at <= 60000)
      return { count: seen.length, face: seen.at(-1)?.face ?? null }
    },
    read(time) {
      if (!event || time - event.at < after || time - event.at >= lifetime) return null
      settle()
      return { id: event.id, face: event.face, age: Math.round(time - event.at - after) }
    }
  }
}
