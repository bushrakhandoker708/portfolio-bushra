import { Vector3 } from "three";
import { initial, reduce, token } from "../components/viz/lockerMachine";
import { diffusion, lead } from "../data/diffusion";
import { STEPS, corrupt, normals } from "../data/diffusion/math";
import read100 from "../data/diffusion/read.json";
import { hope, stops, strands } from "../data/journey";
import { middle, narrow, left, speedOf, summit, COUNT } from "../phycode/orbit";
import { records, FIELDS } from "../data/records";
import { projects } from "../data/projects";
import { parse } from "../lib/expression";
import { SAYS } from "./lib/letter";
import { answer, moves, name, play, read, state } from "./lib/chess";
import { PAINTS } from "./lib/table";
import { ASKED, REPLIED, spec } from "./lib/worlds";

/*
 * What a visitor can do inside each world. A panel gets the world it belongs to, writes its
 * controls into the page, and may answer pointing (`over`), touching (`tap`) and leaving.
 */
export const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "class") e.className = v; else if (v === true) e.setAttribute(k, ""); else if (v !== false && v != null) e.setAttribute(k, v);
  e.append(...kids.flat().filter((x) => x != null && x !== false)); return e;
};
const button = (text, onclick, props = {}) => el("button", { type: "button", onclick, ...props }, text);
const outside = (href) => (/^https?:/.test(href) ? { rel: "noreferrer" } : {});
export const link = ([label, href]) => el("a", { href, ...outside(href) }, label);
/** A row of words of which one is chosen. */
export const choice = (label, options, pick, first = 0) => {
  const set = el("div", { class: "choice", role: "group", "aria-label": label });
  const on = (i) => [...set.children].forEach((b, k) => b.setAttribute("aria-pressed", k === i));
  set.append(...options.map((text, i) => button(text, () => { on(i); pick(i); }))); on(first); return set;
};
export const say = (extra = "") => el("p", { class: `said ${extra}`, role: "status" });

/** A study answered question by question, the same ten for each. */
function evidence(id) {
  const r = records[id];
  return el("details", { class: "evidence" }, el("summary", {}, "Read the evidence"),
    el("p", { class: "result" }, el("strong", {}, r.number), ` ${r.unit}`), el("p", {}, r.result), r.also && el("p", {}, r.also),
    el("dl", {}, FIELDS.filter(([k]) => r[k]).flatMap(([k, label]) => [el("dt", {}, label), el("dd", {}, r[k])])),
    r.links && el("p", { class: "doors" }, r.links.map(link)));
}
const project = (slug) => projects.find((p) => p.slug === slug);
const repo = (slug) => project(slug).links.filter((l) => /^https/.test(l.href)).map((l) => [l.label, l.href]);

function relevia({ el: box, world, page, changed, side, look, still }) {
  const letter = el("div", { class: "letter told", hidden: true }, el("p", { class: "ask" }, SAYS));
  // The letter itself is what opens. This button only appears for somebody who moves by keyboard.
  const b = button("Open the letter", () => turn(), { class: "onfocus", "aria-expanded": "false" });
  const turn = () => { const on = letter.hidden; letter.hidden = !on; b.textContent = on ? "Fold the letter" : "Open the letter"; b.setAttribute("aria-expanded", on); world.api.open(on); look(on ? new Vector3(0.02, 0.0, 0.5) : null, 0.5, on ? [0, 0] : null); document.querySelector("[data-how]").textContent = on ? "Click the letter again to fold it away." : spec("relevia").how; if (still) for (let i = 0; i < 4; i += 1) changed(); };
  box.append(b, letter); side.append(evidence("relevia")); const on = (x, y) => page.part(x, y) === "letter";
  return { over(x, y, stage) { stage.style.cursor = on(x, y) ? "pointer" : ""; }, tap(x, y) { if (on(x, y)) turn(); }, leave() { world.api.open(false); document.querySelector("#stage").style.cursor = ""; } };
}

