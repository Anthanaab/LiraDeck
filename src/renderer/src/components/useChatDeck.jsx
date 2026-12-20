import { useEffect, useRef, useState } from 'react'
import { chatIntent, dictionary, wakeKey } from '../../../shared/deckVoice.js'
import { stopSpeech } from '../lib/speech.js'
import { effective } from '../../../shared/copilot.js'
import {
  audioPreference,
  saveAudio,
  phrasesOnly,
  prepareReplies,
  readSlot,
  slotKey,
  readWake,
  wakeStorage,
  readProfiles
} from '../lib/copilot.js'

const api = window.api.starCitizen
const btn =
  'rounded-lg bg-lira-accent/15 px-3 py-2 font-semibold text-lira-accent hover:bg-lira-accent/25 disabled:opacity-40'

export function useChatDeck({ persona, voiceName, busy, abortMic }) {
  const [wake, setWake] = useState(() => readWake(persona))
  const [audioEnabled, setAudioEnabled] = useState(() => audioPreference(persona))
  useEffect(() => {
    setWake(readWake(persona))
    setAudioEnabled(audioPreference(persona))
    setDiagnosis('')
  }, [persona])
  const [slot, setSlot] = useState(readSlot)
  const [profiles] = useState(readProfiles)
  const [model, setModel] = useState('')
  const rows = effective(profiles, slot, model)
  const [diagnosis, setDiagnosis] = useState('')
  const [available, setAvailable] = useState([])
  const [opened, setOpened] = useState(false)
  const [armed, setArmed] = useState(false)
  const [notice, setNotice] = useState('')
  const session = useRef(null)
  const eligible = rows.filter((row) => available.some((a) => a.name === row.action))

  function off(message = '') {
    const previous = session.current
    session.current = null
    if (previous) {
      previous.speaker?.dispose()
      setDiagnosis('')
      abortMic()
      api.voiceOff()
      stopSpeech()
    }
    setArmed(false)
    setNotice(message)
  }
  useEffect(
    () => () => {
      off()
    },
    [persona]
  )
  useEffect(() => {
    if (!opened && !armed) return
    let mounted = true
    async function refresh() {
      const before = session.current?.ready ? session.current : null
      const state = await api.voiceState().catch(() => null)
      if (!mounted) return
      setModel(state?.model || '')
      setAvailable(state?.controls?.actions || [])
      if (before?.ready && before === session.current && !state?.voiceActive) off('Voix du jeu verrouillée.')
    }
    refresh()
    const timer = setInterval(refresh, 400)
    return () => {
      mounted = false
      clearInterval(timer)
    }
  }, [opened, armed])

  async function arm() {
    if (session.current || busy || !eligible.length || !wakeKey(wake)) return
    const grant = { wake, words: dictionary(rows) }
    session.current = grant
    const ok = await api.voiceChat(phrasesOnly(eligible), wake).catch(() => false)
    if (session.current !== grant) return
    if (!ok) return off('Active les commandes dans Cockpit et quitte le mode édition.')
    try {
      localStorage.setItem(wakeStorage(persona), wake)
    } catch {
      return off('Stockage local indisponible.')
    }
    if (audioEnabled) grant.speaker = prepareReplies(eligible, voiceName)
    grant.ready = true
    setArmed(true)
    setOpened(false)
    setNotice('')
  }

  function begin() {
    const grant = session.current
    if (!grant) return null
    if (!grant.ready) return { grant, id: null }
    grant.speaker?.stop()
    setDiagnosis('')
    stopSpeech()
    setNotice('')
    return { grant, id: api.voiceBegin() }
  }

  async function consume(take, text, ms) {
    const { grant, id } = take
    if (session.current !== grant) return true
    const intent = chatIntent(grant.words, grant.wake, text)
    if (!intent) return false
    setDiagnosis(
      'Entendu « ' +
        text +
        ' » · ' +
        (intent.action || 'Sans correspondance') +
        ' · ' +
        Math.round(ms) +
        ' ms'
    )
    const result =
      intent.action && take.accepted
        ? await api.voiceSubmit(id, text).catch(() => 'Résultat inconnu')
        : 'Commande non envoyée'
    if (session.current !== grant) return true
    setNotice(result)
    await grant.speaker?.say(intent.action, result, () => setNotice(result + ' · audio indisponible'))
    return true
  }

  const panel = (
    <div className="mb-2 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        {armed ? (
          <>
            <strong className="text-lira-accent">Deck vocal · « {wake} »</strong>
            <button type="button" className="underline" onClick={() => off()}>
              Désactiver le Deck vocal
            </button>
          </>
        ) : (
          <button
            type="button"
            aria-expanded={opened}
            className="text-lira-muted hover:text-lira-accent"
            onClick={() => setOpened(!opened)}
          >
            Lira Deck · Commandes vocales {opened ? '▴' : '▾'}
          </button>
        )}
        <span role="status" className="text-lira-accent">
          {notice}
        </span>
      </div>
      {diagnosis && <p className="break-words text-lira-muted">{diagnosis}</p>}
      {opened && !armed && (
        <div className="mt-2 space-y-2 rounded-xl border border-lira-border bg-lira-panel p-3">
          <div className="flex flex-wrap items-center gap-3">
            <label>
              Poste vocal
              <select
                className="ml-1 rounded bg-lira-bg p-1"
                value={slot}
                onChange={(e) => {
                  localStorage.setItem(slotKey, e.target.value)
                  setSlot(Number(e.target.value))
                }}
              >
                {Array.from({ length: 8 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Cockpit {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <span>{model || 'Tous vaisseaux'}</span>
            <label>
              Mot déclencheur{' '}
              <input
                className="ml-1 rounded border border-lira-border bg-lira-bg px-2 py-1"
                maxLength={32}
                value={wake}
                onChange={(e) => {
                  const value = e.target.value
                  setWake(value)
                  if (wakeKey(value)) localStorage.setItem(wakeStorage(persona), value)
                }}
              />
            </label>
            <button
              type="button"
              className={btn}
              data-sc-voice="chat"
              disabled={busy || !wakeKey(wake) || !eligible.length}
              onClick={arm}
            >
              Activer dans le chat ({eligible.length})
            </button>
          </div>
          {!wakeKey(wake) ? (
            <p>Choisis un mot sans espace ni ponctuation.</p>
          ) : !eligible.length ? (
            <p>Associe tes phrases dans Commandes, puis autorise les actions dans Cockpit.</p>
          ) : (
            <div className="max-h-20 overflow-auto">
              {eligible.map((r) => (
                <p key={r.action}>
                  {[r.phrase, ...r.aliases].map((x) => '« ' + wake + ', ' + x + ' »').join(' / ')} →{' '}
                  {r.action}
                </p>
              ))}
            </div>
          )}
          <label className="block">
            <input
              type="checkbox"
              checked={audioEnabled}
              onChange={(e) => {
                saveAudio(persona, e.target.checked)
                setAudioEnabled(e.target.checked)
              }}
            />{' '}
            Réponses vocales du personnage
          </label>
          <p>
            Micro du chat ou touche micro · Whisper local · 10 s maximum. Les conversations ordinaires suivent
            tes réglages du chat. Le mot déclencheur est propre à ce personnage. Avec les réponses vocales,
            Edge TTS prépare les confirmations standard et personnalisées à l’activation, même si la lecture
            automatique est coupée.
          </p>
        </div>
      )}
    </div>
  )
  return { panel, begin, consume }
}
