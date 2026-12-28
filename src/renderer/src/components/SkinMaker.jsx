import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/i18n.js'

export const partNames = { fond: 'Fond', carte: 'Cartes', bandeau: 'Bandeau du haut', touche: 'Touches', allumee: 'Touches allumées' }

// Réencode l’image choisie : rien du fichier d’origine n’est gardé tel quel.
export async function readPhoto(file) {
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
// Les images d’un skin reçu sont redessinées une à une, comme une image choisie.
export async function redraw(parts) {
  const clean = {}
  for (const [key, part] of Object.entries(parts))
    clean[key] = { ...part, image: await readPhoto(await (await fetch(part.image)).blob()) }
  return clean
}

// Vignette d’un skin : son fond, une carte et une touche.
export function SkinThumb({ parts }) {
  const frame = (part) =>
    part && {
      borderImage: `url("${part.image}") ${Math.max(1, Math.round((Math.min(part.width, part.height) * part.cut) / 100))} fill / ${Math.max(1, Math.round(part.size / 4))}px`
    }
  return (
    <span className="skinThumb" style={parts.fond && { backgroundImage: `url("${parts.fond.image}")` }}>
      <i style={frame(parts.carte)} />
      <i style={frame(parts.touche)} />
      <i style={frame(parts.allumee || parts.touche)} />
    </span>
  )
}

// Création d’un skin à partir d’images du PC. L’aperçu suit chaque réglage.
export default function SkinMaker({ first, show, cancel, done }) {
  const t = useT()
  const picker = useRef(null)
  const target = useRef('fond')
  const [name, setName] = useState('')
  const [parts, setParts] = useState(first ? { fond: { image: first, cut: 0, size: 0 } } : {})
  const [margin, setMargin] = useState(18)
  const [lit, setLit] = useState('#ffffff')
  const [notice, setNotice] = useState('')
  const empty = !Object.keys(parts).length
  useEffect(() => show({ parts, margin, lit }), [parts, margin, lit])

  function pick(key) {
    target.current = key
    picker.current.click()
  }
  async function photo(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    const key = target.current
    try {
      const image = await readPhoto(file)
      setNotice('')
      setParts((now) => ({ ...now, [key]: { cut: 15, size: 30, ...now[key], image } }))
    } catch {
      setNotice(t('Image PNG, JPEG ou WebP · 5 Mo maximum'))
    }
  }
  function remove(key) {
    const { [key]: _, ...rest } = parts
    setParts(rest)
  }
  const adjust = (key, part) => setParts({ ...parts, [key]: { ...parts[key], ...part } })
  return (
    <fieldset className="skinMaker">
      <legend>{t('Créer un skin')}</legend>
      <label>
        {t('Nom du skin')}
        <input type="text" maxLength={36} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {Object.entries(partNames).map(([key, label]) => (
        <div key={key} role="group" aria-label={t(label)} className="skinPart">
          <button type="button" onClick={() => pick(key)}>
            {parts[key] ? <img alt="" src={parts[key].image} /> : <i>+</i>}
            <span>
              <b>{t(label)}</b>
              <small>{parts[key] ? t('Changer l’image') : t('Choisir une image')}</small>
            </span>
          </button>
          {parts[key] && (
            <button type="button" className="designPhoto" onClick={() => remove(key)}>
              {t('Retirer')}
            </button>
          )}
          {parts[key] && key !== 'fond' && (
            <>
              <label className="designRange">
                {t('Bord gardé')}
                <input type="range" min={0} max={45} value={parts[key].cut} onChange={(e) => adjust(key, { cut: Number(e.target.value) })} />
              </label>
              <label className="designRange">
                {t('Largeur du bord')}
                <input type="range" min={0} max={90} value={parts[key].size} onChange={(e) => adjust(key, { size: Number(e.target.value) })} />
              </label>
            </>
          )}
        </div>
      ))}
      {parts.carte && (
        <label className="designRange">
          {t('Marge du texte')}
          <input type="range" min={4} max={60} value={margin} onChange={(e) => setMargin(Number(e.target.value))} />
        </label>
      )}
      {(parts.touche || parts.allumee) && (
        <label className="skinLit">
          {t('Texte des touches allumées')}
          <input type="color" value={lit} onChange={(e) => setLit(e.target.value)} />
        </label>
      )}
      <small>{t('Le bord gardé ne s’étire pas : les coins restent nets sur les grandes cartes.')}</small>
      <small>{t('Avant de partager un skin, vérifie que tu as le droit d’utiliser ses images.')}</small>
      {notice && <p role="alert">{notice}</p>}
      <input ref={picker} type="file" hidden data-skin-image accept="image/png,image/jpeg,image/webp" onChange={photo} />
      <div className="skinButtons">
        <button type="button" className="persona-btn" onClick={cancel}>
          {t('Abandonner')}
        </button>
        <button
          type="button"
          className="boardMain"
          disabled={empty || !name.trim()}
          onClick={async () => setNotice((await done({ name, parts, margin, lit })) || '')}
        >
          {t('Ajouter à mes skins')}
        </button>
      </div>
    </fieldset>
  )
}
