import { useEffect, useState } from 'react'
import { Field } from './settingsUI.jsx'
import { useT } from '../lib/i18n.js'
import { defaultFoot, footActions, footKey } from '../../../shared/footKeys.js'

const named = {
  Space: 'Espace', ControlLeft: 'Ctrl gauche', ControlRight: 'Ctrl droite', ShiftLeft: 'Maj gauche', ShiftRight: 'Maj droite',
  AltLeft: 'Alt gauche', AltRight: 'Alt droite', ArrowUp: 'Flèche haut', ArrowDown: 'Flèche bas', ArrowLeft: 'Flèche gauche',
  ArrowRight: 'Flèche droite', CapsLock: 'Verr. maj', Enter: 'Entrée', Backspace: 'Retour arrière'
}

// Touches lues à pied. Elles sont affichées selon la disposition réelle du clavier.
export default function FootKeys({ foot, set }) {
  const t = useT()
  const [layout, setLayout] = useState(null)
  const [capturing, setCapturing] = useState(null)
  useEffect(() => {
    navigator.keyboard?.getLayoutMap?.().then(setLayout, () => {})
  }, [])
  const label = (code) => {
    if (named[code]) return t(named[code])
    if (code.startsWith('Digit')) return code.slice(5)
    return (layout?.get(code) || code.replace(/^Key/, '')).toUpperCase()
  }
  function capture(e, id) {
    if (capturing !== id) return
    e.preventDefault()
    if (e.key === 'Escape') return setCapturing(null)
    if (!footKey(e.code)) return
    set('foot.' + id, e.code)
    setCapturing(null)
  }
  const changed = Object.keys(footActions).some((id) => foot[id] !== defaultFoot[id])
  return (
    <>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={foot.enabled} onChange={(e) => set('foot.enabled', e.target.checked)} />
        {t('Suivre mes touches quand je suis à pied')}
      </label>
      <p className="text-xs text-lira-muted">
        {t('Le jeu n’envoie ni la marche, ni la course, ni l’accroupi, ni l’arme : la silhouette les estime d’après tes touches. Elle peut donc se tromper, par exemple si le jeu range ton arme tout seul. Une manette n’est pas suivie.')}
      </p>
      <p className="text-xs text-lira-muted">
        {t('Seules les touches ci-dessous sont lues, sous Windows, quand tu es à pied et que Star Citizen est au premier plan. Rien n’est enregistré ni envoyé, et aucune touche n’est simulée.')}
      </p>
      {foot.enabled && (
        <Field label={t('Tes touches dans Star Citizen')}>
          <div className="grid gap-x-10 gap-y-2 sm:grid-cols-2">
            {Object.entries(footActions).map(([id, [name]]) => (
              <div key={id} className="flex items-center justify-between gap-2 text-sm">
                <span>{t(name)}</span>
                <button
                  type="button"
                  className="persona-btn"
                  aria-label={t('{action} : {key}. Changer la touche', { action: t(name), key: label(foot[id]) })}
                  aria-pressed={capturing === id}
                  onClick={() => setCapturing(id)}
                  onKeyDown={(e) => capture(e, id)}
                  onBlur={() => setCapturing((current) => (current === id ? null : current))}
                >
                  {capturing === id ? t('Appuie sur une touche…') : label(foot[id])}
                </button>
              </div>
            ))}
          </div>
          {changed && (
            <button type="button" className="persona-btn mt-3" onClick={() => {
              for (const id of Object.keys(footActions)) set('foot.' + id, defaultFoot[id])
            }}>
              {t('Reprendre les touches de départ du jeu')}
            </button>
          )}
          <p className="mt-2 text-xs text-lira-muted">
            {t('Si la silhouette est accroupie alors que tu es debout, saute : elle se relève. Si tu lances Star Citizen en administrateur, lance aussi Lira Deck en administrateur.')}
          </p>
        </Field>
      )}
    </>
  )
}
