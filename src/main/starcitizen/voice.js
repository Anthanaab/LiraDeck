import { randomUUID } from 'node:crypto'
import { dictionary, phraseKey, chatIntent, wakeKey } from '../../shared/deckVoice.js'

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
  function arm(rows, wake = null, optionalWake = false) {
    disable()
    const session = access()
    if (!session) return false
    try {
      const words = dictionary(rows)
      if (!words.size || [...words.values()].some((name) => !session.allows(name))) return false
      if (wake !== null && !wakeKey(wake)) return false
      grant = { session, words, wake, optionalWake }
      return true
    } catch {
      return false
    }
  }
  function armChat(request) {
    if (!wakeKey(request?.wake)) {
      disable()
      return false
    }
    return arm(request.rows, request.wake, request.optionalWake === true)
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
    const action =
      grant.wake === null
        ? grant.words.get(phraseKey(text))
        : chatIntent(grant.words, grant.wake, text, grant.optionalWake)?.action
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
  return { active, arm, armChat, begin, finish, submit, disable, cancel }
}
