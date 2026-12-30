import katex from "katex";
import { around } from "../data/way.js";
import { BENCH } from "./recorded.js";
import { charGrams } from "./classifier.js";
import { dots, duels, fan, hunt, km, LONGEST, models, moon, pipeline, range, routes, saved, strip, system } from "./figures.js";
import { CHALLENGES, CODE, DUTIES, FORCED, FROZEN, LINE, LINKS, MODELS, QUESTIONS, REVISION, SAID, SAME_CODE, STEPS, STORY, TRAINING, V4 } from "./facts.js";
import { COUNT, speedOf } from "./orbit.js";

/* The PhyCode case study as plain HTML, written while the page is built. phycode.js only adds to it. */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const tex = (s, displayMode = false) => katex.renderToString(s, { displayMode, throwOnError: true });
const eq = (s, says = "") => `<div class="eq">${tex(s, true)}${says ? `<p>${says}</p>` : ""}</div>`;
const out = (href, text) => `<a href="${href}" rel="noreferrer">${text}</a>`;
const source = (...files) => `<p class="note">Source: ${files.map(([path, text]) => out(LINKS.file(path), text)).join(", ")}.</p>`;
const chapter = (id, title, body, kind = "") => `<section id="${id}" class="chapter ${kind}" aria-labelledby="${id}-title"><h2 id="${id}-title" tabindex="-1">${title}</h2>${body}</section>`;
const more = (title, body) => `<details class="table"><summary>${title}</summary><div class="inside">${body}</div></details>`;
const python = (code, mark = []) => `<pre class="code" tabindex="0"><code>${code.split("\n").map((l, i) => `<span${mark.includes(i) ? " data-mark" : ""} data-line="${i}">${esc(l).replace(/\b(def|while|if|else|return)\b/g, "<b>$1</b>") || " "}</span>`).join("")}</code></pre>`;
const phi = (pose, w, h, cls = "") => `<img class="phi ${cls}" src="./art/phi-${pose}.webp" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`;
const pct = (a, b) => ((a / b) * 100).toFixed(1);

export const CHAPTERS = [["story", "Story"], ["escape", "Experiments"], ["misunderstandings", "Machine learning"], ["knowing", "Evaluation"], ["rejected", "Rejected model"], ["system", "Engineering"], ["research", "Research"]];
const best = km(speedOf(hunt.answer));

const opening = `<section class="opening" id="opening" aria-labelledby="title">
  <div class="orbit-sky" data-sky>
    <img class="earth" src="./art/earth.webp" srcset="./art/earth-sm.webp 760w, ./art/earth-md.webp 1000w, ./art/earth.webp 1500w" sizes="(max-width: 860px) 126vw, 60vw" width="1500" height="1500" alt="The Earth from space, half in daylight" fetchpriority="high">
    <svg class="orbits" viewBox="0 -3 2.2 3" aria-hidden="true">${fan()}</svg>
    <img class="rocket" src="./art/rocket.webp" width="160" height="720" alt="" data-rocket>
    <img class="phi" src="./art/phi-explaining.webp" width="360" height="531" alt="Phi, PhyCode’s teal bird, watching the launches">
  </div>
  <div class="title"><h1 id="title" tabindex="-1">PhyCode</h1><p class="subtitle">Turning algorithms into scientific experiments.</p>
    <p class="ask">What if learning binary search meant launching a spacecraft? What if understanding Dijkstra’s algorithm meant bringing a rover home across the Moon?</p>
    <p class="doors"><a class="main" href="${LINKS.app}" rel="noreferrer">Launch PhyCode</a><a href="#film">Watch the film</a>${out(LINKS.code, "View source code")}</p></div>
  <div class="program" data-program>${python(CODE)}<p class="live" data-live-says>Launch ${hunt.launches.length} of ${hunt.launches.length}. ${best} km/s is the slowest of ${COUNT.toLocaleString("en-GB")} speeds that escapes.</p><p class="acts"><button type="button" data-again hidden>Run the search again</button></p></div>
</section>`;

