// Restore the unchanged runtime from our pinned Windows distribution. Never run the installer.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { path7za } from '7zip-bin'
import { extractFile } from '@electron/asar'

const filename = 'live2dcubismcore.min.js'
const asset = 'https://github.com/Anthanaab/LiraOS/releases/download/v0.1.29/LiraOS-Setup-0.1.29.exe'
function verify(bytes, digest) {
  if (createHash('sha256').update(bytes).digest('hex') !== digest) throw Error('Empreinte SHA-256 incorrecte')
}
const dir = mkdtempSync(join(tmpdir(), 'lira-core-'))
try {
  const pkg = join(dir, 'setup.exe')
  execFileSync(process.platform === 'win32' ? 'curl.exe' : 'curl',
    ['--proto', '=https', '--fail', '--location', '--retry', '3', '--silent', '--show-error', '-o', pkg, asset])
  verify(readFileSync(pkg), '91be4fc0d3a916cc2465fdf347d04bafa2e8b87711692de8bb1f00ff171b096b')
  if (process.platform !== 'win32') chmodSync(path7za, 0o755)
  execFileSync(path7za, ['x', '-t7z', pkg, 'resources/app.asar'], { cwd: dir })
  const core = extractFile(join(dir, 'resources/app.asar'), join('out', 'renderer', filename))
  verify(core, '25ae938cb4fe282ce189b357bcc97e603d1e1f7ec78bf04150d401c23cdc792f')
  writeFileSync(join('src/renderer/public', filename), core)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
