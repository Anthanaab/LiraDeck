import { useEffect, useState } from 'react'
import { alertTypes, alertSettings, flightAlerts } from '../../../shared/flightAlerts.js'
import { localVoice, speaking, speechEvents } from '../lib/speech.js'
import { styles, personaOptions, clipKey } from '../../../shared/flightPersona.js'
import { useFlightPersona } from './useFlightPersona.js'
import { playAlert } from '../lib/flightAudio.js'
import { micBusy } from '../lib/mic.js'
const store = 'lira-flight-alerts-v1'
function read() {
  try {
    return alertSettings(JSON.parse(localStorage.getItem(store)))
  } catch {
    return alertSettings()
  }
}

// Une seule sortie dans la fenêtre principale, même avec plusieurs cockpits.
export function useFlightAlerts(settings) {
  const pilot = useFlightPersona(settings)
  const { options, pack, persona, voice } = pilot
  const [values, set] = useState(read)
  const [status, show] = useState('')
  const [engine] = useState(() => ({ process: flightAlerts(), current: null }))
  function cancel() {
    engine.current?.abort()
    engine.current = null
  }
  function occupied() {
    return micBusy() || speaking() || window.speechSynthesis?.speaking
  }
  async function say(notices, test = false) {
    if (engine.current || occupied()) {
      if (test) show('Micro ou voix occupé. Réessaie après la prise.')
      return
    }
    const job = new AbortController()
    const { signal } = job
    engine.current = job
    engine.manual = test
    async function local(text) {
      const voice = await localVoice('fr-FR')
      signal.throwIfAborted()
      if (!voice) throw Error('Aucune voix française locale disponible sur ce PC.')
      if (occupied()) return
      const line = new SpeechSynthesisUtterance(text)
      line.voice = voice
      line.lang = voice.lang
      await playAlert(line, signal)
      return voice.name
    }
    try {
      if (!pack) {
        const name = await local(notices.map((n) => n.text).join(' '))
        if (!signal.aborted && name) show('Voix locale · ' + name)
        return
      }
      let warning = ''
      for (const notice of notices) {
        if (signal.aborted || occupied()) return
        const url = pack.clips[clipKey(notice.key, notice.face)]
        try {
          await playAlert(new Audio(url), signal)
        } catch {
          if (signal.aborted) return
          try {
            await local(notice.text)
            warning = 'Extrait illisible. Voix locale utilisée.'
          } catch {
            warning = 'Extrait et voix locale indisponibles.'
          }
          continue
        }
        if (!signal.aborted && options.includeLevel && Number.isFinite(notice.level))
          try {
            await local(notice.level + ' %.')
          } catch {
            warning = 'Voix locale indisponible pour les pourcentages.'
          }
      }
      if (!signal.aborted) show(warning || 'Voix de ' + persona.name + ' · lecture sur ce PC')
    } catch (error) {
      if (!signal.aborted) show(error.message || 'Lecture locale indisponible.')
    } finally {
      if (engine.current === job) engine.current = null
    }
  }
  useEffect(() => {
    window.addEventListener('lira-mic-start', cancel)
    speechEvents.addEventListener('start', cancel)
    return () => {
      window.removeEventListener('lira-mic-start', cancel)
      speechEvents.removeEventListener('start', cancel)
      cancel()
    }
  }, [])
  useEffect(() => {
    show('')
    if (!values.enabled || !persona) {
      cancel()
      engine.process = flightAlerts()
      return
    }
    let disposed = false,
      timer
    async function tick() {
      try {
        const data = await window.api.starCitizen.instruments()
        if (disposed || !data) return
        const notices = engine.process(data, values, performance.now())
        if (data.status !== 'Flux actif' || data.simulation) {
          if (!engine.manual) cancel()
        } else if (notices.length) void say(notices)
      } catch {
        if (!disposed) cancel()
      } finally {
        if (!disposed) timer = setTimeout(tick, 400)
      }
    }
    tick()
    return () => {
      disposed = true
      clearTimeout(timer)
      cancel()
    }
  }, [values, persona?.id, voice, options, pack])
  return {
    values,
    status,
    change(next) {
      try {
        localStorage.setItem(store, JSON.stringify(next))
        show('')
      } catch {
        show('Stockage indisponible · choix temporaire')
      }
      set(next)
    },
    pilot,
    test: (key = 'hydrogen') => {
      const row = values[key]
      const text = (row.text.trim() || alertTypes[key][1])
        .replaceAll('{niveau}', String(row.limit))
        .replaceAll('{face}', 'avant')
      return say([{ key, level: row.limit, face: 'avant', text }], true)
    }
  }
}

