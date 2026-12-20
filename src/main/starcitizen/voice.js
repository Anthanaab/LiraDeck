import { randomUUID } from 'node:crypto'
import { dictionary, phraseKey } from '../../shared/deckVoice.js'

// L'autorisation est liée à l'objet de session, même si le prochain catalogue est identique.
export function createVoice(access, now = () => performance.now()) {
  let grant, take
  function disable() {
    grant = take = null
  }
  function active() {
    if (!grant || grant.session !== access()) disable()
    return !!grant
  }
  function arm(rows) {
    disable()
    const session = access()
    if (!session) return false
    try {
      const words = dictionary(rows)
      if (!words.size || [...words.values()].some((name) => !session.allows(name))) return false
      grant = { session, words }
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
    const action = grant.words.get(phraseKey(text))
    if (!action || !grant.session.allows(action)) return 'Phrase non reconnue'
    return grant.session.send(action)
  }
  function cancel(id) {
    if (take?.id === id) take = null
  }
  return { active, arm, begin, finish, submit, disable, cancel }
}
