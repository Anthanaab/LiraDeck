import { useDraft, ScreenShell, SaveBar, Section, Collapsible, Field } from './settingsUI.jsx'
import { useT } from '../lib/i18n.js'

// Gestion des chats de groupe : un groupe = un nom + une liste ordonnée de
// personas membres. Dans le Chat, on le sélectionne comme un persona ;
// l'orchestration des tours de parole se fait côté Chat.
export default function Groups({ settings, onSave }) {
  const t = useT()
  const { draft, set, pushArray, removeFromArray, save, saved } = useDraft(settings, onSave)
  const personas = draft.personas || []
  const groups = draft.groups || []

  function addGroup() {
    pushArray('groups', {
      id: 'group-' + Date.now().toString(36),
      name: t('Nouveau groupe'),
      memberIds: []
    })
  }

  function toggleMember(gIdx, personaId) {
    const g = groups[gIdx]
    const has = (g.memberIds || []).includes(personaId)
    const next = has
      ? g.memberIds.filter((id) => id !== personaId)
      : [...(g.memberIds || []), personaId]
    set(`groups.${gIdx}.memberIds`, next)
  }

  function move(gIdx, i, dir) {
    const g = groups[gIdx]
    const arr = [...(g.memberIds || [])]
    const j = i + dir
    if (j < 0 || j >= arr.length) return
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    set(`groups.${gIdx}.memberIds`, arr)
  }

  const nameOf = (id) => personas.find((p) => p.id === id)?.name || t('(persona supprimé)')

  return (
    <ScreenShell title={t('Groupes')}>
      <Section
        title={t('Chats de groupe')}
        subtitle={t('Réunis plusieurs personas dans une même conversation. Ils répondent chacun leur tour, dans l\'ordre, et réagissent entre eux.')}
      >
        {personas.length < 2 && (
          <p className="rounded-lg border border-lira-border bg-lira-panel/50 px-3 py-2 text-xs text-lira-muted">
            {t('Crée au moins 2 personas (écran Personas) pour former un groupe.')}
          </p>
        )}

        {groups.length === 0 && personas.length >= 2 && (
          <p className="text-xs text-lira-muted">{t('Aucun groupe. Ajoute-en un ci-dessous.')}</p>
        )}

        {groups.map((g, gIdx) => {
          const members = (g.memberIds || []).filter((id) => personas.some((p) => p.id === id))
          return (
            <Collapsible
              key={g.id || gIdx}
              title={g.name || t('Groupe sans nom')}
              subtitle={members.length ? members.map(nameOf).join(' → ') : t('aucun membre')}
              defaultOpen={!g.name || members.length === 0}
              headerRight={
                <button
                  type="button"
                  onClick={() => removeFromArray('groups', gIdx)}
                  className="persona-btn"
                >
                  {t('Supprimer')}
                </button>
              }
            >
              <Field label={t('Nom du groupe')}>
                <input
                  value={g.name}
                  onChange={(e) => set(`groups.${gIdx}.name`, e.target.value)}
                  placeholder={t("ex. L'équipage")}
                  className="input"
                />
              </Field>

              {/* Membres + ordre de parole */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-lira-muted">
                  {t("Membres (l'ordre = ordre de réponse)")}
                </p>

                {/* Membres sélectionnés, ordonnés */}
                {members.length > 0 && (
                  <div className="space-y-1">
                    {members.map((id, i) => (
                      <div
                        key={id}
                        className="flex items-center gap-2 rounded-lg border border-lira-border bg-lira-panel/50 px-2 py-1"
                      >
                        <span className="w-5 text-center text-xs text-lira-muted">{i + 1}</span>
                        <span className="flex-1 text-sm text-lira-text">{nameOf(id)}</span>
                        <button
                          type="button"
                          onClick={() => move(gIdx, i, -1)}
                          disabled={i === 0}
                          className="px-1.5 text-lira-muted hover:text-lira-accent disabled:opacity-30"
                          title={t('Monter')}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => move(gIdx, i, 1)}
                          disabled={i === members.length - 1}
                          className="px-1.5 text-lira-muted hover:text-lira-accent disabled:opacity-30"
                          title={t('Descendre')}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMember(gIdx, id)}
                          className="px-1.5 text-lira-muted hover:text-red-400"
                          title={t('Retirer')}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Personas disponibles à ajouter */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {personas
                    .filter((p) => !(g.memberIds || []).includes(p.id))
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleMember(gIdx, p.id)}
                        className="rounded-full border border-lira-border bg-lira-panel px-3 py-1 text-xs text-lira-text hover:border-lira-accent hover:text-lira-accent"
                      >
                        + {p.name}
                      </button>
                    ))}
                </div>
              </div>
            </Collapsible>
          )
        })}

        {personas.length >= 2 && (
          <button type="button" onClick={addGroup} className="persona-btn">
            {t('+ Nouveau groupe')}
          </button>
        )}

        <p className="text-xs text-lira-muted">
          {t('Dans le Chat, sélectionne le groupe dans le menu déroulant en haut (rubrique « Groupes »). À chaque message, chaque membre répond à son tour. Tu peux aussi faire parler un membre précis avec les boutons sous la saisie.')}
        </p>
      </Section>

      <SaveBar onSave={save} saved={saved} />
    </ScreenShell>
  )
}
