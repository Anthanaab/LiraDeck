import { finite, line, node, put, whole } from "./cards.js";

// Carte « Minage » : un laser de vaisseau peut-il casser le rocher scanné ?
// Règle : un rocher perd 0,2 de puissance par kilo (decayPerMass, fichiers du jeu), et n’absorbe
// du laser que la part laissée par sa résistance. La tête, les modules et le gadget multiplient
// cette résistance. Plusieurs têtes ajoutent leurs puissances. CIG ne publie pas cette règle :
// elle vient des joueurs, qui l’ont comparée à des rochers cassés en jeu.
const loss = 0.2;
// Sous 15 % de réserve, la charge monte trop lentement pour y compter.
const margin = 1.15;
export const maxLasers = 6;
export const miningKey = "lira-mining-v1";

// Relevé de l’Alpha 5.0.0 (LIVE 13486822), fichiers du jeu lus par api.star-citizen.wiki.
// Puissance maximale de fracture, effet sur la résistance, emplacements de modules.
export const lasers = {
  "arbor-1": ["Arbor MH1", 2340, 1.25, 1, 1],
  "helix-1": ["Helix I", 3900, 0.7, 2, 1],
  "hofstede-1": ["Hofstede-S1", 2600, 0.7, 1, 1],
  "impact-1": ["Impact I", 2600, 1.1, 2, 1],
  "klein-1": ["Klein-S1", 3120, 0.55, 0, 1],
  "lancet-1": ["Lancet MH1", 3120, 1, 1, 1],
  pitman: ["Pitman", 3900, 1.25, 2, 1],
  hyun: ["Hyūn", 3150, 1.25, 2, 1],
  "arbor-2": ["Arbor MH2", 2900, 1.25, 2, 2],
  "helix-2": ["Helix II", 4930, 0.7, 3, 2],
  "hofstede-2": ["Hofstede-S2", 4060, 0.7, 2, 2],
  "impact-2": ["Impact II", 4060, 1.1, 3, 2],
  "klein-2": ["Klein-S2", 4350, 0.55, 1, 2],
  "lancet-2": ["Lancet MH2", 4350, 1, 2, 2],
};
// Seulement les modules qui changent la fracture : puissance, résistance, à activer ou non.
export const modules = {
  brandt: ["Brandt", 1.35, 1.155, true],
  clearcut: ["Clearcut", 1.15, 1, true],
  deluge: ["Deluge", 1.15, 0.845, false],
  "focus-1": ["Focus", 0.85, 1, false],
  "focus-2": ["Focus II", 0.9, 1, false],
  "focus-3": ["Focus III", 0.95, 1, false],
  lifeline: ["Lifeline", 1, 0.845, true],
  optimum: ["Optimum", 0.85, 1, true],
  overrun: ["Overrun", 1.02, 0.752, false],
  "rieger-1": ["Rieger", 1.15, 1, false],
  "rieger-2": ["Rieger-C2", 1.2, 1, false],
  "rieger-3": ["Rieger-C3", 1.25, 1, false],
  rime: ["Rime", 0.85, 0.752, true],
  stampede: ["Stampede", 1.35, 1, true],
  surge: ["Surge", 1.5, 0.845, true],
};
export const gadgets = {
  boremax: ["BoreMax", 1.1],
  optimax: ["OptiMax", 0.75],
  sabir: ["Sabir", 0.5],
};
const standard = { laser: "arbor-1", count: 1, modules: [], gadget: "" };
const known = (table, key) =>
  typeof key === "string" && Object.hasOwn(table, key);

export function cleanGear(value) {
  const laser = known(lasers, value?.laser) ? value.laser : standard.laser;
  const slots = lasers[laser][3];
  const fitted = Array.isArray(value?.modules) ? value.modules : [];
  return {
    laser,
    count: Number.isInteger(value?.count)
      ? Math.max(1, Math.min(maxLasers, value.count))
      : 1,
    modules: Array.from({ length: slots }, (_, i) =>
      known(modules, fitted[i]) ? fitted[i] : "",
    ),
    gadget: known(gadgets, value?.gadget) ? value.gadget : "",
  };
}
export function readGear() {
  try {
    return cleanGear(JSON.parse(localStorage.getItem(miningKey)));
  } catch {
    return cleanGear();
  }
}
function saveGear(gear) {
  try {
    localStorage.setItem(miningKey, JSON.stringify(gear));
  } catch {
    // Le réglage reste valable jusqu’à la fermeture.
  }
}

