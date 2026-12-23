// Compile le programme d’écoute avec le compilateur C# livré avec Windows.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

if (process.platform !== 'win32') console.log('Moteur vocal Windows : rien à compiler sur ce système.')
else {
  const net = join(process.env.WINDIR, 'Microsoft.NET', 'Framework64', 'v4.0.30319')
  mkdirSync('native/bin', { recursive: true })
  execFileSync(
    join(net, 'csc.exe'),
    [
      '/nologo',
      '/codepage:65001',
      '/optimize',
      '/target:exe',
      '/platform:x64',
      '/out:native\\bin\\LiraEcoute.exe',
      '/r:' + join(net, 'WPF', 'System.Speech.dll'),
      'native\\LiraEcoute.cs'
    ],
    { stdio: 'inherit' }
  )
}
