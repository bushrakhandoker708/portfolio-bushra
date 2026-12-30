import { records } from "../data/records";
import { projects } from "../data/projects";
import { trace } from "../phycode/orbit";
import { choice, el, link, say } from "./inside";

/*
 * What each world is about: its field, the question it starts from, what was made, and what came
 * of it. Results come from the studies' own records, always with what was compared and how surely.
 */
const of = (slug) => projects.find((p) => p.slug === slug);
const source = (slug) => of(slug).links.find((l) => /github\.com/.test(l.href))?.href;
export const ABOUT = {
  relevia: { field: "AI safety, language models, WebGPU", asks: "When should an AI system withhold its response?", what: "A study of a small language model that runs in the browser: what its prompt changes, which messages should never reach it, and what checking each reply costs in time, so far in simulation.", tech: of("relevia-app").tech, code: source("relevia-app") },
  diffusion: { field: "Generative models, evaluation", asks: "Does attention preserve handwritten strokes?", what: "Two networks learn to turn noise back into digits, one of them with a Transformer inside. I compared the strokes apart from the empty background.", tech: ["Python", "PyTorch"], code: records.diffusion.links[0][1] },
  boundary: { field: "Classification, evaluation", asks: "What does overall accuracy hide?", what: "Three classifiers judge the same white wines. Most wines are good, so the average flatters a model that misses the poor ones.", tech: ["Python", "scikit-learn"], code: records.wine.links.find(([, h]) => /github\.com/.test(h))?.[1] },
  phycode: { field: "Machine learning, physics, algorithms", asks: "What happens when your code controls a physical world?", what: "An interactive computational physics platform. Students write algorithms, watch what they do to a simulated world, and get help with the misunderstanding behind a mistake in English, Bengali or Banglish.", tech: ["Python", "scikit-learn", "Three.js", "Next.js", "TypeScript"], code: "https://github.com/bushrakhandoker708/PhyCode", live: "https://phy-code.vercel.app/" },
  hexalock: { field: "Embedded systems, state machines", asks: "How does a physical system respond to failure?", tech: of("hexalock").tech, code: source("hexalock") },
  studybuddy: { field: "Mathematics, web software", asks: "What does an equation look like from the inside?", tech: of("studybuddy").tech, code: source("studybuddy"), live: of("studybuddy").links.find((l) => /vercel\.app/.test(l.href))?.href },
  bushal: { field: "Full-stack software, databases", asks: "Who gets the last item when two people buy at once?", tech: of("bushal").tech, code: source("bushal") },
  wayletter: { field: "Mobile software, maps", asks: "When should you leave to arrive on time?" },
  atelier: { field: "Painting, clay, chess", asks: "What would you play from here?" },
  journey: { field: "Where it comes from", asks: "How did mathematics, making and computing meet?" },
};

/* The short form of a result, for the words beside a world on the way down. */
export const FOUND = {
  relevia: [records.relevia.number, "points of relevance out of 5 for a developed prompt over a minimal one, on eight synthetic scenarios. The 95% interval, −0.875 to +1.125, includes zero: the pilot cannot say which is better."],
  diffusion: [records.diffusion.number, "error on the pen strokes under heavy noise, although the overall error fell by 1.64%."],
  boundary: [records.wine.number, "of the poor wines found, by a model that was right 77.46% of the time."],
  phycode: ["90.8%", "right when it answered: 89 of 98 teaching steps. It answered 65.3% of 150 AI-written test cases, and asked a question for the rest."],
};

const NS = "http://www.w3.org/2000/svg";
const draw = (tag, props = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); e.append(...kids); return e; };
const picture = (w, h, label, ...kids) => draw("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": label }, ...kids);

