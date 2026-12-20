import { useEffect, useRef, useState } from 'react'
import { dictionary, phraseKey } from '../../../shared/deckVoice.js'
import { startRecording, blobToFloat32Mono16k, beep } from '../lib/mic.js'
import { loadSTT, transcribe } from '../lib/stt.js'

const api = window.api.starCitizen
const storage = 'lira-deck-voice-v1'
const btn = 'persona-btn disabled:opacity-40'
export function readVoiceRows() {
  try {
    const rows = JSON.parse(localStorage.getItem(storage) || '[]')
    dictionary(rows)
    return rows
  } catch {
    return []
  }
}

// Commandes et Cockpit partagent le même éditeur et le même stockage local.
export function CommandVoice({ stt }) {
  const [state, setState] = useState({})
  useEffect(() => {
    let mounted = true
    async function update() {
      const next = await api.voiceState()
      if (mounted) setState(next)
    }
    update()
    const timer = setInterval(update, 300)
    return () => {
      mounted = false
      clearInterval(timer)
    }
  }, [])
  return <DeckVoice stt={stt} controls={state.controls} active={state.voiceActive} />
}

export default function DeckVoice({ stt, controls, active }) {
  const [rows, setRows] = useState(readVoiceRows)
  const [action, setAction] = useState('')
  const [phrase, setPhrase] = useState('')
  const [preview, setPreview] = useState('')
  const [message, setMessage] = useState('')
  const [phase, setPhase] = useState('')
  const [open, setOpen] = useState(false)
  const current = useRef(null)
  const wasActive = useRef(false)
  const available = controls?.actions || []
  const eligible = rows.filter((row) => available.some((a) => a.name === row.action))
  const busy = !!phase
  const editing = !!phrase || !!action
  const enabled = !!active && open

  function cancel() {
    const job = current.current
    current.current = null
    clearTimeout(job?.timer)
    if (job?.id) api.voiceCancel(job.id)
    job?.rec?.stop().catch(() => {})
    setPhase('')
  }
  function disable() {
    cancel()
    api.voiceOff()
    setMessage('Voix du jeu désactivée.')
  }
  useEffect(
    () => () => {
      cancel()
      api.voiceOff()
    },
    []
  )
  useEffect(() => {
    if (!active && wasActive.current) {
      cancel()
      setMessage('Voix du jeu verrouillée.')
    }
    wasActive.current = !!active
  }, [active])

  function save(next) {
    try {
      dictionary(next)
      localStorage.setItem(storage, JSON.stringify(next))
      setRows(next)
      setAction('')
      setPhrase('')
      setMessage('Phrases enregistrées sur ce PC.')
    } catch (error) {
      setMessage(error.name === 'Error' ? error.message : 'Stockage local indisponible.')
    }
  }

  async function toggle() {
    const job = current.current
    if (job) {
      if (!job.rec) return
      const rec = job.rec
      job.rec = null
      clearTimeout(job.timer)
      setPhase('Transcription locale…')
      try {
        const finish = job.live ? api.voiceFinish(job.id) : Promise.resolve(true)
        const blob = await rec.stop()
        if (stt.beeps) beep('stop')
        if (!(await finish)) throw Error()
        const audio = await blobToFloat32Mono16k(blob)
        if (current.current !== job) return
        if (audio.length < 4000 || audio.length > 192000 || !audio.some((v) => Math.abs(v) > 0.015)) {
          setMessage('Voix trop faible ou durée incorrecte. Aucun envoi.')
          return
        }
        const text = await transcribe(audio, {
          model: stt.model,
          language: stt.language || undefined,
          accel: stt.acceleration
        })
        if (current.current !== job) return
        const name = job.words.get(phraseKey(text))
        if (!name) {
          setMessage('Phrase non reconnue. Aucun envoi.')
          return
        }
        setPhase(job.live ? 'Demande en cours…' : 'Essai local…')
        const result = job.live ? await api.voiceSubmit(job.id, text) : 'Essai · aucun envoi'
        if (current.current === job) setMessage(name + ' · ' + result)
      } catch {
        if (current.current === job) setMessage('Commande interrompue. Vérifie le jeu avant de réessayer.')
      } finally {
        if (current.current === job) cancel()
      }
      return
    }
    const next = { live: enabled, words: dictionary(enabled ? eligible : rows) }
    current.current = next
    setMessage('')
    setPhase('Préparation de Whisper…')
    try {
      if (next.live) {
        next.id = await api.voiceBegin()
        if (!next.id) throw Error()
        if (current.current !== next) {
          api.voiceCancel(next.id)
          return
        }
        next.timer = setTimeout(() => {
          if (current.current !== next) return
          cancel()
          setMessage('Préparation trop longue. Fais un essai au micro avant de réactiver la voix.')
          api.voiceOff()
        }, 2000)
      }
      await loadSTT(stt.model, stt.acceleration)
      if (current.current !== next) return
      const rec = await startRecording()
      clearTimeout(next.timer)
      if (current.current !== next) {
        await rec.stop()
        return
      }
      next.rec = rec
      setPhase('Écoute en cours')
      if (stt.beeps) beep('start')
      next.timer = setTimeout(() => {
        if (current.current !== next) return
        cancel()
        setMessage('Écoute annulée après 10 secondes. Aucun envoi.')
      }, 10000)
    } catch {
      if (current.current === next) {
        cancel()
        setMessage('Micro, modèle local ou session indisponible.')
      }
    }
  }
  const callback = useRef()
  callback.current = toggle
  useEffect(() => {
    if (!enabled) return
    return api.onVoiceMic(() => callback.current())
  }, [enabled])

  const match = dictionary(rows).get(phraseKey(preview))
  return (
    <details
      className="module space-y-3 rounded-xl border border-lira-border bg-lira-panel/50 p-4 text-sm text-lira-text"
      onToggle={(e) => {
        setOpen(e.currentTarget.open)
        if (!e.currentTarget.open) disable()
      }}
    >
      <summary className="cursor-pointer font-semibold list-none">
        Star Citizen · Commandes vocales <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        <span className="ml-2 text-lira-accent">
          {enabled ? 'Actives' : rows.length + ' phrase' + (rows.length === 1 ? '' : 's')}
        </span>
      </summary>
      <p className="text-slate-300">
        Une phrase complète par action API. Dans Cockpit, active les commandes pour charger la liste du jeu.
        Hors jeu, saisis un identifiant connu ou modifie une phrase enregistrée.
      </p>
      <fieldset disabled={busy || enabled} className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1">
          Action API
          <input
            className="input w-full"
            list="sc-actions"
            placeholder="Rechercher une action"
            value={action}
            maxLength={160}
            onChange={(e) => {
              const name = e.target.value
              setAction(name)
              const row = rows.find((r) => r.action === name)
              if (row) setPhrase(row.phrase)
            }}
          />
          <datalist id="sc-actions">
            {available.map((a) => (
              <option key={a.name} value={a.name}>
                {a.group}
              </option>
            ))}
          </datalist>
        </label>
        <label className="min-w-0 flex-1">
          Phrase vocale
          <input
            className="input w-full"
            placeholder="Ex. Allume les phares"
            maxLength={120}
            value={phrase}
            onChange={(e) => setPhrase(e.target.value)}
          />
        </label>
        <button
          className={btn}
          disabled={!phrase.trim() || !action.trim()}
          onClick={() => {
            const name = action.trim()
            if (controls && !available.some((a) => a.name === name) && !rows.some((r) => r.action === name))
              return setMessage('Choisis une action proposée par le jeu.')
            save([...rows.filter((r) => r.action !== name), { action: name, phrase: phrase.trim() }])
          }}
        >
          Enregistrer la phrase
        </button>
        {editing && (
          <button
            className={btn}
            onClick={() => {
              setAction('')
              setPhrase('')
            }}
          >
            Annuler
          </button>
        )}
      </fieldset>
      <div className="max-h-52 overflow-auto">
        {rows.map((row) => (
          <div
            key={row.action}
            className="flex flex-wrap items-center gap-2 border-t border-lira-border py-2"
          >
            <span className="flex-1 break-all">
              <strong>{row.phrase}</strong> · {row.action}
            </span>
            <span className="text-xs">{eligible.includes(row) ? 'Disponible' : 'Indisponible'}</span>
            {!enabled && !busy && (
              <>
                <button
                  className={btn}
                  onClick={() => {
                    setAction(row.action)
                    setPhrase(row.phrase)
                  }}
                >
                  Modifier
                </button>
                <button className={btn} onClick={() => save(rows.filter((r) => r !== row))}>
                  Supprimer
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      {!!rows.length && !enabled && (
        <label className="block">
          Essai écrit sans envoi
          <input
            className="input mt-2"
            value={preview}
            maxLength={120}
            onChange={(e) => setPreview(e.target.value)}
          />
          {preview && (
            <span className="block mt-2 font-mono text-lira-accent">{match || 'Aucune correspondance'}</span>
          )}
        </label>
      )}
      <p className="text-slate-300">
        Whisper local uniquement. Teste le micro avant le premier vol pour préparer le modèle. Reste sur cet
        écran. Appuie pour parler puis de nouveau pour terminer. Au bout de 10 s, l’écoute est annulée. La
        reconnaissance peut se tromper. Fonction expérimentale, sans validation de CIG.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {enabled ? (
          <button className={btn} onClick={disable}>
            Désactiver la voix du jeu
          </button>
        ) : (
          <button
            data-sc-voice="arm"
            className={btn}
            disabled={busy || editing || !eligible.length}
            onClick={async () => {
              const ok = await api.voiceArm(eligible)
              setMessage(
                ok
                  ? 'Autorisation accordée pour cette session.'
                  : 'Vérifie les commandes et quitte l’édition du Deck.'
              )
            }}
          >
            Activer la voix du jeu ({eligible.length})
          </button>
        )}
        <button
          data-sc-voice="record"
          className={btn}
          disabled={!rows.length || editing || (busy && phase !== 'Écoute en cours')}
          onClick={toggle}
        >
          {phase === 'Écoute en cours'
            ? enabled
              ? 'Terminer et envoyer'
              : 'Terminer le test'
            : enabled
              ? 'Parler au jeu'
              : 'Tester au micro'}
        </button>
        {busy && phase !== 'Demande en cours…' && (
          <button className={btn} onClick={cancel}>
            Annuler l’écoute
          </button>
        )}
        {enabled && (
          <strong className="text-lira-accent">
            {stt.globalKey || 'Raccourci à définir dans Réglages → Micro'} · API uniquement
          </strong>
        )}
      </div>
      <p role="status" className="text-lira-accent">
        {phase || message}
      </p>
    </details>
  )
}