/** PhyCode's first mission: the slowest of 1,024 speeds that never falls back. */
function mission({ el: box, world, changed, side, still }) {
  let open = [0, COUNT - 1]; let tries = 0; const text = say(); const out = el("output", { for: "launch-speed" }); const km = (i) => `${speedOf(i).toFixed(2)} km/s`; const whole = (n) => Math.round(n).toLocaleString("en-GB");
  const slide = el("input", { type: "range", min: 0, max: COUNT - 1, step: 1, value: 399, id: "launch-speed", oninput: () => { out.textContent = km(+slide.value); } });
  const go = button("Launch", () => fire(+slide.value)); const mid = button("Launch the middle speed", () => fire(middle(open))); const again = button("Start again", () => { open = [0, COUNT - 1]; tries = 0; world.api.rest(); begin(); changed(); });
  let shut = false; const busy = (on) => { shut = on; for (const b of [go, mid]) b.setAttribute("aria-disabled", on); }; // still in the tab order, so the focus stays where it is
  const begin = () => { slide.value = 399; out.textContent = km(399); busy(false); text.textContent = "Find the slowest of 1,024 speeds that escapes. Ten launches are enough."; };
  const fire = (i) => {
    if (shut) return;
    slide.value = i; out.textContent = km(i); busy(true); text.textContent = `Launching at ${km(i)}.`;
    world.api.launch(i, ({ ok }) => {
      const was = left(open); tries += 1; if (i >= open[0] && i <= open[1]) open = narrow(open, i); const now = left(open); const top = summit(speedOf(i));
      const what = ok ? `${km(i)} escaped.` : `${km(i)} fell back${top < 5 ? "." : ` after climbing ${whole(top)} km.`}`;
      text.textContent = now === 1 ? `${what} Found in ${tries} ${tries === 1 ? "launch" : "launches"}: ${km(open[0])} is the slowest that escapes.` : was === now ? `${what} You already knew that. ${whole(now)} speeds are left.` : `${what} ${whole(now)} speeds are left.`; busy(now === 1); if (now === 1) world.api.cheer();
    }, still); changed();
  };
  box.append(el("div", { class: "dial" }, el("label", { for: "launch-speed" }, "Launch speed"), out, slide), el("p", { class: "doors" }, go, mid, again), text);
  side.append(el("p", {}, "In PhyCode, students write this search in Python. The case study has two more experiments, the classifier and the model I rejected.")); begin();
  return { leave() { world.api.rest(); } };
}

/** How one word after another is written, with the message standing in front of any layer the visitor likes. */
function writing({ el: box, world, changed, still }) {
  const { api } = world; const out = el("output", {}, ""); const sentence = el("p", { class: "line" }); const text = say(); let hand = false;
  const slide = el("input", { type: "range", min: 1, max: 28, step: 1, value: 1, id: "layer", oninput: () => { hand = true; api.play(false); paint(); api.go(Number(slide.value)); changed(); } });
  const run = button("Pause", () => { hand = false; api.play(!api.playing); paint(); }); const paint = () => { run.textContent = api.playing ? "Pause" : "Play"; };
  const tell = (layer, pass, resting) => {
    if (!hand) slide.value = layer; out.textContent = `${layer} of 28`; const so = REPLIED.slice(0, pass); const [word] = REPLIED.slice(pass);
    sentence.replaceChildren(...ASKED.map((w) => el("span", {}, w)), ...so.map((w) => el("b", {}, w)), resting || layer === 28 ? el("b", { class: "new" }, word) : el("i", {}, "?"));
    text.textContent = layer === 28 ? `Out comes one word: “${word}”. It joins the line, and everything starts again.` : layer === 1 ? "Every word becomes a column of numbers, drawn here as lights." : layer < 14 ? "In each layer, every word looks at the words before it and changes a little." : "The last column is slowly turning into a guess about the next word.";
  };
  api.listen(tell); if (still) { api.play(false); api.go(14); } else { api.play(true); api.go(1, 0); } paint();
  box.append(sentence, el("div", { class: "dial" }, el("label", { for: "layer" }, "Layer"), out, slide), text, el("div", { class: "acts" }, run),
    el("p", {}, "Why it matters: the model only ever picks a likely next word. Nothing in these layers checks whether the reply is true, or kind. That is why I test its replies."));
  return { leave() { api.listen(null); } };
}