// Rocher le plus lourd que cet équipement peut casser à cette résistance (en %).
export function reach(gear, resistance) {
  const [, watts, head] = lasers[gear.laser];
  let power = watts * gear.count;
  let factor = head * (gadgets[gear.gadget]?.[1] ?? 1);
  for (const key of gear.modules)
    if (key) {
      power *= modules[key][1];
      factor *= modules[key][2];
    }
  return Math.max(0, (power * (1 - (resistance / 100) * factor)) / loss);
}
export function judge(gear, mass, resistance) {
  if (!(mass > 0) || !finite(resistance) || resistance < 0 || resistance > 100)
    return null;
  const limit = reach(gear, resistance);
  const verdict = (ratio) =>
    ratio >= margin ? "ok" : ratio >= 1 ? "tight" : "no";
  const state = verdict(limit / mass);
  const passes = (change) =>
    verdict(reach({ ...gear, ...change }, resistance) / mass) === "ok";
  let help = null;
  if (state !== "ok") {
    const gadget = gear.gadget
      ? null
      : ["optimax", "sabir"].find((key) => passes({ gadget: key }));
    if (gadget) help = { gadget };
    else
      for (let count = gear.count + 1; count <= maxLasers && !help; count++)
        if (passes({ count })) help = { count };
  }
  return { state, limit, help };
}

const words = { ok: "Ça passe", tight: "Trop juste", no: "Trop gros" };
// Saisie commune aux vues du tableau. Le rocher n’est jamais enregistré.
let rock = { mass: "", resistance: "" };
let open = null;
let memory = null;
const number = (text) => (text === "" ? NaN : Number(text.replace(",", ".")));
const example = { mass: "14500", resistance: "32" };

