import { Group, Mesh, PlaneGeometry, Scene } from "three";
import { OPENING, SEALING, beat, bezier, lasts } from "../data/wayletter.js";
import { mix, paper2d, span } from "./studio.js";
import { H, P, envelope, letter, row, strip, tex } from "./paper.js";

/*
 * A letter written, folded, sealed, sent across a city, opened and answered. The windows and curves of
 * each movement are the app's own (EnvelopeChoreography.kt); the desk and the journey are drawn for this page.
 */
const FLIGHT = 3600;
/** How each half of the ticket reads, for the one who answered and the one who asked. */
export const HALVES = { going: ["You said yes. Your half of the ticket is kept.", "Your friend will be there. Your half is kept for you."], maybe: ["You said maybe.", "Your friend said maybe."], declined: ["You said you can’t go.", "Your friend can’t go."] };

export function postScene(studio, canvas, on) {
  const scene = new Scene(); const camera = studio.camera(28); const { top, key, lamp } = studio.desk(scene, { colour: "#30241d", reach: 9, size: 4.6 }); const world = new Group(); scene.add(world);
  let paper = "celestial"; let env; let sheet; let text = { words: "", event: null }; let stamps = null; const carry = new Group(); const turn = new Group(); carry.add(turn); world.add(carry); const town = new Group(); scene.add(town); let rows = []; let seen = 0; let sky = 0;
  const dress = (id) => { env?.dispose(); sheet?.dispose(); paper = id; env = envelope(studio, id); sheet = letter(studio, id); sheet.write(text); turn.add(env.object); world.add(sheet.object); if (stamps) env.stamp(stamps, 13); };
  dress(paper); let mode = "write"; let ms = 0; let side = "sender"; let half = null; let shown = 0; let resolve = null;
  function ticket(answer, who) {
    if (half) strip(half); const [c, g] = paper2d(900, 420); const serif = "Bellefair, Georgia, serif"; const sans = "'Manrope Variable', sans-serif"; g.fillStyle = "#f7edda"; g.fillRect(0, 0, 900, 420); g.fillStyle = "#164c48"; g.fillRect(0, 0, 900, 16); g.strokeStyle = "#8b7a5c"; g.setLineDash([4, 14]); g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(40, 210); g.lineTo(860, 210); g.stroke();
    g.fillStyle = "#221a14"; g.font = `500 56px ${serif}`; g.fillText(text.event?.title ?? "", 48, 96); g.font = `500 32px ${sans}`; g.fillStyle = "#5c5247"; g.fillText(text.event ? `${text.event.day}, ${text.event.time}. ${text.event.venue}` : "", 48, 154); g.fillStyle = "#221a14"; g.font = `500 38px ${sans}`; let l = ""; let y = 290; for (const w of HALVES[answer][who === "sender" ? 1 : 0].split(" ")) { if (g.measureText(`${l} ${w}`).width > 800) { g.fillText(l.trim(), 48, y); y += 52; l = ""; } l += ` ${w}`; } g.fillText(l.trim(), 48, y);
    half = new Group(); const m = new Mesh(new PlaneGeometry(1.75, 0.817), studio.card("#d0c8bb", { map: tex(c), bumpScale: 0.3, roughness: 0.7 })); m.castShadow = true; half.add(m); world.add(half); half.userData.name = "ticket"; shown = 0;
  }
  function skyline(city) { rows.forEach(strip); const seed = { Bath: 11, Cambridge: 4, Bristol: 31 }[city] ?? 11; rows = [["#4a4468", -4.6, 1.9], ["#7a5262", -3, 1.5], ["#b3685f", -1.5, 1.1]].map(([c, z, t], i) => { const r = row(studio, seed + i * 3, 9, t, c); r.scale.setScalar(1.7); r.children[0].receiveShadow = false; r.position.set(0, -0.2, z); town.add(r); return r; }); }
  const held = { y: 1.3, z: 0.5 }; // where the letter is held to be read
  /** Puts every part where the app's measures say. */
  function place({ lift = 0, crack = 0, flap = 0, rise = 0, present = 0, away = 0, up = 0, down = 0, seal = 1 }) {
    env.pose({ flap, crack, seal }); turn.rotation.set(-Math.PI / 2, 0, 0); turn.position.set(0, 0.006 + 0.09 * lift, mix(0, -1.6, away));
    sheet.pose(1 - up, 1 - down); sheet.object.visible = true; const inside = mix(0.05, -(H * 0.5 + P * 0.62), rise); sheet.object.rotation.set(-Math.PI / 2 + 1.02 * present, 0, 0); sheet.object.scale.setScalar(mix(0.985, 1, present)); sheet.object.position.set(mode === "answered" ? -0.5 * shown : 0, mix(0.02 + 0.09 * lift + 0.05 * rise, held.y, present), mix(inside, held.z, present));
  }
  const OPEN = { crack: 1, flap: 1, rise: 1, present: 1, away: 1, up: 1, down: 1, seal: 0 }; const END = { fold: 1250, seal: lasts(SEALING), send: FLIGHT, open: lasts(OPENING) };
  const sealing = (t) => { const b = (n) => 1 - beat(SEALING, n, t); return { lift: b("lower"), flap: b("close"), rise: b("sink"), present: b("carry"), away: b("back"), up: b("top"), down: b("bottom"), seal: beat(SEALING, "press", t) }; };
  const opening = (t) => { const b = (n) => beat(OPENING, n, t); return { lift: b("lift") * (1 - b("settle")), crack: b("seal"), flap: b("flap"), rise: b("rise"), present: b("present"), away: b("away"), up: b("top"), down: b("bottom") }; };
  function pose(t) {
    sky = 0; carry.position.set(0, 0, 0); if (half) half.visible = mode === "answered";
    if (mode === "write" || mode === "read" || mode === "answered") place(OPEN); else if (mode === "folded") place(sealing(END.fold)); else if (mode === "fold" || mode === "seal") place(sealing(ms)); else if (mode === "open") place(opening(ms));
    else if (mode === "sealed" || mode === "landed") { place({}); if (!studio.calm) turn.position.y += 0.02 + 0.015 * Math.sin(t * 1.4); }
    else if (mode === "send") {
      place({}); sheet.object.visible = false; const over = bezier(0.6, 0, 0.3, 1, ms / 1050); const fly = span(ms, 700, 1600) * (1 - span(ms, 2700, 3500)); const back = span(ms, 2600, 3500); sky = span(ms, 900, 1600) * (1 - span(ms, 2500, 3150));
      turn.rotation.set(mix(-Math.PI / 2, -0.28, fly), Math.PI * (over - back), Math.sin(ms * 0.0021) * 0.1 * fly); carry.position.set(Math.sin(ms * 0.0016) * 0.18 * fly, 1.35 * fly + 0.75 * (Math.sin(over * Math.PI) + Math.sin(back * Math.PI)) * (1 - fly), 0.4 * fly); rows.forEach((r, i) => { r.position.x = mix(3.4, -3.4, (ms - 900) / 2200) * (0.55 + i * 0.35); r.position.y = mix(-4, -1.25, sky); });
    }
    if (half) { const k = shown; half.position.set(mix(0.6, 1.0, k), mix(0.2, 0.92, k), mix(0.4, 1.4, k)); half.rotation.set(-0.62, -0.14, 0.05); half.scale.setScalar(mix(0.6, 1.02, k)); }
    lamp.position.set(mix(-2.8, -1.4, sky), mix(1.7, 2.6, sky), mix(0.4, 3.4, sky)); lamp.intensity = mix(3, 17, sky); top.visible = sky < 0.6; top.material.opacity = 1 - sky; town.visible = sky > 0.01; seen = sky;
  }
  const NEXT = { fold: "folded", seal: "sealed", send: "landed", open: "read" };
  const s = studio.stage(canvas, {
    scene, camera, targets: () => [world],
    frame(cam, a) { const r = mode === "send" || !sheet.object.visible ? 0 : Math.min(1, sheet.object.position.y / held.y); const far = mix(mix(5.6, 7.1, r), 7.4, seen) * Math.max(1, mix(1.15, 1.02, r) / a); const e = mix(mix(0.98, 0.62, r), 0.12, seen) + s.now.pitch; const y = s.now.yaw; const ty = mix(mix(0, 1.02, r), 1.2, seen); cam.position.set(Math.sin(y) * Math.cos(e) * far, ty + Math.sin(e) * far, Math.cos(y) * Math.cos(e) * far); cam.lookAt(0, ty, 0); },
    step(dt, t) {
      let moving = false; if (NEXT[mode]) { ms = studio.calm ? END[mode] : Math.min(END[mode], ms + dt * 1000); moving = true; if (ms >= END[mode]) { mode = NEXT[mode]; const f = resolve; resolve = null; pose(t); f?.(); } }
      if (mode === "answered" && shown < 1) { shown = studio.calm ? 1 : Math.min(1, shown + dt * 1.6); moving = true; } if ((mode === "sealed" || mode === "landed") && !studio.calm) moving = true; pose(t); return moving;
    },
    warm: (h) => on.warm?.(mode, h.name), tap: (h) => on.tap?.(mode, h?.name),
  }, { yaw: 0.45, pitch: [-0.2, 0.35] }); pose(0);
  const play = (m, from = 0) => new Promise((f) => { ms = from; mode = m; resolve = f; s.ask(); });
  const seat = (who) => { side = who; top.material.color.set(who === "sender" ? "#30241d" : "#1d2b2c"); key.color.set(who === "sender" ? "#ffe0b8" : "#ffe9d2"); };
  return {
    write(t) { text = { ...text, ...t }; sheet.write(text); s.ask(); }, paper(id) { dress(id); pose(0); s.ask(); }, fold: () => play("fold"), seal: () => play("seal", END.fold), send() { skyline(text.event?.city); seat("recipient"); return play("send"); }, open: () => play("open"),
    answer(a) { ticket(a, side); mode = "answered"; s.ask(); }, swap(a) { seat(side === "sender" ? "recipient" : "sender"); ticket(a, side); s.ask(); return side; },
    reset() { mode = "write"; ms = 0; seat("sender"); if (half) { strip(half); half = null; } pose(0); s.ask(); }, stamps(img) { stamps = img; env.stamp(img, 13); s.ask(); }, get mode() { return mode; }, ask: s.ask,
  };
}