/* Digits read from the published figure at step 100, so what stands on the pins is what the two networks really made. */
const grey = (b64) => Float32Array.from(atob(b64), (c) => c.charCodeAt(0) / 255);
function digitWorld({ el: box, world, changed, side }) {
  const four = read100.digits.find((d) => d.label === 4) ?? read100.digits.at(-1); const [clean, noisy, cnn, both] = ["clean", "noisy", "cnn", "transformer"].map((k) => grey(four[k])); const e = normals(5); const draws = Array.from({ length: 784 }, () => e());
  let view = 0; let t = 100; const out = el("output", {}, ""); const text = say(); const heavy = diffusion.steps.at(-1);
  const slide = el("input", { type: "range", min: 0, max: STEPS - 1, step: 1, value: t, id: "time", oninput: () => { t = Number(slide.value); draw(); } });
  const dial = el("div", { class: "dial" }, el("label", { for: "time" }, "Noise step"), out, slide); const pc = (v) => `${Math.abs(v * 100).toFixed(2)}%`;
  const MADE = [[clean, "The digit somebody wrote: a 4."], [noisy, "What both networks were given."], [cnn, "What the plain network made of it."], [both, "What the network with attention made. It closed the top of this 4, so it could pass for a 9."]];
  let made = 3; const which = choice("Which picture", ["Original", "Noisy", "CNN", "With attention"], (i) => { made = i; draw(); }, made);
  function draw() {
    dial.hidden = view !== 0; which.hidden = view !== 1; out.textContent = `${t} of ${STEPS - 1}`;
    if (view === 0) { world.api.show(Float32Array.from(clean, (v, i) => Math.min(1, Math.max(0, corrupt(v, t, draws[i]))))); text.textContent = t < 40 ? "A little noise on every pixel. You can still read the 4." : t < 120 ? "The thin strokes go first." : "Very little of the digit is left to read."; } else if (view === 1) { world.api.show(MADE[made][0]); text.textContent = MADE[made][1]; } else {
      const gap = Float32Array.from(clean, (v, i) => Math.abs(both[i] - v) - Math.abs(cnn[i] - v)); world.api.show(Float32Array.from(clean, (v) => 0.25 + 0.6 * v), Float32Array.from(gap, (v) => Math.max(-1, Math.min(1, v * 3))));
      text.textContent = `Blue: attention was closer. Red: the plain network was. Over 10,000 digits at step 175, attention cut the total error by ${pc(lead(heavy, "mse"))}, but its error on the strokes was ${pc(lead(heavy, "strokes"))} higher.`;
    }
    changed();
  }
  box.append(choice("What to show", ["Add noise", "The results", "Who was closer"], (i) => { view = i; draw(); }), dial, which, text, el("p", { class: "fine" }, "The results are read from my printed figure at step 100, so they are close to the originals but not exact. The noise slider is worked out here from the same formula."));
  draw(); side.append(evidence("diffusion")); return { leave() { world.api.show(null); } };
}

function wine({ el: box, world, page, changed, side }) {
  const VIEW = [
    ["", "77.46%", "of all 1,189 wines judged correctly. 268 were not; they are red.", "Overall"],
    ["poor", "58.02%", "of the poor wines were found: 235 of 405. The other 170 were called good.", "Poor wines"],
    ["good", "87.50%", "of the good wines were recognised: 686 of 784. The other 98 were called poor.", "Good wines"],
    ["base", "65.94%", "correct for a rule that calls every wine good. It finds none of the 405 poor ones.", "Always “good”"],
  ];
  const big = el("p", { class: "big" }); const why = el("p", {}); const one = say("one"); let mode = 0;
  const tell = (w) => { one.textContent = w ? `${w.good ? "A good wine" : "A poor wine"}, judged ${w.good === w.wrong ? "poor" : "good"}. ${w.wrong ? "Wrong." : "Right."}` : "Point at a bead, or ask for a mistake."; };
  const show = (i) => { mode = i; const v = VIEW[i]; big.textContent = v[1]; why.textContent = v[2]; world.api.mode(v[0]); world.api.pick(-1); tell(null); changed(); };
  box.append(choice("Measure", VIEW.map((v) => v[3]), show), big, why, el("p", { class: "doors" }, button("Show me a mistake", () => { const from = mode === 2 ? 170 : mode === 3 ? 0 : 0; const n = mode === 1 || mode === 3 ? 170 : mode === 2 ? 98 : 268; tell(world.api.pick(from + Math.floor(Math.random() * n))); changed(); })), one,
    el("p", { class: "fine" }, "A missed poor wine looks the same as a good one in the first number. That is why the second exists."));
  world.api.hold(true); show(0); side.append(evidence("wine"));
  const at = (x, y) => tell(world.api.nearest(x, y, page.see));
  return { over: at, tap: at, leave() { world.api.hold(false); world.api.mode(""); } };
}

