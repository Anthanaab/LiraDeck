import { Children, useState, useEffect, useRef } from 'react'
import { useDraft, SharedStyles, SaveBar, Field } from './settingsUI.jsx'
import FootKeys from './FootKeys.jsx'
import WindowsVoice from './WindowsVoice.jsx'
import { speak, stopSpeech, voiceChoice } from '../lib/speech.js'
import { useT } from '../lib/i18n.js'
import { micSample, samples as shipSamples, shipVoices } from '../../../shared/shipVoice.js'
import { blobToFloat32Mono16k, dataUrlToBlob, startRecording, beep } from '../lib/mic.js'
import { readyActions, readyPhrases } from '../../../shared/readyCommands.js'
import { readReady } from '../lib/copilot.js'
import { dictate, micReady, onWindows, noService } from '../lib/dictation.js'

// Convertit un e.code (touche physique) en token d'accélérateur Electron valide.
// Indépendant des modificateurs : Digit1 -> "1", KeyA -> "A", F2 -> "F2"…
function codeToAccel(code, key, keyCode) {
  let m
  // Lettre du clavier réel : en AZERTY, la touche A porte le code physique KeyQ.
  if (/^Key[A-Z]$/.test(code) && keyCode >= 65 && keyCode <= 90) return String.fromCharCode(keyCode)
  if ((m = /^Key([A-Z])$/.exec(code))) return m[1]
  if ((m = /^Digit([0-9])$/.exec(code))) return m[1]
  if ((m = /^Numpad([0-9])$/.exec(code))) return 'num' + m[1]
  if (/^F([1-9]|1[0-9]|2[0-4])$/.test(code)) return code
  const map = {
    ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right',
    Space: 'Space', Enter: 'Return', Tab: 'Tab', Backspace: 'Backspace',
    Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End',
    PageUp: 'PageUp', PageDown: 'PageDown'
  }
  if (map[code]) return map[code]
  return key && key.length === 1 ? key.toUpperCase() : null // repli
}

// Rubriques du menu de gauche. Une rubrique peut regrouper plusieurs blocs.
const TABS = [
  ['general', 'Général'],
  ['voice', 'Voix'],
  ['mic', 'Micro'],
  ['foot', 'Personnage'],
  ['about', 'Version et aide']
]

function SettingsLayout({ title, children, initial, busy, saving }) {
  const t = useT()
  const [current, select] = useState(initial)
  const pages = Children.toArray(children).filter((item) => item.props.tab === current)
  return (
    <section className="work-area preferences">
      <SharedStyles />
      <div className="work-content">
        <div className="work-head">
          <h1>{title}</h1>
        </div>
        <div className="settings-layout">
          <nav aria-label={t('Catégories de réglages')}>
            {TABS.map(([id, label]) => (
              <button key={id} type="button" disabled={busy && id !== current}
                aria-pressed={id === current} onClick={() => select(id)}>{t(label)}</button>
            ))}
          </nav>
          <div className="settings-pages">
            {pages.map((page) => (
              <div className="settings-card" key={page.key}>{page}</div>
            ))}
            <SaveBar {...saving} />
          </div>
        </div>
      </div>
    </section>
  )
}

function SettingsPage({ title, subtitle, children }) {
  return (
    <div className="space-y-5">
      <div className="category-head"><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      {children}
    </div>
  )
}

