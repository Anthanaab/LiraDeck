import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/i18n.js'
import { forgetShots } from './BoardImage.jsx'
import SkinMaker, { readPhoto, redraw, SkinThumb } from './SkinMaker.jsx'
import './DesignStudio.css'

const shots = import.meta.glob('../assets/design/*.jpg', { eager: true, import: 'default' })

// Noms affichés. Les valeurs viennent de public/deck/design.js.
const styles = {
  lira: ['Lira', 'Le style d’origine, aux couleurs du constructeur'],
  epure: ['Épuré', 'Presque sans cadres, chiffres fins'],
  atelier: ['Atelier', 'Tôle, bandeaux orange, vraies touches'],
  radar: ['Radar', 'Écran vert, équerres, façon militaire'],
  course: ['Course', 'Formes en biais, carbone, vert acide'],
  cabine: ['Cabine claire', 'Fond clair, grands arrondis']
}
const groups = {
  ground: ['Fond', { uni: 'Uni', halo: 'Halo', etoiles: 'Étoiles', grille: 'Grille', lignes: 'Balayage', metal: 'Métal', carbone: 'Carbone', image: 'Ton image' }],
  frame: ['Cadres', { arrondi: 'Arrondis', bulle: 'Très ronds', droit: 'Droits', coupe: 'Coins coupés', biais: 'En biais', equerres: 'Équerres', aucun: 'Sans cadre' }],
  title: ['Titres', { simple: 'Simples', majuscules: 'Majuscules', etiquette: 'Étiquettes', bandeau: 'Bandeaux' }],
  gauge: ['Jauges', { segments: 'Segments', pleine: 'Pleines', fine: 'Fines', points: 'Points', hachures: 'Hachures' }],
  keys: ['Touches', { contour: 'Contour', pleine: 'Pleines', physique: 'Physiques', ronde: 'Rondes' }],
  font: ['Police', { lira: 'Lira', legere: 'Fine', ronde: 'Moderne', condensee: 'Industrielle', mono: 'Terminal', course: 'Course' }]
}
const colors = { accent: 'Principale', ship: 'Vaisseau', back: 'Arrière-plan' }
const ranges = { fill: 'Remplissage', edge: 'Contour', line: 'Épaisseur', halo: 'Lueur' }

const skinNotes = { epave: 'Tôle rouillée, boulons', nacre: 'Laque claire, filet doré', abysse: 'Membrane lumineuse' }

