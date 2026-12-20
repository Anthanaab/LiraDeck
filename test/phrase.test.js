import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, readdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { phraseVault } from '../src/main/starcitizen/phrase.js'

test('Phrase facultative, confirmation du flux, réouverture et oubli', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'lira-phrase-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const phrase = randomUUID()
  const store = new Map()
  const provider = {
    isEncryptionAvailable: () => true,
    encryptString(value) {
      const handle = randomUUID()
      store.set(handle, value)
      return Buffer.from(handle)
    },
    decryptString(buf) {
      return store.get(buf.toString())
    }
  }
  let accepted
  const session = {
    start(value, callback) {
      assert.ok(value === phrase)
      accepted = callback
    }
  }
  const vault = phraseVault(dir, provider, 'win32')
  vault.connect(session, phrase, false)
  accepted()
  assert.equal(vault.status().saved, false)
  vault.connect(session, phrase, true)
  assert.equal(vault.status().saved, false)
  accepted()
  assert.equal(vault.status().saved, true)
  assert(!JSON.stringify(vault.status()).includes(phrase))
  assert(!readFileSync(join(dir, 'sc-telemetry.bin')).includes(phrase))
  const reopened = phraseVault(dir, provider, 'win32')
  accepted = null
  reopened.connect(session, '', false)
  assert.equal(typeof accepted, 'function')
  reopened.connect(session, phrase, true)
  reopened.forget()
  accepted()
  assert.deepEqual(readdirSync(dir), [])
  const locked = phraseVault(dir, { isEncryptionAvailable: () => false }, 'win32')
  locked.connect(session, phrase, true)
  accepted()
  assert(locked.status().error)
  assert.deepEqual(readdirSync(dir), [])
  assert.equal(phraseVault(dir, provider, 'linux').status().available, false)
})