function locker({ el: box, world, page, changed, side, still }) {
  let s = initial; let due = 0; const pin = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  const text = say(); const doors = el("div", { class: "boxes", role: "group", "aria-label": "Compartments" }); const acts = el("div", { class: "acts" }); const pad = el("div", { class: "pad" }); const trail = el("p", { class: "fine trail" });
  const send = (e) => {
    s = reduce(s, e);
    if (s.state === "CheckPIN" && !due) due = setTimeout(() => { due = 0; send({ type: "pin", pin: pin() }); }, 900);
    paint();
  };
  const boxes = s.boxes.map((_, i) => button(String(i + 1), () => send({ type: "pick", box: i }))); doors.append(...boxes);
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "OK"].map((k) => button(k, () => send(k === "Clear" ? { type: "clear" } : k === "OK" ? { type: "confirm" } : { type: "key", digit: k }))); pad.append(...keys);
  let shape = "";
  function paint(first) {
    world.api.set(s, first);
    text.textContent = s.message + (s.left > 0 ? ` ${s.left} s` : "");
    s.boxes.forEach((b, i) => { const open = s.at === i && /Open$/.test(s.state); const st = open ? "open" : b.fault ? "fault" : b.service ? "out of service" : b.pin ? "occupied" : "empty"; boxes[i].setAttribute("aria-label", `Compartment ${i + 1}, ${st}`); boxes[i].dataset.status = st.split(" ")[0]; boxes[i].setAttribute("aria-disabled", !["SelectLocker", "Maintenance"].includes(s.state)); });
    const full = s.boxes.map((b, i) => ({ ...b, i })).filter((b) => b.pin); const was = `${s.state}${full.map((b) => b.i)}`;
    if (was !== shape) {
      shape = was; const had = acts.contains(document.activeElement) || pad.contains(document.activeElement);
      const list = [];
      if (s.state === "Idle") list.push(button("Store a parcel", () => send({ type: "store" })), button("Collect a parcel", () => send({ type: "collect" })), button("Maintenance", () => send({ type: "maintenance" })));
      if (s.state === "DoorOpen" || s.state === "CollectOpen") list.push(button(s.state === "DoorOpen" ? "Place the parcel and close" : "Take the parcel and close", () => send({ type: "parcel" })), button("Jam the door", () => send({ type: "fault" })));
      if (s.state === "PinEntry") list.push(...full.slice(0, 2).map((b) => button(`Scan receipt ${token(b.i, b.pin)}`, () => send({ type: "scan", token: token(b.i, b.pin) }))), button("Try a wrong code", () => { for (const d of "999999") send({ type: "key", digit: d }); send({ type: "confirm" }); }));
      if (s.state === "Fault" || s.state === "Maintenance") list.push(button(s.state === "Fault" ? "Call maintenance" : "Finish maintenance", () => send({ type: "maintenance" })));
      if (!["Idle", "Lockout", "CheckPIN", "Maintenance"].includes(s.state)) list.push(button("Cancel", () => send({ type: "cancel" })));
      acts.replaceChildren(...list); if (had) (list[0] ?? text).focus?.();
    }
    pad.hidden = s.state !== "PinEntry"; trail.textContent = `States visited: ${s.log.join(" → ")}`; changed();
  }
  const clock = setInterval(() => { if (s.left > 0) send({ type: "tick" }); }, 1000);
  box.append(text, doors, acts, pad, trail); paint(true);
  side.append(el("p", {}, "Team of six, for CSC368, Embedded Systems Design. The behaviour shown here is the team’s shared design. The repository credits all six members."),
    el("p", {}, "This recreation is a small state machine written for this site. Its waiting times are not the team’s."), el("p", { class: "doors" }, repo("hexalock").map(link))); void still;
  return { tap(x, y) { const part = page.part(x, y); if (/^(door|bolt|led|parcel)\d/.test(part)) { const i = Number(part.at(-1)) - 1; if (/Open$/.test(s.state) && s.at === i) send({ type: "parcel" }); else { if (s.state === "Idle") send({ type: "store" }); send({ type: "pick", box: i }); } } else if (/^key\d/.test(part)) { if (s.state === "Idle") send({ type: "collect" }); send({ type: "key", digit: part.slice(3) }); } else if (part === "keys") send({ type: "clear" }); else if (part === "keyh") send({ type: "confirm" }); }, leave() { clearInterval(clock); clearTimeout(due); world.api.rest(); } };
}

