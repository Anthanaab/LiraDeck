// Manual integration check after retiring a GitHub release. Downloads, never runs,
// the public installer into a temporary cache. No tokens or user settings.
const { NsisUpdater } = require('electron-updater/out/NsisUpdater')
const { GitHubProvider } = require('electron-updater/out/providers/GitHubProvider')
const { ElectronHttpExecutor } = require('electron-updater/out/electronHttpExecutor')
const { httpExecutor } = require('builder-util')
const { CancellationToken } = require('builder-util-runtime')
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
const { createHash } = require('node:crypto')
const assert = require('node:assert/strict')
const asar = require('@electron/asar'),
  yaml = require('js-yaml')
async function check() {
  const [resources, target] = process.argv.slice(2)
  assert(
    resources && target,
    'Usage: node scripts/check-updater-fallback.cjs <old-resources-dir> <expected-latest-version>'
  )
  const appUpdateConfigPath = path.join(resources, 'app-update.yml')
  const config = yaml.load(fs.readFileSync(appUpdateConfigPath, 'utf8'))
  assert.equal(config.provider, 'github')
  assert.equal(config.owner, 'Anthanaab')
  assert.equal(config.repo, 'LiraDeck')
  const read = (name) =>
    asar.extractFile(path.join(resources, 'app.asar'), name).toString().replaceAll('\r\n', '\n')
  const version = JSON.parse(read('package.json')).version
  for (const name of [
    'AppUpdater',
    'BaseUpdater',
    'NsisUpdater',
    'electronHttpExecutor',
    'providers/GitHubProvider'
  ]) {
    const rel = 'electron-updater/out/' + name + '.js'
    assert(
      read('node_modules/' + rel) === fs.readFileSync(require.resolve(rel), 'utf8').replaceAll('\r\n', '\n'),
      name
    )
  }
  console.log('Code du client public vérifié', version)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lira-nsis-'))
  try {
    const client = new NsisUpdater(null, {
      version,
      name: 'LiraDeck',
      isPackaged: true,
      baseCachePath: tmp,
      userDataPath: tmp,
      appUpdateConfigPath,
      onQuit() {}
    })
    client.autoInstallOnAppQuit = false
    let fallback = false,
      downloads = 0,
      missing = false
    client.logger = {
      info() {},
      debug() {},
      warn() {},
      error(message) {
        if (message.includes('fallback to full download')) fallback = true
      }
    }
    client.httpExecutor = Object.create(httpExecutor)
    client.httpExecutor.downloadToBuffer = async (url, options) => {
      try {
        return await httpExecutor.downloadToBuffer(url, options)
      } catch (e) {
        if (
          url.pathname.endsWith('/v' + version + '/LiraDeck-Setup-' + version + '.exe.blockmap') &&
          /404/.test(e.message)
        ) {
          missing = true
          console.log('HTTP 404', url.pathname)
        }
        throw e
      }
    }
    client.httpExecutor.download = async (url, dest, options) => {
      assert.equal(
        url.href,
        'https://github.com/Anthanaab/LiraDeck/releases/download/v' +
          target +
          '/LiraDeck-Setup-' +
          target +
          '.exe'
      )
      downloads++
      // Keep the updater's file writer, use Node HTTPS in this headless test.
      return ElectronHttpExecutor.prototype.download.call(httpExecutor, url, dest, options)
    }
    const provider = new GitHubProvider(config, client, { platform: 'win32', executor: client.httpExecutor })
    const info = await provider.getLatestVersion()
    assert.equal(info.version, target)
    const [download] = await client.doDownloadUpdate({
      updateInfoAndProvider: { provider, info },
      requestHeaders: { Accept: '*/*' },
      disableWebInstaller: true,
      disableDifferentialDownload: false,
      cancellationToken: new CancellationToken()
    })
    assert(missing && fallback, 'Expected the old blockmap to be missing and full download to take over')
    assert.equal(downloads, 1)
    const file = fs.readFileSync(download)
    assert.equal(file.length, info.files[0].size)
    assert.equal(createHash('sha512').update(file).digest('base64'), info.sha512)
    console.log(
      'Téléchargement complet unique',
      target,
      file.length,
      'octets · SHA-512 OK · aucune installation'
    )
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}
check().catch((e) => {
  console.error(e.message.split('?')[0].slice(0, 200))
  process.exitCode = 1
})
