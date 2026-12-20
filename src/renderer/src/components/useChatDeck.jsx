import { useEffect, useRef, useState } from 'react'
import { chatIntent, dictionary, wakeKey } from '../../../shared/deckVoice.js'
import { playPrepared, stopSpeech } from '../lib/speech.js'
import { readVoiceRows } from './DeckVoice.jsx'

const api = window.api.starCitizen
const storage = 'lira-deck-chat-wake-v1'
const cues = ['Commande acceptée.', 'Commande non envoyée.', 'Commande non confirmée.']
const btn =
  'rounded-lg bg-lira-accent/15 px-3 py-2 font-semibold text-lira-accent hover:bg-lira-accent/25 disabled:opacity-40'

export function useChatDeck({ persona, voiceName, busy, abortMic }) {
  const [wake, setWake] = useState(() => {
    try {
      return localStorage.getItem(storage) || 'Lira'
    } catch {
      return 'Lira'
    }
  })
  const [rows] = useState(readVoiceRows)
  const [available, setAvailable] = useState([])
  const [opened, setOpened] = useState(false)
  const [armed, setArmed] = useState(false)
  const [notice, setNotice] = useState('')
  const session = useRef(null)
  const playing = useRef(0)
  const eligible = rows.filter((row) => available.some((a) => a.name === row.action))

  function off(message = '') {
    const previous = session.current
    session.current = null
    if (previous) {
      playing.current++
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
    const ok = await api.voiceChat(eligible, wake).catch(() => false)
    if (session.current !== grant) return
    if (!ok) return off('Active les commandes dans Cockpit et quitte le mode édition.')
    try {
      localStorage.setItem(storage, wake)
    } catch {
      return off('Stockage local indisponible.')
    }
    // Même jeu de messages pour toutes les sessions. Aucun résultat, identifiant
    // d’action, texte dicté ni nom du vaisseau n’est transmis à Edge TTS.
    grant.clips = cues.map((line) =>
      window.api.tts
        .speak(line, voiceName)
        .then((r) => (r?.ok ? r.dataUrl : null))
        .catch(() => null)
    )
    grant.ready = true
    setArmed(true)
    setOpened(false)
    setNotice('')
  }

  function begin() {
    const grant = session.current
    if (!grant) return null
    if (!grant.ready) return { grant, id: null }
    ++playing.current
    stopSpeech()
    setNotice('')
    return { grant, id: api.voiceBegin() }
  }

  async function consume(take, text) {
    const { grant, id } = take
    if (session.current !== grant) return true
    const intent = chatIntent(grant.words, grant.wake, text)
    if (!intent) return false
    const result =
      intent.action && take.accepted
        ? await api.voiceSubmit(id, text).catch(() => 'Résultat inconnu')
        : 'Commande non envoyée'
    if (session.current !== grant) return true
    setNotice(result)
    const index = result === 'Action acceptée' ? 0 : result === 'Commande non envoyée' ? 1 : 2
    const stamp = ++playing.current
    const clip = await Promise.race([grant.clips[index], new Promise((resolve) => setTimeout(resolve, 2000))])
    if (stamp !== playing.current) return true
    if (clip) {
      stopSpeech()
      playPrepared(clip).catch(() => {
        if (stamp === playing.current) setNotice(result + ' · audio indisponible')
      })
    } else setNotice(result + ' · audio indisponible')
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
      {opened && !armed && (
        <div className="mt-2 space-y-2 rounded-xl border border-lira-border bg-lira-panel p-3">
          <div className="flex flex-wrap items-center gap-3">
            <label>
              Mot déclencheur{' '}
              <input
                className="ml-1 rounded border border-lira-border bg-lira-bg px-2 py-1"
                maxLength={32}
                value={wake}
                onChange={(e) => setWake(e.target.value)}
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
                  « {wake}, {r.phrase} » → {r.action}
                </p>
              ))}
            </div>
          )}
          <p>
            Micro du chat ou touche micro · Whisper local · 10 s maximum. Les conversations ordinaires suivent
            tes réglages du chat. Edge TTS prépare trois confirmations fixes avec la voix du personnage, même
            si la lecture automatique est coupée.
          </p>
        </div>
      )}
    </div>
  )
  return { panel, begin, consume }
}
