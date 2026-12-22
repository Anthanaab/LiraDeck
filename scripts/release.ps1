# Publie une release Lira Deck sur GitHub Releases.
# Le token n'est JAMAIS ecrit dans un fichier suivi par git :
#  - soit dans .gh-token (gitignore) a la racine du projet,
#  - soit demande a l'execution (saisie masquee).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$tokenFile = Join-Path $root '.gh-token'
if (Test-Path $tokenFile) {
  $token = (Get-Content $tokenFile -Raw).Trim()
  Write-Host "Token lu depuis .gh-token" -ForegroundColor DarkGray
} else {
  Write-Host "Astuce : cree un fichier .gh-token (gitignore) avec ton token pour ne plus le saisir." -ForegroundColor DarkGray
  $sec = Read-Host "Colle ton token GitHub (scope public_repo)" -AsSecureString
  $token = [System.Net.NetworkCredential]::new('', $sec).Password
}

if ([string]::IsNullOrWhiteSpace($token)) { throw "Token vide. Abandon." }

$env:GH_TOKEN = $token
$version = node -p "require('./package.json').version"
Write-Host "`nBuild + publication de la release (version $version)..." -ForegroundColor Cyan
# npm.cmd (et non npm) pour ne pas dependre de la politique d'execution PowerShell.
& npm.cmd run release

# Nettoyage : retire le token de l'environnement de cette session.
$env:GH_TOKEN = $null
Write-Host "`nTermine. Va sur https://github.com/Anthanaab/LiraDeck/releases pour publier le brouillon." -ForegroundColor Green
