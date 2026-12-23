import { Fragment, useEffect, useMemo, useState } from 'react'
import { SharedStyles } from './settingsUI.jsx'
import { effective } from '../../../shared/copilot.js'
import { readProfiles, readSlot, readDeckSlot, deckSlotKey } from '../lib/copilot.js'
import DeckVoice from './DeckVoice.jsx'
import { IconBolt, IconFuel } from './Icons.jsx'
import { useT } from '../lib/i18n.js'
import useDeckButtons from './useDeckButtons.js'

const api = window.api.starCitizen
const tabs = [
  ['all', 'Mes commandes', IconBolt],
  ['buttons', 'Boutons du cockpit', IconFuel],
  ['voice', 'Voix du jeu', IconBolt]
]
const kinds = {
  key: 'Poussoir',
  dial: 'Molette',
  selector: 'Sélecteur',
  guard: 'Capot',
  lever: 'Levier',
  lamp: 'Voyant'
}
const valid = (name) => /^[a-z0-9_][a-z0-9_.:-]{0,159}$/i.test(name)
const normal = (value) => value.trim().toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '')

// Le même module est servi par Vite et chargé depuis les fichiers locaux du Deck.
const loadDeck = () => import(/* @vite-ignore */ new URL('deck/profiles.js', document.baseURI).href)

