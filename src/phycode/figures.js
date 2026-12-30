import { COUNT, search, speedOf, trace } from "./orbit.js";
import { place, VIEW } from "./ground.js";
import { missionMap, search as find } from "./rover.js";
import { FROZEN, MODELS, V4 } from "./facts.js";

/* The drawings of the PhyCode page, as SVG and HTML text. All are worked out from the original logic. */
const num = (n) => Number(n.toFixed(2));
export const km = (v) => v.toFixed(2);

export const hunt = search();
/** The ten launches of the search around the Earth. `far` is where the drawing stops, in Earth radii. */
export const fan = (far = 3.4) => hunt.launches.map((l, i) => `<path class="launch" data-shot="${i}" data-ok="${l.ok}" pathLength="1" d="${trace(l.v, far, 5).d}"/>`).join("");

/* ---- The rover ---- */
export const map = missionMap();
const lift = ([r, c]) => place(r, c, map.height[r][c]);
const route = (name) => {
  const s = find(name, map.grid, map.start, map.goal); const costs = s.path.slice(1).map(([r, c]) => map.grid[r][c]);
  let sum = 0; const spent = [0, ...costs.map((c) => (sum += c))];
  return { name, path: s.path, at: s.path.map((p) => lift(p).map(num)), costs, spent, moves: costs.length, energy: s.energy, dear: costs.filter((c) => c >= 5).length };
};
export const routes = { bfs: route("bfs"), dijkstra: route("dijkstra") };
export const saved = (1 - routes.dijkstra.energy / routes.bfs.energy) * 100;
export const LONGEST = Math.max(routes.bfs.moves, routes.dijkstra.moves);
const line = (r) => `<polyline class="route under" points="${r.at.map((p) => p.join(",")).join(" ")}"/><polyline class="route" data-route="${r.name}" points="${r.at.map((p) => p.join(",")).join(" ")}"/>`;
const rover = (r) => `<g class="rover" data-rover="${r.name}" transform="translate(${r.at.at(-1).join(" ")})"><circle r=".52"/><rect x="-.27" y="-.18" width=".54" height=".32" rx=".07"/><path d="M-.2 .24h.01M0 .24h.01M.2 .24h.01M.1 -.18v-.16"/></g>`;
const flag = (cell, text, side) => { const [x, y] = lift(cell); return `<g class="flag"><circle cx="${num(x)}" cy="${num(y)}" r=".3"/><text x="${num(x + (side === "end" ? -0.1 : 0.1))}" y="${num(y - 0.85)}" text-anchor="${side}">${text}</text></g>`; };
export const moon = () => `<svg class="lunar" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" role="img" aria-label="The lunar map with two routes from the start, bottom left, to the base, top right. The shortest route crosses the ridge. The cheaper route goes along the bottom and climbs further east.">${line(routes.bfs)}${line(routes.dijkstra)}${flag(map.start, "Start", "start")}${flag(map.goal, "Base", "end")}${rover(routes.bfs)}${rover(routes.dijkstra)}</svg>`;
/** What every move of a route cost: one bar for each move. */
export const strip = (r) => `<div class="strip" data-strip="${r.name}" role="img" aria-label="Cost of each of the ${r.moves} moves: ${r.costs.join(", ")}">${r.costs.map((c) => `<i style="--c:${c}"${c >= 5 ? " data-dear" : ""}></i>`).join("")}</div>`;

