import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Stockage distinct des préférences exportables. Aucun repli en clair.
export function phraseVault(directory, crypto, platform = process.platform) {
  const file = join(directory, 'sc-telemetry.bin')
  const temp = file + '.tmp'
  let revision = 0,
    error = ''
  function available() {
    try {
      return platform === 'win32' && crypto.isEncryptionAvailable()
    } catch {
      return false
    }
  }
  function forget() {
    revision++
    try {
      rmSync(temp, { force: true })
      rmSync(file, { force: true })
      error = ''
    } catch {
      error = 'Suppression impossible. Vérifie les droits du dossier Lira Deck.'
    }
  }
  return {
    forget,
    status: () => ({ available: available(), saved: existsSync(file), error }),
    connect(session, phrase, remember, autoActions = false) {
      const id = ++revision
      error = ''
      if (phrase === '') {
        try {
          if (!available()) throw Error()
          phrase = crypto.decryptString(readFileSync(file))
        } catch {
          error = 'Phrase inaccessible. Saisis-la à nouveau ou oublie-la.'
          return
        }
        remember = false
      }
      if (typeof phrase !== 'string' || !/^[ -~]{1,128}$/.test(phrase) || !phrase.trim()) {
        error = 'Phrase invalide.'
        return
      }
      session.start(
        phrase,
        () => {
          if (id !== revision || !remember) return
          try {
            if (!available()) throw Error()
            const bytes = crypto.encryptString(phrase)
            writeFileSync(temp, bytes, { mode: 0o600 })
            renameSync(temp, file)
          } catch {
            error = 'Connexion active mais la nouvelle phrase n’a pas pu être mémorisée.'
          }
        },
        autoActions
      )
    }
  }
}
