import { readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import yaml from 'js-yaml'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
assert.match(version, /^\d+\.\d+\.\d+$/)
const name = 'LiraDeck-Setup-' + version + '.exe'
const installer = readFileSync('dist/' + name)
const hash = createHash('sha512').update(installer).digest('base64')
const info = yaml.load(readFileSync('dist/latest.yml', 'utf8'))
assert.equal(info.version, version)
assert.equal(info.path, name)
assert.equal(info.sha512, hash)
assert.equal(info.files.length, 1)
assert.equal(info.files[0].url, name)
assert.equal(info.files[0].sha512, hash)
assert.equal(info.files[0].size, installer.length)
assert.ok(statSync('dist/' + name + '.blockmap').size > 0)