/* ---- Boxes and right-angled arrows ---- */
/** boxes: { id: [x, y, w, h, title, small, kind] }. links: [from, to, via?], drawn with straight turns only. */
export function flow(id, w, h, boxes, links, label) {
  const side = (a, b) => { const [ax, ay, aw, ah] = boxes[a]; const [bx, by, bw, bh] = boxes[b]; const A = [ax + aw / 2, ay + ah / 2], B = [bx + bw / 2, by + bh / 2];
    if (bx >= ax + aw) { const m = (ax + aw + bx) / 2; return [[ax + aw, A[1]], [m, A[1]], [m, B[1]], [bx, B[1]]]; }
    if (bx + bw <= ax) { const m = (bx + bw + ax) / 2; return [[ax, A[1]], [m, A[1]], [m, B[1]], [bx + bw, B[1]]]; }
    const down = by > ay; const y0 = down ? ay + ah : ay, y1 = down ? by : by + bh; const x = bw < aw ? B[0] : A[0]; const over = x > Math.max(ax, bx) && x < Math.min(ax + aw, bx + bw);
    return over ? [[x, y0], [x, y1]] : [[A[0], y0], [A[0], (y0 + y1) / 2], [B[0], (y0 + y1) / 2], [B[0], y1]]; };
  const arrows = links.map(([a, b], i) => { const p = side(a, b); return `<path class="wire" data-from="${a}" data-to="${b}" style="--i:${i}" marker-end="url(#${id}-tip)" d="M${p.map(([x, y]) => `${num(x)} ${num(y)}`).join("L")}"/>`; }).join("");
  const wrap = (text, max) => text.split(" ").reduce((rows, word) => { const last = rows[rows.length - 1]; if (last && `${last} ${word}`.length <= max) rows[rows.length - 1] = `${last} ${word}`; else rows.push(word); return rows; }, []);
  const cells = Object.entries(boxes).map(([k, [x, y, bw, bh, title, small = "", kind = ""]]) => { const t = wrap(title, bw / 8.6), s = small ? wrap(small, bw / 7.3) : []; const all = t.length * 20 + s.length * 17 + (s.length ? 4 : 0); let yy = y + (bh - all) / 2 + 15;
    const rows = [...t.map((q) => { const o = `<text class="t" x="${x + bw / 2}" y="${num(yy)}">${q}</text>`; yy += 20; return o; }), ...((yy += s.length ? 2 : 0), s.map((q) => { const o = `<text x="${x + bw / 2}" y="${num(yy)}">${q}</text>`; yy += 17; return o; }))];
    return `<g class="cell" data-cell="${k}" data-kind="${kind}"><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="3"/>${rows.join("")}</g>`; }).join("");
  return `<svg class="flow" id="${id}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><defs><marker id="${id}-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>${arrows}${cells}</svg>`;
}
const PIPE = {
  words: ["The student’s sentence", "English, Bengali or Banglish"], clean: ["Lower case and splitting", "The same rule as in Python"], wordy: ["Words", "1 and 2 in a row: 6,370 features"], chars: ["Pieces of words", "2 to 5 letters: 10,429 features"],
  svm: ["Linear support vector machine", "One score for each step", "model"], run: ["What the program did", "The checker’s finding"], checks: ["Sure enough?", "Too short, unknown, weak, close or mixed"], step: ["One of five teaching steps", "", "good"], ask: ["A question back", "", "ask"],
};
const PIPES = [["words", "clean"], ["clean", "wordy"], ["clean", "chars"], ["wordy", "svm"], ["chars", "svm"], ["run", "svm"], ["svm", "checks"], ["checks", "step"], ["checks", "ask"]];
const set = (at, from) => Object.fromEntries(Object.entries(at).map(([k, box]) => [k, [...box, ...from[k]]]));
const PIPE_SAYS = "How a sentence becomes a teaching step: the sentence is lower-cased and split, turned into word features and letter features, scored by a linear support vector machine together with what the program did, checked for certainty, and answered with a teaching step or a question.";
export const pipeline = () => flow("pipe-wide", 1240, 330, set({ words: [0, 30, 180, 90], clean: [220, 30, 170, 90], wordy: [440, 0, 190, 78], chars: [440, 104, 190, 78], run: [440, 236, 190, 78], svm: [690, 88, 180, 110], checks: [910, 88, 160, 110], step: [1110, 40, 130, 80], ask: [1110, 176, 130, 70] }, PIPE), PIPES, PIPE_SAYS)
  + flow("pipe-tall", 340, 700, set({ words: [50, 0, 240, 74], clean: [50, 110, 240, 74], wordy: [0, 224, 160, 92], chars: [180, 224, 160, 92], svm: [0, 362, 214, 88], run: [240, 356, 100, 100], checks: [0, 490, 214, 84], step: [0, 620, 160, 78], ask: [180, 620, 160, 78] }, PIPE), PIPES, PIPE_SAYS);

