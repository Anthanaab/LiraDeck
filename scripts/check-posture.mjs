// Vérifie sous Windows la lecture des touches à pied : ignorées devant une autre fenêtre,
// suivies devant une fenêtre nommée comme le jeu. Les appuis sont simulés sur cette machine.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createPosture } from '../src/main/starcitizen/posture.js'
import { defaultFoot } from '../src/shared/footKeys.js'

const script = String.raw`
Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;
public class Game : Form {
  [DllImport("user32.dll")] static extern void keybd_event(byte key, byte scan, uint flags, IntPtr extra);
  [DllImport("user32.dll")] static extern uint MapVirtualKeyW(uint code, uint type);
  int step;
  void Press(byte scan, bool up) { keybd_event((byte)MapVirtualKeyW(scan, 1), scan, up ? 2u : 0u, IntPtr.Zero); }
  protected override void OnShown(EventArgs e) {
    base.OnShown(e);
    Text = "Autre fenêtre";
    TopMost = true;
    Activate();
    var t = new Timer { Interval = 400 };
    t.Tick += (s, a) => {
      step++;
      if (step == 2) Press(0x1D, false);
      if (step == 3) Press(0x1D, true);
      if (step == 4) Text = "Star Citizen ";
      if (step == 6) Press(0x11, false);
      if (step == 7) Press(0x2A, false);
      if (step == 8) { Press(0x11, true); Press(0x2A, true); }
      if (step == 9) Press(0x1D, false);
      if (step == 10) Press(0x1D, true);
      if (step == 11) Press(0x03, false);
      if (step == 12) Press(0x03, true);
      if (step == 13) Press(0x13, false);
      if (step == 15) Press(0x13, true);
      if (step == 16) Close();
    };
    t.Start();
  }
}
'@
[Windows.Forms.Application]::Run((New-Object Game))
`
const posture = createPosture({ settings: () => ({ ...defaultFoot, enabled: true }) })
const seen = []
const feed = setInterval(() => {
  posture.follow(true)
  const { walking, running, crouched, armed } = posture.read() ?? {}
  const now = [walking && (running ? 'course' : 'marche'), crouched && 'accroupi', armed && 'arme'].filter(Boolean).join('+') || 'debout'
  if (seen.at(-1) !== now) seen.push(now)
}, 50)
const game = spawn('powershell', ['-NoProfile', '-STA', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], {
  stdio: ['ignore', 'inherit', 'inherit']
})
const exit = await new Promise((done) => game.on('exit', done))
clearInterval(feed)
posture.stop()
assert.equal(exit, 0)
assert.deepEqual(seen, ['debout', 'marche', 'course', 'debout', 'accroupi', 'accroupi+arme', 'accroupi'])
console.log('Posture · touches suivies seulement devant la fenêtre du jeu')
