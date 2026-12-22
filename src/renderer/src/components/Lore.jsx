import { useState } from 'react'
import { useDraft, ScreenShell, SaveBar, Section, Collapsible, Field } from './settingsUI.jsx'
import { useT } from '../lib/i18n.js'

// Bibliothèques de lore partagées : des BDD d'infos (entrées World Info)
// indépendantes des personas, attachables à un ou plusieurs d'entre eux.
export default function Lore({ settings, onSave, tabs, onPersonas }) {
  const t = useT()
  const { draft, setDraft, set, pushArray, removeFromArray, saving } = useDraft(
    settings,
    onSave
  )
  const [bIdx, setBIdx] = useState(0)

  function newId(p) {
    return p + Date.now().toString(36) + Math.floor(Math.random() * 1000)
  }

  function addBook() {
    setDraft((prev) => {
      const next = structuredClone(prev)
      next.lorebooks = next.lorebooks || []
      next.lorebooks.push({ id: newId('lb-'), name: t('Nouvelle bibliothèque'), entries: [] })
      return next
    })
    setBIdx((draft.lorebooks || []).length)
  }

  function deleteBook() {
    if (!(draft.lorebooks || []).length) return
    if (!confirm(t('Supprimer « {name} » ?', { name: book.name }))) return
    setDraft((prev) => {
      const next = structuredClone(prev)
      const removed = next.lorebooks.splice(bIdx, 1)[0]
      // Détache cette bibliothèque de tous les personas.
      next.personas = (next.personas || []).map((p) => ({
        ...p,
        lorebookIds: (p.lorebookIds || []).filter((id) => id !== removed?.id)
      }))
      return next
    })
    setBIdx((i) => Math.max(0, i - 1))
  }

  const books = draft.lorebooks || []
  const book = books[bIdx]

  // Quels personas utilisent cette bibliothèque ?
  const usedBy = book
    ? (draft.personas || []).filter((p) => (p.lorebookIds || []).includes(book.id)).map((p) => p.name)
    : []

  return (
    <ScreenShell title={t('Personnages')} tabs={tabs}>
      <Section subtitle={t("Des bases d'infos (univers, faits, règles…) réutilisables. Attache-les à un ou plusieurs personnages.")}>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={bIdx}
            onChange={(e) => setBIdx(Number(e.target.value))}
            className="input flex-1"
            disabled={!books.length}
          >
            {books.length ? (
              books.map((b, i) => (
                <option key={b.id} value={i}>
                  {b.name} ({(b.entries || []).length})
                </option>
              ))
            ) : (
              <option>{t('— Aucune bibliothèque —')}</option>
            )}
          </select>
          <button type="button" onClick={addBook} className="persona-btn">
            {t('+ Nouvelle')}
          </button>
          <button
            type="button"
            onClick={deleteBook}
            disabled={!books.length}
            className="persona-btn disabled:opacity-40"
          >
            {t('Supprimer')}
          </button>
        </div>

        {!books.length && (
          <p className="text-xs text-lira-muted">
            {t('Aucune bibliothèque. Crée-en une, ajoute des entrées, puis attache-la à tes personnages.')}
          </p>
        )}

        {book && (
          <>
            <Field label={t('Nom de la bibliothèque')}>
              <input
                value={book.name}
                onChange={(e) => set(`lorebooks.${bIdx}.name`, e.target.value)}
                className="input"
              />
            </Field>

            {usedBy.length > 0 ? (
              <p className="text-xs text-lira-muted">
                {t('Utilisée par :')} <span className="text-lira-accent">{usedBy.join(', ')}</span>
              </p>
            ) : (
              <p className="text-xs text-lira-muted">
                {t('Pas encore attachée à un personnage.')}{' '}
                <button type="button" onClick={onPersonas} className="text-lira-accent underline">
                  {t('Choisir un personnage')}
                </button>
              </p>
            )}

            <div className="space-y-3 rounded-lg border border-lira-border p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-lira-text">{t('Entrées')}</h3>
                <button
                  type="button"
                  onClick={() =>
                    pushArray(`lorebooks.${bIdx}.entries`, {
                      id: newId('e-'),
                      enabled: true,
                      constant: false,
                      title: '',
                      keys: '',
                      content: ''
                    })
                  }
                  className="persona-btn"
                >
                  {t('+ Entrée')}
                </button>
              </div>

              {(book.entries || []).length === 0 && (
                <p className="text-xs text-lira-muted">{t('Aucune entrée. Ajoute-en une.')}</p>
              )}

              {(book.entries || []).map((entry, j) => (
                <Collapsible
                  key={entry.id || j}
                  title={
                    (entry.constant ? '⭐ ' : '') +
                    (entry.title || entry.keys || (entry.constant ? t('Toujours actif') : t('Entrée sans mot-clé')))
                  }
                  defaultOpen={!entry.title && !entry.keys && !entry.content}
                  headerRight={
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={entry.enabled}
                        onChange={(e) => set(`lorebooks.${bIdx}.entries.${j}.enabled`, e.target.checked)}
                        className="h-4 w-4 accent-lira-accent"
                        title={t('Activer cette entrée')}
                      />
                      <button
                        type="button"
                        onClick={() => removeFromArray(`lorebooks.${bIdx}.entries`, j)}
                        className="text-xs text-lira-muted hover:text-red-400"
                        title={t('Supprimer')}
                      >
                        ✕
                      </button>
                    </div>
                  }
                >
                  <input
                    value={entry.title || ''}
                    onChange={(e) => set(`lorebooks.${bIdx}.entries.${j}.title`, e.target.value)}
                    placeholder={t("Titre de l'entrée (ex. Vaisseaux Drake) — pour t'y retrouver")}
                    className="input"
                  />
                  <input
                    value={entry.keys}
                    onChange={(e) => set(`lorebooks.${bIdx}.entries.${j}.keys`, e.target.value)}
                    placeholder={t('Mots-clés, séparés par des virgules (ex. Drake, Buccaneer)')}
                    className="input"
                    disabled={entry.constant}
                  />
                  <textarea
                    value={entry.content}
                    onChange={(e) => set(`lorebooks.${bIdx}.entries.${j}.content`, e.target.value)}
                    rows={3}
                    placeholder={t('Contenu injecté quand un mot-clé est détecté.')}
                    className="input resize-y"
                  />
                  <label className="flex items-center gap-2 text-xs text-lira-muted">
                    <input
                      type="checkbox"
                      checked={entry.constant}
                      onChange={(e) => set(`lorebooks.${bIdx}.entries.${j}.constant`, e.target.checked)}
                      className="h-3.5 w-3.5 accent-lira-accent"
                    />
                    {t('Toujours actif (injecté en permanence, sans mot-clé)')}
                  </label>
                </Collapsible>
              ))}
            </div>
          </>
        )}
      </Section>

      <SaveBar {...saving} />
    </ScreenShell>
  )
}