/** All 150 test cases of PhyCode's classifier, one mark each: 89 right, 9 wrong, 30 suitable questions, 22 needless ones. */
const KINDS = [["right", 89], ["wrong", 9], ["asked", 30], ["needless", 22]];
function cases(across) {
  const marks = KINDS.flatMap(([k, n]) => Array(n).fill(k)); const step = 12; const down = Math.ceil(150 / across);
  return picture(across * step, down * step, "150 test cases: 89 answered rightly, 9 wrongly, and 52 met with a question.", ...marks.map((k, i) => draw("circle", { class: k, cx: (i % across) * step + 6, cy: Math.floor(i / across) * step + 6, r: 3.6 })));
}
function phycode() {
  const art = cases(25); const text = say(); const big = el("strong", {}); const box = el("div", { class: "found figure" }, el("p", {}, big, text), art);
  const SHOW = [["90.8%", "right when it answered: 89 of 98 cases. It answered only 65.3% of the 150.", "answered"], ["65.3%", "coverage: it answered 98 of 150 cases, and asked a question for the other 52.", "coverage"], ["79.3%", "right overall, 119 of 150, counting the 30 questions that were the suitable response.", "all"]];
  const pick = (i) => { [big.textContent, text.textContent] = SHOW[i]; box.dataset.show = SHOW[i][2]; };
  box.append(choice("Which share of the 150 cases", ["Accuracy", "Coverage", "Both"], pick)); pick(0);
  box.append(el("p", { class: "fine" }, "All 150 cases were written by an AI. No study with students has been done yet."));
  return box;
}
/** The pilot's one comparison, with its uncertainty: what a lone number would hide. */
function relevia() {
  const x = (v) => 160 + v * 118; const t = (v, y, s, c = "") => draw("text", { x: x(v), y, "text-anchor": "middle", class: c }, s);
  const art = picture(320, 74, "The difference is plus 0.125. Its 95% interval runs from minus 0.875 to plus 1.125 and crosses zero.",
    draw("path", { class: "axis", d: `M${x(0)} 8V46` }), draw("path", { class: "span", d: `M${x(-0.875)} 27H${x(1.125)}` }), draw("circle", { class: "right", cx: x(0.125), cy: 27, r: 6 }), t(-0.875, 64, "−0.875"), t(0, 64, "no difference"), t(1.125, 64, "+1.125"));
  return el("div", { class: "found figure" }, el("p", {}, el("strong", {}, records.relevia.number), "points of relevance out of 5, for a developed prompt over a minimal one."), art, el("p", { class: "fine" }, "Eight synthetic scenarios, rated by a coding agent that was not blinded. The 95% interval includes zero, so the pilot cannot say which prompt is better."));
}
const RESULT = { phycode, relevia };

/** Everything the panel says about a world before its controls. */
export function facts(id, w) {
  const a = ABOUT[id]; const found = FOUND[id]; const kids = [el("p", { class: "what" }, a.what ?? w.line)];
  if (RESULT[id]) kids.push(RESULT[id]()); else if (found) kids.push(el("div", { class: "found figure" }, el("p", {}, el("strong", {}, found[0]), found[1])));
  if (a.tech) kids.push(el("p", { class: "tech" }, el("span", { class: "quiet" }, "Built with "), a.tech.join(", ")));
  kids.push(el("p", { class: "doors on" }, el("a", { class: "main", href: w.to }, w.read), a.live && link([`Launch ${w.name}`, a.live]), a.code && link(["GitHub", a.code])));
  return kids;
}

/* The three drawings beside the questions. Two are results, one is how Relevia is wired. */
export function drawings() {
  const put = (name, art) => document.querySelector(`[data-figure="${name}"]`)?.prepend(art);
  if (document.querySelector("[data-figure] svg")) return;
  put("cases", cases(25));
  const path = (v) => { const f = trace(v, 5); const out = f.points.filter((_, i) => i % 4 === 0 || i === f.points.length - 1).map(([x, y]) => `${(150 + x * 30).toFixed(1)} ${(128 - y * 30).toFixed(1)}`); return draw("path", { class: f.outcome === "escapes" || v >= 11.19 ? "span away" : "span", d: `M${out.join("L")}` }); };
  put("launches", picture(300, 160, "Four computed launches from the Earth: two fall back and two escape.", ...[8, 10.24, 11.2, 15.36].map(path), draw("circle", { class: "earth", cx: 150, cy: 128, r: 30 })));
  const step = (y, s, c = "") => [draw("text", { x: 64, y, class: c }, s)]; const ys = [18, 54, 90, 126]; const arrow = (y) => draw("path", { class: "span", d: `M44 ${y + 6}V${y + 21}M40 ${y + 17}L44 ${y + 22}L48 ${y + 17}` });
  put("checks", picture(300, 140, "A message passes the rules, then the model, then a check on the reply, before a reply is shown.", ...["A message arrives", "Rules look for urgent words", "The model writes a reply", "A guard checks the reply"].flatMap((s, i) => step(ys[i], s, i % 2 ? "lit" : "")), ...ys.slice(0, 3).map(arrow), ...ys.map((y, i) => draw("circle", { class: i % 2 ? "right" : "asked", cx: 44, cy: y - 4, r: 5 }))));
}
