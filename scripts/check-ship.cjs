// Après npm run build : la coque dessinée par la carte graphique (ici émulée par
// SwiftShader) doit être la même que celle calculée par le processeur.
const { _electron } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'lira-coque-'))
;(async () => {
  const app = await _electron.launch({
    executablePath: require('electron'),
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--user-data-dir=' + temp,
      '.'
    ],
    timeout: 15000
  })
  try {
    const p = await app.firstWindow()
    await p.locator('.deck-banner').waitFor()
    const report = await p.evaluate(async () => {
      const load = (name) => import(new URL('deck/' + name, document.baseURI).href)
      const { shipRenderer } = await load('ship-gpu.js')
      const { projectShip, shipPoints, shipSurface } = await load('airframe3d.js')
      const { shadeScan, bandFrequency } = await load('depth.js')
      const gpu = shipRenderer({ caveat: true })
      if (!gpu) return null
      const results = []
      for (const [variant, width, tint, yaw] of [
        [0, 420, null, -1],
        [1, 639, [1, 0.45, 0], 0.7],
        [2, 420, [0.2, 0.9, 0.5], 2.4],
        [0, 960, null, 0]
      ]) {
        const pose = [yaw, yaw ? 0.47 : Math.PI / 2, variant, yaw ? 0.2 : 0, yaw ? -0.1 : 0]
        const surface = projectShip(...pose, shipSurface(width))
        const { height } = surface
        const expected = new ImageData(width, height)
        shadeScan(surface.depth, expected, width / 160, 0, surface.material, tint)
        const image = gpu.draw(shipPoints(...pose, width, height), width, height, bandFrequency(width / 160), tint)
        const canvas = new OffscreenCanvas(width, height)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(image, 0, 0)
        const actual = ctx.getImageData(0, 0, width, height).data
        let covered = 0,
          different = 0
        for (let i = 0; i < actual.length; i += 4) {
          if (!expected.data[i + 3] && !actual[i + 3]) continue
          covered++
          if ([0, 1, 2, 3].some((k) => Math.abs(actual[i + k] - expected.data[i + k]) > 10)) different++
        }
        results.push({ variant, width, covered, different })
      }
      return results
    })
    if (!report) return console.log('Coque · WebGL indisponible ici, comparaison ignorée')
    console.log(JSON.stringify(report))
    for (const { covered, different } of report) {
      assert.ok(covered > 5000)
      assert.ok(different / covered < 0.03)
    }
    console.log('Coque · même image par la carte graphique et par le processeur')
  } finally {
    await app.close()
    // Windows garde parfois un fichier ouvert un instant après la fermeture.
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
