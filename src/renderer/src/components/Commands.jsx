import { useState, useRef } from 'react'
import { useDraft, ScreenShell, SaveBar, Section, Collapsible } from './settingsUI.jsx'
import { useT } from '../lib/i18n.js'

// Convertit un événement clavier en syntaxe SendKeys de Windows.
// Modificateurs : ^ = Ctrl, % = Alt, + = Maj. Ex : Alt+F5 -> "%{F5}".
const SENDKEYS_SPECIAL = {
  Enter: '{ENTER}', Escape: '{ESC}', ' ': '{SPACE}', Tab: '{TAB}', Backspace: '{BACKSPACE}',
  Delete: '{DELETE}', ArrowUp: '{UP}', ArrowDown: '{DOWN}', ArrowLeft: '{LEFT}', ArrowRight: '{RIGHT}',
  Home: '{HOME}', End: '{END}', PageUp: '{PGUP}', PageDown: '{PGDN}', Insert: '{INSERT}'
}
function eventToSendKeys(e) {
  let prefix = ''
  if (e.ctrlKey) prefix += '^'
  if (e.altKey) prefix += '%'
  if (e.shiftKey) prefix += '+'
  const k = e.key
  let main
  if (/^F\d{1,2}$/.test(k)) main = `{${k}}`
  else if (SENDKEYS_SPECIAL[k]) main = SENDKEYS_SPECIAL[k]
  else if (k.length === 1) {
    // Caractères spéciaux SendKeys à protéger entre accolades.
    main = '+^%~(){}[]'.includes(k) ? `{${k}}` : k.toLowerCase()
  }
  return main ? prefix + main : null
}

const ACTION_TYPES = [
  { id: 'text', label: 'Envoyer un texte à l\'IA' },
  { id: 'tool', label: 'Déclencher un outil (lumières, musique…)' },
  { id: 'url', label: 'Ouvrir une URL' },
  { id: 'app', label: 'Ouvrir une appli / un fichier' },
  { id: 'key', label: 'Raccourci clavier (Windows)' }
]

// Outils déclenchables directement (sans passer par l'IA), avec un exemple d'args.
const TOOL_PRESETS = [
  {
    tool: 'control_lights',
    label: 'Lumières (Philips Hue)',
    example: '{"action":"set","target":"all","color":"rouge","effect":"flash"}'
  },
  {
    tool: 'home_assistant',
    label: 'Domotique (Home Assistant)',
    example: '{"action":"control","target":"salon","on":true,"color":"rouge"}'
  },
  {
    tool: 'spotify_control',
    label: 'Spotify',
    example: '{"action":"search_play","query":"musique épique"}'
  }
]

const PLACEHOLDERS = {
  text: 'Donne-moi le statut de la flotte',
  url: 'https://uexcorp.space',
  app: 'C:\\Program Files\\…\\jeu.exe',
  key: '^+{F5}   (^=Ctrl, %=Alt, +=Maj, {F5}, {ENTER}…)'
}