export function miningCard(root, { timers: mode }) {
  root.classList.add("tabMine");
  const own = mode === "own";
  const gearNow = () =>
    own
      ? (memory ?? readGear())
      : cleanGear({ laser: "helix-1", modules: ["rieger-3"] });
  const state = node("em", "tabState", root);
  const button = (parent, text, action, name = "") => {
    const el = node("button", name, parent);
    el.type = "button";
    el.textContent = text;
    el.disabled = !own;
    el.onclick = () => {
      action();
      update();
    };
    return el;
  };

  const main = node("div", "mineMain", root);
  const verdict = node("strong", "mineVerdict", main);
  const advice = node("small", "mineAdvice", main);
  const scan = node("div", "mineScan", main);
  const field = (key, title, unit) => {
    const el = button(scan, "", () => (open = { key, text: "" }));
    node("small", "", el).textContent = title;
    const value = node("b", "", el);
    return () =>
      put(
        value,
        shownRock()[key] === "" ? "—" : pretty(shownRock()[key]) + unit,
      );
  };
  const shownRock = () => (own ? rock : example);
  const pretty = (text) =>
    text.includes(",") ? text : whole.format(Number(text));
  const fields = [
    field("mass", "Masse", " kg"),
    field("resistance", "Résistance", " %"),
  ];
  const limit = line(main, "Masse maximale");
  const gearKey = button(main, "", () => (open = { gear: true }), "mineGear");
  gearKey.title = "Changer de laser";
  const gearName = node("b", "", gearKey);
  gearName.translate = false;
  const gearExtra = node("small", "", gearKey);
  gearExtra.translate = false;

  // Pavé à l’écran : le clavier reste au jeu.
  const pad = node("div", "minePad", root);
  const padTitle = node("small", "", pad);
  const padValue = node("strong", "", pad);
  const keys = node("div", "mineKeys", pad);
  const type = (key) => () => {
    const { key: target, text } = open;
    const next = key === "," && !text ? "0," : text + key;
    if (key === "," && text.includes(",")) return;
    if (
      target === "mass"
        ? next.length > 7
        : !/^\d{1,3}(,\d?)?$/.test(next) || number(next) > 100
    )
      return;
    open.text = next.replace(/^0+(?=\d)/, "");
  };
  for (const key of "12345") button(keys, key, type(key));
  const erase = button(keys, "⌫", () => (open.text = open.text.slice(0, -1)));
  erase.setAttribute("aria-label", "Effacer un chiffre");
  for (const key of "67890") button(keys, key, type(key));
  const comma = button(keys, ",", type(","));
  const ends = node("div", "waitKeys", pad);
  button(ends, "Annuler", () => (open = null));
  const accept = button(
    ends,
    "Valider",
    () => {
      rock = { ...rock, [open.key]: open.text.replace(/,$/, "") };
      // La masse vient d’un nouveau rocher : sa résistance suit.
      open = open.key === "mass" ? { key: "resistance", text: "" } : null;
    },
    "mineAccept",
  );

  const gearPanel = node("div", "mineSetup", root);
  const choice = (title, name = "") => {
    const el = node("select", name, gearPanel);
    el.setAttribute("aria-label", title);
    return el;
  };
  const option = (parent, value, text, fixed = false) => {
    const el = node("option", "", parent);
    el.value = value;
    el.textContent = text;
    if (fixed) el.translate = false;
  };
  const change = (part) => {
    memory = cleanGear({ ...gearNow(), ...part });
    saveGear(memory);
    update();
  };
  const laserChoice = choice("Laser", "mineWide");
  for (const size of [1, 2]) {
    const group = node("optgroup", "", laserChoice);
    group.label = "Taille " + size;
    for (const [key, row] of Object.entries(lasers))
      if (row[4] === size) option(group, key, row[0], true);
  }
  laserChoice.onchange = () => change({ laser: laserChoice.value });
  const countChoice = choice("Nombre de lasers");
  for (let i = 1; i <= maxLasers; i++) option(countChoice, i, "× " + i, true);
  countChoice.onchange = () => change({ count: Number(countChoice.value) });
  const moduleChoices = [1, 2, 3].map((slot, i) => {
    const el = choice("Module " + slot);
    option(el, "", "Module " + slot);
    for (const [key, [name, , , active]] of Object.entries(modules))
      option(el, key, active ? name + " ▸" : name, true);
    el.onchange = () =>
      change({ modules: moduleChoices.map((select) => select.value) });
    return el;
  });
  const gadgetChoice = choice("Gadget", "mineWide");
  option(gadgetChoice, "", "Sans gadget");
  for (const [key, [name]] of Object.entries(gadgets))
    option(gadgetChoice, key, name, true);
  gadgetChoice.onchange = () => change({ gadget: gadgetChoice.value });
  button(gearPanel, "OK", () => (open = null), "mineAccept");

  function update() {
    const entry = own ? open : null;
    main.hidden = !!entry;
    pad.hidden = !entry?.key;
    gearPanel.hidden = !entry?.gear;
    if (entry?.key) {
      const mass = entry.key === "mass";
      put(
        padTitle,
        mass ? "Masse du rocher, en kg" : "Résistance du rocher, en %",
      );
      put(padValue, entry.text ? pretty(entry.text) : "—");
      comma.disabled = mass;
      accept.disabled = mass ? !(number(entry.text) > 0) : entry.text === "";
      put(state, "");
      root.dataset.verdict = "";
      return;
    }
    const gear = gearNow();
    if (entry?.gear) {
      laserChoice.value = gear.laser;
      countChoice.value = gear.count;
      gadgetChoice.value = gear.gadget;
      moduleChoices.forEach((el, i) => {
        el.hidden = i >= gear.modules.length;
        el.value = gear.modules[i] ?? "";
      });
      put(state, "");
      root.dataset.verdict = "";
      return;
    }
    for (const show of fields) show();
    const shown = shownRock();
    const answer = judge(gear, number(shown.mass), number(shown.resistance));
    root.dataset.verdict = answer?.state ?? "";
    put(state, answer ? "Estimation" : "");
    put(verdict, answer ? words[answer.state] : "Aucun rocher");
    put(
      advice,
      mode === "hidden"
        ? "Se règle sur le PC de jeu"
        : !answer
          ? "Scanne un rocher, puis tape sa masse"
          : answer.state === "ok"
            ? "Surveille l’instabilité"
            : answer.help?.gadget
              ? "Passe avec " + gadgets[answer.help.gadget][0]
              : answer.help?.count
                ? "Passe à " + answer.help.count + " lasers"
                : "Laisse ce rocher",
    );
    put(limit, answer ? whole.format(answer.limit) + " kg" : "—");
    put(
      gearName,
      lasers[gear.laser][0] + (gear.count > 1 ? " × " + gear.count : ""),
    );
    put(
      gearExtra,
      [
        ...gear.modules.filter(Boolean).map((key) => modules[key][0]),
        gadgets[gear.gadget]?.[0],
      ]
        .filter(Boolean)
        .join(" · "),
    );
  }
  return update;
}
