// Galerie des images générées : on enregistre chaque image sur le DISQUE (dans
// userData/gallery) plutôt que dans settings.json (qui gonflerait). Un index JSON
// garde les métadonnées (prompt, persona, date). Servies au renderer via le
// protocole liramodel://.

import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, writeFileSync, readFileSync, unlinkSync } from 'fs'

function dir() {
  const d = join(app.getPath('userData'), 'gallery')
  if (!existsSync(d)) mkdirSync(d, { recursive: true })
  return d
}

function indexPath() {
  return join(dir(), 'index.json')
}

function readIndex() {
  try {
    const list = JSON.parse(readFileSync(indexPath(), 'utf-8'))
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function writeIndex(list) {
  try {
    writeFileSync(indexPath(), JSON.stringify(list, null, 2), 'utf-8')
  } catch {
    /* ignore */
  }
}

function parseDataUrl(dataUrl) {
  const m = /^data:(image\/[\w+.-]+);base64,(.+)$/s.exec(dataUrl || '')
  if (!m) return null
  const ext = m[1].split('/')[1].replace('jpeg', 'jpg')
  return { ext, buf: Buffer.from(m[2], 'base64') }
}

// Enregistre une image (dataURL) dans la galerie. Renvoie l'entrée, ou null.
export function saveImage(dataUrl, meta = {}) {
  try {
    const parsed = parseDataUrl(dataUrl)
    if (!parsed) return null
    const id = 'img-' + Date.now().toString(36) + Math.floor(Math.random() * 1000)
    const file = join(dir(), `${id}.${parsed.ext}`)
    writeFileSync(file, parsed.buf)
    const list = readIndex()
    const entry = {
      id,
      file,
      prompt: (meta.prompt || '').slice(0, 500),
      personaId: meta.personaId || '',
      time: Date.now()
    }
    list.unshift(entry)
    writeIndex(list)
    return entry
  } catch {
    return null
  }
}

export function listImages() {
  return readIndex().filter((e) => e.file && existsSync(e.file))
}

export function deleteImage(id) {
  const list = readIndex()
  const e = list.find((x) => x.id === id)
  if (e?.file) {
    try {
      unlinkSync(e.file)
    } catch {
      /* déjà absent */
    }
  }
  writeIndex(list.filter((x) => x.id !== id))
  return true
}

// Vide la galerie (supprime chaque fichier image individuellement — jamais de
// suppression récursive d'un dossier userData).
export function clearImages() {
  for (const e of readIndex()) {
    if (e?.file) {
      try {
        unlinkSync(e.file)
      } catch {
        /* ignore */
      }
    }
  }
  writeIndex([])
  return true
}
