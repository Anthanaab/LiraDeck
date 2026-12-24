import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/i18n.js'
import { settingsDiff } from '../../../shared/settingsPatch.js'

const SAVE_DELAY = 500

// Logique partagée par les écrans de réglages : on édite une copie locale, qui
// s'enregistre seule après une courte pause ou en quittant l'écran. Seules les
// valeurs changées partent, pour ne pas écraser ce qui a changé ailleurs.
export function useDraft(settings, onSave) {
  const [draft, show] = useState(settings)
  const [status, setStatus] = useState('idle') // idle | pending | saved | error
  const opened = useRef(settings) // état à l'ouverture de l'écran, pour tout annuler
  const stored = useRef(settings) // dernier état envoyé
  const latest = useRef(settings)
  const timer = useRef(null)
  const send = useRef(onSave)
  send.current = onSave

  async function save() {
    clearTimeout(timer.current)
    const before = stored.current
    const after = latest.current
    const patch = settingsDiff(before, after)
    if (!patch) return setStatus((s) => (s === 'pending' ? 'saved' : s))
    stored.current = after
    try {
      await send.current(patch, { merge: true })
      if (latest.current === after) setStatus('saved')
    } catch {
      stored.current = before // le prochain essai renverra aussi ces valeurs
      setStatus('error')
    }
  }

  useEffect(() => {
    const flush = () => void save()
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  function setDraft(update) {
    latest.current = typeof update === 'function' ? update(latest.current) : update
    show(latest.current)
    setStatus('pending')
    clearTimeout(timer.current)
    timer.current = setTimeout(save, SAVE_DELAY)
  }

  // Copie le brouillon et applique `change` au nœud désigné par le chemin.
  function edit(keys, change) {
    setDraft((prev) => {
      const next = structuredClone(prev)
      change(keys.reduce((node, key) => node[key], next))
      return next
    })
  }

  function set(path, value) {
    const keys = path.split('.')
    const last = keys.pop()
    edit(keys, (node) => (node[last] = value))
  }

  const saving = {
    status,
    onRetry: save,
    onRevert: draft === opened.current ? null : () => setDraft(opened.current)
  }
  return { draft, set, save, saving }
}

// État de l'enregistrement automatique. Rien ne s'affiche avant la première modification.
export function SaveBar({ status, onRetry, onRevert }) {
  const t = useT()
  if (status === 'idle') return null
  return (
    <div className="save-state" data-state={status}>
      <span role="status">
        {status === 'error'
          ? t('Enregistrement impossible.')
          : status === 'pending'
            ? t('Enregistrement…')
            : t('Enregistré ✓')}
      </span>
      {status === 'error' && (
        <button type="button" onClick={onRetry}>
          {t('Réessayer')}
        </button>
      )}
      {onRevert && (
        <button type="button" onClick={onRevert} title={t('Revenir à l’état d’ouverture de cet écran')}>
          {t('Annuler mes changements')}
        </button>
      )}
    </div>
  )
}

// `group` : plusieurs commandes sous un même titre, sans qu’un clic sur le texte en actionne une.
export function Field({ label, children, group }) {
  const Tag = group ? 'div' : 'label'
  return (
    <Tag className="block space-y-1.5" {...(group ? { role: 'group', 'aria-label': label } : {})}>
      <span className="text-xs font-medium text-lira-muted">{label}</span>
      {children}
    </Tag>
  )
}

// Styles partagés (.input, .persona-btn) injectés une fois par écran.
export function SharedStyles() {
  return (
    <style>{`
      .input {
        width: 100%;
        border-radius: 0.5rem;
        border: 1px solid #1e293b;
        background: #111722;
        padding: 0.625rem 0.75rem;
        font-size: 0.875rem;
        color: #e2e8f0;
        outline: none;
      }
      .input:focus { border-color: #22d3ee; }
      .persona-btn {
        white-space: nowrap;
        border-radius: 0.5rem;
        border: 1px solid transparent;
        background: rgba(34, 211, 238, 0.18);
        padding: 0.5rem 0.85rem;
        font-size: 0.8125rem;
        font-weight: 500;
        color: #22d3ee;
      }
      .persona-btn:hover:not(:disabled) { background: rgba(34, 211, 238, 0.30); }
      .persona-btn:disabled { opacity: 0.4; cursor: default; }
    `}</style>
  )
}