// Choix d’un style et retouches, sur le vrai tableau avec des valeurs d’exemple.
// Rien n’est enregistré avant « Enregistrer ».
export default function DesignStudio({ lib, board, name, close, save }) {
  const t = useT()
  const dialog = useRef(null)
  const stage = useRef(null)
  const frame = useRef(null)
  const picker = useRef(null)
  const [design, setDesign] = useState(board.design)
  const [wallpaper, setWallpaper] = useState(board.layout.wallpaper)
  const [alarm, setAlarm] = useState(false)
  const [notice, setNotice] = useState('')
  const [code, setCode] = useState('')
  const [scale, setScale] = useState(0)
  const filePicker = useRef(null)
  const [skins, setSkins] = useState([])
  const [cards, setCards] = useState(() => lib.cardSkinsOf(board.layout))
  const [places, setPlaces] = useState([])
  const [picking, setPicking] = useState(false)
  const [chosen, setChosen] = useState('')
  const [views, setViews] = useState([])
  const [view, setView] = useState(board.layout.details[board.page].modules?.view)
  // Création en cours : `first` est l’image déjà choisie, `skin` ce que montre l’aperçu.
  const [making, setMaking] = useState(null)

  // Sans design, la première retouche part du style Lira et garde les couleurs du constructeur.
  const base = design || { ...lib.startDesign('lira'), auto: true, ...(wallpaper ? { ground: 'image' } : {}) }
  const change = (part) => setDesign({ ...base, ...part })
  const worn = skins.find((skin) => skin.id === base.skin)
  const wear = (skin) => ({ ...skin.design, skin: skin.id })
  const start = () => (worn ? wear(worn) : base.style === 'lira' ? null : lib.startDesign(base.style))
  const show = () => frame.current?.contentWindow.postMessage(
      {
        type: 'design',
        // « essai » : le skin en cours de création, connu du seul aperçu.
        design: making?.skin ? { ...lib.skinDesign(making.skin.design), skin: 'essai' } : design,
        trial: making?.skin,
        wallpaper,
        alarm,
        cards,
        view
      },
      '*'
    )

  useEffect(() => {
    dialog.current.showModal()
    const observer = new ResizeObserver(([{ contentRect }]) => setScale(contentRect.width / 1280))
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [])
  useEffect(show, [design, wallpaper, alarm, cards, view, making])
  useEffect(() => {
    let alive = true
    lib.listSkins().then((list) => alive && setSkins(list))
    const receive = ({ source, data }) => {
      if (source === frame.current?.contentWindow && data?.type === 'cards') {
        setPlaces(data.cards)
        setViews(data.views)
      }
    }
    window.addEventListener('message', receive)
    return () => {
      alive = false
      window.removeEventListener('message', receive)
    }
  }, [])

  const card = picking && places.find(({ key }) => key === chosen)
  const cardId = card && (cards[chosen] || base.skin || lib.noSkin)
  // Avec « Une carte », le skin ne va que sur la carte choisie.
  function choose(id) {
    if (card) {
      const { [chosen]: _, ...rest } = cards
      const whole = base.skin || lib.noSkin
      return setCards(id === whole ? rest : { ...rest, [chosen]: id })
    }
    setDesign(id === lib.noSkin ? null : wear(skins.find((skin) => skin.id === id)))
  }
  async function keep(value) {
    const saved = await lib.saveSkin(value)
    setSkins(await lib.listSkins())
    if (card) setCards({ ...cards, [chosen]: saved.id })
    else setDesign(wear(saved))
    setNotice(t('Skin « {name} » ajouté. Regarde l’aperçu, puis enregistre pour le garder sur ce tableau.', { name: saved.name }))
  }
  const refused = (error) =>
    setNotice(
      error.reason === 'newer'
        ? t('Ce skin vient d’une version plus récente. Mets Lira Deck à jour.')
        : t('Ce fichier n’est pas un skin valide. Rien n’a changé.')
    )
  // Un fichier de skin s’ajoute tel quel, un fichier de design va dans l’aperçu.
  // Une simple image ouvre la création.
  async function importFile(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    if (file.type.startsWith('image/')) {
      try {
        setMaking({ first: await readPhoto(file) })
        setNotice('')
      } catch {
        setNotice(t('Image PNG, JPEG ou WebP · 5 Mo maximum'))
      }
      return
    }
    const text = file.size > 12 * 1024 * 1024 ? '' : await file.text()
    if (!text.slice(0, 200).includes(lib.skinFormat)) return receive(() => text)
    try {
      const skin = lib.readSkin(text)
      await keep({ ...skin, parts: await redraw(skin.parts) })
    } catch (error) {
      refused(error)
    }
  }
  // L’aperçu d’une création reprend les couleurs réglées à côté.
  const trial = ({ parts, margin, lit }) => {
    if (!Object.keys(parts).length) return setMaking((now) => ({ ...now, skin: null }))
    setMaking((now) => ({ ...now, skin: { name: 'essai', design: base, parts, margin, lit } }))
  }
  useEffect(() => {
    if (making?.skin) setMaking((now) => ({ ...now, skin: { ...now.skin, design: base } }))
  }, [design])
  async function finish(skin) {
    try {
      await keep({ ...skin, design: base })
      setMaking(null)
    } catch (error) {
      console.error(error)
      return t('Enregistrement impossible.')
    }
  }
  async function dropSkin() {
    if (!confirm(t('Supprimer le skin « {name} » de ce PC ? Les tableaux qui l’utilisent gardent leurs couleurs, sans ses images.', { name: selected.name })))
      return
    try {
      await lib.removeSkin(selected.id)
    } catch (error) {
      console.error(error)
      return setNotice(t('Suppression impossible.'))
    }
    forgetShots()
    setSkins(await lib.listSkins())
    setCards(Object.fromEntries(Object.entries(cards).filter(([, id]) => id !== selected.id)))
    if (base.skin === selected.id) {
      const { skin: _, ...rest } = design
      setDesign(rest)
    }
  }
  const selected = skins.find((skin) => skin.id === (card ? cardId : base.skin))

  async function photo(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    try {
      const image = await readPhoto(file)
      setNotice('')
      setWallpaper(image)
      change({ ground: 'image' })
    } catch {
      setNotice(t('Image PNG, JPEG ou WebP · 5 Mo maximum'))
    }
  }
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(lib.designCode(design))
      setNotice(t('Code copié. Un autre joueur peut le coller dans son atelier.'))
    } catch {
      setNotice(t('Copie impossible. Exporte plutôt le fichier.'))
    }
  }
  function download(text, name) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    link.download = 'Lira-Deck-' + name + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  // Un design reçu s’affiche dans l’aperçu. Il n’est gardé qu’avec « Enregistrer ».
  async function receive(read) {
    try {
      const received = lib.readDesign(await read())
      // L’image est redessinée ici : rien du fichier reçu n’est gardé tel quel.
      const image = received.image && (await readPhoto(await (await fetch(received.image)).blob()))
      if (image) setWallpaper(image)
      setDesign(received.design)
      setCode('')
      setNotice(t('Design importé. Regarde l’aperçu, puis enregistre-le pour le garder.'))
    } catch (error) {
      setNotice(
        error.reason === 'newer'
          ? t('Ce design vient d’une version plus récente. Mets Lira Deck à jour.')
          : t('Ce code ou ce fichier n’est pas un design valide. Rien n’a changé.')
      )
    }
  }
  const query = new URLSearchParams({ apercu: 1, slot: board.slot, index: board.index, id: board.id, page: board.page })
  return (
    <dialog ref={dialog} className="designStudio" aria-label={t('Design du tableau')} onClose={close}>
      <div className="designView">
        <header>
          <h2>{t('Design de « {name} »', { name })}</h2>
          <button type="button" className="persona-btn" aria-pressed={alarm} onClick={() => setAlarm(!alarm)}>
            {t('Voir une alerte missile')}
          </button>
        </header>
        <div ref={stage} className="designStage">
          <iframe
            ref={frame}
            title={t('Aperçu du tableau, valeurs d’exemple')}
            tabIndex={-1}
            style={{ transform: 'scale(' + scale + ')' }}
            onLoad={show}
            src={'./deck/index.html?' + query}
          />
          {picking &&
            places.map(({ key, name: title, box: [x, y, w, h] }) => (
              <button
                key={key}
                type="button"
                className="skinSpot"
                aria-label={title}
                aria-pressed={key === chosen}
                style={{ left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' }}
                onClick={() => setChosen(key)}
              />
            ))}
        </div>
        <section className="skinShelf">
          <div className="skinHead">
            <h3>{t('Skins')}</h3>
            <div className="skinScope" role="group" aria-label={t('Appliquer le skin à')}>
              <button type="button" aria-pressed={!picking} onClick={() => setPicking(false)}>
                {t('Tout le cockpit')}
              </button>
              <button type="button" aria-pressed={picking} onClick={() => setPicking(true)}>
                {t('Une carte')}
              </button>
            </div>
            {picking && views.length > 0 && (
              <select aria-label={t('Vue')} value={view} onChange={(e) => setView(e.target.value)}>
                {views.map(([id, title]) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
            )}
            <small role="status">
              {picking && (card ? t('Carte choisie : {name}', { name: card.name }) : t('Clique sur une carte de l’aperçu.'))}
            </small>
          </div>
          <div className="skinList" role="group" aria-label={t('Skins')}>
            <button type="button" disabled={picking && !card} aria-pressed={!selected && !(picking && !card)} onClick={() => choose(lib.noSkin)}>
              <span className="skinThumb" />
              <b>{t('Sans skin')}</b>
            </button>
            {skins.map((skin) => (
              <button
                key={skin.id}
                type="button"
                disabled={picking && !card}
                aria-pressed={selected?.id === skin.id && !(picking && !card)}
                title={skin.builtin ? t(skinNotes[skin.id]) : undefined}
                onClick={() => choose(skin.id)}
              >
                <SkinThumb parts={skin.parts} />
                <b translate="no">{skin.name}</b>
              </button>
            ))}
            <button type="button" className="skinAdd" onClick={() => filePicker.current.click()}>
              <b>{t('Importer un skin')}</b>
              <small>{t('Fichier de skin ou image')}</small>
            </button>
            <button type="button" className="skinAdd" onClick={() => setMaking({})}>
              <b>{t('Créer un skin')}</b>
              <small>{t('Avec tes images')}</small>
            </button>
          </div>
          <input
            ref={filePicker}
            type="file"
            hidden
            data-skin-file
            accept=".json,application/json,image/png,image/jpeg,image/webp"
            onChange={importFile}
          />
          {selected && !(picking && !card) && (
            <div className="skinTools">
              <button
                type="button"
                className="persona-btn"
                onClick={() =>
                  download(
                    lib.skinFile({ ...selected, design: card || !design ? selected.design : design }),
                    'Skin-' + (selected.name.normalize('NFD').replace(/[^a-z0-9]+/gi, '') || 'perso')
                  )
                }
              >
                {t('Exporter le skin')}
              </button>
              {!selected.builtin && (
                <button type="button" className="persona-btn" onClick={dropSkin}>
                  {t('Supprimer le skin')}
                </button>
              )}
            </div>
          )}
        </section>
        <div className="designStyles" role="group" aria-label={t('Styles tout prêts')}>
          {Object.entries(styles).map(([id, [title, note]]) => (
            <button
              key={id}
              type="button"
              aria-pressed={!base.skin && base.style === id}
              onClick={() => setDesign(id === 'lira' ? null : lib.startDesign(id))}
            >
              <img alt="" src={shots['../assets/design/' + id + '.jpg']} />
              <b>{t(title)}</b>
              <small>{t(note)}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="designPanel">
        <div className="designSettings">
          {making && <SkinMaker first={making.first} show={trial} cancel={() => setMaking(null)} done={finish} />}
          <fieldset className="designShare">
            <legend>{t('Partager')}</legend>
            <div>
              <button type="button" className="persona-btn" disabled={!design} onClick={copyCode}>
                {t('Copier le code')}
              </button>
              <button type="button" className="persona-btn" disabled={!design} onClick={() => download(lib.designFile(design, wallpaper), 'Design-' + design.style)}>
                {t('Exporter le fichier')}
              </button>
            </div>
            {!design && <small>{t('Choisis un style ou fais une retouche pour partager ton design.')}</small>}
            {base.skin && <small>{t('Le skin a son propre fichier : utilise « Exporter le skin » sous l’aperçu.')}</small>}
            {design?.ground === 'image' && <small>{t('Ton image part seulement avec le fichier, pas avec le code.')}</small>}
            <input
              type="text"
              value={code}
              aria-label={t('Coller un code reçu')}
              placeholder={t('Coller un code reçu')}
              spellCheck={false}
              onChange={(e) => {
                const text = e.target.value
                setCode(text)
                if (text.trim()) receive(() => text)
              }}
            />
            <button type="button" className="designPhoto" onClick={() => filePicker.current.click()}>
              {t('Importer un fichier')}
            </button>
          </fieldset>
          <fieldset>
            <legend>{t('Couleurs')}</legend>
            <label className="designAuto">
              <input type="checkbox" checked={!!base.auto} onChange={(e) => change({ auto: e.target.checked })} />
              {t('Suivre le constructeur du vaisseau')}
            </label>
            <div className="designColors">
              {Object.entries(colors).map(([key, label]) => (
                <label key={key}>
                  {t(label)}
                  <input
                    type="color"
                    value={base[key]}
                    disabled={!!base.auto && key !== 'back'}
                    onChange={(e) => change({ [key]: e.target.value })}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          {base.skin && !making && <small>{t('Les cadres et les touches viennent des images du skin. Choisis le fond « Uni » pour garder celui du skin.')}</small>}
          {Object.entries(groups)
            .filter(([key]) => !((base.skin || making) && ['frame', 'keys'].includes(key)))
            .map(([key, [title, labels]]) => (
            <fieldset key={key}>
              <legend>{t(title)}</legend>
              <div className="designChoices">
                {lib.designChoices[key].map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name={'design-' + key}
                      checked={base[key] === value}
                      onChange={() => (value === 'image' && !wallpaper ? picker.current.click() : change({ [key]: value }))}
                    />
                    <span>{t(labels[value])}</span>
                  </label>
                ))}
              </div>
              {key === 'ground' && base.ground === 'image' && (
                <button type="button" className="designPhoto" onClick={() => picker.current.click()}>
                  {t('Changer l’image')}
                </button>
              )}
            </fieldset>
          ))}
          <input ref={picker} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={photo} />
          <fieldset>
            <legend>{t('Intensité')}</legend>
            {Object.entries(ranges).map(([key, label]) => (
              <label key={key} className="designRange">
                {t(label)}
                <input
                  type="range"
                  min={lib.designRanges[key][0]}
                  max={lib.designRanges[key][1]}
                  value={base[key]}
                  onChange={(e) => change({ [key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </fieldset>
        </div>
        <footer>
          {notice && <p role="alert">{notice}</p>}
          <button type="button" className="designReset" onClick={() => setDesign(start())}>
            {t('Annuler mes retouches')}
          </button>
          <button type="button" className="persona-btn" onClick={() => dialog.current.close()}>
            {t('Annuler')}
          </button>
          <button type="button" className="boardMain" disabled={!!making} onClick={async () => setNotice((await save({ design, wallpaper, cards })) || '')}>
            {t('Enregistrer')}
          </button>
        </footer>
      </div>
    </dialog>
  )
}
