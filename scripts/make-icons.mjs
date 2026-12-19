// Génère les icônes de l'app à partir de build/icon.svg :
//  - build/icon.png (512) pour l'icône de fenêtre / Linux
//  - build/icon.ico (multi-tailles) pour l'exécutable Windows
// Lancer : node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import pngToIco from 'png-to-ico'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const svg = readFileSync(join(root, 'build', 'icon.svg'))

// PNG 512 (icône principale)
await sharp(svg, { density: 384 }).resize(512, 512).png().toFile(join(root, 'build', 'icon.png'))

// ICO multi-résolutions
const sizes = [16, 24, 32, 48, 64, 128, 256]
const pngs = await Promise.all(
  sizes.map((s) => sharp(svg, { density: 384 }).resize(s, s).png().toBuffer())
)
writeFileSync(join(root, 'build', 'icon.ico'), await pngToIco(pngs))

console.log('Icônes générées : build/icon.png, build/icon.ico')