function equation({ el: box, world, changed, side }) {
  const READY = [["Waves", "sin(x) * cos(y)"], ["Saddle", "(x^2 - y^2) / 4"], ["Ripple", "2 * cos(3 * sqrt(x^2 + y^2)) / (1 + x^2 + y^2)"], ["Hill", "2 * exp(-(x^2 + y^2) / 2)"]];
  const text = say(); const input = el("input", { id: "fxy", type: "text", spellcheck: "false", autocomplete: "off", autocapitalize: "off", maxlength: 80, value: READY[0][1] });
  const num = (v) => v.toFixed(2).replace("-", "−");
  const draw = () => { try { const range = world.api.draw(parse(input.value)); text.textContent = range ? `Heights from ${num(range[0])} to ${num(range[1])}, for x and y between −3 and 3.` : "There is nothing to draw between −3 and 3."; input.removeAttribute("aria-invalid"); } catch (e) { text.textContent = e.message; input.setAttribute("aria-invalid", "true"); } changed(); };
  input.addEventListener("input", draw);
  box.append(el("label", { class: "field", for: "fxy" }, el("span", {}, "z ="), input), el("div", { class: "doors" }, READY.map(([name, f]) => button(name, () => { input.value = f; draw(); }))), text);
  draw(); side.append(el("p", {}, "In StudyBuddy the grapher also estimates curvature, and the app has lessons, habits and a library beside it."), el("p", { class: "doors" }, repo("studybuddy").map(link)));
  return { leave() { world.api.rest(); } };
}

/* Two orders for one parcel. The steps are fixed, so the same race always ends the same way. */
const RACE = [
  { name: "Check now, reduce later", end: "Two people have bought one item. Each check was right when it was made, and wrong by the time it was used.", steps: [["a", "Reads stock: 1"], ["b", "Reads stock: 1"], ["a", "Order placed"], ["b", "Order placed"], ["a", "Confirmed, stock 0", 0], ["b", "Confirmed, stock −1", -1]] },
  { name: "Lock, check and reduce together", end: "One order, one refusal. The second customer waits a moment, then gets a true answer.", steps: [["a", "Locks the row"], ["b", "Waits for the lock"], ["a", "Reads 1, reduces it, creates the order", 0], ["a", "Commits, and lets go of the lock"], ["b", "Takes the lock, reads 0"], ["b", "Refused: out of stock"]] },
];
function checkout({ el: box, world, changed, side, still }) {
  let timer = 0; const text = say(); const list = el("ol", { class: "race" }); const stock = el("p", { class: "stock" });
  const start = (i) => {
    clearTimeout(timer); const run = RACE[i]; list.replaceChildren(el("li", { class: "head", "data-who": "a" }, "First customer"), el("li", { class: "head", "data-who": "b" }, "Second customer")); text.textContent = ""; let left = 1; stock.textContent = "One left"; delete stock.dataset.bad; world.api.sold(false); let k = 0;
    const next = () => { const [who, what, now] = run.steps[k]; list.append(el("li", { "data-who": who }, what)); if (now !== undefined) { left = now; world.api.sold(left <= 0); } stock.textContent = left === 1 ? "One left" : left === 0 ? "None left" : "Minus one: sold twice"; if (left < 0) stock.dataset.bad = ""; k += 1; if (k < run.steps.length) { if (still) next(); else timer = setTimeout(next, 800); } else text.textContent = run.end; changed(); };
    if (still) next(); else timer = setTimeout(next, 350);
  };
  box.append(el("p", {}, "Two customers press “buy” together. One parcel is left."), el("div", { class: "doors" }, RACE.map((r, i) => button(r.name, () => start(i)))), stock, list, text);
  stock.textContent = "One left";
  const source = project("bushal").implementation.map((x) => x.source).find((x) => /043/.test(x?.href ?? ""));
  side.append(el("p", {}, "Bushal’s earlier migrations reduced stock when an order was confirmed. Migration 043 replaced that with one locked transaction: it locks the product row, checks the stock, reduces it and stores the order together."), el("p", {}, "The repository does not have a concurrency test yet, so this is the design, not a measured result."), el("p", { class: "doors" }, source && link([source.label, source.href]), repo("bushal").map(link)));
  return { leave() { clearTimeout(timer); world.api.sold(false); } };
}

/* The envelope: the object itself opens it. The button is for people who move by keyboard. */
function envelope({ el: box, world, page, changed, side, still }) {
  let on = false; const text = say(); const b = button("Take the letter out", () => turn(), { class: "onfocus", "aria-expanded": "false" });
  const turn = () => { on = !on; world.api.open(on); b.textContent = on ? "Put the letter back" : "Take the letter out"; b.setAttribute("aria-expanded", on); text.textContent = on ? "Bath, cut out of paper, with the app’s own painting behind it." : ""; document.querySelector("[data-how]").textContent = on ? "Click again to put it back." : spec("wayletter").how; if (still) for (let i = 0; i < 40; i += 1) changed(); };
  box.append(el("p", {}, "WayLetter is an Android app I wrote in Kotlin. An invitation is folded, sealed and opened by one person."), b, text);
  side.append(el("p", {}, "Firestore’s rules decide who may read a letter, mark it as opened or answer it. I checked the app with 515 unit tests and 31 server tests."), el("p", { class: "doors" }, link(["Watch it on Android", "/projects/wayletter#film"])));
  const hit = (x, y) => ["env", "flap", "letter", "seal"].includes(page.part(x, y));
  return { over(x, y, stage) { stage.style.cursor = hit(x, y) ? "pointer" : ""; }, tap(x, y) { if (hit(x, y)) turn(); }, leave() { world.api.open(false); document.querySelector("#stage").style.cursor = ""; } };
}

