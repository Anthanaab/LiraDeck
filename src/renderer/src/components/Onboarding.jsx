import { useState } from 'react'
import { LogoMark } from './Icons.jsx'
import { SharedStyles } from './settingsUI.jsx'
import { useT } from '../lib/i18n.js'

const PROVIDERS = [
  {
    id: 'openrouter',
    label: 'OpenRouter',
    needsKey: true,
    hint: 'Recommandé : une seule clé donne accès à Claude, GPT, Gemini, Llama…',
    keyUrl: 'https://openrouter.ai/keys'
  },
  {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    needsKey: true,
    hint: 'Accès direct aux modèles Claude.',
    keyUrl: 'https://console.anthropic.com/settings/keys'
  },
  {
    id: 'openai',
    label: 'OpenAI (GPT)',
    needsKey: true,
    hint: 'Accès direct aux modèles GPT.',
    keyUrl: 'https://platform.openai.com/api-keys'
  },
  {
    id: 'ollama',
    label: 'Ollama (local, gratuit)',
    needsKey: false,
    hint: 'Modèles qui tournent sur ta machine, sans clé ni Internet.',
    keyUrl: ''
  }
]

// Wizard de premier lancement : choisir un fournisseur, une clé, un modèle.
export default function Onboarding({ settings, onComplete }) {
  const t = useT()
  const [step, setStep] = useState(0)
  const [provider, setProvider] = useState(settings.provider || 'openrouter')
  const [apiKey, setApiKey] = useState('')
  const [ollamaUrl, setOllamaUrl] = useState(settings.ollamaUrl || 'http://localhost:11434')
  const [models, setModels] = useState([])
  const [model, setModel] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const prov = PROVIDERS.find((p) => p.id === provider)

  // Construit un objet settings-like pour interroger les modèles avec la saisie en cours.
  function draftForApi() {
    return {
      ...settings,
      provider,
      ollamaUrl,
      apiKeys: { ...settings.apiKeys, [provider]: apiKey }
    }
  }

  async function loadModels() {
    setLoading(true)
    setError(null)
    const res = await window.api.models.list(draftForApi())
    setLoading(false)
    if (res.ok) {
      setModels(res.models)
      if (!res.models.length) setError(t('Connexion OK, mais aucun modèle retourné.'))
      else {
        setError(null)
        if (!model) setModel(res.models[0])
      }
    } else {
      setModels([])
      setError(res.error || t('Connexion impossible. Vérifie la clé / l’URL.'))
    }
  }

  function next() {
    setError(null)
    setStep((s) => s + 1)
  }
  function back() {
    setError(null)
    setStep((s) => Math.max(0, s - 1))
  }

  async function finish() {
    setSaving(true)
    await onComplete({
      onboarded: true,
      provider,
      ollamaUrl,
      apiKeys: { ...settings.apiKeys, [provider]: apiKey || settings.apiKeys[provider] || '' },
      model: model || settings.model || ''
    })
    // onComplete remonte au parent qui retire le wizard ; pas besoin de reset.
  }

  async function skip() {
    setSaving(true)
    await onComplete({ onboarded: true })
  }

  return (
    <div className="flex h-full items-center justify-center bg-lira-bg p-6">
      <SharedStyles />
      <div className="w-full max-w-lg rounded-2xl border border-lira-border bg-lira-panel p-8 shadow-xl">
        {/* En-tête */}
        <div className="mb-6 flex items-center gap-3">
          <div className="text-lira-accent">
            <LogoMark />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-lira-text">{t('Bienvenue dans LiraOS')}</h1>
            <p className="text-xs text-lira-muted">{t('Configuration en 3 étapes — c’est rapide.')}</p>
          </div>
        </div>

        {/* Indicateur d'étapes */}
        <div className="mb-6 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-lira-accent' : 'bg-lira-border'
              }`}
            />
          ))}
        </div>

        {/* Étape 1 : fournisseur + clé */}
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-lira-text">
                {t('Quel fournisseur d’IA veux-tu utiliser ?')}
              </label>
              <select
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value)
                  setModels([])
                  setModel('')
                  setError(null)
                }}
                className="input"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {t(p.label)}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-lira-muted">{prov?.hint && t(prov.hint)}</p>
            </div>

            {prov?.needsKey ? (
              <div>
                <label className="mb-1 block text-sm font-medium text-lira-text">
                  {t('Clé API {label}', { label: prov.label })}
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-…"
                  className="input"
                  autoFocus
                />
                {prov.keyUrl && (
                  <p className="mt-1 text-xs text-lira-muted">
                    {t('Pas encore de clé ?')}{' '}
                    <a href={prov.keyUrl} target="_blank" rel="noreferrer" className="text-lira-accent underline">
                      {t('En obtenir une ici')}
                    </a>
                    {t('. Elle est stockée chiffrée sur ta machine.')}
                  </p>
                )}
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-sm font-medium text-lira-text">{t('URL Ollama')}</label>
                <input
                  value={ollamaUrl}
                  onChange={(e) => setOllamaUrl(e.target.value)}
                  placeholder="http://localhost:11434"
                  className="input"
                />
                <p className="mt-1 text-xs text-lira-muted">
                  {t('Ollama doit être installé et lancé sur ta machine.')}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button onClick={skip} disabled={saving} className="text-xs text-lira-muted hover:text-lira-text">
                {t('Passer pour l’instant')}
              </button>
              <button
                onClick={next}
                disabled={prov?.needsKey && !apiKey.trim()}
                className="persona-btn disabled:opacity-40"
              >
                {t('Continuer →')}
              </button>
            </div>
          </div>
        )}

        {/* Étape 2 : modèle + test */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <p className="text-sm text-lira-text">
                {t('Vérifions la connexion et choisissons un modèle.')}
              </p>
              <button
                onClick={loadModels}
                disabled={loading}
                className="mt-2 inline-flex items-center gap-2 rounded-lg bg-lira-accent/20 px-5 py-2.5 text-sm font-medium text-lira-accent hover:bg-lira-accent/30 disabled:opacity-40"
              >
                {loading ? t('⏳ Connexion…') : models.length ? t('↻ Recharger les modèles') : t('⚡ Tester & charger les modèles')}
              </button>
            </div>

            {models.length > 0 && (
              <div>
                <label className="mb-1 block text-sm font-medium text-lira-text">
                  {t('Modèle ({n} disponibles)', { n: models.length })}
                </label>
                <select value={model} onChange={(e) => setModel(e.target.value)} className="input">
                  {models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-emerald-400">{t('✓ Connexion réussie')}</p>
              </div>
            )}

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex items-center justify-between pt-2">
              <button onClick={back} className="text-xs text-lira-muted hover:text-lira-text">
                {t('← Retour')}
              </button>
              <button onClick={next} disabled={!model} className="persona-btn disabled:opacity-40">
                {t('Continuer →')}
              </button>
            </div>
          </div>
        )}

        {/* Étape 3 : récap + terminer */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-lira-text">{t('Tout est prêt 🎉')}</p>
            <div className="rounded-lg border border-lira-border bg-lira-bg p-4 text-xs text-lira-muted">
              <div>
                {t('Fournisseur :')} <span className="text-lira-text">{prov?.label && t(prov.label)}</span>
              </div>
              <div>
                {t('Modèle :')} <span className="text-lira-text">{model || '—'}</span>
              </div>
            </div>
            <p className="text-xs text-lira-muted">
              {t('Tu pourras tout ajuster plus tard dans')} <span className="text-lira-text">{t('Réglages')}</span>
              {t(' : voix, micro, personnages, connexions…')}
            </p>

            <div className="flex items-center justify-between pt-2">
              <button onClick={back} className="text-xs text-lira-muted hover:text-lira-text">
                {t('← Retour')}
              </button>
              <button onClick={finish} disabled={saving} className="persona-btn disabled:opacity-40">
                {saving ? t('Enregistrement…') : t('Commencer à discuter')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
