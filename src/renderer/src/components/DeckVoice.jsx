import VoiceEntry from './VoiceEntry.jsx'
import { micButton } from '../lib/micButton.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { dictionary, phraseKey, chatIntent, chatPhrase } from '../../../shared/deckVoice.js'
import { startRecording, blobToFloat32Mono16k, beep } from '../lib/mic.js'
import { dictate, localMic, micLabel, prepareMic } from '../lib/dictation.js'

import { localRows, effective, replaceProfile, imported, exported } from '../../../shared/copilot.js'
import {
  audioPreference,
  saveAudio,
  prepareReplies,
  profileKey,
  slotKey,
  readProfiles,
  readSlot,
  personaVoice,
  phrasesOnly,
  readWake
} from '../lib/copilot.js'
const api = window.api.starCitizen
const btn = 'persona-btn disabled:opacity-40'
const blank = { action: '', phrase: '', aliases: '', accepted: '', refused: '' }
const split = (value) =>
  value
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
function draftOf(row) {
  return {
    ...row,
    aliases: row.aliases.join('\n'),
    accepted: row.accepted.join('\n'),
    refused: row.refused.join('\n')
  }
}
export default function DeckVoice({ settings, model, controls, active, initialAction, initialSlot }) {
  const { stt } = settings
  const [profiles, setProfiles] = useState(readProfiles)
  const [slot, setSlot] = useState(() => initialSlot || readSlot())
  const [initial] = useState(() => {
    const row = effective(profiles, slot, model).find((r) => r.action === initialAction)
    if (row && model && localRows(profiles, slot, model).includes(row))
      return { row, scope: 'ship', ship: model }
    if (row && localRows(profiles, slot).includes(row)) return { row, scope: 'slot' }
    return { row, scope: 'common' }
  })
  const [scope, setScope] = useState(initial.scope)
  const [ship, setShip] = useState(initial.ship || '')
  const [draft, setDraft] = useState(() =>
    initial.row ? draftOf(initial.row) : { ...blank, action: initialAction || '' }
  )
  const [diagnosis, setDiagnosis] = useState(null)
  const [training, setTraining] = useState(false)
  const [armed, setArmed] = useState(false)
  const approval = useRef(0)
  const [refusal, setRefusal] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(() => audioPreference(settings.activePersonaId))
  const [pendingImport, setPendingImport] = useState(null)
  const speaker = useRef(null)
  const targetSlot = scope === 'common' ? 0 : slot
  const targetModel = scope === 'ship' ? ship.trim() : ''
  const own = localRows(profiles, targetSlot, targetModel)
  const selectedModel = targetModel || model || ''
  const rows = useMemo(() => effective(profiles, slot, selectedModel), [profiles, slot, selectedModel])
  const words = useMemo(() => dictionary(rows), [rows])
  const display = useMemo(
    () => (scope === 'common' ? own : effective(profiles, slot, targetModel)),
    [scope, own, profiles, slot, targetModel]
  )
  const { action, phrase } = draft
  const wake = readWake(settings.activePersonaId)
  const wrongShip = scope === 'ship' && (!targetModel || targetModel !== model)
  const voice = personaVoice(settings)
  const [showDiagnostics, setShowDiagnostics] = useState(true)
  const [preview, setPreview] = useState('')
  const [message, setMessage] = useState('')
  const [phase, setPhase] = useState('')
  const current = useRef(null)
  const wasActive = useRef(false)
  const available = controls?.actions || []
  const catalog = new Set(available.map((a) => a.name))
  const eligible = rows.filter((row) => catalog.has(row.action))
  const busy = !!phase
  const editing = Object.values(draft).some(Boolean)
  const enabled = armed && !!active && !training

  function cancel() {
    const job = current.current
    current.current = null
    clearTimeout(job?.timer)
    if (job?.id) api.voiceCancel(job.id)
    job?.rec?.stop().catch(() => {})
    setPhase('')
  }
  function silence() {
    speaker.current?.dispose()
    speaker.current = null
  }
  function disable() {
    ++approval.current
    setArmed(false)
    silence()
    setDiagnosis(null)
    setTraining(false)
    cancel()
    api.voiceOff()
    setMessage('Voix du jeu désactivée.')
  }
  useEffect(
    () => () => {
      ++approval.current
      cancel()
      silence()
      api.voiceOff()
    },
    []
  )
  useEffect(() => {
    if (!active && wasActive.current && !training) {
      setArmed(false)
      cancel()
      silence()
      setMessage('Voix du jeu verrouillée.')
    }
    wasActive.current = !!active
  }, [active])

  async function arm() {
    const attempt = ++approval.current
    setPhase('Vérification de la session…')
    const ok = await api.voiceArm(phrasesOnly(eligible)).catch(() => false)
    if (approval.current !== attempt) return
    if (ok) {
      silence()
      if (audioEnabled) speaker.current = prepareReplies(eligible, voice)
      setArmed(true)
    }
    setPhase('')
    setMessage(
      ok ? 'Autorisation accordée pour cette session.' : 'Vérifie les commandes et quitte l’édition du Deck.'
    )
  }
  function reset() {
    setMessage('')
    setDraft(blank)
    setPendingImport(null)
    setDiagnosis(null)
    setPreview('')
  }
  function save(next) {
    try {
      if (scope === 'ship' && !targetModel) throw Error('Indique le modèle du vaisseau.')
      const result = replaceProfile(profiles, targetSlot, targetModel, next)
      localStorage.setItem(profileKey, JSON.stringify(result))
      setProfiles(result)
      localStorage.removeItem('lira-deck-voice-v1')
      reset()
      setMessage('Phrases enregistrées sur ce PC.')
    } catch (error) {
      setMessage(error.name === 'Error' ? error.message : 'Stockage local indisponible.')
    }
  }
  function store() {
    const name = action.trim()
    if (!name) return
    if (controls && !available.some((a) => a.name === name) && !display.some((r) => r.action === name))
      return setMessage('Choisis une action proposée par le jeu.')
    save([
      ...own.filter((row) => row.action !== name),
      {
        action: name,
        phrase: phrase.trim(),
        aliases: split(draft.aliases),
        accepted: split(draft.accepted),
        refused: split(draft.refused)
      }
    ])
  }
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([exported(own)], { type: 'application/json' }))
    link.download = 'Lira-Voix-' + (targetSlot || 'commun') + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 512000) throw Error()
      const next = imported(await file.text())
      if (!next.length) throw Error()
      setPendingImport(next)
    } catch {
      setMessage('Fichier invalide, vide ou trop volumineux. Profil inchangé.')
    }
  }
  async function toggle(edge = 'toggle', source = 'global') {
    const job = current.current
    if (!job && busy) return
    if (edge === 'down' && job) return
    if (edge === 'up' || edge === 'cancel') {
      if (!job || source !== job.source) return
      job.source = null
      if (edge === 'cancel' || !job.rec) return cancel()
    } else if (edge === 'toggle' && job?.source != null) return
    if (job) {
      if (!job.rec) return
      const rec = job.rec
      job.rec = null
      clearTimeout(job.timer)
      setPhase('Transcription…')
      try {
        const started = performance.now()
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
        const text = await dictate(audio, stt, { prepared: true, deck: true }).catch((error) => {
          if (current.current === job) setMessage(error.message || 'Transcription impossible.')
          return null
        })
        if (text === null) return
        if (current.current !== job) return
        const name =
          job.words.get(phraseKey(text)) || (training ? chatIntent(job.words, wake, text, true)?.action : null)
        setDiagnosis({ text, ms: Math.round(performance.now() - started), name })
        if (!name) {
          setMessage('Phrase non reconnue. Aucun envoi.')
          return
        }
        setPhase(job.live ? 'Demande en cours…' : 'Essai hors jeu…')
        const result = job.live ? await api.voiceSubmit(job.id, text) : 'Essai · aucun envoi'
        if (current.current !== job) return
        const status = job.live
          ? result
          : training
            ? (refusal ? 'Refus simulé' : 'Acceptation simulée') + ' · aucun envoi'
            : result
        setMessage(name + ' · ' + status)
        if (job.live || training)
          await speaker.current?.say(
            name,
            job.live ? result : refusal ? 'Action bloquée par le jeu' : 'Action acceptée',
            () => setMessage(status + ' · audio indisponible')
          )
      } catch {
        if (current.current === job) setMessage('Commande interrompue. Vérifie le jeu avant de réessayer.')
      } finally {
        if (current.current === job) cancel()
      }
      return
    }
    const next = {
      source: edge === 'down' ? source : null,
      live: enabled,
      words: dictionary(enabled ? eligible : rows)
    }
    speaker.current?.stop()
    setDiagnosis(null)
    current.current = next
    setMessage('')
    setPhase(localMic(stt) ? 'Préparation de Whisper…' : 'Préparation du micro…')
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
      await prepareMic(stt)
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
        setMessage('Micro ou session indisponible. Vérifie Réglages → Micro.')
      }
    }
  }
  const callback = useRef()
  callback.current = toggle
  useEffect(() => {
    if (!enabled && !training) return
    return api.onVoiceMic((edge) => callback.current(edge))
  }, [enabled, training])

  const match = words.get(phraseKey(preview)) || (training ? chatIntent(words, wake, preview, true)?.action : null)
  return (
    <section className="voice-editor space-y-3">
      <div className="hub-section">
        <h2>{enabled ? 'Commandes vocales actives' : training ? 'Entraînement vocal' : 'Phrases vocales'}</h2>
        <span>
          {rows.length} action{rows.length <= 1 ? '' : 's'} ·{' '}
          {settings.personas.find((p) => p.id === settings.activePersonaId)?.name}
        </span>
      </div>
      {!enabled && !training && (
        <>
          <fieldset
            disabled={busy || editing || !!pendingImport}
            className="grid min-w-0 grid-cols-2 items-end gap-2 sm:grid-cols-[1fr_1.7fr_auto_auto]"
          >
            <label className="min-w-0">
              Poste vocal
              <select
                className="input h-11"
                value={slot}
                onChange={(e) => {
                  localStorage.setItem(slotKey, e.target.value)
                  setSlot(Number(e.target.value))
                  reset()
                }}
              >
                {Array.from({ length: 8 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Cockpit {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              Modifier le profil
              <select
                className="input h-11"
                value={scope}
                onChange={(e) => {
                  setScope(e.target.value)
                  setShip(model || '')
                  reset()
                }}
              >
                <option value="common">Commun à tous</option>
                <option value="slot">Ce cockpit</option>
                <option value="ship">Ce cockpit et ce vaisseau</option>
              </select>
            </label>
            {scope === 'ship' && (
              <label className="col-span-full sm:order-last">
                Modèle exact
                <input
                  list="knownShips"
                  className="input"
                  maxLength={100}
                  value={ship}
                  onChange={(e) => {
                    setShip(e.target.value)
                    reset()
                  }}
                />
                <datalist id="knownShips">
                  {[
                    ...new Set(
                      [model, ...profiles.filter((p) => p.slot === slot).map((p) => p.model)].filter(Boolean)
                    )
                  ].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </datalist>
              </label>
            )}
            <button className={btn + ' h-11'} disabled={!own.length} onClick={download}>
              Exporter le profil
            </button>
            <label
              className={
                btn + ' flex h-11 cursor-pointer items-center justify-center has-[:disabled]:opacity-40'
              }
            >
              Importer
              <input className="sr-only" type="file" accept=".json" onChange={upload} />
            </label>
          </fieldset>
          <p className="text-xs text-slate-300">
            Le profil du vaisseau est prioritaire, suivi du cockpit puis du profil commun. L’export inclut
            uniquement les phrases et réponses du profil choisi.
          </p>
          {pendingImport && (
            <div className="rounded border border-amber-500 p-2">
              <p>
                Remplacer les {own.length} actions de ce profil ? Vérifie les phrases et réponses avant
                activation.
              </p>
              <div className="max-h-32 overflow-auto">
                {pendingImport.map((r) => (
                  <p key={r.action}>
                    {[r.action, r.phrase, ...r.aliases, ...r.accepted, ...r.refused].join(' · ')}
                  </p>
                ))}
              </div>
              <button className={btn} onClick={() => save(pendingImport)}>
                Confirmer l’import
              </button>
              <button className={btn} onClick={() => setPendingImport(null)}>
                Annuler l’import
              </button>
            </div>
          )}
          <fieldset
            disabled={busy || !!pendingImport || (scope === 'ship' && !targetModel)}
            className="phrase-form space-y-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                Action API
                <input
                  className="input"
                  list="sc-actions"
                  placeholder="Identifiant ou recherche en jeu"
                  value={action}
                  maxLength={160}
                  onChange={(e) => {
                    setMessage('')
                    const name = e.target.value
                    const row = display.find((r) => r.action === name)
                    setDraft(row ? draftOf(row) : { ...draft, action: name })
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
              <label>
                Phrase vocale
                <input
                  className="input"
                  value={phrase}
                  maxLength={120}
                  placeholder="Allume les phares"
                  onChange={(e) => setDraft({ ...draft, phrase: e.target.value })}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3 items-center">
              <VoiceEntry
                stt={stt}
                title="Dicter ma commande"
                label="Dicter ma commande"
                hint={
                  'Prononce la commande sans « ' + wake + ' ». Tu pourras la corriger avant de l’enregistrer.'
                }
                primary={phrase.trim() ? 'Remplacer la phrase' : 'Utiliser cette phrase'}
                allowVariant={!!phrase.trim() && split(draft.aliases).length < 11}
                validate={(value) => {
                  const key = phraseKey(value)
                  if (!/\p{L}/u.test(key)) return 'Utilise des lettres et des espaces.'
                  if (!chatPhrase(value, wake)) return 'Retire le mot d’appel « ' + wake + ' ».'
                  if ([phrase, ...split(draft.aliases)].some((t) => phraseKey(t) === key))
                    return 'Cette formulation existe déjà.'
                  if (words.has(key) && words.get(key) !== action.trim())
                    return 'Déjà utilisé pour ' + words.get(key) + '.'
                }}
                onApply={(value, variant) => {
                  setDraft(
                    variant
                      ? { ...draft, aliases: [...split(draft.aliases), value].join('\n') }
                      : { ...draft, phrase: value }
                  )
                  setMessage('Vérifie le brouillon puis clique sur « Enregistrer la phrase ».')
                }}
              />
              <p className="text-xs text-slate-300 flex-1 min-w-48">
                Enregistre la phrase sans « {wake} ». Dans le chat, glisse ces mots dans ta phrase. « {wake} » reste facultatif.
              </p>
            </div>
            {editing && (
              <>
                <p className="text-xs text-slate-300">
                  Une variante par ligne. Jusqu’à 11 formulations supplémentaires et 6 réponses de chaque
                  type. Laisse les réponses vides pour utiliser les messages standard.
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    ['aliases', 'Autres formulations', 'Active les feux'],
                    ['accepted', 'En cas d’acceptation', 'Bien reçu, capitaine.'],
                    ['refused', 'En cas de refus', 'Action refusée, capitaine.']
                  ].map(([key, title, example]) => (
                    <label key={key}>
                      {title}
                      <textarea
                        rows={3}
                        className="input"
                        placeholder={example}
                        value={draft[key]}
                        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              <button className="primary" disabled={!action.trim() || !phrase.trim()} onClick={store}>
                Enregistrer la phrase
              </button>
              {editing && (
                <button className={btn} onClick={reset}>
                  Annuler
                </button>
              )}
            </div>
          </fieldset>
        </>
      )}
      {editing && message && (
        <p role="status" className="text-amber-300">
          {message}
        </p>
      )}
      {!editing && (
        <>
          <div className="voice-rows max-h-52 overflow-auto">
            {(enabled ? eligible : training ? rows : display).map((row) => (
              <div
                key={row.action}
                className="flex flex-wrap items-center gap-2 border-t border-lira-border py-2"
              >
                <span className="flex-1 break-words">
                  <strong>{[row.phrase, ...row.aliases].join(' / ')}</strong> · {row.action}
                </span>
                <span className="text-xs">{catalog.has(row.action) ? 'Disponible' : 'Hors catalogue'}</span>
                {!enabled && !busy && !training && !pendingImport && (
                  <>
                    <button
                      className={btn}
                      onClick={() => {
                        setMessage('')
                        setDraft(draftOf(row))
                      }}
                    >
                      {own.includes(row) ? 'Modifier' : 'Personnaliser'}
                    </button>
                    {own.includes(row) && (
                      <button className={btn} onClick={() => save(own.filter((r) => r !== row))}>
                        Supprimer
                      </button>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
          <div className="hub-section">
            <h2>{enabled ? 'Micro en jeu' : 'Essai hors jeu'}</h2>
            <span>
              Cockpit {slot} · {selectedModel || 'tous vaisseaux'}
            </span>
          </div>
          {wrongShip && <p>Ce modèle n’est pas détecté. Seul l’entraînement est disponible.</p>}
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
                <span className="block mt-2 font-mono text-lira-accent">
                  {match || 'Aucune correspondance'}
                </span>
              )}
            </label>
          )}
          <p className="work-hint">
            <strong>{micLabel(stt)}</strong> · Réglages → Micro. Reste sur cet écran pendant l’écoute.{' '}
            {stt.hold
              ? 'Maintiens le micro et relâche pour terminer.'
              : 'Appuie pour parler puis de nouveau pour terminer.'}{' '}
            Limite de 10 s. Reconnaissance expérimentale, sans validation de CIG.
          </p>
          {!enabled && !training && (
            <label className="block rounded-lg bg-lira-bg/60 p-3 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={audioEnabled}
                disabled={busy}
                onChange={(e) => {
                  saveAudio(settings.activePersonaId, e.target.checked)
                  setAudioEnabled(e.target.checked)
                }}
              />{' '}
              <strong>Réponses vocales du personnage</strong> ·{' '}
              {voice?.engine === 'windows'
                ? 'Les réponses sont lues par Windows sur ce PC.'
                : 'À l’activation ou en entraînement, Edge TTS reçoit les textes de réponse standard et personnalisés. N’inscris aucun secret.'}
            </label>
          )}
          {!enabled && (
            <div className="flex flex-wrap gap-3 items-center">
              <button
                className={btn}
                disabled={busy || editing || !rows.length || !!pendingImport}
                onClick={() => {
                  reset()
                  silence()
                  if (!training) {
                    ++approval.current
                    setArmed(false)
                    api.voiceOff()
                    if (audioEnabled) speaker.current = prepareReplies(rows, voice)
                  }
                  setTraining(!training)
                }}
              >
                {training ? 'Quitter l’entraînement' : 'Entraînement avec le personnage'}
              </button>
              {training && (
                <>
                  <strong>
                    Simulation · aucun envoi au jeu · « {wake} » facultatif au début ou à la fin
                  </strong>
                  <label>
                    <input
                      type="checkbox"
                      checked={refusal}
                      disabled={busy}
                      onChange={(e) => setRefusal(e.target.checked)}
                    />{' '}
                    Simuler un refus
                  </label>
                  {audioEnabled && (
                    <button
                      className={btn}
                      disabled={busy || !match}
                      onClick={() => {
                        speaker.current?.stop()
                        setMessage('Essai écrit · aucun envoi')
                        speaker.current?.say(
                          match,
                          refusal ? 'Action bloquée par le jeu' : 'Action acceptée',
                          () => setMessage('Essai écrit · audio indisponible')
                        )
                      }}
                    >
                      Écouter la réponse à l’essai écrit
                    </button>
                  )}
                </>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {!training &&
              (enabled ? (
                <button className={btn} onClick={disable}>
                  Désactiver la voix du jeu
                </button>
              ) : (
                <button
                  data-sc-voice="arm"
                  className={btn}
                  disabled={busy || editing || !eligible.length || wrongShip || !!pendingImport}
                  onClick={arm}
                >
                  Activer la voix du jeu ({eligible.length})
                </button>
              ))}
            <button
              data-sc-voice="record"
              className={btn}
              disabled={
                !rows.length ||
                editing ||
                !!pendingImport ||
                (!stt.hold && busy && phase !== 'Écoute en cours')
              }
              {...micButton(stt.hold, toggle)}
            >
              {stt.hold
                ? phase === 'Écoute en cours'
                  ? 'Relâcher pour terminer'
                  : enabled
                    ? 'Maintenir pour parler au jeu'
                    : 'Maintenir pour tester'
                : phase === 'Écoute en cours'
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
          <label className="block text-xs">
            <input
              type="checkbox"
              checked={showDiagnostics}
              onChange={(e) => setShowDiagnostics(e.target.checked)}
            />{' '}
            Afficher le diagnostic local
          </label>
          {showDiagnostics && diagnosis && (
            <p className="break-words text-xs">
              Entendu « {diagnosis.text || '—'} » · {diagnosis.name || 'Sans correspondance'} · {diagnosis.ms}{' '}
              ms
            </p>
          )}
          <p role="status" className="text-lira-accent">
            {phase || message}
          </p>
        </>
      )}
    </section>
  )
}
