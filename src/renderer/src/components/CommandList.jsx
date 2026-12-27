import { micKeyLabel } from '../lib/micKey.js'
import { useMemo, useState } from 'react'
import { actionName, moreActions, moreGroups, readyActions, readyPhrases, suggestedAction } from '../../../shared/readyCommands.js'
import { micButton } from '../lib/micButton.js'
import { micLabel, micReady } from '../lib/dictation.js'
import MicMeter from './MicMeter.jsx'
import { useT } from '../lib/i18n.js'

const plain = (value) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '')

// Une ligne par commande du jeu : sa phrase et son bouton, au même endroit.
export default function CommandList({
  settings,
  rows,
  on,
  live,
  connected,
  catalog,
  phase,
  message,
  heard,
  toggle,
  level,
  cancel,
  turnOn,
  turnOff,
  off,
  setOff,
  extra,
  setExtra,
  rename,
  buttons,
  onDetails,
  onMicSettings,
  onWindowsMic
}) {
  const t = useT()
  const { stt, language } = settings
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const lines = useMemo(() => {
    const spoken = new Map(rows.map((row) => [row.action, row]))
    const known = new Set([...spoken.keys(), ...buttons.list.map((b) => b.action).filter(Boolean)])
    for (const action of [...readyActions, ...off]) if (!connected || catalog.has(action)) known.add(action)
    for (const action of extra) known.add(action)
    return [...known].map((action) => ({
      action,
      name: actionName(action, language),
      row: spoken.get(action),
      links: buttons.list.filter((b) => b.action === action)
    }))
  }, [rows, buttons.list, off, extra, connected, language, catalog.size])
  const shown = lines.filter(({ action, name, row, links }) =>
    plain([name, action, row?.phrase, ...(row?.aliases || []), ...links.map((b) => t.deckName(b.label))].join(' ')).includes(
      plain(search.trim())
    )
  )
  const empty = connected
    ? buttons.list
        .filter((b) => !b.action)
        .map((b) => ({ ...b, next: suggestedAction(b.label) }))
        .filter((b) => b.next && catalog.has(b.next))
    : []
  const heardName = heard && (heard.name ? actionName(heard.name, language) : t('Sans correspondance'))
  const listening = phase === 'Écoute en cours'
  return (
    <section className="command-list">
      <div className="voice-bar" data-on={live}>
        <div className="voice-bar-state">
          <strong>
            {live
              ? t('Tu peux parler')
              : on
                ? connected
                  ? t('Activation de la voix…')
                  : t('Prête · la voix s’activera avec les commandes du jeu')
                : t('Commandes vocales désactivées')}
          </strong>
          <small>
            {!micReady(stt)
              ? t('Choisis d’abord comment Lira Deck reconnaît ta voix.')
              : micLabel(stt, t) + ' · ' + (micKeyLabel(stt.globalKey, t) || t('aucune touche micro choisie'))}
          </small>
        </div>
        {!micReady(stt) && (
          <button className="secondary" onClick={onWindowsMic}>
            {t('Utiliser Windows, gratuit et sur ce PC')}
          </button>
        )}
        <button className="phrase-link" onClick={onMicSettings}>
          {t('Régler le micro')} →
        </button>
        <button
          data-sc-voice="record"
          className="secondary"
          disabled={!micReady(stt) || !on || (!stt.hold && !!phase && !listening)}
          {...micButton(stt.hold, toggle)}
        >
          {listening
            ? stt.hold
              ? t('Relâcher pour terminer')
              : t('Terminer')
            : live
              ? t('Parler au jeu')
              : t('Essayer sans envoi')}
        </button>
        {on ? (
          <button className="secondary" onClick={turnOff}>
            {t('Désactiver la voix')}
          </button>
        ) : (
          <button data-sc-voice="arm" className="primary" onClick={turnOn}>
            {t('Activer la voix')}
          </button>
        )}
      </div>
      {!on && (
        <p className="work-hint">
          {t('Les phrases ci-dessous sont déjà prêtes. Une fois la voix activée, elle le reste à chaque connexion. Rien ne part au jeu sans que tu parles au micro.')}
        </p>
      )}
      <p role="status" className="voice-heard">
        {t.message(phase || message.replace(heard?.name + ' · ', ''))}
        {heard && !phase && (
          <span>
            {t('Entendu « {text} »', { text: heard.text || '—' })} · {heardName}
          </span>
        )}
        {listening && <MicMeter level={level} />}
        {listening && (
          <button className="phrase-link" onClick={cancel}>
            {t('Annuler l’écoute')}
          </button>
        )}
      </p>
      {empty.length > 0 && (
        <div className="work-warning command-fill">
          <span>
            {t('Boutons du cockpit encore vides : {list}.', {
              list: empty.map((b) => t.deckName(b.label)).join(', ')
            })}
          </span>
          <button className="secondary" disabled={buttons.locked} onClick={() => buttons.fill(empty)}>
            {t('Les relier au jeu')}
          </button>
        </div>
      )}
      {buttons.notice && <p role="alert" className="work-warning">{t.message(buttons.notice)}</p>}
      <div className="command-tools">
        <input
          className="search-control"
          type="search"
          aria-label={t('Rechercher une commande')}
          placeholder={t('Rechercher une commande…')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          className="secondary"
          aria-expanded={adding}
          aria-controls="command-more"
          onClick={() => setAdding(!adding)}
        >
          {adding ? t('Fermer la liste') : t('Ajouter des commandes')}
        </button>
      </div>
      {adding && (
        <MoreCommands
          known={new Set(lines.map((line) => line.action))}
          catalog={catalog}
          connected={connected}
          language={language}
          onAdd={(action) => setExtra([...extra, action])}
        />
      )}
      <div className="command-rows" role="table" aria-label={t('Boutons et voix')}>
        <div role="row" className="command-row command-head">
          <span role="columnheader">{t('Commande')}</span>
          <span role="columnheader">{t('Phrase à dire')}</span>
          <span role="columnheader">{t('Bouton · {name}', { name: buttons.place })}</span>
        </div>
        {shown.map(({ action, name, row, links }) => (
          <div role="row" className="command-row" key={action} data-off={connected && !catalog.has(action)}>
            <span role="cell">
              <b title={action}>{name}</b>
              {connected && !catalog.has(action) && <small>{t('Pas proposée par le jeu en ce moment')}</small>}
            </span>
            <span role="cell">
              {editing === action ? (
                <PhraseForm
                  value={row?.phrase || ''}
                  name={name}
                  onSave={(text) => {
                    const problem = rename(row || { action }, text)
                    if (!problem) setEditing(null)
                    return problem
                  }}
                  onClose={() => setEditing(null)}
                  onDetails={() => onDetails(action)}
                />
              ) : row ? (
                <>
                  <span className="command-phrase">
                    « {row.phrase} »
                    {row.aliases?.length > 0 && <small>{t('ou')} {row.aliases.join(', ')}</small>}
                  </span>
                  <button
                    className="phrase-link"
                    aria-label={t('Modifier la phrase · {name}', { name })}
                    onClick={() => setEditing(action)}
                  >
                    {t('Modifier')}
                  </button>
                  {row.ready && (
                    <button
                      className="phrase-link"
                      aria-label={t('Retirer la phrase · {name}', { name })}
                      onClick={() =>
                        extra.includes(action) ? setExtra(extra.filter((x) => x !== action)) : setOff([...off, action])
                      }
                    >
                      {t('Retirer')}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    className="phrase-link"
                    aria-label={t('Ajouter une phrase · {name}', { name })}
                    onClick={() =>
                      off.includes(action) && readyPhrases(action).length
                        ? setOff(off.filter((x) => x !== action))
                        : moreActions.includes(action) && !extra.includes(action)
                          ? setExtra([...extra, action])
                          : setEditing(action)
                    }
                  >
                    {t('Ajouter une phrase')}
                  </button>
                  {extra.includes(action) && (
                    <button
                      className="phrase-link"
                      aria-label={t('Retirer la commande · {name}', { name })}
                      onClick={() => setExtra(extra.filter((x) => x !== action))}
                    >
                      {t('Retirer')}
                    </button>
                  )}
                </>
              )}
            </span>
            <span role="cell">
              <select
                className="input"
                aria-label={t('Bouton pour {name}', { name })}
                disabled={buttons.locked}
                value={links[0]?.id || ''}
                onChange={(e) => buttons.assign(action, e.target.value, links[0]?.id)}
              >
                <option value="">{t('Aucun bouton')}</option>
                {buttons.list
                  .filter((b) => !b.action || b.action === action)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {t.deckName(b.label) || t('Bouton {n}', { n: b.index + 1 })} · {t.deckName(b.page)}
                    </option>
                  ))}
              </select>
            </span>
          </div>
        ))}
        {!shown.length && <p className="work-hint">{t('Aucune commande trouvée.')}</p>}
      </div>
      <p className="work-hint">
        {connected
          ? t('Cette liste vient du jeu. Tu peux dire la phrase un peu autrement, par exemple « Allumer mes phares ».')
          : t('Commandes courantes. La liste exacte arrivera du jeu quand tu seras connecté.')}
      </p>
    </section>
  )
}

// Commandes prêtes à ajouter, puis le reste du catalogue quand le jeu est connecté.
function MoreCommands({ known, catalog, connected, language, onAdd }) {
  const t = useT()
  const [search, setSearch] = useState('')
  const wanted = plain(search.trim())
  const ready = new Set([...readyActions, ...moreActions])
  const groups = [
    ...moreGroups.map((group) => ({
      name: t(group.name),
      actions: group.actions.filter((action) => !connected || catalog.has(action))
    })),
    { name: t('Autres actions du jeu, sans phrase prête'), actions: [...catalog].filter((action) => !ready.has(action)) }
  ]
    .map(({ name, actions }) => ({
      name,
      items: actions
        .filter((action) => !known.has(action))
        .map((action) => ({ action, label: actionName(action, language), phrases: readyPhrases(action, language) }))
        .filter(({ action, label, phrases }) => plain([label, action, ...phrases].join(' ')).includes(wanted))
    }))
    .filter((group) => group.items.length)
  return (
    <section id="command-more" className="command-more" aria-label={t('Commandes à ajouter')}>
      <input
        className="search-control"
        type="search"
        aria-label={t('Chercher une commande à ajouter')}
        placeholder={t('Chercher une commande à ajouter…')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="command-more-list">
        {groups.map(({ name, items }) => (
          <div key={name} role="group" aria-label={name}>
            <h3>{name}</h3>
            <ul>
              {items.map(({ action, label, phrases }) => (
                <li key={action}>
                  <span>
                    <b title={action}>{label}</b>
                    <small>{phrases.length ? '« ' + phrases[0] + ' »' : t('Phrase à écrire')}</small>
                  </span>
                  <button className="secondary" aria-label={t('Ajouter · {name}', { name: label })} onClick={() => onAdd(action)}>
                    {t('Ajouter')}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!groups.length && <p className="work-hint">{t('Aucune commande à ajouter.')}</p>}
      </div>
      {!connected && (
        <p className="work-hint">
          {t('Une fois connecté, Lira Deck ne garde que les commandes proposées par le jeu et affiche ses autres actions.')}
        </p>
      )}
    </section>
  )
}

function PhraseForm({ value, name, onSave, onClose, onDetails }) {
  const t = useT()
  const [text, setText] = useState(value)
  const [problem, setProblem] = useState('')
  return (
    <form
      className="command-form"
      onSubmit={(e) => {
        e.preventDefault()
        setProblem(onSave(text))
      }}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <input
        className="input"
        autoFocus
        aria-label={t('Phrase pour {name}', { name })}
        maxLength={120}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button className="primary" disabled={!text.trim()}>{t('Enregistrer')}</button>
      <button type="button" className="phrase-link" onClick={onClose}>{t('Annuler')}</button>
      <button type="button" className="phrase-link" onClick={onDetails}>{t('Plus d’options')}</button>
      {problem && <small role="alert">{problem}</small>}
    </form>
  )
}