const brief = `<section class="brief" id="summary" aria-labelledby="summary-title"><h2 id="summary-title" tabindex="-1">I built PhyCode to connect programming, physics and machine learning. Students write code, watch what it does, and investigate why their predictions succeed or fail.</h2>
  <dl class="who-what"><div><dt>My part</dt><dd>Solo developer and creator. An AI coding assistant wrote most of the code <a href="#made">under my direction</a>.</dd></div><div><dt>Submitted to</dt><dd>ForgeHacks, December 2026, in the AI and Education track.</dd></div><div><dt>Built with</dt><dd>Python, scikit-learn, TypeScript, React, Next.js and Three.js.</dd></div></dl>
  <div class="figures"><p><b>11</b> interactive 3D experiments</p><p><b>1,116</b> training sentences in <b>3</b> language forms, written by an AI</p><p><b>2.4 MB</b> classifier that runs in the browser</p><p class="together"><span><b>${pct(FROZEN.right, FROZEN.taught)}%</b> right when it answers</span><span><b>${pct(FROZEN.taught, FROZEN.of)}%</b> of the time it answers</span><small>On ${FROZEN.of} frozen, AI-written test sentences. The rest of the time it asks a question. No student has been measured.</small></p></div>
</section>`;

const story = () => chapter("story", "It began as an idea I couldn’t build yet.", `<ol class="turns line">${STORY.map(([when, title, text]) => `<li><p class="when">${when}</p><div><h3>${title}</h3><p>${text}</p></div></li>`).join("")}</ol>
  ${more("What existed before the hackathon, and what was new", `<div class="scroll" tabindex="0" role="region" aria-label="Before and during the hackathon"><table><thead><tr><th scope="col">Before 20 December</th><th scope="col">During ForgeHacks</th></tr></thead><tbody><tr><td>The 2025 platform: accounts, algorithm articles and a C++ workspace</td><td>Escape from Earth, and the rover missions on the Moon</td></tr><tr><td>The first physics chapters and the Gravity Lab</td><td>The 3D laboratory with eleven experiments</td></tr><tr><td>Phi as a companion with written rules</td><td>Phi’s investigation of wrong code, and the trained classifier Phi Diagnose</td></tr></tbody></table></div>${source(["docs/FORGEHACKS_BUILT.md", "the project’s record of the week"])}`)}`);