export default function Settings({ settings, onSave, initial='general' }) {
  const { draft, set, save, saving } = useDraft(settings, onSave)
  const t = useT()

  // La langue s'applique tout de suite, sans attendre la pause de saisie.
  function changeLanguage(value) {
    set('language', value)
    save()
  }

  const [voicesError, setVoicesError] = useState(null)
  const [testingVoice, setTestingVoice] = useState(false)
  const [previewNote, setPreviewNote] = useState('')
  const [sample, setSample] = useState('hello')
  const samples = {
    hello: t(shipSamples.hello),
    cockpit: t(shipSamples.cockpit)
  }
  const previewing = useRef(false)
  const preview = useRef(0)
  useEffect(() => () => {
    if(previewing.current) stopSpeech()
  }, [])
  const [capturingGlobal, setCapturingGlobal] = useState(false)
  const [sttTest, setSttTest] = useState({ running: false, recording: false, status: null, result: null, error: null })
  const recRef = useRef(null)
  const micAttempt = useRef(0)
  useEffect(() => () => {
    ++micAttempt.current
    recRef.current?.stop().catch(()=>{})
    recRef.current=null
  }, [])
  const globalInputRef = useRef(null)
  const [globalStatus, setGlobalStatus] = useState(null) // { key, ok }
  const [version, setVersion] = useState('')
  const [updateStatus, setUpdateStatus] = useState(null)

  useEffect(() => {
    window.api.app.version().then(setVersion)
    const offNone = window.api.update.onNone(() => setUpdateStatus(t('Tu es à jour ✓')))
    const offAvail = window.api.update.onAvailable(({ version }) =>
      setUpdateStatus(t('Mise à jour {version} disponible — téléchargement…', { version }))
    )
    return () => {
      offNone()
      offAvail()
    }
  }, [])

  useEffect(() => window.api.stt.onGlobalStatus(setGlobalStatus), [])

  // Le module vocal de Windows dépend de la langue de l’application.
  const [windowsEar, setWindowsEar] = useState(null)
  const usesWindows = onWindows(draft.stt)
  async function checkWindowsEar() {
    setWindowsEar(null)
    setWindowsEar(await window.api.stt.windowsCheck())
  }
  useEffect(() => {
    setWindowsEar(null)
    if (!usesWindows) return
    let current = true
    // Laisse le temps au réglage de langue d’être enregistré.
    const timer = setTimeout(async () => {
      const result = await window.api.stt.windowsCheck()
      if (current) setWindowsEar(result)
    }, 800)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [usesWindows, draft.language])

  async function checkUpdates() {
    setUpdateStatus(t('Vérification…'))
    const res = await window.api.update.check()
    if (res && res.dev) setUpdateStatus(t('Indisponible en mode développement (uniquement en version installée).'))
  }

  async function testVoice(voice = draft.voice) {
    const id = ++preview.current
    setVoicesError(null)
    setPreviewNote('')
    setTestingVoice(true)
    previewing.current = true
    let note, problem
    try {
      note = await speak(samples[sample], voiceChoice({ ...draft, voice }))
    } catch (error) {
      problem = error.message
    }
    // Une autre voix a été choisie pendant la lecture.
    if (id !== preview.current) return
    previewing.current = false
    setTestingVoice(false)
    setPreviewNote(note || '')
    setVoicesError(problem || null)
  }

  // Active la capture du raccourci micro et donne le focus au champ
  // (sinon le keydown n'arrive pas).
  function beginCapture() {
    setCapturingGlobal(true)
    requestAnimationFrame(() => globalInputRef.current?.focus())
  }

  // Capture un raccourci GLOBAL au format accélérateur Electron (ex. "Alt+1").
  // Utilise e.code (touche PHYSIQUE) pour la touche principale : e.key change
  // avec les modificateurs (Shift+1 = "!", Alt+lettre = caractère mort…), ce qui
  // produit des accélérateurs invalides que globalShortcut refuse d'enregistrer.
  function onCaptureGlobal(e) {
    if (!capturingGlobal) return
    e.preventDefault()
    if (e.key === 'Escape') return setCapturingGlobal(false)
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return // touche modificatrice seule
    const main = codeToAccel(e.code, e.key, e.keyCode)
    if (!main) return // touche non supportée comme accélérateur : on attend
    const mods = []
    if (e.ctrlKey) mods.push('Control')
    if (e.altKey) mods.push('Alt')
    if (e.shiftKey) mods.push('Shift')
    if (e.metaKey) mods.push('Super')
    set('stt.globalKey', [...mods, main].join('+'))
    setCapturingGlobal(false)
  }

  const refuseTest = () =>
    setSttTest({ running: false, recording: false, status: null, result: null, error: noService })

  // Vrai test micro : on enregistre pendant que l'utilisateur parle, puis on
  // transcrit avec le moteur sélectionné (teste vraiment la précision).
  async function startMicTest() {
    if (!micReady(draft.stt)) return refuseTest()
    setSttTest({ running: true, recording: true, status: t('🎤 Parle maintenant… puis clique « Arrêter ».'), result: null, error: null })
    try {
      if (draft.stt.beeps) beep('start')
      const attempt = ++micAttempt.current
      const recorder = await startRecording()
      if (attempt !== micAttempt.current) return recorder.stop().catch(()=>{})
      recRef.current = recorder
    } catch (err) {
      recRef.current = null
      setSttTest({
        running: false,
        recording: false,
        status: null,
        result: null,
        error: t('Micro inaccessible : ') + (err.message || String(err))
      })
    }
  }

  async function stopMicTest() {
    if (!recRef.current) return
    if (draft.stt.beeps) beep('stop')
    setSttTest((s) => ({ ...s, recording: false, status: t('Transcription…') }))
    try {
      const recorder = recRef.current
      recRef.current = null
      const blob = await recorder.stop()
      const audio = await blobToFloat32Mono16k(blob)
      setSttTest((s) => ({ ...s, status: t('Transcription…') }))
      const text = await dictate(audio, draft.stt, {
        phrases: [...readyActions, ...readReady().extra].flatMap((action) => readyPhrases(action, draft.language))
      })
      setSttTest({
        running: false,
        recording: false,
        status: null,
        result: text || t('(rien reconnu)'),
        error: null
      })
    } catch (err) {
      setSttTest({ running: false, recording: false, status: null, result: null, error: err.message || String(err) })
    }
  }

  // Test synthétique (sans micro) : voix de synthèse -> reconnaissance. Utile sur
  // une machine sans micro, mais ne teste PAS ta voix réelle.
  async function testSynthetic() {
    if (!micReady(draft.stt)) return refuseTest()
    setSttTest({ running: true, recording: false, status: t('Génération de la voix…'), result: null, error: null })
    try {
      const tts = await window.api.tts.speak([t(micSample)], draft.voice.ship, draft.language)
      if (!tts.ok) throw new Error(t('Voix d’essai indisponible.'))
      const audio = await blobToFloat32Mono16k(dataUrlToBlob(tts.dataUrl))
      setSttTest((s) => ({ ...s, status: t('Transcription…') }))
      const text = await dictate(audio, draft.stt)
      setSttTest({
        running: false,
        recording: false,
        status: null,
        result: text || t('(rien reconnu)'),
        error: null
      })
    } catch (err) {
      setSttTest({ running: false, recording: false, status: null, result: null, error: err.message || String(err) })
    }
  }

  const windows = draft.voice.engine === 'windows'

  return (
    <SettingsLayout title={t('Réglages')} initial={initial} busy={sttTest.recording} saving={saving}>
      {/* Langue de l'interface */}
      <SettingsPage tab="general" title={t('Langue')}>
        <Field label={t("Langue de l'interface")}>
          <select value={draft.language || 'fr'} onChange={(e) => changeLanguage(e.target.value)} className="input">
            <option value="fr">Français</option>
            <option value="en">English</option>
          </select>
        </Field>
      </SettingsPage>

      {/* Voix (TTS) */}
      <SettingsPage tab="voice" title={t('Voix')} subtitle={t('Voix des annonces de vol, du copilote et des confirmations de commandes.')}>
        <div>
          <p className="mb-2 text-sm font-medium">{t('Qui parle ?')}</p>
          <div className="voice-choices" role="radiogroup" aria-label={t('Qui parle ?')}>
            {[...Object.entries(shipVoices), ['windows', ['Windows', 'Une voix installée sur ce PC']]].map(
              ([id, [name, about]]) => {
                const chosen = windows ? id === 'windows' : id === draft.voice.ship
                return (
                  <button key={id} type="button" role="radio" aria-checked={chosen}
                    onClick={() => {
                      const voice = id === 'windows' ? { engine: 'windows' } : { engine: 'ship', ship: id }
                      for (const [key, value] of Object.entries(voice)) set('voice.' + key, value)
                      testVoice({ ...draft.voice, ...voice })
                    }}>
                    <strong>{t(name)}</strong>
                    <span>{t(about)}</span>
                  </button>
                )
              }
            )}
          </div>
        </div>
        {/* Windows lit aussi les textes du joueur, absents des voix livrées. */}
        <Field label={windows ? t('Voix') : t('Voix Windows pour tes propres textes')}>
          <WindowsVoice value={draft.voice.windowsVoice} language={draft.language}
            onChange={(value) => { set('voice.windowsVoice', value); setPreviewNote(''); setVoicesError(null) }} />
          <label className="flex items-center gap-3 pt-3 pb-1">
            {t('Débit de la voix Windows')}
            <input aria-label={t('Débit de la voix Windows')} type="range" min="0.75" max="1.25" step="0.05"
              value={draft.voice.windowsRate ?? 1}
              onChange={e => set('voice.windowsRate', Number(e.target.value))} />
            <span>{t('{percent} %', { percent: Math.round(100 * (draft.voice.windowsRate ?? 1)) })}</span>
          </label>
          <div className="flex items-center gap-2 pt-3 pb-1">
            <select className="input min-w-0 flex-1" aria-label={t('Phrase d’essai')} disabled={testingVoice}
              value={sample} onChange={(e) => { setSample(e.target.value); setPreviewNote(''); setVoicesError(null) }}>
              {Object.entries(samples).map(([id,line]) => <option key={id} value={id}>{line}</option>)}
            </select>
            <button type="button" onClick={() => testVoice()} disabled={testingVoice} className="persona-btn disabled:opacity-40">
              {testingVoice ? '…' : t('▶ Tester')}
            </button>
          </div>
          {voicesError && <p role="alert" className="mt-1 text-sm text-red-300">{t.message(voicesError)}</p>}
          {!voicesError && previewNote && <p role="status" className="mt-1 text-sm text-lira-accent">{t.message(previewNote)}</p>}
          <p className="mt-1 text-xs text-lira-muted">
            {t('Tout est lu sur ce PC, sans service en ligne. Le micro garde ses propres réglages.')}
          </p>
        </Field>
      </SettingsPage>

      {/* Micro / dictée (STT) */}
      <SettingsPage tab="mic" title={t('Micro')} subtitle={t('Pour les commandes vocales et les questions au copilote.')}>
        <Field label={t('Mode du micro')}>
          <select className="input h-11" aria-label={t('Mode du micro')} value={draft.stt.hold ? 'hold' : 'toggle'} onChange={e => set('stt.hold', e.target.value === 'hold')}>
            <option value="toggle">{t('Bascule · appuyer pour démarrer puis pour terminer')}</option>
            <option value="hold">{t('Maintien · relâcher pour terminer')}</option>
          </select>
        </Field>
        <Field label={t('Raccourci micro — marche partout, même en jeu')}>
          <div className="flex items-center gap-2">
            <input
              ref={globalInputRef}
              readOnly
              value={capturingGlobal ? t('Appuie sur une combinaison…') : draft.stt.globalKey || t('(désactivé)')}
              onKeyDown={onCaptureGlobal}
              onBlur={() => setCapturingGlobal(false)}
              className={`input flex-1 ${capturingGlobal ? 'border-lira-accent text-lira-accent' : ''}`}
            />
            <button type="button" onClick={() => beginCapture()} className="persona-btn">
              {t('Modifier')}
            </button>
            {draft.stt.globalKey && (
              <button type="button" onClick={() => set('stt.globalKey', '')} className="persona-btn">
                {t('Désactiver')}
              </button>
            )}
          </div>
          {globalStatus && globalStatus.key && (
            <p className={`mt-1 text-xs ${globalStatus.ok ? 'text-emerald-400' : 'text-red-400'}`}>
              {globalStatus.ok
                ? t('✓ Raccourci micro « {key} » actif', { key: globalStatus.key })
                : t("⚠ Échec d'enregistrement de « {key} » — déjà utilisé par une autre appli ? Essaie une autre combinaison.", { key: globalStatus.key })}
            </p>
          )}
          <p className="mt-1 text-xs text-lira-muted">
            {draft.stt.hold ? t('Garde le bouton ou la touche micro enfoncé en parlant. Le maintien global est disponible sous Windows uniquement. Privilégie une touche F inutilisée.') : t("1er appui = démarre l'écoute, 2e appui = termine. Fonctionne partout, même quand le jeu est au premier plan. Privilégie une combinaison ou une touche F (ex. Alt+Q, F4) que le jeu n'utilise pas — évite une lettre seule (elle serait captée même en écrivant).")}{' '}
            {t('Si tu lances Star Citizen en administrateur, lance aussi Lira Deck en administrateur.')}
          </p>
        </Field>

        <Field label={t('Moteur de reconnaissance')}>
          <select
            aria-label={t('Moteur de reconnaissance')}
            value={draft.stt.provider}
            onChange={(e) => set('stt.provider', e.target.value)}
            className="input"
          >
            <option value="">{t('Choisir un service…')}</option>
            <option value="groq">{t('Groq · recommandé, en ligne, rapide, niveau gratuit ⭐')}</option>
            <option value="windows">{t('Windows · gratuit, sur ce PC, sans compte')}</option>
            <option value="openai">{t('OpenAI — Whisper (payant)')}</option>
            <option value="openrouter">{t('OpenRouter — via un modèle audio (ex. Gemini)')}</option>
            <option value="custom">{t('Personnalisé (compatible API OpenAI)')}</option>
          </select>
          <p className="mt-1 text-xs text-lira-muted">
            {onWindows(draft.stt)
              ? t('Ta voix reste sur ce PC. Windows reconnaît tes phrases de « Boutons et voix », pas une dictée libre. Groq se trompe moins, avec une clé gratuite.')
              : t('Ce choix s’applique aux commandes vocales, au copilote et aux essais. Chaque prise audio est envoyée au service choisi.')}
          </p>
          {onWindows(draft.stt) && windowsEar && (
            <div className="mt-2 text-xs">
              <p role="status" className={windowsEar.ok ? 'text-emerald-400' : 'text-amber-300'}>
                {windowsEar.ok ? t('✓ Moteur vocal de Windows prêt') : t.message(windowsEar.error)}
              </p>
              {!windowsEar.ok && (
                <>
                  <p className="mt-1 text-lira-muted">
                    {t('Dans Windows, ouvre les options de ta langue, ajoute « Reconnaissance vocale », puis vérifie de nouveau.')}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button type="button" className="persona-btn" onClick={() => window.api.stt.windowsLanguages()}>
                      {t('Ouvrir les langues de Windows')}
                    </button>
                    <button type="button" className="persona-btn" onClick={checkWindowsEar}>
                      {t('Vérifier de nouveau')}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </Field>

        {draft.stt.provider === 'groq' && (
          <>
            <Field label={t('Clé API Groq')}>
              <input
                type="password"
                value={draft.stt.groqKey || ''}
                onChange={(e) => set('stt.groqKey', e.target.value)}
                placeholder="gsk_…"
                className="input"
              />
              <p className="mt-1 text-xs text-lira-muted">
                {t('Clé gratuite sur')}{' '}
                <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="text-lira-accent underline">
                  console.groq.com/keys
                </a>
                {t('. Défaut : whisper-large-v3-turbo (rapide et précis en français).')}
              </p>
            </Field>
            <Field label={t('Modèle (optionnel)')}>
              <input
                value={draft.stt.cloudModel || ''}
                onChange={(e) => set('stt.cloudModel', e.target.value)}
                placeholder="whisper-large-v3-turbo"
                className="input"
              />
            </Field>
          </>
        )}

        {draft.stt.provider === 'openai' && (
          <>
            <Field label={t('Clé API {provider}', { provider: 'OpenAI' })}>
              <input
                type="password"
                value={draft.apiKeys.openai}
                onChange={(e) => set('apiKeys.openai', e.target.value)}
                placeholder="sk-…"
                className="input"
              />
            </Field>
            <Field label={t('Modèle (optionnel)')}>
              <input
                value={draft.stt.cloudModel || ''}
                onChange={(e) => set('stt.cloudModel', e.target.value)}
                placeholder="whisper-1"
                className="input"
              />
              <p className="mt-1 text-xs text-lira-muted">
                {t('Facturé à la minute par OpenAI (~0,006 $/min).')}
              </p>
            </Field>
          </>
        )}

        {draft.stt.provider === 'openrouter' && (
          <>
            <Field label={t('Clé API {provider}', { provider: 'OpenRouter' })}>
              <input
                type="password"
                value={draft.apiKeys.openrouter}
                onChange={(e) => set('apiKeys.openrouter', e.target.value)}
                placeholder="sk-…"
                className="input"
              />
            </Field>
            <Field label={t('Modèle audio')}>
              <input
                value={draft.stt.cloudModel || ''}
                onChange={(e) => set('stt.cloudModel', e.target.value)}
                placeholder="google/gemini-2.0-flash-001"
                className="input"
              />
              <p className="mt-1 text-xs text-lira-muted">
                {t("Choisis un modèle qui accepte l'audio en entrée (ex. Gemini). Tous les modèles ne transcrivent pas.")}
              </p>
            </Field>
          </>
        )}

        {draft.stt.provider === 'custom' && (
          <>
            <Field label={t("URL de l'endpoint (base)")}>
              <input
                value={draft.stt.customUrl || ''}
                onChange={(e) => set('stt.customUrl', e.target.value)}
                placeholder="https://mon-serveur/v1"
                className="input"
              />
            </Field>
            <Field label={t('Clé API')}>
              <input
                type="password"
                value={draft.stt.customKey || ''}
                onChange={(e) => set('stt.customKey', e.target.value)}
                placeholder={t('clé du service')}
                className="input"
              />
            </Field>
            <Field label={t('Modèle')}>
              <input
                value={draft.stt.cloudModel || ''}
                onChange={(e) => set('stt.cloudModel', e.target.value)}
                placeholder="whisper-1"
                className="input"
              />
            </Field>
          </>
        )}

        {!onWindows(draft.stt) && (
        <Field label={t('Langue parlée')}>
          <select value={draft.stt.language} onChange={(e) => set('stt.language', e.target.value)} className="input">
            <option value="">{t('Détection automatique')}</option>
            <option value="french">Français</option>
            <option value="english">English</option>
            <option value="spanish">Español</option>
            <option value="german">Deutsch</option>
            <option value="italian">Italiano</option>
            <option value="portuguese">Português</option>
          </select>
        </Field>
        )}

        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={draft.stt.beeps}
            onChange={(e) => set('stt.beeps', e.target.checked)}
            className="h-4 w-4 accent-lira-accent"
          />
          <span className="text-sm text-lira-text">{t("Bips d'activation / désactivation du micro")}</span>
        </label>

        <Field label={t('Tester en parlant (vrai micro)')}>
          <div className="flex flex-wrap items-center gap-2">
            {sttTest.recording ? (
              <button
                type="button"
                onClick={stopMicTest}
                className="rounded-lg bg-red-500/20 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/30"
              >
                {t('⏹ Arrêter et transcrire')}
              </button>
            ) : (
              <button
                type="button"
                onClick={startMicTest}
                disabled={sttTest.running}
                className="rounded-lg bg-lira-accent/20 px-4 py-2 text-sm font-medium text-lira-accent hover:bg-lira-accent/30 disabled:opacity-40"
              >
                {t('🎤 Parler')}
              </button>
            )}
            {!onWindows(draft.stt) && (
            <button
              type="button"
              onClick={testSynthetic}
              disabled={sttTest.running}
              className="rounded-lg bg-lira-accent/20 px-4 py-2 text-sm font-medium text-lira-accent hover:bg-lira-accent/30 disabled:opacity-40"
              title={t('Voix de synthèse → reconnaissance (ne teste pas ta voix réelle)')}
            >
              {t('Test sans micro')}
            </button>
            )}
          </div>
          {sttTest.status && <p className="mt-2 text-xs text-lira-muted">{sttTest.status}</p>}
          {sttTest.result && (
            <div className="mt-2 rounded-lg border border-lira-border bg-lira-bg px-3 py-2 text-xs">
              <span className="text-lira-muted">{t('Reconnu : ')}</span>
              <span className="text-lira-text">« {sttTest.result} »</span>
            </div>
          )}
          {sttTest.error && <p className="mt-2 text-xs text-red-400">{t.message(sttTest.error)}</p>}
          <p className="mt-1 text-xs text-lira-muted">
            {onWindows(draft.stt)
              ? t('Clique « Parler », dis par exemple « Allume les phares », puis « Arrêter ».')
              : t('Clique « Parler », dis ta phrase, puis « Arrêter » : tu testes la précision réelle de ton micro avec le service choisi.')}
          </p>
        </Field>
      </SettingsPage>

      <SettingsPage tab="foot" title={t('Personnage')} subtitle={t('Pour que la silhouette suive tes gestes quand tu es à pied.')}>
        <FootKeys foot={draft.foot} set={set} />
      </SettingsPage>

      {/* À propos */}
      <SettingsPage tab="about" title={t('À propos')}>
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-lira-accent/15 px-3 py-1.5 text-sm font-semibold text-lira-accent">
            Lira Deck v{version || '…'}
          </span>
          <button type="button" onClick={checkUpdates} className="persona-btn">
            {t('Vérifier les mises à jour')}
          </button>
        </div>
        {updateStatus && <p className="text-xs text-lira-muted">{updateStatus}</p>}
        <p className="text-xs text-lira-muted">
          {t("Les mises à jour s'installent automatiquement.")}{' '}
          <a
            href="https://github.com/Anthanaab/LiraDeck/releases"
            target="_blank"
            rel="noreferrer"
            className="text-lira-accent underline"
          >
            {t('Voir les versions')}
          </a>
        </p>
        <p className="text-xs text-lira-muted">
          {t('Lira Deck est gratuit, non officiel et indépendant, sans affiliation à Cloud Imperium Games, Roberts Space Industries ou Star Citizen. Ni CIG ni RSI ne l’approuvent ou n’en assurent le support.')}
        </p>
        <p className="text-xs text-lira-muted">
          {t('Voix de vaisseau créées avec Kokoro 82M (licence Apache 2.0), entraîné notamment sur le corpus SIWIS (CC BY 4.0).')}
        </p>
        <p className="text-xs text-lira-muted">
          {t('La télémétrie du jeu est lue sur ce PC et n’est envoyée à aucun service.')}{' '}
          <a
            href="https://github.com/Anthanaab/LiraDeck/blob/main/docs/cockpit-local.md"
            target="_blank"
            rel="noreferrer"
            className="text-lira-accent underline"
          >
            {t('Lire la notice')}
          </a>{' '}
          ·{' '}
          <a
            href="https://github.com/Anthanaab/LiraDeck/issues"
            target="_blank"
            rel="noreferrer"
            className="text-lira-accent underline"
          >
            {t('Demander de l’aide')}
          </a>
        </p>
      </SettingsPage>

    </SettingsLayout>
  )
}
