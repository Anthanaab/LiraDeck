import { alarmed } from "./tableau.js";
import { onSurface } from "./modules.js";

// Saut quantique de l’hologramme : le vaisseau s’élance dans un tunnel, y reste le temps
// du trajet, puis revient. Seul l’état annoncé par le jeu déclenche la scène.
const finite = Number.isFinite;
const unit = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => unit(v) ** 2 * (3 - 2 * unit(v));
const mix = (a, b, v) => (v === 1 ? b : a + (b - a) * v);
const spring = 1.70158;
// Le vaisseau prend son élan vers nous avant de partir, et dépasse un peu sa place au retour.
const leap = (v) => v * v * ((spring + 1) * v - spring);
const settle = (v) => 1 + (spring + 1) * (v - 1) ** 3 + spring * (v - 1) ** 2;

const length = { align: 700, travel: 1700, rest: 1500 };
const calm = { ship: 1, lift: 0, stage: 1, tunnel: 0, speed: 0 };
const poses = {
  rest: () => calm,
  align: (charge) => ({
    ...calm,
    stage: 1 - 0.35 * charge,
    tunnel: 0.16 + 0.4 * charge,
    speed: 0.1 + 0.3 * charge,
  }),
  travel: () => ({ ship: 0.4, lift: -14, stage: 0, tunnel: 1, speed: 1 }),
};

// Un tir, un missile ou un véhicule au sol rendent tout de suite la vue des boucliers.
export function jumpOf(data) {
  const q = data?.systems?.quantum;
  const signals = data?.systems?.signals;
  const danger =
    data?.impact ||
    data?.hit === true ||
    alarmed(signals?.missile) ||
    alarmed(signals?.hit);
  if (danger || onSurface(data?.kind))
    return { phase: "rest", urgent: !!danger };
  return {
    phase: q?.state === "travel" || q?.state === "align" ? q.state : "rest",
    charge: unit(
      finite(q?.spool) ? q.spool : finite(q?.calibration) ? q.calibration : 0,
    ),
    eta: finite(q?.eta) ? q.eta : null,
    distance: finite(q?.distance) ? q.distance : null,
    total: finite(q?.total) ? q.total : null,
  };
}

export function createJump() {
  let phase = null;
  let from = calm;
  let since = 0;
  let charge = 0;
  let start = null;
  let progress = null;
  const pose = (now) => {
    if (!phase) return { ...calm, flash: 0, progress: null, moving: false };
    const t = finite(since) ? unit((now - since) / length[phase]) : 1;
    const goal = poses[phase](charge);
    const curve =
      phase === "travel"
        ? leap
        : phase === "rest" && from.ship < 1
          ? settle
          : smooth;
    const ease = smooth(phase === "travel" ? t * 1.5 : t);
    return {
      ship: mix(from.ship, goal.ship, t === 1 ? 1 : curve(t)),
      lift: mix(from.lift, goal.lift, smooth(t)),
      stage: mix(from.stage, goal.stage, ease),
      tunnel: mix(from.tunnel, goal.tunnel, ease),
      speed: mix(from.speed, goal.speed, ease),
      flash: phase === "travel" && t > 0.45 && t < 1 ? (t - 0.45) / 0.55 : 0,
      progress: phase === "travel" ? progress : null,
      moving: t < 1 || phase !== "rest",
    };
  };
  return {
    get phase() {
      return phase ?? "rest";
    },
    pose,
    // Sans donnée, la scène s’efface. Elle reprend ensuite là où en est le jeu, sans rejouer le départ.
    update(next, now) {
      if (!next || next.urgent) {
        phase = next ? "rest" : null;
        since = -Infinity;
        start = progress = null;
        return;
      }
      if (phase !== next.phase) {
        from = pose(now);
        since = phase === null ? -Infinity : now;
        phase = next.phase;
        start = progress = null;
      }
      charge = next.charge ?? 0;
      if (phase !== "travel" || next.distance === null) return;
      // Le jeu ne donne que la distance restante : le début du saut sert de repère.
      start = Math.max(start ?? next.total ?? 0, next.distance);
      progress = start > 0 ? unit(1 - next.distance / start) : null;
    },
  };
}

// Traits et anneaux toujours aux mêmes places : aucune allocation pendant l’animation.
const seed = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
const streaks = Array.from({ length: 130 }, (_, i) => ({
  angle: ((i * 0.618034) % 1) * Math.PI * 2,
  radius: 0.7 + 0.55 * seed(i + 1),
  depth: seed(i + 200),
  width: 0.7 + 1.5 * seed(i + 400),
  bright: i % 4 === 0,
}));
const rings = 9;
const near = 0.16;

export function paintTunnel(
  ctx,
  { width, height, travelled, pose, color, bright },
) {
  ctx.clearRect(0, 0, width, height);
  if (pose.tunnel < 0.005) return;
  const scale = width / 634;
  const cx = width / 2;
  const cy = height / 2 - 14 * scale;
  const rx = 92 * scale;
  const ry = 62 * scale;
  const at = (turn) => 1 - (((turn % 1) + 1) % 1);
  ctx.lineCap = "round";
  // Les anneaux donnent la paroi, les traits la vitesse.
  ctx.strokeStyle = color;
  for (let i = 0; i < rings; i++) {
    const z = Math.max(near, at(travelled * 0.55 + i / rings));
    ctx.globalAlpha =
      0.65 * pose.tunnel * smooth((1 - z) * 2.4) * smooth((z - near) * 5);
    ctx.lineWidth = Math.min(3, 0.5 / z) * scale;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx / z, ry / z, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const reach = 0.02 + 0.2 * pose.speed;
  for (const s of streaks) {
    const z = at(travelled + s.depth);
    if (z < near) continue;
    const tail = z + reach * (0.5 + z);
    const x = Math.cos(s.angle) * s.radius * rx;
    const y = Math.sin(s.angle) * s.radius * ry;
    ctx.strokeStyle = s.bright ? bright : color;
    ctx.globalAlpha =
      pose.tunnel * smooth((1 - z) * 2.2) * (s.bright ? 0.95 : 0.7);
    ctx.lineWidth = Math.min(3.4, (s.width * 0.42) / z) * scale;
    ctx.beginPath();
    ctx.moveTo(cx + x / tail, cy + y / tail);
    ctx.lineTo(cx + x / z, cy + y / z);
    ctx.stroke();
  }
  // La lueur du fond grandit avec le trajet réellement parcouru.
  const glow = (34 + 62 * (pose.progress ?? 0)) * scale;
  const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, glow);
  light.addColorStop(0, color);
  light.addColorStop(1, "transparent");
  ctx.fillStyle = light;
  ctx.globalAlpha = pose.tunnel * (0.28 + 0.4 * (pose.progress ?? 0));
  ctx.beginPath();
  ctx.arc(cx, cy, glow, 0, Math.PI * 2);
  ctx.fill();
  if (pose.flash) {
    ctx.strokeStyle = bright;
    ctx.globalAlpha = 0.9 * (1 - pose.flash);
    ctx.lineWidth = (1 + 7 * (1 - pose.flash)) * scale;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      mix(20, 330, pose.flash) * scale,
      mix(13, 220, pose.flash) * scale,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
