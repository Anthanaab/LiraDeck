# Publie la release courante de LiraOS sur le depot PUBLIC (Anthanaab/LiraOS)
# via GitHub CLI (gh). Construit l'installeur puis cree la release avec ses 3
# assets (exe + blockmap + latest.yml) pour l'auto-update.
#
# Prerequis : gh authentifie (gh auth login). Le source reste sur le depot prive.
# ASCII uniquement (Windows PowerShell 5.1 lit mal l'UTF-8 sans BOM).
#
# Usage :
#   powershell -File scripts/publish-release.ps1                 # notes minimales
#   powershell -File scripts/publish-release.ps1 notes.md        # notes depuis un fichier

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$version = node -p "require('./package.json').version"
$tag = "v$version"
Write-Host "Release LiraOS $tag" -ForegroundColor Cyan

# 1. Build de l'installeur (sans publication electron-builder : on passe par gh).
Write-Host "Build de l'installeur..." -ForegroundColor DarkGray
& npm.cmd run package:win | Out-Null

# 2. Verifie les 3 assets attendus.
$exe = "dist/LiraOS-Setup-$version.exe"
$map = "dist/LiraOS-Setup-$version.exe.blockmap"
$yml = "dist/latest.yml"
foreach ($f in @($exe, $map, $yml)) {
  if (-not (Test-Path $f)) { throw "Fichier manquant : $f" }
}

# 3. Notes de version : fichier fourni, sinon note minimale.
$notesFile = $args[0]
if ($notesFile -and (Test-Path $notesFile)) {
  $notesArgs = @('--notes-file', $notesFile)
} else {
  $notesArgs = @('--notes', "LiraOS $tag")
}

# 4. Cree la release sur le depot public avec ses assets.
Write-Host "Publication sur GitHub (Anthanaab/LiraOS)..." -ForegroundColor DarkGray
gh release create $tag $exe $map $yml --repo Anthanaab/LiraOS --title "LiraOS $tag" @notesArgs

Write-Host "Release $tag publiee." -ForegroundColor Green
