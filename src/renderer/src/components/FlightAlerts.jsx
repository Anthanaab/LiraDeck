import { useEffect, useMemo, useState } from 'react'
import { contextAlerts, alertTypes, alertSettings, flightAlerts, missionAlerts, shieldFaces } from '../../../shared/flightAlerts.js'
import { localVoice, shipSpeech, speaking, speechEvents, voiceChoice } from '../lib/speech.js'
import { keepOwnLines } from '../../../shared/oldAlertLines.js'
import { readTimers } from '../../public/deck/timers.js'
import VoiceEntry from './VoiceEntry.jsx'
import { forgetOldClips, playAlert } from '../lib/flightAudio.js'
import { micBusy } from '../lib/mic.js'
import { makeT, useT } from '../lib/i18n.js'
import { shipVoice, shipVoices } from '../../../shared/shipVoice.js'
const store = 'lira-flight-alerts-v1'
const oldProfile = 'lira-flight-persona-v1-lira'
function read() {
  let values = alertSettings()
  try {
    values = alertSettings(JSON.parse(localStorage.getItem(store)))
    const old = localStorage.getItem(oldProfile)
    if (old) {
      values = keepOwnLines(values, alertSettings(), JSON.parse(old))
      localStorage.setItem(store, JSON.stringify(values))
      localStorage.removeItem(oldProfile)
    }
  } catch {}
  return values
}

const shipStore = store + '-ships'
function readShips() {
  try {
    const rows = JSON.parse(localStorage.getItem(shipStore))
    return new Map(
      rows.filter(([name]) => typeof name === 'string').map(([name, value]) => [name, alertSettings(value)])
    )
  } catch {
    return new Map()
  }
}

// Seuls les textes livrés avec Lira sont traduits. Ceux du joueur restent intacts
// et le stockage garde la version d’origine.
const defaultTexts = alertSettings()
function announcement(t, key, text) {
  const line = text.trim() || defaultTexts[key].text
  return line === defaultTexts[key].text ? t(line) : text
}
function localized(t, values) {
  const rows = Object.entries(values).map(([key, row]) => [
    key,
    row?.text === undefined ? row : { ...row, text: announcement(t, key, row.text) }
  ])
  return { ...Object.fromEntries(rows), faces: Object.fromEntries(shieldFaces.map((face) => [face, t(face)])) }
}

