import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/i18n.js'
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

async function readPhoto(file) {
  if (file.size > 5 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw Error()
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/webp', 0.8)
}

// Choix d’un style et retouches, sur le vrai tableau avec des valeurs d’exemple.
// Rien n’est enregistré avant « Enregistrer ».
export default function DesignStudio({ lib, board, name, close, save }) {
  const t = useT()
  const dialog = useRef(null)
  const stage = useRef(null)
  const frame = useRef(null)
  const picker = useRef(null)
  const filePicker = useRef(null)
  const [design, setDesign] = useState(board.design)
  const [wallpaper, setWallpaper] = useState(board.layout.wallpaper)
  const [alarm, setAlarm] = useState(false)
  const [notice, setNotice] = useState('')
  const [code, setCode] = useState('')
  const [scale, setScale] = useState(0)

  // Sans design, la première retouche part du style Lira et garde les couleurs du constructeur.
  const base = design || { ...lib.startDesign('lira'), auto: true, ...(wallpaper ? { ground: 'image' } : {}) }
  const change = (part) => setDesign({ ...base, ...part })
  const start = () => (base.style === 'lira' ? null : lib.startDesign(base.style))
  const show = () => frame.current?.contentWindow.postMessage({ type: 'design', design, wallpaper, alarm }, '*')

  useEffect(() => {
    dialog.current.showModal()
    const observer = new ResizeObserver(([{ contentRect }]) => setScale(contentRect.width / 1280))
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [])
  useEffect(show, [design, wallpaper, alarm])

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
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([lib.designFile(design, wallpaper)], { type: 'application/json' }))
    link.download = 'Lira-Deck-Design-' + design.style + '.json'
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
  function receiveFile(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (file) receive(() => (file.size > 4 * 1024 * 1024 ? '' : file.text()))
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
        </div>
        <div className="designStyles" role="group" aria-label={t('Styles tout prêts')}>
          {Object.entries(styles).map(([id, [title, note]]) => (
            <button
              key={id}
              type="button"
              aria-pressed={base.style === id}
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
          <fieldset className="designShare">
            <legend>{t('Partager')}</legend>
            <div>
              <button type="button" className="persona-btn" disabled={!design} onClick={copyCode}>
                {t('Copier le code')}
              </button>
              <button type="button" className="persona-btn" disabled={!design} onClick={download}>
                {t('Exporter le fichier')}
              </button>
            </div>
            {!design && <small>{t('Choisis un style ou fais une retouche pour partager ton design.')}</small>}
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
            <input ref={filePicker} type="file" hidden accept=".json,application/json" onChange={receiveFile} />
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
          {Object.entries(groups).map(([key, [title, labels]]) => (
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
          <button type="button" className="boardMain" onClick={async () => setNotice((await save({ design, wallpaper })) || '')}>
            {t('Enregistrer')}
          </button>
        </footer>
      </div>
    </dialog>
  )
}
