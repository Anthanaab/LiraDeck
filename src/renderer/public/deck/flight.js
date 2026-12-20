// Un demi-cadre par constructeur, réfléchi autour du vaisseau.
// Les tracés restent derrière les quatre secteurs tactiles.
export const instruments = {
  rsi: [
    'M-241 -52H-183L-159 -28V43H-238M-228 -46H-186M-144 -43V-91L-92 -136H-37M-143 50V90L-99 125H-43',
    'M21 153V60L56 25H164L199 60V153',
    24
  ],
  origin: [
    'M-245 36Q-204 73 -162 36M-244 42Q-204 80 -164 42M-152 61Q-197 -115 -47 -139M-151 65Q-115 117 -61 128',
    'M30 158A95 95 0 1 1 190 158',
    0
  ],
  anvil: [
    'M-243 -18V-46H-222M-185 -46H-164V-18M-243 19V46H-223M-184 46H-164V19M-145 -55L-111 -108H-77M-145 55L-111 108H-77M-65 -65L-48 -48M-65 65L-48 48',
    'M27 155L18 79L65 26H155L202 79L193 155',
    32
  ],
  aegis: [
    'M-243 -8H-162L-151 1L-162 18H-243M-238 45H-169M-137 -48V-119H-74M-135 52V119H-74M-88 -41H-63M-88 41H-63',
    'M24 161V65Q24 22 67 22H153Q196 22 196 65V161',
    16
  ],
  misc: [
    'M-245 43H-173Q-160 43 -160 27V-37H-245M-151 55Q-137 140 -47 131M-152 -52Q-141 -136 -41 -131',
    'M21 159V90A89 70 0 0 1 199 90V159',
    12
  ],
  mirai: [
    'M-244 51L-175 42L-152 -51M-243 57L-175 48M-153 -75L-113 -137H-58M-152 62L-101 127H-52M-99 -74L-76 -65M-99 74L-76 65',
    'M18 160L56 32L110 14L164 32L202 160',
    36
  ],
  crusader: [
    'M-245 -47H-168L-157 -36V35L-171 48H-245M-244 -40H-180M-145 -71V-100L-111 -134H-50M-145 70V100L-111 134H-50',
    'M29 161V43L49 23H171L191 43V161',
    0
  ],
  argo: [
    'M-243 -42H-164V44H-243ZM-244 -15H-164M-243 19H-164M-147 -52V-130H-42M-147 47V130H-45M-110 -85L-141 -116M-109 85L-141 117',
    'M19 157V24H201V157',
    20
  ],
  co: [
    'M-243 -34L-230 -48H-177L-159 -28V29L-177 46H-230L-243 34ZM-152 -66L-79 -135H-40M-152 66L-79 135H-40M-152 -79L-88 -139',
    'M21 152V70L74 17H146L199 70V152',
    28
  ],
  esperia: [
    'M-243 -87L-159 -40V42L-239 85L-209 50M-239 -77L-171 -41M-149 -58L-133 -132L-54 -111M-149 58L-133 132L-54 111',
    'M36 162L14 23L110 50L206 23L184 162',
    18
  ],
  banu: [
    'M-245 0Q-206 -112 -157 0Q-206 112 -245 0ZM-158 -35Q-196 -122 -47 -132Q-144 -90 -156 -53M-158 45Q-149 137 -45 118',
    'M44 161Q-27 56 110 13Q247 56 176 161',
    0
  ],
  gatac: [
    'M-246 46L-239 -39L-204 -66L-169 -39L-162 46ZM-237 54H-159M-154 89L-68 -113L-38 -142M-145 85L-68 116',
    'M15 158L110 12L205 158',
    22
  ],
  tumbril: [
    'M-243 39V-14Q-203 -83 -164 -14V39ZM-238 46H-168M-142 -62A157 157 0 0 1 -42 -143M-142 62L-75 132',
    'M41 160A88 88 0 1 1 179 160',
    40
  ],
  kruger: [
    'M-245 0A41 50 0 1 1 -163 0A41 50 0 1 1 -245 0M-237 41Q-204 75 -171 41M-155 -54Q-127 -141 -40 -141M-155 54Q-127 141 -40 141',
    'M18 125A92 92 0 1 1 202 125',
    48
  ],
  aopoa: [
    'M-243 -20Q-222 -74 -180 -38L-159 0L-180 38Q-222 74 -243 20M-150 -55Q-57 -108 -43 -145M-150 55Q-57 108 -43 145M-146 -60L-142 -119M-146 60L-142 119',
    'M25 149Q65 40 110 17Q155 40 195 149',
    14
  ]
}
export function fuelScale(brand, value) {
  const [, path, count] = instruments[brand]
  const fraction = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0
  const width = count ? 10 : 4
  return (
    `<g stroke-width="${width}" stroke-linejoin="round"><path d="${path}" stroke="var(--hud-track)"/><path d="${path}" class="level" stroke="currentColor" pathLength="100" stroke-dasharray="${fraction} 101"/>` +
    (count
      ? `<path d="${path}" stroke="var(--base)" stroke-width="12" pathLength="${count}" stroke-dasharray=".14 .86"/>`
      : '') +
    '</g>'
  )
}

export function flightFrame(brand, speed, heading) {
  const [outline] = instruments[brand]
  let tape = ''
  // Ruban de cap glissant, graduations tous les 5 degrés.
  if (Number.isFinite(heading)) {
    for (let offset = -4; offset <= 5; offset++) {
      const tick = Math.floor(heading / 5) * 5 + offset * 5
      const x = (tick - heading) * 4
      if (Math.abs(x) > 92) continue
      tape += `<path d="M${x} -141v${tick % 10 === 0 ? 6 : 3}"/>`
      if (tick % 20 === 0) tape += `<text x="${x}" y="-148">${(tick + 360) % 360}</text>`
    }
  }
  // Échelle de vitesse à gauche, aucune interpolation de valeurs absentes.
  if (Number.isFinite(speed)) {
    const step = speed < 100 ? 5 : 25
    for (let i = -2; i <= 3; i++) {
      const v = (Math.floor(speed / step) + i) * step
      const y = ((speed - v) * 22) / step
      if (v < 0 || Math.abs(y) > 28) continue
      tape += `<path d="M-240 ${y - 110}h8"/><text x="-210" y="${y - 106}">${v}</text>`
    }
    tape += '<path d="M-247 -115l6 5 -6 5Z" fill="currentColor"/>'
  }
  const side = `<path d="${outline}"/>`
  return `<g stroke="var(--hud-hull)" stroke-width="1.6">${side}<g transform="scale(-1 1)">${side}</g></g><g class="flightTape" stroke="currentColor">${tape}</g>`
}