export default function Commands({ settings, onSave }) {
  const t = useT()
  const { draft, set, pushArray, removeFromArray, save, saved } = useDraft(settings, onSave)
  const [testMsg, setTestMsg] = useState({})
  const [capturingIdx, setCapturingIdx] = useState(null)
  const keyCaptureRef = useRef(null)

  // Active la capture pour la commande i et donne le focus au champ.
  function beginKeyCapture(i) {
    setCapturingIdx(i)
    requestAnimationFrame(() => keyCaptureRef.current?.focus())
  }

  function onCaptureCmdKey(e, i) {
    if (capturingIdx !== i) return
    e.preventDefault()
    if (e.key === 'Escape') return setCapturingIdx(null)
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return // modificateur seul : on attend
    const sk = eventToSendKeys(e)
    if (!sk) return // touche non supportée : on attend une autre
    set(`commands.${i}.action.value`, sk)
    setCapturingIdx(null)
  }

  function addCommand() {
    pushArray('commands', {
      id: 'c-' + Date.now().toString(36),
      enabled: true,
      phrase: '',
      action: { type: 'text', value: '' }
    })
  }

  async function testCommand(cmd, i) {
    if (cmd.action.type === 'text') {
      setTestMsg((m) => ({ ...m, [i]: t('Enverrait à l\'IA : « {value} »', { value: cmd.action.value }) }))
      return
    }
    const res = await window.api.command.run(cmd.action)
    const ok = res.ok
      ? (res.output ? t('Exécuté ✓ — {output}', { output: res.output }) : t('Exécuté ✓'))
      : t('Échec : {error}', { error: res.error })
    setTestMsg((m) => ({ ...m, [i]: ok }))
  }

  return (
    <ScreenShell title={t('Commandes vocales')}>
      <Section subtitle={t("Un mot-clé déclenche une action. Dis-le (ou tape-le) dans le chat : l'IA exécute l'action au lieu de répondre.")}>
        <label className="flex items-start gap-3 rounded-lg border border-lira-border p-3">
          <input
            type="checkbox"
            checked={draft.commandsConfirm !== false}
            onChange={(e) => set('commandsConfirm', e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-lira-accent"
          />
          <span className="flex-1 text-sm text-lira-text">
            {t("L'IA confirme en personnage après une commande")}
            <span className="block text-xs text-lira-muted">
              {t("Après une action (URL, appli, raccourci), l'IA réagit brièvement dans son rôle (« Systèmes lancés, Capitaine »). Sinon, juste une petite notification discrète.")}
            </span>
            {draft.commandsConfirm !== false && (
              <span className="mt-2 flex items-center gap-2 text-xs text-lira-muted">
                {t('Longueur max (tokens) :')}
                <input
                  type="number"
                  min="20"
                  max="500"
                  value={draft.commandsConfirmTokens ?? 80}
                  onChange={(e) => set('commandsConfirmTokens', Number(e.target.value))}
                  className="input w-24 py-1"
                  onClick={(e) => e.stopPropagation()}
                />
              </span>
            )}
          </span>
        </label>

        {draft.commands.length === 0 && (
          <p className="text-xs text-lira-muted">{t('Aucune commande. Ajoute-en une ci-dessous.')}</p>
        )}

        {draft.commands.map((cmd, i) => (
          <Collapsible
            key={cmd.id || i}
            title={cmd.phrase || t('Commande sans mot-clé')}
            defaultOpen={!cmd.phrase}
            headerRight={
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={cmd.enabled}
                  onChange={(e) => set(`commands.${i}.enabled`, e.target.checked)}
                  className="h-4 w-4 accent-lira-accent"
                  title={t('Activer cette commande')}
                />
                <button type="button" onClick={() => removeFromArray('commands', i)} className="persona-btn">
                  {t('Supprimer')}
                </button>
              </div>
            }
          >
            <input
              value={cmd.phrase}
              onChange={(e) => set(`commands.${i}.phrase`, e.target.value)}
              placeholder={t('Mot-clé déclencheur (ex. LIRA status)')}
              className="input"
            />

            <div className="flex flex-wrap gap-2">
              <select
                value={cmd.action.type}
                onChange={(e) => set(`commands.${i}.action.type`, e.target.value)}
                className="input w-64"
              >
                {ACTION_TYPES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {t(a.label)}
                  </option>
                ))}
              </select>
              {cmd.action.type === 'tool' ? (
                <div className="flex flex-1 flex-col gap-2">
                  <select
                    value={cmd.action.tool || ''}
                    onChange={(e) => {
                      set(`commands.${i}.action.tool`, e.target.value)
                      const p = TOOL_PRESETS.find((tp) => tp.tool === e.target.value)
                      if (p && !cmd.action.args) set(`commands.${i}.action.args`, p.example)
                    }}
                    className="input"
                  >
                    <option value="" disabled>
                      {t('— Choisir un outil —')}
                    </option>
                    {TOOL_PRESETS.map((tp) => (
                      <option key={tp.tool} value={tp.tool}>
                        {t(tp.label)}
                      </option>
                    ))}
                  </select>
                  <textarea
                    value={cmd.action.args || ''}
                    onChange={(e) => set(`commands.${i}.action.args`, e.target.value)}
                    rows={2}
                    placeholder={t('Arguments JSON, ex. {example}', { example: '{"action":"set","color":"rouge","effect":"flash"}' })}
                    className="input resize-y font-mono text-xs"
                  />
                </div>
              ) : cmd.action.type === 'key' ? (
                <div className="flex flex-1 gap-2">
                  <input
                    ref={capturingIdx === i ? keyCaptureRef : null}
                    readOnly={capturingIdx === i}
                    value={capturingIdx === i ? t('Appuie sur une touche ou combinaison…') : cmd.action.value}
                    onKeyDown={(e) => onCaptureCmdKey(e, i)}
                    onChange={(e) => set(`commands.${i}.action.value`, e.target.value)}
                    onBlur={() => setCapturingIdx((idx) => (idx === i ? null : idx))}
                    placeholder={t(PLACEHOLDERS.key)}
                    className={`input flex-1 ${capturingIdx === i ? 'border-lira-accent text-lira-accent' : ''}`}
                  />
                  <button type="button" onClick={() => beginKeyCapture(i)} className="persona-btn">
                    {t('🎹 Capturer')}
                  </button>
                </div>
              ) : (
                <input
                  value={cmd.action.value}
                  onChange={(e) => set(`commands.${i}.action.value`, e.target.value)}
                  placeholder={t(PLACEHOLDERS[cmd.action.type])}
                  className="input flex-1"
                />
              )}
            </div>

            <div className="flex items-center gap-3">
              <button type="button" onClick={() => testCommand(cmd, i)} className="persona-btn">
                {t('▶ Tester')}
              </button>
              {testMsg[i] && <span className="text-xs text-lira-muted">{testMsg[i]}</span>}
            </div>
          </Collapsible>
        ))}

        <button type="button" onClick={addCommand} className="persona-btn">
          {t('+ Nouvelle commande')}
        </button>

        <p className="text-xs text-lira-muted">
          {t('Astuce : la commande se déclenche si ta phrase est exactement le mot-clé, ou commence par lui. Les raccourcis clavier sont envoyés à la fenêtre active (peuvent ne pas marcher dans tous les jeux).')}
        </p>
      </Section>

      <SaveBar onSave={save} saved={saved} />
    </ScreenShell>
  )
}
