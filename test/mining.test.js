import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanGear,
  gadgets,
  judge,
  lasers,
  modules,
  reach,
} from "../src/renderer/public/deck/mining.js";

const gear = (laser, more = {}) => cleanGear({ laser, ...more });

test("Minage · masse maximale selon la puissance et la résistance", () => {
  assert.equal(Math.round(reach(gear("helix-1"), 0)), 19500);
  // Lancet ne change pas la résistance : la moitié de la puissance est perdue à 50 %.
  assert.equal(Math.round(reach(gear("lancet-1"), 50)), 7800);
  assert.equal(
    Math.round(reach(gear("helix-1"), 50)),
    Math.round(19500 * 0.65),
  );
  assert.equal(reach(gear("arbor-1"), 100), 0);
});
test("Minage · exemple des calculateurs de joueurs, trois Hofstede S2 et deux Surge à 15 %", () => {
  const mole = gear("hofstede-2", { count: 3, modules: ["surge", "surge"] });
  assert(Math.abs(reach(mole, 15) / 126630 - 1) < 0.005);
});
test("Minage · verdict, réserve de 15 % et conseil utile seulement", () => {
  const lancet = gear("lancet-1");
  const limit = reach(lancet, 20);
  assert.equal(judge(lancet, limit / 1.2, 20).state, "ok");
  assert.equal(judge(lancet, limit / 1.1, 20).state, "tight");
  assert.equal(judge(lancet, limit * 1.01, 20).state, "no");
  assert.equal(judge(lancet, limit / 1.2, 20).help, null);
  assert.deepEqual(judge(gear("lancet-1"), 7000, 50).help, {
    gadget: "optimax",
  });
  assert.deepEqual(
    judge(gear("lancet-1", { gadget: "sabir" }), 20000, 50).help,
    { count: 2 },
  );
  assert.equal(judge(lancet, 5e6, 20).help, null);
});
test("Minage · saisie absente ou hors limites, aucun verdict", () => {
  for (const [mass, resistance] of [
    [NaN, 10],
    [0, 10],
    [-5, 10],
    [100, NaN],
    [100, -1],
    [100, 101],
  ])
    assert.equal(judge(gear("helix-1"), mass, resistance), null);
});
test("Minage · équipement enregistré abîmé ou trop chargé", () => {
  const standard = { laser: "arbor-1", count: 1, modules: [""], gadget: "" };
  for (const wrong of [
    undefined,
    null,
    4,
    {},
    { laser: "constructor", count: 99.5, modules: "x", gadget: "__proto__" },
  ])
    assert.deepEqual(cleanGear(wrong), standard);
  assert.deepEqual(
    cleanGear({ laser: "klein-1", modules: ["surge"], count: 80 }).modules,
    [],
  );
  assert.equal(cleanGear({ laser: "klein-1", count: 80 }).count, 6);
});
test("Minage · tables cohérentes", () => {
  for (const [, power, factor, slots, size] of Object.values(lasers))
    assert(
      power > 2000 &&
        factor > 0.5 &&
        factor < 1.3 &&
        slots <= 3 &&
        [1, 2].includes(size),
    );
  for (const [, power, factor] of Object.values(modules))
    assert(power > 0.8 && power <= 1.5 && factor > 0.7 && factor < 1.2);
  assert.equal(gadgets.sabir[1], 0.5);
});
