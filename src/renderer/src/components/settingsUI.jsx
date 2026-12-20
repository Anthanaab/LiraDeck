import { useState } from 'react'
import Avatar from './Avatar.jsx'
import { useT } from '../lib/i18n.js'

// Logique de "brouillon" partagée par les écrans de réglages : on édite une
// copie locale, puis on enregistre via onSave.
export function useDraft(settings, onSave) {
  const [draft, setDraft] = useState(settings)
  const [saved, setSaved] = useState(false)

  function set(path, value) {
    setSaved(false)
    setDraft((prev) => {
      const next = structuredClone(prev)
      let node = next
      const keys = path.split('.')
      for (let i = 0; i < keys.length - 1; i++) node = node[keys[i]]
      node[keys[keys.length - 1]] = value
      return next
    })
  }

  function pushArray(path, item) {
    setSaved(false)
    setDraft((prev) => {
      const next = structuredClone(prev)
      let node = next
      for (const k of path.split('.')) node = node[k]
      node.push(item)
      return next
    })
  }

  function removeFromArray(path, index) {
    setSaved(false)
    setDraft((prev) => {
      const next = structuredClone(prev)
      let node = next
      for (const k of path.split('.')) node = node[k]
      node.splice(index, 1)
      return next
    })
  }

  async function save() {
    await onSave(draft)
    setSaved(true)
  }

  return { draft, setDraft, set, pushArray, removeFromArray, save, saved, setSaved }
}

// En-tête d'écran avec bouton Enregistrer collant en bas géré par le parent.
export function ScreenShell({ title, children }) {
  return (
    <div className="library-page work-area">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="work-head"><h1>{title}</h1></div>
        {children}
      </div>
      <SharedStyles />
    </div>
  )
}

export function SaveBar({ onSave, saved, label = 'Enregistrer' }) {
  const t = useT()
  return (
    <div className="save-strip flex items-center gap-3">
      <button
        onClick={onSave}
        className="rounded-lg bg-lira-accent/20 px-5 py-2.5 text-sm font-medium text-lira-accent hover:bg-lira-accent/30"
      >
        {t(label)}
      </button>
      {saved && <span className="text-sm text-lira-accent">{t('Enregistré ✓')}</span>}
    </div>
  )
}

// Section repliable (accordéon). `headerRight` = contenu à droite de l'en-tête
// (ex. bouton supprimer) — hors de la zone cliquable de pliage.
export function Collapsible({ title, subtitle, defaultOpen = false, headerRight, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="foldout overflow-hidden rounded-lg border border-lira-border">
      <div className="flex items-center justify-between gap-3 bg-lira-panel/40 px-4 py-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <span className={`text-xs text-lira-muted transition-transform ${open ? 'rotate-90' : ''}`}>
            ▶
          </span>
          <span>
            <span className="block text-sm font-semibold text-lira-text">{title}</span>
            {subtitle && <span className="block text-xs text-lira-muted">{subtitle}</span>}
          </span>
        </button>
        {headerRight}
      </div>
      {open && <div className="space-y-4 border-t border-lira-border px-4 py-4">{children}</div>}
    </section>
  )
}

export function Section({ title, subtitle, children }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-lira-text">{title}</h2>
        {subtitle && <p className="text-xs text-lira-muted">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}

export function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-lira-muted">{label}</span>
      {children}
    </label>
  )
}

// Curseur réutilisable avec libellé + valeur affichée.
export function Slider({ label, hint, min, max, step, value, onChange }) {
  const v = value ?? min
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-lira-text">{label}</span>
        <span className="font-mono text-xs text-lira-accent">{Number(v).toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-lira-accent"
      />
      {hint && <p className="mt-0.5 text-xs text-lira-muted">{hint}</p>}
    </div>
  )
}

export function AvatarRow({ src, name, accent, onPick, onRemove }) {
  const t = useT()
  return (
    <div className="flex items-center gap-4">
      <Avatar src={src} name={name} size={64} accent={accent} />
      <div className="flex gap-2">
        <button type="button" onClick={onPick} className="persona-btn">
          {t('Choisir une image')}
        </button>
        {src && (
          <button type="button" onClick={onRemove} className="persona-btn">
            {t('Retirer')}
          </button>
        )}
      </div>
    </div>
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