// Une seule sortie dans la fenêtre principale, même avec plusieurs cockpits.
export function useFlightAlerts(settings) {
  // Appelé par App, au-dessus du fournisseur de langue.
  const t = makeT(settings?.language)
  const [defaults, set] = useState(read)
  const [ships, updateShips] = useState(readShips)
  const voice = useMemo(() => (settings ? voiceChoice(settings) : null), [settings])
  useEffect(forgetOldClips, [])
  const [model, selectModel] = useState('')
  const custom = ships.has(model)
  const values = ships.get(model) ?? defaults
  function saveShips(next) {
    try {
      localStorage.setItem(shipStore, JSON.stringify([...next]))
    } catch {
      show(t('Stockage indisponible · choix temporaire'))
    }
    updateShips(next)
  }
  const [status, show] = useState('')
  const [engine] = useState(() => ({
    process: flightAlerts(),
    mission: missionAlerts(),
    waiting: [],
    current: null
  }))
  function cancel() {
    engine.current?.abort()
    engine.current = null
  }
  function occupied() {
    return micBusy() || speaking() || window.speechSynthesis?.speaking
  }
  async function say(notices, test = false) {
    // Un missile n'attend pas la fin d'une autre annonce.
    const missile = notices.filter((n) => n.key === 'missile')
    if (missile.length && !test) cancel()
    if (engine.current || occupied()) {
      if (test) show(t('Micro ou voix occupé. Réessaie après la prise.'))
      return
    }
    const job = new AbortController()
    const { signal } = job
    engine.current = job
    engine.manual = test
    engine.timer = notices.every((n) => n.key === 'timer')
    engine.approach = null
    // Voix du vaisseau pour les phrases livrées, Windows pour les textes du joueur.
    async function read(lines) {
      const clip = await shipSpeech(lines, voice)
      signal.throwIfAborted()
      if (clip) {
        if (occupied()) return
        try {
          await playAlert(new Audio(clip), signal)
          return t(shipVoices[shipVoice(voice.ship)][0])
        } catch {
          signal.throwIfAborted()
        }
      }
      const speaker = await localVoice(voice.language, voice.name)
      signal.throwIfAborted()
      if (!speaker) throw Error(t('Voix Windows indisponible. Vérifie Réglages → Voix.'))
      if (occupied()) return
      const line = new SpeechSynthesisUtterance(lines.join(' '))
      line.voice = speaker
      line.lang = speaker.lang
      line.rate = voice.rate
      await playAlert(line, signal)
      return 'Windows · ' + speaker.name
    }
    try {
      const approach = notices.filter((n) => n.key === 'terrain' || n.key === 'sink')
      const context = notices.filter((n) => n.key !== 'missile' && Object.hasOwn(contextAlerts, n.key))
      const others = notices.filter((n) => ![...missile, ...approach, ...context].includes(n))
      for (const [label, rows] of [
        ['Alerte', missile],
        ['Approche', approach],
        ['Vaisseau', context],
        ['Annonce', others]
      ]) {
        if (!rows.length) continue
        if (rows === approach) engine.approach = rows.map((n) => n.key)
        const name = await read(rows.map((n) => n.text))
        if (engine.current === job) engine.approach = null
        if (signal.aborted) return
        if (name) show(t(label) + ' · ' + name)
      }
    } catch (error) {
      if (!signal.aborted) show(error.message || t('Lecture locale indisponible.'))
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
    if (!voice) {
      cancel()
      engine.process = flightAlerts()
      engine.mission = missionAlerts()
      engine.waiting = []
      return
    }
    let disposed = false,
      timer
    async function tick() {
      try {
        const data = await window.api.starCitizen.instruments()
        if (disposed || !data) return
        const ship = (data.status === 'Flux actif' && !data.simulation && data.model) || ''
        if (ship !== engine.model) {
          if (!engine.manual) cancel()
          engine.model = ship
          selectModel(ship)
        }
        const time = performance.now()
        const options = localized(t, ships.get(ship) ?? defaults)
        const fresh = !data.simulation && data.frameAge < 2000
        const aboard = fresh && data.status === 'Flux actif'
        const present = aboard || (fresh && ['À pied', 'EVA'].includes(data.status))
        const notices = engine.process(data, options, time)
        // Ces annonces n’arrivent qu’une fois : elles attendent la fin de la voix en cours.
        const late = engine.mission({ present, cues: data.cues, timers: readTimers() }, options, Date.now())
        engine.waiting.push(...late.map((notice) => ({ notice, until: time + 20000 })))
        engine.waiting = engine.waiting.filter(
          ({ notice, until }) => time < until && (present || notice.key === 'timer')
        )
        if (
          !engine.manual &&
          engine.approach?.some((key) =>
            key === 'terrain'
              ? !data.approach?.near
              : !data.approach?.rapid || data.approach?.gear !== 'sorti'
          )
        )
          cancel()
        // Un minuteur se dit même sans le jeu.
        if (!present && !engine.manual && !engine.timer) cancel()
        const ready = aboard ? notices : []
        const busy = (engine.current || occupied()) && !ready.some((n) => n.key === 'missile')
        if (ready.length || (engine.waiting.length && !busy)) {
          const rows = busy ? ready : [...ready, ...engine.waiting.map(({ notice }) => notice)]
          if (!busy) engine.waiting = []
          void say(rows)
        }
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
  }, [defaults, ships, voice, t.lang])
  return {
    values,
    status,
    model,
    custom,
    toggleShip() {
      if (!model) return
      const next = new Map(ships)
      if (custom) next.delete(model)
      else next.set(model, defaults)
      saveShips(next)
    },
    change(next) {
      if (custom) return saveShips(new Map(ships).set(model, next))
      try {
        localStorage.setItem(store, JSON.stringify(next))
        show('')
      } catch {
        show(t('Stockage indisponible · choix temporaire'))
      }
      set(next)
    },
    voice,
    stt: settings?.stt,
    test: (key = 'hydrogen') => {
      const row = values[key]
      const text = announcement(t, key, row.text)
        .replaceAll('{niveau}', String(row.limit))
        .replaceAll('{face}', t('avant'))
      return say([{ key, level: row.limit, face: 'avant', text }], true)
    }
  }
}

export function FlightAlerts({
  alerts: { values, change, status, test, voice, stt, model, custom, toggleShip }
}) {
  const t = useT()
  return (
    <details className="module space-y-3 text-sm flight-announcements">
      <summary className="cursor-pointer font-semibold">
        {t('Annonces de vol')} · {values.enabled ? t('Activées') : t('Désactivées')}
      </summary>
      <p className="text-slate-300">
        {t('Les annonces sont lues sur ce PC et se taisent pendant la prise micro. Aucun envoi au jeu.')}
      </p>
      <p className="text-slate-300">
        {voice?.engine === 'windows'
          ? 'Windows · ' + (voice.name || t('automatique'))
          : t(shipVoices[shipVoice(voice?.ship)][0])}{' '}
        · {t('La voix se choisit dans Réglages → Voix.')}{' '}
        {voice?.engine !== 'windows' &&
          t('Les phrases fournies utilisent la voix du vaisseau. Windows lit les textes que tu écris toi-même.')}
      </p>
      <div className="flex items-center flex-wrap gap-3 border-y border-lira-border py-3">
        <b>{custom ? t('Annonces de {model}', { model }) : t('Réglages communs')}</b>
        {model ? (
          <button
            className="persona-btn"
            onClick={() => {
              if (!custom || window.confirm(t('Supprimer les réglages propres à {model} ?', { model }))) toggleShip()
            }}
          >
            {custom ? t('Revenir aux réglages communs') : t('Personnaliser pour {model}', { model })}
          </button>
        ) : (
          <span>{t('Connecte ton vaisseau pour lui associer des annonces.')}</span>
        )}
        <p className="text-xs text-slate-400">
          {t('Le modèle peut mémoriser les alertes activées, les seuils et les textes. La voix reste commune.')}
        </p>
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        <label>
          <input
            type="checkbox"
            checked={values.enabled}
            onChange={(e) => change({ ...values, enabled: e.target.checked })}
          /> {t('Activer les annonces de vol')}
        </label>
        <button className="persona-btn" onClick={() => test()}>
          {t('Essayer la voix')}
        </button>
        <span role="status">{t.message(status)}</span>
      </div>
      <fieldset className="flight-replies space-y-2">
        <legend>{t('Alertes et vie à bord')}</legend>
        {Object.entries({
          terrain: 'Terrain à 30 m ou moins en descente',
          sink: 'Descente rapide · train sorti',
          ...Object.fromEntries(Object.entries(contextAlerts).map(([key, [label]]) => [key, label]))
        }).map(([key, source]) => {
          const title = t(source)
          const row = values[key]
          const edit = (patch) => change({ ...values, [key]: { ...row, ...patch } })
          return (
            <div key={key} className="flex gap-2 items-center flex-wrap">
              <label>
                <input type="checkbox" checked={row.on} onChange={(e) => edit({ on: e.target.checked })} />{' '}
                {title}
              </label>
              {key === 'hull' && (
                <label>
                  {t('Seuil')}{' '}
                  <input
                    type="range"
                    min="1"
                    max="95"
                    aria-label={t('Seuil de coque')}
                    value={row.limit}
                    onChange={(e) => edit({ limit: Number(e.target.value) })}
                  />{' '}
                  {t('{percent} %', { percent: row.limit })}
                </label>
              )}
              <input
                className="input flex-1 min-w-48"
                maxLength={120}
                aria-label={t('Annonce · {title}', { title })}
                value={row.text === defaultTexts[key].text ? t(row.text) : row.text}
                onChange={(e) => edit({ text: e.target.value })}
              />
              <button className="persona-btn" disabled={!row.text.trim()} onClick={() => test(key)}>
                {t('Écouter')}
              </button>
            </div>
          )
        })}
      </fieldset>
      {Object.entries(alertTypes).map(([key, [source, sample, limit]]) => {
        const row = values[key]
        const name = t(source)
        const shown = row.text === sample ? t(sample) : row.text
        const edit = (patch) => change({ ...values, [key]: { ...row, ...patch } })
        return (
          <div key={key} className="flight-replies space-y-2">
            <div className="flex flex-wrap gap-2 items-center">
              <label className="w-48">
                <input type="checkbox" checked={row.on} onChange={(e) => edit({ on: e.target.checked })} />{' '}
                {name}
              </label>
              {key === 'recharge' && (
                <span className="text-xs text-slate-300">
                  {t('Annoncée après une hausse durable de la charge globale.')}
                </span>
              )}
              {limit && (
                <label className="flex items-center gap-1">
                  <input
                    aria-label={t('Seuil · {name}', { name })}
                    type="range"
                    min="1"
                    max="95"
                    value={row.limit}
                    onChange={(e) => edit({ limit: Number(e.target.value) })}
                  />
                  <span className="w-12">{t('{percent} %', { percent: row.limit })}</span>
                </label>
              )}
            </div>
            <div className="flex gap-2 items-center flex-wrap">
              <input
                aria-label={t('Annonce') + ' · ' + name}
                className="input min-w-48 flex-1"
                maxLength={120}
                value={shown}
                placeholder={t(sample)}
                onChange={(e) => edit({ text: e.target.value })}
              />
              <VoiceEntry
                stt={stt}
                label={t('Dicter')}
                title={t('Personnaliser · {name}', { name })}
                hint={t('Écris ou dicte ton annonce.')}
                primary={t('Remplacer l’annonce')}
                validate={() => ''}
                onApply={(value) => edit({ text: value })}
              />
              <button
                type="button"
                className="persona-btn"
                aria-label={t('Écouter · {name}', { name })}
                onClick={() => test(key)}
              >
                {t('Écouter')}
              </button>
            </div>
          </div>
        )
      })}
      <p className="text-xs text-slate-400">
        {t('Utilise {niveau} pour le pourcentage et {face} pour le côté du bouclier.')}{' '}
        {t('Un seuil se réarme après une remontée de 5 points. Délai minimal de 30 secondes entre deux alertes identiques.')}
      </p>
      <button className="persona-btn" onClick={() => change({ ...alertSettings(), enabled: values.enabled })}>
        {t('Rétablir les annonces par défaut')}
      </button>
    </details>
  )
}