function PersonaSetup({ pilot }) {
  const {
    persona,
    voice,
    options,
    update,
    script,
    pack,
    prepare,
    notice,
    busy,
    forget,
    loading,
    canForget,
    abort
  } = pilot
  return (
    <div className="space-y-3">
      <label className="flex flex-wrap gap-3 items-center">
        Voix des annonces
        <select
          className="input flex-1"
          value={options.usePersona ? 'persona' : 'local'}
          onChange={(e) => update({ usePersona: e.target.value === 'persona' })}
        >
          <option value="local">Windows · voix française locale</option>
          <option value="persona">Persona actif · {persona?.name}</option>
        </select>
      </label>
      {options.usePersona && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 whitespace-nowrap">
              Style de {persona?.name}
              <select
                className="input w-auto"
                disabled={!!busy}
                value={options.style}
                onChange={(e) =>
                  update(personaOptions({ ...options, style: e.target.value, lines: undefined }))
                }
              >
                {Object.entries(styles).map(([id, item]) => (
                  <option key={id} value={id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <span className="text-slate-300">
              {voice}
              {!persona?.voiceName ? ' · voix globale' : ''}
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Changer de style remplace les cinq répliques de ce persona. Personnalise-les avant de préparer la
            voix. Pour les boucliers, {'{face}'} donne cinq versions, une par côté et une pour la bulle.
          </p>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              disabled={!!busy}
              checked={options.includeLevel}
              onChange={(e) => update({ includeLevel: e.target.checked })}
            />
            Ajouter le pourcentage exact avec la voix locale Windows
          </label>
          <div className="rounded-lg border border-slate-700 p-3 space-y-2">
            <p>
              La préparation envoie à Microsoft Edge TTS le nom de la voix et les répliques à enregistrer. Les
              extraits restent sur ce PC. Aucune mesure, conversation ou fiche de persona n’est transmise.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {busy ? (
                <button className="persona-btn" onClick={abort}>
                  Annuler la préparation
                </button>
              ) : (
                !pack && (
                  <button className="persona-btn" disabled={loading || !script || !voice} onClick={prepare}>
                    Préparer la voix
                  </button>
                )
              )}
              {canForget && !busy && (
                <button className="persona-btn" onClick={forget}>
                  Supprimer les extraits
                </button>
              )}
              <span role="status" className={pack ? 'text-lira-accent' : 'text-amber-300'}>
                {busy ||
                  (loading
                    ? 'Chargement…'
                    : pack
                      ? 'Voix prête · ' + persona.name
                      : !script
                        ? 'Seul {face} dans la phrase des boucliers est accepté.'
                        : 'Voix à préparer · annonces Windows en attendant')}
              </span>
            </div>
          </div>
        </>
      )}
      {notice && (
        <p role="status" className="text-amber-300">
          {notice}
        </p>
      )}
    </div>
  )
}
export function FlightAlerts({ alerts: { values, change, status, test, pilot } }) {
  const { options, update, busy, pack } = pilot
  return (
    <details className="module space-y-3 text-sm flight-announcements">
      <summary className="cursor-pointer font-semibold">
        Annonces de vol · {values.enabled ? 'Activées' : 'Désactivées'}
      </summary>
      <p className="text-slate-300">
        Les annonces sont lues sur ce PC et se taisent pendant la prise micro. Aucun envoi au jeu.
      </p>
      <PersonaSetup pilot={pilot} />
      <div className="flex flex-wrap gap-3 items-center">
        <label>
          <input
            type="checkbox"
            checked={values.enabled}
            onChange={(e) => change({ ...values, enabled: e.target.checked })}
          />{' '}
          Activer les annonces de vol
        </label>
        {!options.usePersona && (
          <button className="persona-btn" onClick={() => test()}>
            Essayer la voix locale
          </button>
        )}
        <span role="status">{status}</span>
      </div>
      {Object.entries(alertTypes).map(([key, [name, sample, limit]]) => {
        const row = values[key]
        const edit = (patch) => change({ ...values, [key]: { ...row, ...patch } })
        return (
          <div key={key} className="flex flex-wrap gap-2 items-center">
            <label className="w-48">
              <input type="checkbox" checked={row.on} onChange={(e) => edit({ on: e.target.checked })} />{' '}
              {name}
            </label>
            {limit && (
              <label className="flex items-center gap-1">
                <input
                  aria-label={'Seuil · ' + name}
                  type="range"
                  min="1"
                  max="95"
                  value={row.limit}
                  onChange={(e) => edit({ limit: Number(e.target.value) })}
                />
                <span className="w-12">{row.limit} %</span>
              </label>
            )}
            <input
              aria-label={(options.usePersona ? 'Réplique · ' : 'Annonce · ') + name}
              className="input min-w-48 flex-1"
              maxLength={120}
              value={options.usePersona ? options.lines[key] : row.text}
              disabled={!!busy}
              placeholder={options.usePersona ? styles[options.style][key] : sample}
              onChange={(e) =>
                options.usePersona
                  ? update({ lines: { ...options.lines, [key]: e.target.value } })
                  : edit({ text: e.target.value })
              }
            />
            {options.usePersona && (
              <button
                className="persona-btn"
                aria-label={'Écouter · ' + name}
                disabled={!pack}
                onClick={() => test(key)}
              >
                Écouter
              </button>
            )}
          </div>
        )
      })}
      <p className="text-xs text-slate-400">
        {!options.usePersona && (
          <>
            Utilise {'{niveau}'} pour le pourcentage et {'{face}'} pour le côté du bouclier.{' '}
          </>
        )}
        Un seuil se réarme après une remontée de 5 points. Délai minimal de 30 secondes entre deux alertes
        identiques.
      </p>
      {options.usePersona ? (
        <button
          className="persona-btn"
          disabled={!!busy}
          onClick={() => update(personaOptions({ ...options, lines: undefined }))}
        >
          Rétablir les répliques de ce style
        </button>
      ) : (
        <button
          className="persona-btn"
          onClick={() => change({ ...alertSettings(), enabled: values.enabled })}
        >
          Rétablir les annonces par défaut
        </button>
      )}
    </details>
  )
}
