import { useEffect, useMemo, useRef, useState } from 'react'
import DesignStudio from './DesignStudio.jsx'
import './Boards.css'
import { Preview } from './BoardImage.jsx'
import { useT } from '../lib/i18n.js'

const api = window.api.starCitizen
const library = import(/* @vite-ignore */ new URL('deck/boards.js', document.baseURI).href)

// Recherche sans accent, tiret ni majuscule.
const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\p{M}’'.-]/gu, '')
    .toLowerCase()
    .trim()

function BoardDialog({ lib, board, boards, opened, model, close, run }) {
  const t = useT()
  const dialog = useRef(null)
  const [models] = useState(() => (board ? [] : lib.boardModels()))
  const [choice, choose] = useState(models[0]?.catalogId)
  const [name, setName] = useState(board ? t.deckName(board.name) : '')
  const [theme, setTheme] = useState(board?.theme || 'auto')
  const [ships, setShips] = useState(board?.ships || [])
  const free = lib.freeScreen(opened)
  const [slot, setSlot] = useState(1)
  const source = models.find((item) => item.catalogId === choice)
  // Le vaisseau en vol figure dans la liste, même s’il n’est pas dans les modèles connus.
  const current = model && (lib.shipName(model.name, model.id) || model.name || model.id)
  // Les vaisseaux déjà choisis restent en tête, sans sauter quand on coche dans la liste.
  const [chosen] = useState(ships)
  const [search, setSearch] = useState('')
  // Vaisseaux déjà pilotés, plus récents que la liste livrée.
  const [seen, setSeen] = useState([])
  useEffect(() => {
    api.seenShips().then(setSeen, () => {})
  }, [current])
  const first = [...new Set([...(current ? [current] : []), ...chosen])]
  const words = plain(search).split(' ').filter(Boolean)
  const groups = [['', first], [t('Ajoutés en vol'), seen], ...lib.fleet]
    .map(([maker, names], i) => [maker, i ? names.filter((name) => !first.includes(name)) : names])
    .map(([maker, names]) => [maker, names.filter((name) => words.every((word) => plain(name).includes(word)))])
    .filter(([, names]) => names.length)
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  function submit(event) {
    event.preventDefault()
    // Un nom d’origine affiché en anglais reste enregistré en français.
    const typed = name.trim()
    if (board)
      return run(() =>
        lib.editBoard(board, {
          name: !typed || typed === t.deckName(board.name) ? board.name : typed,
          theme,
          ships
        })
      )
    run(() => lib.createBoard({ slot, fresh: slot === free, model: choice, name: typed || source.name, theme, ships }), slot)
  }
  const taken = (ship) =>
    boards.find((b) => b.slot === (board?.slot || slot) && b.id !== board?.id && b.ships.includes(ship))
  return (
    <dialog
      ref={dialog}
      className="boardDialog"
      aria-label={board ? t('Options du tableau') : t('Nouveau tableau')}
      onClose={close}
    >
      <form onSubmit={submit}>
        <h2>{board ? t('Options du tableau') : t('Nouveau tableau')}</h2>
        {!board && (
          <fieldset>
            <legend>{t('Partir de')}</legend>
            <div className="boardModels">
              {models.map((item) => (
                <label key={item.catalogId}>
                  <input
                    type="radio"
                    name="model"
                    checked={choice === item.catalogId}
                    onChange={() => choose(item.catalogId)}
                  />
                  <Preview layout={item.layout} />
                  <span>{t.deckName(item.name)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="boardFields">
          <label>
            {t('Nom')}
            <input
              className="input"
              maxLength={36}
              value={name}
              placeholder={source && t.deckName(source.name)}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {(!board?.design || board.design.auto) && (
            <label>
              {t('Couleur')}
              <select className="input" value={theme} onChange={(e) => setTheme(e.target.value)}>
                <option value="auto">{t('Selon le vaisseau')}</option>
                {lib.colorChoices.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!board && (
            <label>
              {t('Écran')}
              <ScreenSelect lib={lib} opened={opened} value={slot} onChange={setSlot} />
            </label>
          )}
        </div>
        <fieldset>
          <legend>{t('Utiliser avec ces vaisseaux')}</legend>
          <p>{t('Le tableau s’affiche tout seul quand tu montes à bord. Sans choix, il reste disponible pour tous. Un vaisseau absent de la liste s’y ajoute dès que tu le pilotes, et il y reste.')}</p>
          <input
            type="search"
            className="input"
            value={search}
            placeholder={t('Chercher un vaisseau')}
            aria-label={t('Chercher un vaisseau')}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          />
          <div className="boardShips">
            {groups.map(([maker, names]) => (
              <section key={maker || 'first'} aria-label={maker || t('Choisis ou en vol')}>
                <h3>{maker || t('Choisis ou en vol')}</h3>
                {names.map((ship) => (
                  <label key={ship}>
                    <input
                      type="checkbox"
                      checked={ships.includes(ship)}
                      onChange={(e) =>
                        setShips(e.target.checked ? [...ships, ship] : ships.filter((other) => other !== ship))
                      }
                    />
                    <span>
                      {ship}
                      {ship === current && <small>{t('En vol')}</small>}
                      {!ships.includes(ship) && taken(ship) && (
                        <small>{t('Avec « {name} »', { name: t.deckName(taken(ship).name) })}</small>
                      )}
                    </span>
                  </label>
                ))}
              </section>
            ))}
            {!groups.length && <p>{t('Aucun vaisseau à ce nom. Il s’ajoute dès que tu le pilotes.')}</p>}
          </div>
        </fieldset>
        <footer>
          {board && !(board.only && board.slot === 1) && (
            <button
              type="button"
              className="boardRemove"
              onClick={() =>
                confirm(
                  board.only
                    ? t('Supprimer « {name} » et retirer l’écran {slot} ?', { name: t.deckName(board.name), slot: board.slot })
                    : t('Supprimer « {name} » et ses pages ?', { name: t.deckName(board.name) })
                ) &&
                run(() => {
                  lib.removeBoard(board)
                  if (board.only) leaveGroup(board.slot)
                })
              }
            >
              {t('Supprimer')}
            </button>
          )}
          <button type="button" className="persona-btn" onClick={() => dialog.current.close()}>
            {t('Annuler')}
          </button>
          <button type="submit" className="boardMain">
            {board ? t('Enregistrer') : t('Créer')}
          </button>
        </footer>
      </form>
    </dialog>
  )
}

function ScreenSelect({ lib, opened, value, onChange, ...props }) {
  const t = useT()
  const free = lib.freeScreen(opened)
  return (
    <select className="input" value={value} onChange={(e) => onChange(Number(e.target.value))} {...props}>
      {lib.usedScreens(opened).map((slot) => (
        <option key={slot} value={slot}>
          {t('Écran {slot}', { slot })}
        </option>
      ))}
      {!!free && <option value={free}>{t('Ajouter un écran')}</option>}
    </select>
  )
}

// Un écran retiré ne s’ouvre plus avec « Ouvrir mes cockpits ».
async function leaveGroup(slot) {
  const { slots } = await window.api.starCitizen.deckGroup()
  if (slots.includes(slot)) await window.api.starCitizen.deckGroup({ slots: slots.filter((other) => other !== slot) })
}

export default function Boards({ onEdit }) {
  const t = useT()
  const [lib, setLib] = useState(null)
  const [monitors, setMonitors] = useState([])
  const [boards, setBoards] = useState([])
  const [model, setModel] = useState(null)
  const [notice, setNotice] = useState('')
  // null, { board } pour les options, {} pour un nouveau tableau.
  const [dialog, setDialog] = useState(null)
  const [copying, setCopying] = useState(null)
  const [designing, setDesigning] = useState(null)
  const opened = monitors.filter((m) => !m.remote).map((m) => m.slot)
  const screens = opened.join()
  function refresh() {
    if (lib) setBoards(lib.listBoards(opened))
  }
  useEffect(() => {
    library.then(setLib).catch(() => setNotice(t('Tableaux indisponibles. Ferme et rouvre Lira Deck.')))
  }, [])
  useEffect(refresh, [lib, screens])
  useEffect(() => {
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [lib, screens])
  useEffect(() => {
    let alive = true,
      timer
    async function update() {
      try {
        const [list, state] = await Promise.all([api.studioScreens(), api.voiceState()])
        if (!alive) return
        setMonitors(list)
        setModel(!state.simulation && state.status === 'Flux actif' && state.model ? { id: state.model, name: state.name } : null)
      } catch {
        if (alive) setMonitors([])
      } finally {
        if (alive) timer = setTimeout(update, 1500)
      }
    }
    update()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])

  async function run(action, slot = dialog?.board?.slot) {
    setNotice('')
    try {
      const { editingSlots } = await api.voiceState()
      if (editingSlots?.includes(slot)) {
        setDialog(null)
        return setNotice(t('Termine la modification ouverte sur l’écran {slot}, puis recommence.', { slot }))
      }
      action()
    } catch (error) {
      console.error(error)
      setNotice(t('Enregistrement impossible.'))
    }
    setDialog(null)
    setCopying(null)
    refresh()
  }
  // Un refus laisse l’atelier ouvert avec ses retouches.
  async function saveDesign(board, look) {
    try {
      const { editingSlots } = await api.voiceState()
      if (editingSlots?.includes(board.slot))
        return t('Termine la modification ouverte sur l’écran {slot}, puis recommence.', { slot: board.slot })
      lib.designBoard(board, look)
    } catch (error) {
      console.error(error)
      return t('Enregistrement impossible.')
    }
    setNotice('')
    setDesigning(null)
    refresh()
  }
  function open(board) {
    run(() => {
      lib.showBoard(board)
      api.openDeck(board.slot)
    }, board.slot)
  }
  return (
    <section className="work-area">
      <div className="work-content">
        <div className="work-head">
          <div>
            <h1>{t('Mes tableaux')}</h1>
            <p className="boardIntro">
              {t('Un tableau est ce que tu vois sur un écran. Il change tout seul quand tu montes dans un vaisseau associé.')}
            </p>
          </div>
          <button className="boardMain" disabled={!lib} onClick={() => setDialog({})}>
            {t('Nouveau tableau')}
          </button>
        </div>
        {notice && (
          <p role="alert" className="boardNotice">
            {notice}
          </p>
        )}
        <div className="boardGrid">
          {boards.map((board) => {
            const live = board.active && monitors.find((m) => m.slot === board.slot && !m.remote)
            const name = t.deckName(board.name)
            const ships = board.ships.length ? board.ships.join(', ') : t('Tous les vaisseaux')
            const key = board.slot + ':' + board.id
            return (
              <article key={key} data-live={!!live} aria-label={name}>
                <Preview
                  layout={board.layout}
                  page={board.page}
                  image={live?.image}
                  slot={board.slot}
                />
                <div>
                  <h2>{name}</h2>
                  <p>
                    {ships} · {t('Écran {slot}', { slot: board.slot })}
                    {live && <b> · {t('Affiché')}</b>}
                  </p>
                  {board.readOnly ? (
                    <p role="alert">{t('Ce tableau est illisible. Il n’est ni modifié ni effacé.')}</p>
                  ) : copying === key ? (
                    <form
                      className="boardCopy"
                      onSubmit={(e) => {
                        e.preventDefault()
                        const to = Number(e.currentTarget.elements.to.value)
                        const copy = { to, fresh: to === lib.freeScreen(opened), name: board.name.slice(0, 28) + ' · copie' }
                        run(() => lib.copyBoard(board, copy), to)
                      }}
                    >
                      <CopyTarget lib={lib} opened={opened} slot={board.slot} />
                      <button type="submit">{t('Copier')}</button>
                      <button type="button" onClick={() => setCopying(null)}>
                        {t('Annuler')}
                      </button>
                    </form>
                  ) : (
                    <div className="boardActions">
                      <button onClick={() => open(board)}>{t('Ouvrir')}</button>
                      <button onClick={() => onEdit(board)}>{t('Modifier')}</button>
                      <button onClick={() => setDesigning(board)}>{t('Design')}</button>
                      <button onClick={() => setDialog({ board })}>{t('Options')}</button>
                      <button onClick={() => setCopying(key)}>{t('Copier')}</button>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
        {lib && <FootBoards lib={lib} boards={boards} opened={opened} onEdit={onEdit} />}
      </div>
      {designing && (
        <DesignStudio
          key={designing.slot + ':' + designing.id}
          lib={lib}
          board={designing}
          name={t.deckName(designing.name)}
          close={() => setDesigning(null)}
          save={(look) => saveDesign(designing, look)}
        />
      )}
      {dialog && (
        <BoardDialog
          key={dialog.board?.id || 'new'}
          lib={lib}
          board={dialog.board}
          boards={boards}
          opened={opened}
          model={model}
          close={() => setDialog(null)}
          run={run}
        />
      )}
    </section>
  )
}

// Écrans affichés hors d’un siège de vaisseau. À pied et EVA ont une disposition par écran du
// PC, la vue des véhicules terrestres en a une dans chaque tableau de vol.
function FootBoards({ lib, boards, opened, onEdit }) {
  const t = useT()
  const [picked, setPicked] = useState(1)
  const used = lib.usedScreens(opened)
  const slot = used.includes(picked) ? picked : 1
  const ground = useMemo(() => lib.groundBoards(boards, slot), [lib, boards, slot])
  return (
    <section className="footBoards">
      <div className="work-head">
        <div>
          <h2>{t('Hors du vaisseau')}</h2>
          <p className="boardIntro">
            {t('Ces écrans prennent la place du vol dès que tu marches, que tu flottes ou que tu prends un volant. Tu peux les modifier ici, même sans le jeu.')}
          </p>
        </div>
        {used.length > 1 && (
          <select
            className="input"
            aria-label={t('Écran à modifier')}
            value={slot}
            onChange={(e) => setPicked(Number(e.target.value))}
          >
            {used.map((n) => (
              <option key={n} value={n}>
                {t('Écran {slot}', { slot: n })}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="boardGrid">
        {[
          ['pied', t('À pied')],
          ['eva', t('EVA')]
        ].map(([foot, name]) => (
          <article key={foot} aria-label={name}>
            <FootPreview slot={slot} view={foot} />
            <div>
              <h3>{name}</h3>
              <p>{t('Écran {slot}', { slot })}</p>
              <div className="boardActions">
                <button onClick={() => onEdit({ slot, foot })}>{t('Modifier')}</button>
              </div>
            </div>
          </article>
        ))}
        {ground.map((board) => (
          <article key={board.id} aria-label={t('Véhicule terrestre') + ' · ' + t.deckName(board.name)}>
            <Preview layout={board.layout} page={board.page} slot={slot} />
            <div>
              <h3>{t('Véhicule terrestre')}</h3>
              <p>
                {t('Dans « {name} »', { name: t.deckName(board.name) })} · {t('Écran {slot}', { slot })}
              </p>
              <div className="boardActions">
                <button onClick={() => onEdit(board)}>{t('Modifier')}</button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!ground.length && (
        <p className="boardIntro">
          {t('Pour les véhicules terrestres, crée d’abord un « Tableau de vol » sur cet écran avec « Nouveau tableau ».')}
        </p>
      )}
    </section>
  )
}

// Le vrai écran, avec des valeurs d’exemple et sans animation.
function FootPreview({ slot, view }) {
  const stage = useRef(null)
  const [scale, setScale] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => setScale(contentRect.width / 1280))
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={stage} className="footStage" inert aria-hidden="true">
      <iframe
        title={view}
        tabIndex={-1}
        style={{ transform: 'scale(' + scale + ')' }}
        src={'./deck/foot.html?' + new URLSearchParams({ apercu: 1, slot, vue: view })}
      />
    </div>
  )
}

function CopyTarget({ lib, opened, slot }) {
  const t = useT()
  const [to, setTo] = useState(slot)
  return (
    <ScreenSelect lib={lib} opened={opened} value={to} onChange={setTo} name="to" aria-label={t('Copier sur')} />
  )
}
