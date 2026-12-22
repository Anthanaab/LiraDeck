import { useEffect, useState } from 'react'
import { ScreenShell } from './settingsUI.jsx'
import { useT } from '../lib/i18n.js'

// Sert un fichier local via le protocole liramodel:// (déjà enregistré côté main).
function fileUrl(file) {
  if (!file) return ''
  return 'liramodel://local/' + encodeURI(file.replace(/\\/g, '/')).replace(/^\/+/, '')
}

export default function Gallery({ onClose }) {
  const t = useT()
  const [images, setImages] = useState([])
  const [lightbox, setLightbox] = useState(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    setImages(await window.api.gallery.list())
    setLoading(false)
  }
  useEffect(() => {
    load()
  }, [])

  async function remove(id) {
    await window.api.gallery.delete(id)
    setImages((prev) => prev.filter((e) => e.id !== id))
  }

  async function clearAll() {
    if (!confirm(t('Supprimer TOUTES les images de la galerie ? (irréversible)'))) return
    await window.api.gallery.clear()
    setImages([])
  }

  return (
    <ScreenShell
      title={t("Galerie d'images")}
      action={
        <button type="button" onClick={onClose} className="persona-btn">
          ← {t('Retour au chat')}
        </button>
      }
    >
      <div className="flex items-center justify-between">
        <p className="text-xs text-lira-muted">
          {t("Toutes les images générées (via l'IA ou /image). Stockées sur ton disque, pas dans la configuration.")}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={load} className="persona-btn">
            {t('Rafraîchir')}
          </button>
          {images.length > 0 && (
            <button type="button" onClick={clearAll} className="persona-btn">
              {t('Tout vider')}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-lira-muted">{t('Chargement…')}</p>
      ) : images.length === 0 ? (
        <p className="rounded-lg border border-lira-border bg-lira-panel/40 px-4 py-6 text-center text-sm text-lira-muted">
          {t("Aucune image pour le moment. Demande une image à l'IA ou utilise /image dans le chat.")}
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {images.map((e) => (
            <div
              key={e.id}
              className="group relative overflow-hidden rounded-lg border border-lira-border bg-lira-panel"
            >
              <img
                src={fileUrl(e.file)}
                alt={e.prompt || t('image')}
                onClick={() => setLightbox(fileUrl(e.file))}
                className="aspect-square w-full cursor-pointer object-cover"
              />
              <button
                type="button"
                onClick={() => remove(e.id)}
                title={t('Supprimer')}
                className="absolute right-1 top-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white opacity-0 transition-opacity hover:bg-red-500/80 group-hover:opacity-100"
              >
                ✕
              </button>
              {e.prompt && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/80 to-transparent px-2 py-1 text-[10px] text-white/90">
                  {e.prompt}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-8"
        >
          <img src={lightbox} alt={t('agrandissement')} className="max-h-full max-w-full rounded-lg object-contain shadow-2xl" />
        </div>
      )}
    </ScreenShell>
  )
}
