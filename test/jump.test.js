import test from "node:test";
import assert from "node:assert/strict";
import { createJump, jumpOf } from "../src/renderer/public/deck/jump.js";

const drive = (state, more = {}) => ({
  systems: { quantum: { state, spool: 1, calibration: 1, ...more } },
});
const rig = () => {
  const jump = createJump();
  return {
    jump,
    at: (data, now) => (jump.update(data && jumpOf(data), now), jump.pose(now)),
  };
};

test("Saut · le vaisseau part, reste dans le tunnel puis revient à sa place", () => {
  const { at, jump } = rig();
  assert.equal(at(drive("idle"), 0).moving, false);
  at(drive("align", { spool: 0.5 }), 100);
  const aligned = at(drive("align", { spool: 0.5 }), 1000);
  assert.equal(aligned.ship, 1);
  assert(aligned.tunnel > 0.3 && aligned.tunnel < 0.5);
  at(drive("travel", { distance: 100 }), 1100);
  assert(jump.pose(1500).ship > 1, "un élan avant le départ");
  const away = at(drive("travel", { distance: 25 }), 4000);
  assert.deepEqual(
    [away.ship, away.stage, away.tunnel, away.progress],
    [0.4, 0, 1, 0.75],
  );
  at(drive("cooldown"), 5000);
  const before = jump.pose(5000);
  assert(
    Math.abs(before.ship - 0.4) < 0.001,
    "le retour part de la pose affichée",
  );
  const home = jump.pose(7000);
  assert.deepEqual(
    [home.ship, home.stage, home.tunnel, home.moving],
    [1, 1, 0, false],
  );
});
test("Saut · écran ouvert en plein trajet ou après une coupure, sans rejouer le départ", () => {
  const { at } = rig();
  assert.equal(at(drive("travel"), 10).ship, 0.4);
  assert.equal(at(null, 20).moving, false);
  assert.equal(at(drive("travel"), 30).ship, 0.4);
});
test("Saut · un changement en cours de départ ne fait pas sauter l’image", () => {
  const { at, jump } = rig();
  at(drive("idle"), 0);
  at(drive("travel"), 10);
  const cut = jump.pose(1100);
  const next = at(drive("idle"), 1100);
  for (const key of ["ship", "lift", "stage", "tunnel"])
    assert(Math.abs(cut[key] - next[key]) < 1e-9, key);
});
test("Saut · impact, missile et véhicule au sol rendent la vue des boucliers", () => {
  for (const danger of [
    { impact: { id: 1, face: 0, age: 0 } },
    { hit: true },
    { systems: { ...drive("travel").systems, signals: { missile: "major" } } },
  ]) {
    const { at } = rig();
    at(drive("travel"), 0);
    const shown = at({ ...drive("travel"), ...danger }, 3000);
    assert.deepEqual([shown.ship, shown.stage, shown.moving], [1, 1, false]);
  }
  assert.equal(jumpOf({ ...drive("travel"), kind: "ground" }).phase, "rest");
});
test("Saut · mesures absentes, aucune valeur inventée", () => {
  const { at } = rig();
  assert.equal(at({}, 0).moving, false);
  assert.equal(
    at(drive("travel", { distance: null, eta: null }), 1).progress,
    null,
  );
  assert.equal(jumpOf(drive("travel", { eta: null })).eta, null);
  assert.equal(
    jumpOf(drive("align", { spool: null, calibration: null })).charge,
    0,
  );
  for (const state of ["off", "idle", "cooldown", null])
    assert.equal(jumpOf(drive(state)).phase, "rest");
});
