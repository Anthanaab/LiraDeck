import { app } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from 'fs'
import { patchSettings } from './store.js'
import { readTransfer, transferSummary, transferFile, transferFolder } from '../shared/transfer.js'

// Cockpits préparés par LiraOS sur ce PC. Rien n'est importé sans un clic du joueur.
const folder = () => join(app.getPath('appData'), transferFolder)
const waiting = () => join(folder(), transferFile)
const inData = (name) => join(app.getPath('userData'), name)

export function pendingTransfer() {
  try {
    if (!existsSync(waiting()) || statSync(waiting()).size > 64e6) return null
    return transferSummary(readTransfer(readFileSync(waiting(), 'utf8')))
  } catch (error) {
    return { error: error.message }
  }
}

export const loadTransfer = () => readTransfer(readFileSync(waiting(), 'utf8'))

// Le fichier reste sur le PC sous un autre nom et n'est plus proposé.
export function closeTransfer() {
  renameSync(waiting(), join(folder(), 'cockpits-traites.json'))
}

// À appeler fenêtre fermée : les configurations et les vols sont lus à son ouverture.
// Les fichiers remplacés sont gardés à côté, avec les anciennes dispositions.
export function writeTransfer({ screens, flights, settings }, previous) {
  writeFileSync(inData('lira-avant-transfert.json'), JSON.stringify(previous), { mode: 0o600 })
  for (const [name, value] of [
    ['lira-screens.json', screens],
    ['lira-flight-log.json', flights]
  ]) {
    if (!value) continue
    if (existsSync(inData(name))) renameSync(inData(name), inData(name.replace('.json', '-avant-transfert.json')))
    writeFileSync(inData(name), JSON.stringify(value), { mode: 0o600 })
  }
  if (settings && typeof settings === 'object') patchSettings(settings)
}