const VIEWS = [
  ["The chess game", [-0.1, -0.22, 0.28], 0.56, "", [0.2, 0]], ["The paints", [0.86, -0.22, 0.06], 0.46, "", [0.3, 0]],
  ["The whole table", null, 1, "", [0.12, 0]],
  ["The mosque", [-0.02, 0.2, -0.1], 0.5, "Reflections of Serenity, acrylic, 2020. The Blue Mosque at sunset, its minarets mirrored in still water.", [0.1, 0]],
  ["The forest", [-0.52, -0.1, 0.05], 0.45, "Winter’s Veiled Whispers, acrylic, 2023. Mist over a silent forest, the trees half there.", [0.1, 0.1]],
];
const NAMES = { p: "pawn", r: "rook", n: "knight", b: "bishop", q: "queen", k: "king" };
/* Morphy against the Duke of Brunswick and Count Isouard, Paris, 1858, before White’s sixteenth move. */
const UNFINISHED = "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16";
/** The pieces that are missing from a board, so they can stand beside it. */
const missing = (board) => { const full = { p: 8, r: 2, n: 2, b: 2, q: 1, k: 1 }; const out = []; for (const c of "bw") for (const k of "pnbrq") for (let i = board.filter((x) => x === c + k).length; i < full[k]; i += 1) out.push(c + k); return out; };

