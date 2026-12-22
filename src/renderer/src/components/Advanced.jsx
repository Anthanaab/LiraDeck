import { useState } from 'react'
import { useDraft, ScreenShell, SaveBar, Collapsible, Field } from './settingsUI.jsx'
import { applyRegex } from '../lib/regex.js'
import { useT } from '../lib/i18n.js'

export default function Advanced({ settings, onSave, embedded }) {
  const t = useT()
  const { draft, set, pushArray, removeFromArray, saving } = useDraft(settings, onSave)
  const [test, setTest] = useState({})

  function addQuickReply() {
    pushArray('quickReplies', {
      id: 'q-' + Date.now().toString(36),
      label: '',
      message: '',
      send: true,
      target: 'new' // new | user | ai
    })
  }

  function addRegex() {
    pushArray('regexRules', {
      id: 'r-' + Date.now().toString(36),
      name: '',
      enabled: true,
      find: '',
      flags: 'g',
      replace: '',
      targets: { user: false, ai: true },
      affects: { display: true, prompt: false }
    })
  }

  function runTest(rule, i) {
    const sample = test[i]?.input ?? ''
    const role = rule.targets.user && !rule.targets.ai ? 'user' : 'assistant'
    const out = applyRegex(sample, role, 'display', [{ ...rule, enabled: true, affects: { display: true } }])
    setTest((t) => ({ ...t, [i]: { ...t[i], output: out } }))
  }

  return (
    <ScreenShell title={t('Avancé')} embedded={embedded}>
      {/* Quick Replies */}
      <Collapsible
        title={t('Réponses rapides')}
        subtitle={t('Des boutons au-dessus de la zone de saisie pour tes prompts récurrents.')}
        defaultOpen={draft.quickReplies.length > 0}
      >
        {draft.quickReplies.length === 0 && (
          <p className="text-xs text-lira-muted">{t('Aucune réponse rapide. Ajoute-en une.')}</p>
        )}
        {draft.quickReplies.map((qr, i) => (
          <Collapsible
            key={qr.id || i}
            title={qr.label || t('Réponse rapide')}
            defaultOpen={!qr.label}
            headerRight={
              <button type="button" onClick={() => removeFromArray('quickReplies', i)} className="persona-btn">
                {t('Supprimer')}
              </button>
            }
          >
            <input
              value={qr.label}
              onChange={(e) => set(`quickReplies.${i}.label`, e.target.value)}
              placeholder={t('Libellé du bouton (ex. Statut flotte)')}
              className="input"
            />
            <textarea
              value={qr.message}
              onChange={(e) => set(`quickReplies.${i}.message`, e.target.value)}
              rows={2}
              placeholder={
                (qr.target || 'new') === 'new'
                  ? t('Message envoyé (ou inséré) quand on clique')
                  : t('Modèle — utilise {{msg}} pour le message ciblé. Ex. « Traduis en anglais : {{msg}} »')
              }
              className="input resize-y"
            />
            <Field label={t("S'applique à")}>
              <select
                value={qr.target || 'new'}
                onChange={(e) => set(`quickReplies.${i}.target`, e.target.value)}
                className="input"
              >
                <option value="new">{t('Nouveau message (envoie le texte tel quel)')}</option>
                <option value="user">{t('Le dernier message utilisateur ({{msg}})')}</option>
                <option value="ai">{t("La dernière réponse de l'IA ({{msg}})")}</option>
              </select>
            </Field>
            <label className="flex items-center gap-2 text-xs text-lira-muted">
              <input
                type="checkbox"
                checked={qr.send !== false}
                onChange={(e) => set(`quickReplies.${i}.send`, e.target.checked)}
                className="h-3.5 w-3.5 accent-lira-accent"
              />
              {t('Envoyer directement (sinon : insère dans la zone de saisie)')}
            </label>
            <p className="text-xs text-lira-muted">
              {t('Placeholders :')} <span className="font-mono">{'{{msg}}'}</span> ({t('message ciblé')}),{' '}
              <span className="font-mono">{'{{user}}'}</span>, <span className="font-mono">{'{{char}}'}</span>.
            </p>
          </Collapsible>
        ))}
        <button type="button" onClick={addQuickReply} className="persona-btn">
          {t('+ Nouvelle réponse rapide')}
        </button>
      </Collapsible>

      {/* Regex */}
      <Collapsible
        title={t('Règles Regex')}
        subtitle={t("Rechercher/remplacer. « Affichage » change ce que tu vois ; « Contexte » change ce qui part à l'IA.")}
        defaultOpen={draft.regexRules.length > 0}
      >
        {draft.regexRules.length === 0 && (
          <p className="text-xs text-lira-muted">{t('Aucune règle. Ajoute-en une.')}</p>
        )}
        {draft.regexRules.map((rule, i) => (
          <Collapsible
            key={rule.id || i}
            title={rule.name || t('Règle sans nom')}
            defaultOpen={!rule.name}
            headerRight={
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={(e) => set(`regexRules.${i}.enabled`, e.target.checked)}
                  className="h-4 w-4 accent-lira-accent"
                  title={t('Activer cette règle')}
                />
                <button type="button" onClick={() => removeFromArray('regexRules', i)} className="persona-btn">
                  {t('Supprimer')}
                </button>
              </div>
            }
          >
            <input
              value={rule.name}
              onChange={(e) => set(`regexRules.${i}.name`, e.target.value)}
              placeholder={t('Nom de la règle')}
              className="input"
            />

            <div className="flex gap-2">
              <input
                value={rule.find}
                onChange={(e) => set(`regexRules.${i}.find`, e.target.value)}
                placeholder={t('Motif (regex), ex. <think>[\\s\\S]*?</think>')}
                className="input flex-1 font-mono"
              />
              <input
                value={rule.flags}
                onChange={(e) => set(`regexRules.${i}.flags`, e.target.value)}
                placeholder="flags"
                className="input w-20 font-mono"
                title={t('Flags regex (g, i, m, s…)')}
              />
            </div>
            <input
              value={rule.replace}
              onChange={(e) => set(`regexRules.${i}.replace`, e.target.value)}
              placeholder={t('Remplacement (vide = supprime ; $1, $2 pour les groupes)')}
              className="input font-mono"
            />

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-lira-muted">
              <span className="font-medium">{t('Source :')}</span>
              <Check label={t('Message utilisateur')} v={rule.targets.user} on={(c) => set(`regexRules.${i}.targets.user`, c)} />
              <Check label={t("Réponse de l'IA")} v={rule.targets.ai} on={(c) => set(`regexRules.${i}.targets.ai`, c)} />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-lira-muted">
              <span className="font-medium">{t('Applique à :')}</span>
              <Check label={t('Affichage')} v={rule.affects.display} on={(c) => set(`regexRules.${i}.affects.display`, c)} />
              <Check label={t("Contexte envoyé à l'IA")} v={rule.affects.prompt} on={(c) => set(`regexRules.${i}.affects.prompt`, c)} />
            </div>

            {/* Test rapide */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={test[i]?.input ?? ''}
                onChange={(e) => setTest((t) => ({ ...t, [i]: { ...t[i], input: e.target.value } }))}
                placeholder={t('Texte de test…')}
                className="input flex-1"
              />
              <button type="button" onClick={() => runTest(rule, i)} className="persona-btn">
                {t('Tester')}
              </button>
            </div>
            {test[i]?.output !== undefined && (
              <div className="rounded-lg border border-lira-border bg-lira-bg px-3 py-2 text-xs">
                <span className="text-lira-muted">{t('Résultat : ')}</span>
                <span className="whitespace-pre-wrap text-lira-text">« {test[i].output} »</span>
              </div>
            )}
          </Collapsible>
        ))}
        <button type="button" onClick={addRegex} className="persona-btn">
          {t('+ Nouvelle règle')}
        </button>
      </Collapsible>

      <SaveBar {...saving} />
    </ScreenShell>
  )
}

function Check({ label, v, on }) {
  return (
    <label className="flex items-center gap-1.5">
      <input type="checkbox" checked={!!v} onChange={(e) => on(e.target.checked)} className="h-3.5 w-3.5 accent-lira-accent" />
      {label}
    </label>
  )
}