const escape = () => chapter("escape", "Escaping Earth, with binary search.", `
  <p class="lead">There are 1,024 launch speeds. You have ten launches to find the slowest one that never falls back. Each launch rules some speeds out. Launch from the middle, and it rules out half.</p>
  <div class="lab" data-lab="escape">
    <div class="space"><svg viewBox="-1.9 -5.9 9.6 8" role="img" aria-label="Paths of the launches around the Earth"><image href="./art/earth-sm.webp" x="-1.12" y="-1.12" width="2.24" height="2.24"/><g data-paths>${hunt.launches.map((l, i) => `<path class="launch" data-ok="${l.ok}" d="${fan(9).match(/d="[^"]+/g)[i].slice(3)}"/>`).join("")}</g><circle class="craft" r=".14" cx="0" cy="-1" data-craft /></svg><p class="key"><span data-k="ok">Escaped</span><span data-k="back">Fell back</span></p></div>
    <div class="panel"><div class="try-it"><label for="speed">Launch speed <output id="speed-out" for="speed">${km(speedOf(511))} km/s</output></label><input type="range" id="speed" min="0" max="${COUNT - 1}" value="511">
      <p class="acts"><button type="button" data-launch class="fill">Launch</button><button type="button" data-middle>Launch the middle speed</button><button type="button" data-reset>Start again</button></p></div>
      <p class="says" data-says aria-live="polite">Ten launches at the middle speed find it: ${best} km/s escapes and ${km(speedOf(hunt.answer - 1))} km/s falls back.</p>
      ${range()}<p class="count" data-count>1,024 speeds, then 512, 256, and so on, down to 1.</p>
      <p class="budget" data-budget>Energy for each kilogram decides it. At ${best} km/s it is just above zero.</p></div>
  </div>
  <div class="two"><div class="prose"><h3>Why there is an edge to find</h3><p>A launch gives the spacecraft kinetic energy. Gravity takes it back as it climbs. If there is enough to pay the whole climb, it never returns. Setting the two equal gives the escape speed, and the spacecraft’s mass drops out.</p>${eq("v_e=\\sqrt{\\frac{2GM}{r}}\\approx 11.19\\ \\text{km/s}", "At the Earth’s surface")}</div>
  <div class="prose"><h3>Why binary search works here</h3><p>Every speed above the edge escapes and every speed below it falls back. That order is what lets one launch speak for hundreds of others.</p>${eq("1024=2^{10}\\;\\Rightarrow\\;10\\text{ launches}", "Halving 1,024 speeds ten times leaves one")}</div></div>
  ${more("What the simulation assumes", `<p>One push at the ground, 45 degrees above the horizon, then only gravity. No air, no engine after launch, and the Earth doesn’t turn. The fastest speed, ${km(speedOf(COUNT - 1))} km/s, is known to escape, so an answer always exists. The outcome comes from the energy, and the path is integrated step by step with the same physics file PhyCode uses. The Earth and the paths share one scale. The rocket at the top of this page is far larger than life.</p>${source(["src/mission/physics.js", "physics.js"], ["src/investigate/escape.ts", "the original mission"])}`)}`, "wide");

const rover = () => chapter("rover", "The shortest way home wasn’t the cheapest.", `
  <p class="lead">A rover has to reach its base across a ridge. Breadth-first search finds the fewest moves. Dijkstra’s algorithm finds the least energy. This is the mission’s own map, and both searches ran on it to draw these routes.</p>
  <div class="lab moonlab" data-lab="rover">
    <div class="ground"><img src="./art/moon.webp" srcset="./art/moon-sm.webp 950w, ./art/moon.webp 1900w" sizes="(max-width: 1000px) 95vw, 88vw" width="1900" height="1150" alt="" loading="lazy" decoding="async">${moon()}</div>
    <div class="drive"><p class="acts"><button type="button" data-drive class="fill">Drive both routes</button></p><label for="move">Move <output id="move-out" for="move">${LONGEST}</output></label><input type="range" id="move" min="0" max="${LONGEST}" value="${LONGEST}"></div>
    <div class="ledger">${[["bfs", "Breadth-first search", "Fewest moves"], ["dijkstra", "Dijkstra", "Least energy"]].map(([k, n, t]) => `<div data-of="${k}"><h3>${n}</h3><p>${t}</p><p class="sum"><span><b data-moves="${k}">${routes[k].moves}</b> moves</span><span><b data-energy="${k}">${routes[k].energy}</b> energy</span></p>${strip(routes[k])}</div>`).join("")}</div>
    <p class="note">One bar for each move, as tall as the energy it cost. Bright bars cost 5 or more. Warmer ground on the map is steeper.</p>
  </div>
  <p class="verdict">Two additional moves reduced energy consumption by ${saved.toFixed(1)}%.</p>
  <div class="two"><div class="prose"><p>Breadth-first search counts every move as one step, so a climb looks the same as flat ground. Its route enters ${routes.bfs.dear} cells that cost 5 or more. Dijkstra’s enters ${routes.dijkstra.dear}. It goes along the low ground first and climbs where the ridge is gentler.</p></div><div class="prose">${eq(`\\frac{${routes.bfs.energy}-${routes.dijkstra.energy}}{${routes.bfs.energy}}=${saved.toFixed(1)}\\%`)}</div></div>
  ${source(["src/mission/rover.ts", "the map and the searches, rover.ts"])}`, "wide");

const wrong = () => chapter("wrong", "Investigating incorrect code.", `
  <p class="lead">This function runs without an error and even gives the right answer at 1 m/s. One well-chosen experiment shows what it’s missing.</p>
  <div class="lab energy" data-lab="energy">
    <div class="panel"><div data-code>${python("def kinetic_energy(m, v):\n    return 0.5 * m * v", [1])}</div><label for="fast">Speed of a 2 kg ball <output id="fast-out" for="fast">3 m/s</output></label><input type="range" id="fast" min="1" max="6" step="1" value="3">
      <p class="acts"><button type="button" data-double class="fill">Double the speed</button><button type="button" data-fix>Repair the code</button></p></div>
    <div class="compare" aria-live="polite"><div class="row" data-who="program"><h3>The program says</h3><div class="lane"><i data-bar="p1" style="--w:4.17%"></i><b data-j="p1">3 J</b></div><div class="lane"><i data-bar="p2" style="--w:8.33%"></i><b data-j="p2">6 J</b></div><p data-times="p">Twice the speed, 2 times the energy</p></div>
      <div class="row" data-who="physics"><h3>Physics says</h3><div class="lane"><i data-bar="f1" style="--w:12.5%"></i><b data-j="f1">9 J</b></div><div class="lane"><i data-bar="f2" style="--w:50%"></i><b data-j="f2">36 J</b></div><p data-times="f">Twice the speed, 4 times the energy</p></div>
      <p class="note">The upper bar is the speed you chose and the lower bar is double that.</p></div>
  </div>
  <div class="two"><div class="prose">${eq("E_k=\\tfrac{1}{2}mv^2\\quad\\Rightarrow\\quad \\frac{E_k(2v)}{E_k(v)}=4")}<p>The speed is used once where physics uses it twice. The repair is one exponent.</p></div>
  <div class="prose suspects"><h3>How Phi finds it</h3><p>From the equation, Phi writes down 33 single mistakes that could be behind a wrong answer. Then it picks the test that should separate them best: half a kilogram at 10 m/s. The program gives 2.5 J and physics gives 25 J. Only one of the 33 predicts that.</p><div class="causes" role="img" aria-label="33 possible causes, of which one is left after the test">${Array.from({ length: 33 }, (_, i) => `<i${i === 19 ? " data-left" : ""}></i>`).join("")}</div></div></div>
  <p class="aside wide-note"><strong>This isn’t the trained classifier.</strong> It is a search over possible causes, using expected information. The classifier in the next section reads sentences, not code.</p>
  ${source(["src/problems/investigator.ts", "investigator.ts"], ["src/problems/suspects.ts", "suspects.ts"])}`, "wide");

const pieces = (a, b) => { const g = (w) => new Set(charGrams(w, 3, 5).map((x) => x.trim()).filter((x) => x.length > 2)); const A = g(a), B = g(b); return [...A].filter((x) => B.has(x)); };
const PAIR = ["vabsilam", "vabchilam"];
const minds = () => chapter("misunderstandings", "Can the same programming mistake come from different misunderstandings?", `
  <div class="two"><div class="prose"><p>Yes. Two students can submit exactly this code. One believes that heavy rockets need more speed. The other doesn’t see why the lower end has to move. The output is identical, so the output can’t tell them apart.</p><p>I built Phi Diagnose to read what students say about their own mistake, in English, Bengali or Banglish, which is Bengali typed in Latin letters. It chooses which teaching step to show. It writes no text and calculates no physics.</p></div>
  <div>${python(SAME_CODE, [7])}<p class="note">It returns the end of the range that still falls back.</p></div></div>
  <div class="lab reader" data-lab="reader">
    <div class="said"><p class="ask-for">Choose an explanation, or write your own.</p><div class="voices" role="group" aria-label="Explanations">${SAID.map((s, i) => `<button type="button" data-say="${s.id}" aria-pressed="${!i}"><small>${s.form}</small><span lang="${s.lang}">${s.text}</span></button>`).join("")}</div>
      <label for="own">Your own words</label><textarea id="own" rows="2" maxlength="400" placeholder="Why did the rocket fall back?"></textarea>
      <p class="acts"><button type="button" class="fill" data-read>Read it with the real classifier</button></p><p class="note">This downloads the released model, 2.4 MB, and runs it here. Nothing you type leaves your browser.</p></div>
    <div class="answer" aria-live="polite">${phi("curious", 360, 505)}<p class="from" data-from>Recorded from the released model</p><h3 data-step>${STEPS.energy[0]}</h3><p data-step-says>${STEPS.energy[1]}</p><div class="margins" data-margins>${BENCH.en.scores.map(([k, v]) => `<div><span>${STEPS[k][0]}</span><b>${v.toFixed(2).replace("-", "−")}</b></div>`).join("")}</div><p class="note">Scores are distances from the model’s decision line. They aren’t probabilities.</p></div>
  </div>
  <div class="two"><div class="prose"><h3>Three languages, one lesson</h3><p>All three sentences about the heavy rocket lead to the energy step. In this simple model the launch energy has to match the depth of the Earth’s gravity. The rocket’s mass, m, is on both sides, so it cancels. A heavier rocket needs more energy but not more speed.</p></div><div class="prose">${eq("\\tfrac{1}{2}mv^2=\\frac{GMm}{r}")}${eq("v_e=\\sqrt{\\frac{2GM}{r}}")}</div></div>
  <p class="aside wide-note">The trained model works in one mission, Escape from Earth. Everywhere else, Phi uses written rules and the search described above.</p>`, "wide");

const inside = () => chapter("inside", "What happens to a sentence.", `
  <div class="pipe" data-pipe>${pipeline()}</div>
  <div class="two"><div class="prose"><h3>Why it looks at pieces of words</h3><p>Banglish has no fixed spelling. “I thought” can be <i lang="bn-Latn">${PAIR[0]}</i> or <i lang="bn-Latn">${PAIR[1]}</i>. As whole words they have nothing in common. As pieces of three to five letters, they share ${pieces(...PAIR).length}.</p><p class="pieces" lang="bn-Latn">${pieces(...PAIR).map((x) => `<span>${x}</span>`).join("")}</p></div>
  <div class="prose"><h3>Why it is so small</h3><p>It’s a table of ${(TRAINING.words + TRAINING.letters).toLocaleString("en-GB")} features and one weight per feature for each class. The browser downloads 2.4 MB, and no sentence is sent to an AI service.</p></div></div>
  ${more("Training and inference in detail", `<ul class="list"><li><b>Data.</b> ${TRAINING.examples.toLocaleString("en-GB")} sentences: ${TRAINING.ideas} ideas, each in three language forms. An AI wrote them. None comes from a student.</li><li><b>Features.</b> Scikit-learn’s TF-IDF on 1 and 2 word sequences and on 2 to 5 letter sequences inside words, with sublinear counts and L2 normalisation, plus the checker’s finding.</li><li><b>Classes.</b> Five teaching steps and a sixth class for asking back.</li><li><b>Asking back.</b> Phi asks when there are too few words, no known word, no strong score, two close scores or two parts that disagree.</li><li><b>Limits by run.</b> The model can only choose among steps that fit what the program did.</li><li><b>In the browser.</b> A JavaScript copy of the vectorisers and the decision function, checked against Python.</li></ul>${source(["docs/AI_MODEL_CARD.md", "the model card"], ["src/mission/diagnoseModel.ts", "the browser code"])}`)}`, "wide");

const chosen = () => chapter("models", "Choosing a model a browser can carry.", `
  <p class="lead">On 23 December I compared three approaches on the same 80 sealed explanations. They received different help, so this is a choice of tool for one job and not a ranking of models.</p>
  ${models()}
  <div class="two"><div class="prose"><p>Two sentences out of 80 separate the first two. That is too little to say the small model predicts better. What decided it was everything else: it is about 150 times smaller than E5, answers in a fraction of a millisecond, and runs in the browser without a server.</p></div><div class="prose"><p>Gemma got a prompt and no examples from this task. The other two were trained on it. The same AI also wrote the training and test sentences, which probably flatters the trained models.</p></div></div>
  <p class="note">The model on the site today is a later one. It was trained on ${TRAINING.examples.toLocaleString("en-GB")} sentences and takes 2.4 MB, against ${MODELS[0].size} for the one compared here.</p>
  ${source(["docs/evidence-2026-12-23", "evidence of 23 December"])}`, "wide");

const knowing = () => chapter("knowing", "Knowing when to ask.", `
  <p class="lead">A tutor who always answers will sometimes mislead. So the model may decline and ask. I froze ${FROZEN.of} new sentences and scored the released version on them once.</p>
  <div class="lab ask-lab" data-lab="asking">
    <div>${dots()}<ul class="key4"><li data-of="right"><b>${FROZEN.right}</b> right teaching step</li><li data-of="wrong"><b>${FROZEN.wrong}</b> wrong teaching step</li><li data-of="well"><b>${FROZEN.askedWell}</b> asked, and should have</li><li data-of="needless"><b>${FROZEN.askedNeedlessly}</b> asked when it could have answered</li></ul></div>
    <div class="measures">${[
    ["selective", "When it answers, how often is it right?", `\\text{Selective accuracy}=\\frac{${FROZEN.right}}{${FROZEN.taught}}=${pct(FROZEN.right, FROZEN.taught)}\\%`],
    ["coverage", "How often does it answer?", `\\text{Coverage}=\\frac{${FROZEN.taught}}{${FROZEN.of}}=${pct(FROZEN.taught, FROZEN.of)}\\%`],
    ["overall", "How often did it do the right thing, answer or ask?", `\\text{Overall decisions}=\\frac{${FROZEN.right + FROZEN.askedWell}}{${FROZEN.of}}=${pct(FROZEN.right + FROZEN.askedWell, FROZEN.of)}\\%`],
  ].map(([id, q, f], i) => `<button type="button" data-measure="${id}" aria-pressed="${!i}"><span>${q}</span>${tex(f)}</button>`).join("")}</div>
  </div>
  <p class="verdict">90.8% isn’t the model’s accuracy on everything. It only counts the sentences it chose to answer.</p>
  <p class="lead">These are preliminary technical tests. They say nothing yet about whether anyone learns more.</p>
  ${more("How far the numbers can be trusted", `<ul class="list"><li><b>Grouped cross-validation.</b> The three translations of one idea always stay together, so the model is never tested on a translation of something it has seen.</li><li><b>Unseen ideas.</b> In that stricter test, with asking switched off, it is right ${FORCED}% of the time. On its own training data it scores 100%, so it overfits.</li><li><b>Unseen languages.</b> With one language form left out of training, accuracy falls to between 33% and 50%. It hasn’t learned to translate.</li><li><b>Overlap.</b> No test sentence is an exact copy of a training sentence. Eleven are close. Without them, 80 of 89 answers are right.</li><li><b>Synthetic text.</b> An AI wrote both the training and the test sentences. Real students will write things neither contains.</li><li><b>Weak spots.</b> It was right on 16 of 24 energy sentences and 16 of 27 about when to stop.</li></ul>${source(["docs/AI_MODEL_CARD.md", "the model card"], ["docs/evidence-2026-12-24/diagnose/GENERALISATION.md", "generalisation"], ["docs/evidence-2026-12-24/diagnose/LEAKAGE_AUDIT.md", "leakage audit"])}`)}`, "wide");

const rejected = () => chapter("rejected", "Why I rejected a model that scored better.", `
  <p class="lead">Version 4 was trained to replace the model on the site. Before testing it, I wrote down seven marks it had to meet. Then both versions read ${V4.of} new sentences.</p>
  <div class="lab verdict-lab" data-lab="rejected">
    <div class="duels">${duels()}</div>
    <div class="decide" data-decide><p class="ask-for">Nineteen more right outcomes and nineteen fewer misleading answers. Would you release it?</p><p class="acts"><button type="button" data-vote="yes" aria-pressed="false">Release version 4</button><button type="button" data-vote="no" aria-pressed="false">Keep version 3</button></p>
      <div class="ruling" data-ruling><p class="stamp">I kept version 3.</p><p data-ruling-says>Version 4 met five of the seven marks. It still gave ${V4.misleading[1]} misleading answers where I had allowed ${V4.marks.misleading}. It recognised ${V4.recognised[1]} of ${V4.correct} correct explanations where I had asked for ${V4.marks.recognised}. So it would still have corrected many students who were right.</p></div></div>
  </div>
  <div class="two"><div class="prose"><p>It would have been easy to move the marks after seeing the score. But they described what I thought was safe to put in front of a student, and that hadn’t changed.</p><p>Version 3 isn’t good at this either. It recognised none of the ${V4.correct} correct explanations. That is a known fault of the model on the site, and version 4 is still an experiment.</p></div>
  <blockquote><p>Building an educational AI system taught me that improving a benchmark is only one part of improving the experience. A confident but inappropriate explanation can reinforce the very misconception a student is trying to overcome.</p></blockquote></div>
  <p class="note">All ${V4.of} sentences were written by an AI. The scores for right and misleading answers and the five of seven marks are on ${out(LINKS.file("docs/devpost/08-v3-against-v4.jpg"), "a slide in the repository")}. The other figures are from my own record of the run, which isn’t in the public repository.</p>`, "wide signature");

const engineering = () => chapter("system", "Who decides what.", `
  <p class="lead">Physics decides whether a program is right. No model does. Each job below has its own part, so a mistake in one can’t quietly change another.</p>
  <div class="pipe">${system()}</div>
  <div class="scroll duties" tabindex="0" role="region" aria-label="Which part does which job"><table><thead><tr><th scope="col">Job</th><th scope="col">Who does it</th><th scope="col">How</th></tr></thead><tbody>${DUTIES.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>
  ${more("The technology behind each area", `<dl class="stack">${[["Website", "Next.js, React, TypeScript and Tailwind CSS"], ["Scientific visualisation", "Three.js and WebGL, with a flat drawing when WebGL is missing"], ["Programming environment", "Python through Skulpt, in the browser"], ["Machine learning", "Python and scikit-learn: TF-IDF and a linear SVM"], ["3D models", "Blender, with models from NASA and open libraries"], ["Hosting and accounts", "Vercel, and Firebase for optional accounts"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`)}`, "wide");

const challenges = () => chapter("challenges", "Five things that went wrong.", `<div class="cases">${CHALLENGES.map((c, i) => `<details${i ? "" : " open"}><summary><h3>${c.title}</h3><span>${c.gist}</span></summary><dl>${["What failed", "Why", "What I looked into", "What changed", "Evidence"].map((k, j) => `<div><dt>${k}</dt><dd>${c.rows[j]}</dd></div>`).join("")}</dl>${source([c.file, c.file.split("/").pop()])}</details>`).join("")}</div>`, "wide");

const film = () => chapter("film", "PhyCode in three minutes.", `<div class="film" data-film><img src="./art/film.webp" width="1280" height="853" alt="PhyCode showing one launch at 3.02 km/s, which falls back" loading="lazy" decoding="async"><p class="acts"><a class="main" href="${LINKS.film}" rel="noreferrer" data-play>Watch the film</a></p></div><p class="note">The film loads from YouTube when you ask for it, and has sound.</p>`, "wide");

const research = () => chapter("research", "From engineering a platform to investigating learning.", `
  <p class="lead">PhyCode is a working platform. Whether it helps anyone learn is an open question. This is research I would like to do. None of it has started.</p>
  <ol class="asks">${QUESTIONS.map(([q, how]) => `<li><h3>${q}</h3><p>${how}</p></li>`).join("")}</ol>
  <p class="aside wide-note">Any study would need ethical approval and informed consent, and a plan for the analysis written before the data arrives.</p>`, "wide");

const made = () => chapter("made", "How PhyCode was made.", `<div class="two"><div class="prose"><p>I created and directed PhyCode, made the engineering decisions, reviewed the work and tested the platform. An AI coding assistant wrote most of the code, tests and documents from 19 December onwards, following my instructions. The sentences and wrong programs used in the tests were also written with AI.</p><p>The project is a hackathon submission. Its evaluations are my own and haven’t been peer reviewed.</p></div>
  <div class="aside"><p>The experiments on this page use PhyCode’s own physics, map, searches and model. I read the figures at revision <code>${REVISION}</code>.</p><p>Earth pictures are based on maps by ${out("https://www.solarsystemscope.com/textures/", "Solar System Scope")}, CC BY 4.0, changed. The rocket is NASA’s Explorer Jupiter-C model by Michael D. Carbajal, partly remodelled. NASA doesn’t endorse PhyCode. I made Phi with AI tools from my own concept.</p></div></div>
  <p class="verdict last">I build computational systems that help people investigate how the world works.</p><p class="doors"><a class="main" href="${LINKS.app}" rel="noreferrer">Launch PhyCode</a>${out(LINKS.code, "View source code")}<a href="/contact">Write to me</a></p>`, "wide");

const further = `<nav class="further" aria-label="Where to go next">${around("/projects/phycode").map((s) => `<a href="${s.to}"><small>${s.label}</small><b>${esc(s.title)}</b><small>${esc(s.line)}</small></a>`).join("")}</nav>`;
export const page = () => `<a class="skip" href="#summary">Skip to the project</a>
<header class="bar"><nav class="trail" aria-label="Where you are"><a href="/">Universe</a><span class="upper"><a href="/projects">Projects</a></span><span><a href="#title" aria-current="page">PhyCode</a></span></nav><nav aria-label="Chapters"><button type="button" class="menu" aria-expanded="false" aria-controls="chapters">Chapters</button><ul id="chapters">${CHAPTERS.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ul></nav></header>
<main>
${opening}
${brief}
${[story, escape, rover, wrong, minds, inside, chosen, knowing, rejected, engineering, challenges, film, research, made].map((x) => x()).join("\n")}
</main>
${further}
<footer><p>${LINE}</p><p class="doors"><a href="/projects">All projects</a><a href="/overview">Academic overview</a><a href="/contact">Contact</a></p></footer>`;