function studio({ el: box, world, page, changed, look, still }) {
  const { api } = world; api.still = still; api.see = { camera: page.u.camera, size: page.u.size };
  let game = read(UNFINISHED); let past = []; let chosen = -1; let last = []; let thinking = 0; let open = 0; let focus = 4;
  const status = say("turn"); const note = say("fine"); const art = say();
  const legal = () => moves(game); const mine = () => game.turn === "w" && !thinking && !/mate|draw/.test(state(game));
  /* The same game on a flat board: for keyboards, screen readers and small screens. */
  const squares = Array.from({ length: 64 }, (_, i) => { const q = (7 - (i >> 3)) * 8 + (i & 7); return el("button", { type: "button", "data-q": q, "data-dark": String((i + (i >> 3)) % 2 === 1), tabindex: -1, onclick: () => { focus = q; press(q); } }); });
  const flat = el("div", { class: "squares", role: "group", "aria-label": "Chess board. Arrow keys move between the squares.", onkeydown: (e) => { const d = { ArrowUp: 8, ArrowDown: -8, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); const to = focus + d; if (to < 0 || to > 63 || (Math.abs(d) === 1 && to >> 3 !== focus >> 3)) return; focus = to; paint(); squares.find((b) => Number(b.dataset.q) === focus).focus(); } }, squares);
  function paint() {
    const may = chosen < 0 ? [] : legal().filter((m) => m.from === chosen).map((m) => [m.to, m.taken !== undefined]); const now = state(game); const danger = now === "check" || now === "mate" ? game.board.indexOf(`${game.turn}k`) : -1;
    api.marks({ last, may, chosen, danger, hover: -1 }); api.lift(chosen);
    for (const b of squares) { const q = Number(b.dataset.q); const p = game.board[q]; const can = may.find((x) => x[0] === q); b.textContent = p ? { p: "♟", r: "♜", n: "♞", b: "♝", q: "♛", k: "♚" }[p[1]] + "\uFE0E" : ""; b.dataset.piece = p?.[0] ?? ""; b.toggleAttribute("data-may", Boolean(can)); b.setAttribute("aria-pressed", q === chosen); b.tabIndex = q === focus ? 0 : -1; b.setAttribute("aria-label", `${name(q)}, ${p ? `${p[0] === "w" ? "white" : "blue"} ${NAMES[p[1]]}` : "empty"}${can ? ", you can move here" : ""}`); }
    const over = /mate|draw/.test(now); const blue = 16 - game.board.filter((x) => x?.[0] === "b").length;
    status.textContent = now === "mate" ? (game.turn === "b" ? "Checkmate. You won the game." : "Checkmate. Blue won this one.") : over ? "A draw. Nobody can win from here." : thinking ? "Blue is thinking…" : chosen >= 0 ? "Now click a marked square. A red ring means you take that piece." : now === "check" ? "Your king is in check. Move it, block, or take the attacker." : past.length ? "Your move. Click a white piece." : "You are White. Click one of your pieces. Checkmate is two moves away.";
    note.textContent = `${blue} blue pieces off the board.`; undo.hidden = !past.length; hint.hidden = over; changed();
  }
  const go = (m) => {
    const piece = game.board[m.from]; past.push([game, last]); api.move(m); if (m.taken !== undefined) note.textContent = ""; game = play(game, m); last = [m.from, m.to]; chosen = -1; focus = m.to; void piece;
    if (game.turn === "b" && !/mate|draw/.test(state(game))) { const reply = () => { thinking = 0; go(answer(game)); }; thinking = setTimeout(reply, still ? 0 : 1350); }
    paint();
  };
  const press = (q) => {
    if (!mine()) return; const m = chosen >= 0 && legal().find((x) => x.from === chosen && x.to === q); if (m) { go(m); return; }
    chosen = game.board[q]?.[0] === "w" && chosen !== q ? q : -1; paint(); if (chosen >= 0 && !legal().some((x) => x.from === chosen)) status.textContent = "That piece cannot move now. Try another.";
  };
  const restart = (fen) => { clearTimeout(thinking); thinking = 0; game = read(fen); past = []; last = []; chosen = -1; api.set(game.board, missing(game.board)); paint(); };
  const undo = button("Take back", () => { clearTimeout(thinking); thinking = 0; do [game, last] = past.pop(); while (game.turn !== "w" && past.length); chosen = -1; api.set(game.board, missing(game.board)); paint(); });
  const hint = button("Show me a good move", () => { if (!mine()) return; const m = answer(game, 3, () => 0); chosen = m.from; paint(); status.textContent = `Try the ${NAMES[game.board[m.from][1]]} from ${name(m.from)} to ${name(m.to)}.`; });
  const again = button("New game", () => { const whole = again.dataset.on === ""; if (whole) delete again.dataset.on; else again.dataset.on = ""; again.textContent = whole ? "New game" : "Unfinished game"; restart(whole ? UNFINISHED : undefined); });
  const chess = el("div", { class: "part" }, status, el("div", { class: "acts" }, hint, undo, again), note, el("details", {}, el("summary", {}, "Play on a flat board"), flat));
  /* Painting: the brush is dipped in the heaps on the palette and used on the canvas. */
  const { art: hand } = api; const wet = say(); const acts = el("div", { class: "acts" }); const CLEAN = "Click a colour on the palette to dip the brush, then drag on the white canvas.";
  const undoIt = button("Undo", () => { hand.undo(); tidy(); }); const saveIt = button("Save my painting", () => { const c = document.createElement("canvas"); c.width = hand.picture.width; c.height = hand.picture.height; const g = c.getContext("2d"); g.fillStyle = "#efeade"; g.fillRect(0, 0, c.width, c.height); g.drawImage(hand.picture, 0, 0); c.toBlob((b) => { const a = el("a", { href: URL.createObjectURL(b), download: "my-painting.png" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); }); const fresh = button("New canvas", () => { hand.fresh(); wet.textContent = CLEAN; tidy(); });
  acts.append(undoIt, fresh, saveIt); const tidy = () => { acts.hidden = !hand.strokes; changed(); };
  const keys = el("div", { class: "pots onfocus", role: "group", "aria-label": "Paint a stroke on the canvas" }, PAINTS.map(([n_]) => button(n_, () => { hand.stroke(PAINTS.findIndex((p) => p[0] === n_)); wet.textContent = `A stroke of ${n_.toLowerCase()} on the canvas.`; tidy(); })));
  const paints = el("div", { class: "part" }, wet, acts, keys, el("p", { class: "fine" }, "Drag across the wood of the palette to mix. Yellow into blue makes green, as it does with real paint.")); wet.textContent = CLEAN;
  const view = (i) => { open = i; const v = VIEWS[i]; look(v[1] ? new Vector3(...v[1]) : null, v[2], v[4] ?? [0, 0]); chess.hidden = i !== 0 && i !== 2; paints.hidden = i !== 1; art.textContent = v[3] ?? ""; hand.hold(null); tidy(); };
  const tabs = choice("Look at", VIEWS.map((v) => v[0]), view); box.append(tabs, chess, paints, art); restart(UNFINISHED); view(0);
  const tab = (i) => { if (open === i) return; [...tabs.children].forEach((b, k) => b.setAttribute("aria-pressed", k === i)); view(i); };
  let held = null; const brushes = (h) => h.paint >= 0 || h.mix || h.canvas;
  const dried = () => { if (hand.loaded && hand.wet < 0.16) wet.textContent = "The brush is nearly dry. Dip it in a colour again."; };
  return {
    over(x, y, stage) {
      const h = api.at(x, y); if (open === 1) { hand.hold(brushes(h) ? h : null); stage.style.cursor = brushes(h) ? "none" : ""; api.hover(-1); changed(); return; }
      const can = mine() && h.square >= 0 && (game.board[h.square]?.[0] === "w" || (chosen >= 0 && legal().some((m) => m.from === chosen && m.to === h.square))); api.hover(can ? h.square : -1); stage.style.cursor = can || brushes(h) ? "pointer" : "";
    },
    down(x, y) {
      const h = api.at(x, y); held = null;
      if (brushes(h)) {
        if (open !== 1) { tab(1); held = { still: true }; return true; }
        hand.hold(h); held = { brush: true };
        if (h.paint >= 0) { hand.take(h.paint); wet.textContent = `The brush holds ${PAINTS[h.paint][0].toLowerCase()}. Now drag on the canvas.`; } else if (h.canvas && !hand.loaded) wet.textContent = "The brush is clean. Click a colour on the palette first."; else { hand.begin(h); if (h.canvas) tidy(); }
        changed(); return true;
      }
      if (mine() && h.square >= 0 && game.board[h.square]?.[0] === "w") { if (open === 1) { tab(0); held = { still: true }; return true; } held = { square: h.square, was: chosen }; chosen = h.square; paint(); return true; }
      return false;
    },
    pull(x, y, far) { if (!held || held.still) return; if (held.square >= 0) { if (far > 9) api.carry(held.square, x, y); } else { const h = api.at(x, y); if (h.point) hand.hold(h); hand.pull(h); dried(); changed(); } },
    free(x, y, far, done) {
      const h = held; held = null; if (!h) return; if (!(h.square >= 0)) { hand.end(); tidy(); return; }
      const to = api.drop(h.square); const m = done && to >= 0 && to !== h.square && legal().find((v) => v.from === h.square && v.to === to);
      if (m) go(m); else if (far < 9 && h.was === h.square) { chosen = -1; paint(); } else paint();
    },
    tap(x, y) { const h = api.at(x, y); if (h.square >= 0 && chosen >= 0) press(h.square); },
    leave() { clearTimeout(thinking); document.querySelector("#stage").style.cursor = ""; api.marks({}); api.lift(-1); hand.hold(null); },
  };
}

function path({ el: box, world, changed, look, side }) {
  let at = 0; const when = el("p", { class: "big" }); const name = el("h3", {}); const text = el("p", {}); const strand = el("p", { class: "fine" }); const more = el("p", { class: "doors" });
  const all = [...stops, hope]; const card = el("div", { role: "status" }, when, name, strand, text);
  const show = (i) => { at = Math.max(0, Math.min(all.length - 1, i)); const s = all[at]; when.textContent = s.when; name.textContent = s.label; text.textContent = s.text; strand.textContent = strands.find((x) => x.id === s.strand)?.label ?? "A plan, not an achievement"; more.replaceChildren(...(s.to && s.to !== "/" ? [link(["See more", s.to])] : [])); prev.setAttribute("aria-disabled", at === 0); next.setAttribute("aria-disabled", at === all.length - 1); const p = world.api.select(s.id ?? null); if (moved) look(p ? p.clone().multiplyScalar(0.6) : null, 0.88); changed(); }; let moved = false;
  const prev = button("Earlier", () => { moved = true; show(at - 1); }); const next = button("Later", () => { moved = true; show(at + 1); });
  box.append(card, el("div", { class: "acts" }, prev, next), more);
  show(0); side.append(el("p", {}, "From competitions in Bangladesh to a final year in Swansea. Lights near each other share a time, not a cause."));
  return { leave() { world.api.select(null); } };
}

export const PANELS = { phycode: mission, relevia, "relevia/deeper": writing, diffusion: digitWorld, boundary: wine, hexalock: locker, studybuddy: equation, bushal: checkout, wayletter: envelope, atelier: studio, journey: path };