export default function CommandCenter({ settings, visible, entry, onVoice, onCockpit, onVoiceSettings, onMicSettings, onWindowsMic }) {
  const t = useT()
  const [tab, setTab] = useState('all')
  const [slot, setSlot] = useState(readDeckSlot)
  // `opened` change pour rouvrir l'éditeur de phrases sur une action ou un poste.
  const [phrase, setPhrase] = useState({ opened: 0 })
  const [state, setState] = useState({})
  const [notice, setNotice] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [deck, setDeck] = useState(null)
  useEffect(() => {
    loadDeck()
      .then(setDeck)
      .catch(() => setNotice(t('Profils du Deck indisponibles.')))
  }, [])
  useEffect(() => {
    let timer,
      active = true
    async function refresh() {
      const next = await api.voiceState().catch(() => ({}))
      if (!active) return
      setState(next)
      timer = setTimeout(refresh, visible ? 350 : 1000)
    }
    refresh()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [visible])
  useEffect(() => onVoice(!!state.voiceActive), [state.voiceActive])
  const editingDeck = !!state.editingSlots?.includes(slot)
  const buttons = useDeckButtons({ deck, slot, controls: state.controls, locked: editingDeck, active: visible && tab === 'all' })
  const connected = !state.simulation && state.status === 'Flux actif'
  const controls = state.controls
  async function authorize() {
    setWaiting(true)
    try {
      const message = controls ? await api.lock() : await api.enable()
      setNotice(typeof message === 'string' ? message : '')
      setState(await api.voiceState())
    } catch {
      setNotice(t('Impossible de modifier l’autorisation. Vérifie la connexion au jeu.'))
    } finally {
      setWaiting(false)
    }
  }
  function openPhrase(slot, action) {
    setPhrase(({ opened }) => ({ opened: opened + 1, slot, action }))
  }
  useEffect(() => {
    if (!entry) return
    setTab(entry.tab)
    setSlot(entry.slot || readDeckSlot())
    // Rouvrir l'éditeur couperait une voix du jeu déjà active.
    if (entry.tab === 'voice' && entry.slot && !state.voiceActive) openPhrase(entry.slot)
  }, [entry])
  function changeTab(next, id = '') {
    if (next === tab) return
    if (id) openPhrase(slot, id)
    setNotice('')
    setTab(next)
    document.querySelector('.command-center')?.scrollTo(0, 0)
  }
  return (
    <section className="work-area command-center">
      <SharedStyles />
      <div className="work-content">
        <div className="work-head">
          <div>
            <h1>{t('Boutons et voix')}</h1>
          </div>
          <div className="session-controls">
            {tab === 'voice' && (
              <button className="phrase-link" onClick={onVoiceSettings}>
                {t('Réglages de la voix')} →
              </button>
            )}
            <span className={'signal ' + (controls ? 'online' : connected ? 'waiting' : '')}>
              {controls
                ? t('Commandes actives')
                : connected
                  ? t('Jeu connecté')
                  : state.simulation
                    ? t('Démonstration')
                    : t('Hors jeu')}
            </span>
            {connected ? (
              <button
                className="secondary"
                data-sc-enable=""
                disabled={waiting || state.actionsPending}
                onClick={authorize}
              >
                {controls
                  ? t('Verrouiller les commandes')
                  : state.actionsPending
                    ? t('Activation…')
                    : t('Activer les commandes')}
              </button>
            ) : (
              <button className="secondary" onClick={onCockpit}>
                {t('Connexion au jeu')} ↗
              </button>
            )}
          </div>
        </div>
        <nav className="work-tabs" aria-label={t('Type de commande')}>
          {tabs.map(([key, label, Icon], i) => (
            <Fragment key={key}>
              {i === 1 && <small>{t('Réglages détaillés')}</small>}
              <button aria-pressed={tab === key} className={i ? 'advanced' : ''} onClick={() => changeTab(key)}>
                <Icon />
                {t(label)}
              </button>
            </Fragment>
          ))}
        </nav>
        {notice && (
          <p role="alert" className="work-warning">
            {t.message(notice)}
          </p>
        )}
        {deck && visible && tab !== 'all' && (
          <div hidden={tab !== 'buttons'}>
            <Assignments
              visible={tab === 'buttons'}
              key={slot}
              deck={deck}
              state={state}
              slot={slot}
              changeSlot={(n) => {
                localStorage.setItem(deckSlotKey, n)
                setSlot(n)
              }}
              voice={(id) => changeTab('voice', id)}
            />
          </div>
        )}
        <div hidden={tab === 'buttons'}>
          <DeckVoice
            key={phrase.opened}
            settings={settings}
            initialAction={phrase.action}
            initialSlot={phrase.slot}
            model={state.model}
            controls={controls}
            active={state.voiceActive}
            simple={tab === 'all'}
            locked={!!state.editingSlots?.length}
            buttons={buttons}
            onDetails={(id) => changeTab('voice', id)}
            onMicSettings={onMicSettings}
            onWindowsMic={onWindowsMic}
          />
        </div>
      </div>
    </section>
  )
}

function Assignments({ state, slot, changeSlot, voice, deck, visible }) {
  const t = useT()
  const store = useMemo(() => deck.profileStore(slot), [slot, deck])
  const key = store.bookKey
  function read() {
    try {
      const book = store.bookFor({ strict: true })
      return { book, raw: localStorage.getItem(key) }
    } catch {
      return { book: null }
    }
  }
  const [source, setSource] = useState(read)
  const { book } = source
  const [index, setIndex] = useState(book?.active)
  const [page, setPage] = useState(() => deck.lastProfilePage(book?.entries[index]))
  const [selected, setSelected] = useState(0)
  const [draft, setDraft] = useState(null)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const profiles = useMemo(readProfiles, [visible])
  const phrases = useMemo(() => effective(profiles, slot, state.model), [profiles, slot, state.model])
  const assigned = (button) => deck.targets(button).filter(([, target]) => target?.gameAction)
  const matches = (button) =>
    normal([button.label, t.deckName(button.label), ...assigned(button).map(([, v]) => v.gameAction)].join(' ')).includes(
      normal(search)
    )
  useEffect(() => {
    function refresh(e) {
      if (e.key !== key && e.key !== null) return
      const next = read()
      // Suivre un changement de profil actif sans abandonner un brouillon
      // ou déloger la sélection volontaire d’un autre profil.
      if (
        !draft &&
        book && next.book &&
        index === book.active &&
        book.entries[index].localId !== next.book.entries[next.book.active].localId
      ) {
        setSource(next)
        setIndex(next.book.active)
        applyPage(deck.lastProfilePage(next.book.entries[next.book.active]))
        return
      }
      const position = deck.selectionAfterSave(book, next.book, { index, page, selected })
      const before = book?.entries[index].layout.pages[page][selected]
      const after = next.book?.entries[position.index].layout.pages[position.page][position.selected]
      setSource(next)
      setIndex(position.index)
      setPage(position.page)
      setSelected(position.selected)
      if (!position.matched || (matches(before) && !matches(after))) setSearch('')
      // Garder le brouillon uniquement si le même bouton et ses affectations sont intacts.
      const unchanged =
        position.matched &&
        before.mechanism === after.mechanism &&
        before.steps === after.steps &&
        deck
          .targets(before)
          .every(([, target], i) => target?.gameAction === deck.targets(after)[i][1]?.gameAction)
      if (!unchanged) setDraft(null)
      setMessage(
        !position.matched && before
          ? t('Sélection supprimée dans le cockpit. Vérifie le nouvel élément.')
          : draft && !unchanged
            ? t('Affectation modifiée dans le cockpit. Brouillon annulé.')
            : t('Profil actualisé depuis le cockpit.')
      )
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [key, book, index, page, selected, search, draft])
  if (!book)
    return (
      <div role="alert" className="work-warning">
        {t('Le profil du cockpit {slot} est illisible. Aucun changement enregistré.', { slot })}
        <button className="undo" onClick={() => changeSlot(slot === 1 ? 2 : 1)}>
          {t('Changer de cockpit')}
        </button>
      </div>
    )
  const layout = book.entries[index].layout
  const rows = layout.pages[page]
  const detail = layout.details[page]
  const item = rows[selected]
  const choices = item ? deck.targets(item) : []
  const offered = state.controls?.actions || []
  const editing = state.editingSlots?.includes(slot)
  const current = choices.map(([, target]) => target?.gameAction || '')
  const values = draft || current
  const dirty = values.some((v, i) => current[i] !== v.trim())
  const filtered = rows.map((b, i) => ({ b, i })).filter(({ b }) => matches(b))
  const count = rows.filter((b) => assigned(b).length > 0).length
  function updateField(i, value) {
    setDraft(values.map((v, j) => (j === i ? value : v)))
    setMessage('')
  }
  function select(i) {
    setSelected(i)
    setDraft(null)
    setMessage('')
  }
  function applyPage(n) {
    setPage(n)
    select(0)
    setSearch('')
  }
  async function save() {
    if (!dirty || saving || editing) return
    setSaving(true)
    try {
      const latest = await api.voiceState()
      if (latest.editingSlots?.includes(slot))
        throw Error(t('Termine l’édition dans le Deck avant de sauvegarder.'))
      if (localStorage.getItem(key) !== source.raw)
        throw Error(t('Le profil a changé. Rouvre la rubrique avant de modifier ce bouton.'))
      const next = structuredClone(book)
      const button = next.entries[index].layout.pages[page][selected]
      const links = deck.targets(button)
      values.forEach((value, i) => {
        const id = value.trim()
        if (id === current[i]) return
        if (id && (!valid(id) || (latest.controls && !latest.controls.actions.some((a) => a.name === id))))
          throw Error(t('Choisis une action du catalogue ou, hors jeu, un identifiant API valide.'))
        let target = links[i][1]
        if (!target && button.mechanism === 'dial') target = button.minus = {}
        if (!target && button.mechanism === 'selector') {
          button.positions ??= []
          target = button.positions[i] = {}
        }
        delete target.hold
        if (id) target.gameAction = id
        else delete target.gameAction
      })
      const raw = JSON.stringify(next)
      localStorage.setItem(key, raw)
      setSource({ book: next, raw })
      setDraft(null)
      setMessage(t('Affectation enregistrée · aucun envoi au jeu'))
    } catch (error) {
      setMessage(error.message || t('Enregistrement impossible.'))
    } finally {
      setSaving(false)
    }
  }
  return (
    <>
      <div className="work-filters">
        <label>
          Cockpit
          <select
            aria-label={t('Cockpit à configurer')}
            value={slot}
            disabled={saving}
            onChange={(e) => changeSlot(+e.target.value)}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <option key={i} value={i + 1}>
                Cockpit {i + 1}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('Profil commun aux deux modes')}
          <select
            aria-label={t('Profil du Deck')}
            value={index}
            disabled={saving}
            onChange={(e) => {
              setIndex(+e.target.value)
              applyPage(deck.lastProfilePage(book.entries[+e.target.value]))
            }}
          >
            {book.entries.map((entry, i) => (
              <option value={i} key={i}>
                {t.deckName(entry.name)}{i === book.active ? ' · ' + t('actif') : ''}
                {entry.model || entry.autoShip ? ' · ' + (entry.model || entry.autoShip) : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          Page
          <select
            aria-label={t('Page à configurer')}
            value={page}
            disabled={saving}
            onChange={(e) => applyPage(+e.target.value)}
          >
            {layout.details.map((d, i) => (
              <option value={i} key={i}>
                {i + 1} · {t.deckName(d.name)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {editing && (
        <p className="work-warning">{t('Modification en cours. Termine-la pour enregistrer ici.')}</p>
      )}
      <div className="bindings">
        <div className="binding-list">
          <div className="hub-section">
            <h2>{t('Boutons')}</h2>
            <span>
              {t('{count} / {total} affectés', { count, total: rows.length })}
            </span>
          </div>
          <input
            className="search-control"
            type="search"
            aria-label={t('Rechercher un bouton')}
            placeholder={t('Rechercher un bouton ou une action…')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {filtered.map(({ b, i }) => {
            const names = assigned(b).map(([, v]) => v.gameAction)
            return (
              <button
                key={b.localId}
                className="binding-item"
                aria-pressed={selected === i}
                disabled={saving}
                onClick={() => select(i)}
              >
                <Glyph deck={deck} symbol={b.symbol} />
                <span>
                  <b>{t.deckName(b.label) || t('Bouton {n}', { n: i + 1 })}</b>
                  <small>
                    {detail.hidden?.includes(i) ? t('Masqué') + ' · ' : ''}
                    {b.mechanism === 'lamp' ? t('Voyant seul') : names.join(' / ') || t('À définir')}
                  </small>
                </span>
                <span aria-hidden="true">›</span>
              </button>
            )
          })}
          {!filtered.length && <p className="work-hint">{t('Aucun bouton trouvé sur cette page.')}</p>}
        </div>
        <div className="binding-editor">
          {item ? (
            <>
              <div className="binding-title">
                <Glyph deck={deck} symbol={item.symbol} />
                <div>
                  <p className="eyebrow">
                    {t(kinds[item.mechanism] || 'Poussoir')} · {t.deckName(detail.name)}
                  </p>
                  <h2>{t.deckName(item.label) || t('Bouton {n}', { n: selected + 1 })}</h2>
                </div>
              </div>
              {choices.length ? (
                <>
                  <datalist id="action-catalog">
                    {offered.map((a) => (
                      <option key={a.name} value={a.name}>
                        {t.message(a.group)}
                      </option>
                    ))}
                  </datalist>
                  {choices.map(([suffix], i) => {
                    const id = values[i].trim()
                    const phrase = phrases.find((r) => r.action === id)
                    return (
                      <div key={i} className="binding-field">
                        <label>
                          {t('Action du jeu')}{suffix ? ' · ' + t.message(suffix) : ''}
                          <div className="binding-input">
                            <input
                              value={values[i]}
                              list="action-catalog"
                              aria-label={t('Action du jeu') + (suffix ? ' · ' + t.message(suffix) : '')}
                              placeholder={
                                offered.length ? t('Rechercher dans le catalogue') : t('Identifiant API')
                              }
                              maxLength={160}
                              disabled={saving}
                              onChange={(e) => updateField(i, e.target.value)}
                            />
                            {id && (
                              <button
                                type="button"
                                disabled={saving}
                                aria-label={t('Effacer l’affectation {suffix}', { suffix: t.message(suffix) })}
                                onClick={() => updateField(i, '')}
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </label>
                        {id && offered.length > 0 && !offered.some((a) => a.name === id) && (
                          <p className="work-warning">{t('Indisponible dans cette session.')}</p>
                        )}
                        {id && !dirty && (
                          <button className="phrase-link" onClick={() => voice(id)}>
                            {phrase ? t('« {text} »', { text: phrase.phrase }) : t('Ajouter une phrase vocale')} ↗
                          </button>
                        )}
                      </div>
                    )
                  })}
                  <p className="work-hint">
                    {offered.length
                      ? t('{count} actions proposées par Star Citizen. Enregistrer ne déclenche aucune action.', { count: offered.length })
                      : t('Tu peux préparer ces boutons hors jeu avec un identifiant connu. Connecte le jeu et active les commandes pour accéder au catalogue.')}
                  </p>
                  <button className="primary" disabled={!dirty || saving || editing} onClick={save}>
                    {t('Enregistrer l’affectation')}
                  </button>
                  {dirty && (
                    <button className="undo" disabled={saving} onClick={() => select(selected)}>
                      {t('Annuler')}
                    </button>
                  )}
                </>
              ) : (
                <p className="work-hint">
                  {t('Ce voyant indique un état du jeu. Pour le transformer en bouton, modifie la disposition dans le Deck.')}
                </p>
              )}
            </>
          ) : (
            <p>{t('Cette page ne contient pas de boutons.')}</p>
          )}
          <p role="status">{message}</p>
        </div>
      </div>
    </>
  )
}
function Glyph({ deck, symbol }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={deck.paths[symbol] || deck.paths.system} />
    </svg>
  )
}