const SYS = {
  code: ["Student’s Python", "Next.js, React, TypeScript"], run: ["Skulpt worker", "Runs the program"], physics: ["Physics engine", "Calculates what is true"], judge: ["Checker", "Compares the two", "good"], scene: ["3D experiment", "Three.js, WebGL, Blender models"], suspects: ["Phi’s investigation", "Causes, tests, counterexamples"], said: ["Student’s own words", "Escape from Earth only"], model: ["Phi Diagnose", "TF-IDF and linear SVM", "model"], help: ["Teaching step or question", "Written in advance", "ask"],
};
const SYSTEM = [["code", "run"], ["run", "judge"], ["physics", "judge"], ["physics", "scene"], ["judge", "suspects"], ["judge", "model"], ["said", "model"], ["suspects", "help"], ["model", "help"]];
const SYS_SAYS = "PhyCode’s parts. The student’s Python runs in a Skulpt worker. The checker compares its answer with the physics engine, which also drives the 3D experiment. When the answer is wrong, Phi’s investigation searches for causes, and in one mission the trained classifier reads the student’s words. Both lead to a teaching step or a question.";
export const system = () => flow("sys-wide", 1180, 400, set({ code: [0, 10, 200, 80], run: [250, 10, 180, 80], physics: [250, 160, 180, 80], scene: [490, 160, 200, 80], judge: [490, 10, 200, 80], suspects: [750, 10, 200, 80], said: [490, 300, 200, 80], model: [750, 300, 200, 80], help: [1010, 155, 170, 90] }, SYS), SYSTEM.filter(([a, b]) => !(a === "judge" && b === "model")), SYS_SAYS)
  + flow("sys-tall", 340, 760, set({ code: [0, 0, 160, 84], physics: [180, 130, 160, 84], run: [0, 130, 160, 84], judge: [0, 260, 160, 84], scene: [180, 260, 160, 84], suspects: [0, 390, 160, 92], said: [180, 390, 160, 92], model: [180, 530, 160, 84], help: [0, 660, 340, 78] }, SYS), SYSTEM.filter(([a, b]) => !(a === "judge" && b === "model")), SYS_SAYS);

/* ---- Charts ---- */
export const models = () => `<div class="race" role="img" aria-label="Right out of 80: ${MODELS.map((m) => `${m.name} ${m.right}`).join(", ")}">${MODELS.map((m) => `<div class="racer"${m.mine ? " data-mine" : ""}><p><b>${m.name}</b><small>${m.how}</small></p><div class="lane"><i style="--w:${(m.right / 80) * 100}%"></i><span>${m.right} of 80</span></div><p class="cost"><b>${m.size}</b><small>${m.ms} for one answer</small></p></div>`).join("")}</div>`;
/** One dot for each test sentence. */
export const dots = () => { const all = [["right", FROZEN.right], ["wrong", FROZEN.wrong], ["well", FROZEN.askedWell], ["needless", FROZEN.askedNeedlessly]]; return `<div class="dots" role="img" aria-label="${FROZEN.of} test sentences: ${FROZEN.right} answered rightly, ${FROZEN.wrong} answered wrongly, ${FROZEN.askedWell} asked about with reason and ${FROZEN.askedNeedlessly} asked about needlessly">${all.flatMap(([k, n]) => Array.from({ length: n }, () => `<i data-of="${k}"></i>`)).join("")}</div>`; };
const duel = (title, note, [a, b], of, mark) => `<div class="duel"><h3>${title}</h3><p>${note}</p><div class="bars">${[["Version 3", a, "three"], ["Version 4", b, "four"]].map(([n, v, k]) => `<div class="bar-of"><span>${n}</span><div class="lane"><i data-v="${k}" style="--w:${(v / of) * 100}%"></i><b>${v}</b></div></div>`).join("")}${mark ? `<span class="mark" style="--at:${(mark[0] / of) * 100}%"${mark[0] / of > 0.5 ? " data-late" : ""}><em>${mark[1]}</em></span>` : ""}</div></div>`;
export const duels = () => [
  duel("Right outcomes", `Of ${V4.of}. More is better.`, V4.right, V4.of),
  duel("Misleading answers", `Of ${V4.of}. Fewer is better.`, V4.misleading, V4.of, [V4.marks.misleading, `Pass mark: ${V4.marks.misleading} or fewer`]),
  duel("Correct explanations recognised", `Of ${V4.correct}. More is better.`, V4.recognised, V4.correct, [V4.marks.recognised, `Pass mark: ${V4.marks.recognised} or more`]),
  duel("The earlier test", `Of ${V4.beforeOf}. More is better.`, V4.before, V4.beforeOf),
].join("");

/** The range of launch speeds that is still open. */
export const range = () => `<div class="range" aria-hidden="true"><i data-open style="left:0;width:100%"></i><span>${km(speedOf(0))} km/s</span><span>${km(speedOf(COUNT - 1))} km/s</span></div>`;
