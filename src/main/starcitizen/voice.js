import { randomUUID } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dictionary, spokenAction } from '../../shared/deckVoice.js'

// L'autorisation est liée à l'objet de session, même si le prochain catalogue est identique.
export function createVoice(access, now = () => performance.now(), report) {
  let grant, take
  function disable() {
    grant = take = null
  }
  function active() {
    if (!grant || grant.session !== access()) disable()
    return !!grant
  }
  function arm(rows, wake = '') {
    disable()
    const session = access()
    if (!session) return false
    try {
      const words = dictionary(rows)
      if (!words.size || [...words.values()].some((name) => !session.allows(name))) return false
      grant = { session, words, wake }
      return true
    } catch {
      return false
    }
  }
  function begin() {
    if (!active()) return null
    take = { id: randomUUID(), start: now() }
    return take.id
  }
  function finish(id) {
    if (!active() || !take || take.id !== id || take.end !== undefined) return false
    const elapsed = now() - take.start
    if (elapsed < 250 || elapsed > 12000) {
      take = null
      return false
    }
    take.end = now()
    return true
  }
  async function submit({ id, text } = {}) {
    if (!active() || !take || take.id !== id) return 'Commande verrouillée'
    const sample = take
    take = null
    if (sample.end === undefined || now() - sample.end > 6000) return 'Commande expirée'
    const action = spokenAction(grant.words, grant.wake, text)
    if (!action || !grant.session.allows(action)) return 'Phrase non reconnue'
    const owner = grant
    const result = await owner.session.send(action)
    if (owner !== grant || !active()) return 'Commande verrouillée'
    report?.(action, result)
    return result
  }
  function cancel(id) {
    if (take?.id === id) take = null
  }
  return { active, arm, begin, finish, submit, disable, cancel }
}

// Accord donné une fois pour réactiver la voix à chaque connexion. Chaque commande
// demande toujours une prise de parole du joueur.
export function voiceConsent(file) {
  let given = false
  try {
    given = JSON.parse(readFileSync(file, 'utf8'))?.auto === true
  } catch {}
  return {
    get: () => given,
    set(value) {
      given = value
      try {
        writeFileSync(file, JSON.stringify({ auto: value }))
      } catch {}
      return given
    }
  }
}
