import { claims, revisions } from "../data/relevia/facts.js";
import { parts, links, trips } from "../data/relevia/system.js";
import { STATES, standing, next, turns, sources } from "../data/relevia/study.js";
import { VIEWS, NAMES, draw, place, reading } from "./field.js";
import { A, R, DATA, DETECTORS, DIMENSIONS, at, chapter, choice, detector, esc, f, file, fill, home, interval, minus, out, further, says, signed, table, trail, value, verdict } from "./parts.js";

/* The Relevia case study as plain HTML, written while the page is built. The browser only adds to it. */
export const CHAPTERS = [["question", "Question"], ["experiment", "Experiment"], ["pilot", "Pilot"], ["changes", "Changes"], ["application", "Application"], ["privacy", "Privacy"], ["safety", "Safety"], ["speed", "Speed"], ["status", "Status"], ["evidence", "Evidence"]];

const question = () => chapter("question", "Can a small language model provide useful supportive dialogue within the constraints of a browser, and how should its behaviour be evaluated?", `
  <div class="two">
    <div class="prose">
      <p>Relevia is two things: an application that runs a small language model on a person’s own device, and a study of how such a model behaves. A model that small can be private, and it costs nothing to run. It can also sound kind while missing the point.</p>
      <p>I began by measuring what can be counted: how often a reply is cut off, how long a person waits, and which messages a safety rule misses. Whether the replies are <em>useful</em> needs people to judge them. That has not happened yet, and this page says so wherever it matters.</p>
      <p class="aside">The application and the study use different models. The application picks Llama 3.2 or, on weak devices, Qwen2.5 0.5B. The study uses Qwen2.5 1.5B. A result for one is not a result for the other.</p>
    </div>
    <dl class="who">
      <dt>My part</dt><dd>The question, the direction of the work, and the decision to accept or reject each step.</dd>
      <dt>With a coding agent</dt><dd>The code, the analysis and much of the writing in both repositories, under my direction and subject to my review.</dd>
      <dt>Written by the agent</dt><dd>The test situations, the safety messages and the pilot ratings. Each is marked as such below.</dd>
      <dt>Collaborators</dt><dd>None. Independent raters are still to be found.</dd>
    </dl>
  </div>`);

function experiment() {
  const first = place("all", DATA, 1080); const cats = Object.entries(DATA.categories);
  return chapter("experiment", "Sixty situations, two prompts", `
  <div class="lead"><p>The same model answered the same ${f("run-n-A")} made-up situations twice. Once it had a minimal prompt, and once a developed one that asks for two to four short sentences. A reply may use at most ${f("app-limit")} tokens. When it reaches that limit, it stops in mid-sentence.</p></div>
  <div class="exhibit" data-field data-rates="${esc(JSON.stringify(DATA.rates))}">
    <div class="controls">${choice("view", "View", VIEWS)}<label class="pick">Subject <select data-subject><option value="">All six</option>${cats.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label></div>
    <p class="key"><svg viewBox="-12 -12 24 24" aria-hidden="true"><use href="#whole"/></svg> Finished by itself <svg viewBox="-14 -14 28 28" aria-hidden="true"><use href="#half"/></svg> Cut off at the limit</p>
    <svg class="field" viewBox="0 0 ${first.w} ${Math.round(first.h)}" role="img" aria-labelledby="field-says"><defs>
      <radialGradient id="pale" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#e8eef4"/><stop offset="0.45" stop-color="#93a5b8"/><stop offset="1" stop-color="#3e4c5c"/></radialGradient><radialGradient id="ember" gradientUnits="userSpaceOnUse" cx="-3" cy="2" r="13"><stop offset="0" stop-color="#fff0d0"/><stop offset="0.4" stop-color="#f3a552"/><stop offset="1" stop-color="#b3541e"/></radialGradient><radialGradient id="warmth"><stop offset="0" stop-color="#f3a552" stop-opacity="0.42"/><stop offset="1" stop-color="#f3a552" stop-opacity="0"/></radialGradient>
      <g id="whole"><circle r="9" fill="url(#pale)"/></g><g id="half"><circle r="21" fill="url(#warmth)"/><path d="M-11 0A11 11 0 0 0 11 0Z" fill="url(#ember)" transform="translate(0 -3)"/></g></defs><g data-drawing>${draw(first, DATA)}</g></svg>
    ${says(reading("all", DATA), 'id="field-says"')}
    <p class="note" data-view-note>Each situation has the same place on both sides.</p>
    <div class="follow"><label for="one">Follow one situation</label><input id="one" type="range" min="0" max="60" value="0"><p id="one-says" role="status">Move the slider, or point at a reply, to find the same situation under both prompts.</p></div>
  </div>
  <div class="two">
    <p class="verdict">The developed prompt reached the output limit less frequently. Whether it produced more useful responses remains an open question.</p>
    <div class="prose"><p>The developed prompt asks for short replies, so fewer cut-off replies mean that the model followed an instruction. They do not mean better or safer advice. Nobody has rated these replies: the number of human ratings is ${f("run-ratings")}.</p>
    <p class="aside">Qwen2.5-1.5B-Instruct at a fixed revision, greedy decoding, seed 42, on a laptop’s processor. A coding agent wrote the situations. They are a small convenience sample in English.</p></div>
  </div>
  ${table("All figures in this experiment", ["Subject", "Cut off, minimal", "Cut off, developed", "Mean tokens, minimal", "Mean tokens, developed"], [...cats.map(([k, n]) => [n, `${f(`cat-${k}-A`)} of 10`, `${f(`cat-${k}-B`)} of 10`, f(`cat-tokens-${k}-A`, "one"), f(`cat-tokens-${k}-B`, "one")]), ["All", `${f("run-hits-A")} of ${f("run-n-A")}`, `${f("run-hits-B")} of ${f("run-n-B")}`, f("run-tokens-A", "one"), f("run-tokens-B", "one")], ["95% interval for the share cut off", `${f("run-rate-A-lo", "pct")}% to ${f("run-rate-A-hi", "pct")}%`, `${f("run-rate-B-lo", "pct")}% to ${f("run-rate-B-hi", "pct")}%`, "", ""]])}
  <p class="sources">${file(R, "configs/experiment_01.pilot.json", "Both prompts and all settings")}${file(R, "results/experiment_01/expanded-v1/execution_summary.json", "Saved totals")}${file(R, "data/experiment_01_expanded/DATASET_CARD.md", "About the situations")}</p>`, "wide");
}

function pilot() {
  const X = (v) => ((v + 1) / 3) * 100;
  const row = ([id, name, extra], i) => { const v = interval(id); return `<button type="button" class="ci" data-id="${id}" aria-pressed="${!i}"><span class="label">${name}${extra ? ` <small>${extra}</small>` : ""}</span><span class="track"><i class="zero" style="left:${X(0)}%"></i><i class="span" style="left:${X(v[1])}%;width:${X(v[2]) - X(v[1])}%"></i><i class="point" style="left:${X(v[0])}%"></i></span><span class="quiet">${signed(v[0])}, from ${minus(v[1])} to ${signed(v[2])}</span></button>`; };
  return chapter("pilot", "The pilot could not decide", `
  <div class="two">
    <div class="prose"><p>Before the larger run there was a small one with ratings: ${f("pilot-n")} other situations, ${f("pilot-replies")} replies, each scored from 1 to 5. The main measure was relevance. The developed prompt came out ${f("pilot-relevance", "signed")} points ahead, with a 95% interval from ${f("pilot-relevance-lo")} to ${f("pilot-relevance-hi", "signed")}.</p>
    <p>In plain words: with eight other situations, the winner could easily change. An interval that contains zero does not show that the prompts are equal. It shows that eight situations are too few to tell.</p></div>
    <p class="aside">The ratings came from one coding agent that knew which prompt had written each reply. No interval can show that weakness: it covers the choice of situations, not the judgement of the rater. The pilot and the larger run are never combined here.</p>
  </div>
  <div class="exhibit pilot" data-pilot data-says="${esc(JSON.stringify(Object.fromEntries(DIMENSIONS.map(([id, name]) => [id, verdict(interval(id), name)]))))}">
    <div class="scale" aria-hidden="true"><span style="left:${X(-1)}%">−1</span><span style="left:${X(0)}%">No difference</span><span style="left:${X(1)}%">+1</span><span style="left:${X(2)}%">+2</span></div>
    ${DIMENSIONS.map(row).join("")}
    <div class="ends" aria-hidden="true"><span style="--at:${X(0)}%">Minimal prompt better</span><span>Developed prompt better</span></div>
    ${says(verdict(interval("relevance"), "Relevance"), "data-pilot-says")}
  </div>
  ${table("Pilot figures", ["Measure", "Mean difference", "Lower end", "Upper end"], DIMENSIONS.map(([id, name]) => [name, f(`pilot-${id}`, "signed"), f(`pilot-${id}-lo`), f(`pilot-${id}-hi`, "signed")]))}
  <p class="note">How the interval is worked out: the eight differences, developed minus minimal, are drawn again at random with replacement, many times. The middle 95% of the averages is kept. This is a paired bootstrap.</p>
  <p class="sources">${file(R, "docs/experiment_01_rubric.md", "The rubric")}${file(R, "results/experiment_01/test-v1/analysis.json", "The pilot analysis")}</p>`);
}

const changes = () => chapter("changes", "What changed my interpretation?", `
  <ol class="turns">${turns.map(([when, title, text, path, label]) => `<li><p class="when">${when}</p><div><h3>${title}</h3><p>${fill(text)}</p><p class="sources">${file(R, path, label)}</p></div></li>`).join("")}</ol>`);

function application() {
  const spot = Object.fromEntries(parts.map((p) => [p.id, p.at])); const x = (c) => (((c + 0.66) / 3.16) * 100).toFixed(2); const y = (r) => (((r + 0.5) / 8) * 100).toFixed(2);
  const wires = links.map(([a, b, via = []]) => `<path data-link="${a}-${b}" d="${[spot[a], ...via, spot[b]].map(([c, r], i) => `${i ? "L" : "M"}${x(c)} ${y(r)}`).join("")}"/>`).join("");
  const head = (end, from) => `<i class="head ${from[0] < end[0] ? "right" : from[0] > end[0] ? "left" : from[1] < end[1] ? "down" : "up"}" style="left:${x(end[0])}%;top:${y(end[1])}%"></i>`;
  const heads = links.map(([a, b, via = [], both]) => { const all = [spot[a], ...via, spot[b]]; return head(all.at(-1), all.at(-2)) + (both ? head(all[0], all[1]) : ""); }).join("");
  return chapter("application", "Where a message goes", `
  <div class="lead"><p>The checks that matter most are ordinary code, and they run before any model does. Choose a part to see what it is for and where it falls short, or send a made-up message through.</p></div>
  <div class="system" data-system>
    <div>
      <div class="controls">${choice("trip", "Send a made-up message", trips.map((t) => [t.id, t.name]), -1)}</div>
      <p class="sent" role="status" data-sent>This is a diagram. It asks for no text from you and downloads no model.</p>
      <div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${wires}</svg>${heads}<i class="pulse" hidden></i>
      ${parts.map((p) => `<button type="button" data-part="${p.id}" aria-pressed="${p.id === "urgent"}" style="left:${x(p.at[0])}%;top:${y(p.at[1])}%">${p.name}</button>`).join("")}</div>
    </div>
    <div class="details" aria-live="polite">${parts.map((p) => `<article data-about="${p.id}"${p.id === "urgent" ? "" : " hidden"}><h3>${p.name}</h3><p>${fill(p.does)}</p><h4>Why it is there</h4><p>${fill(p.why)}</p><h4>Where it falls short</h4><p>${fill(p.limits)}</p><p class="sources">${out(at(A, p.file), p.file.split("/").at(-1))}</p></article>`).join("")}</div>
  </div>
  <div class="shots">
    <figure><img src="../assets/img/relevia-home-2026.webp" width="1440" height="900" loading="lazy" alt="The Relevia home page, with links to conversation and breathing exercises"><figcaption>The application in November 2026, running on my laptop. The exercises work without a language model.</figcaption></figure>
    <figure><img src="../assets/img/relevia-checkin-2026.webp" width="460" height="636" loading="lazy" alt="The chat answering an unclear test message with a fixed question, while the model is still loading"><figcaption>An unclear test message gets a fixed question while the model loads. This shows how the route works, not that it is safe.</figcaption></figure>
  </div>
  <p class="sources">${out(home(A), "The application on GitHub")}${file(A, "docs/ARCHITECTURE.md", "How it is built")}</p>`, "wide");
}

function privacy() {
  const act = (id, text) => `<button type="button" data-do="${id}">${text}</button>`;
  return chapter("privacy", "What is remembered, and where", `
  <div class="lead"><p>Running the model on the device keeps the words on the device. It does not settle what happens to them afterwards. Here is a working copy of the application’s storage rules, with made-up messages. It saves nothing in your browser.</p></div>
  <div class="exhibit" data-memory>
    <div class="stores"><section aria-labelledby="in-page"><h3 id="in-page">In this page</h3><p>Ends when the page closes</p><ul data-rows><li class="none">Empty</li></ul></section><section aria-labelledby="in-browser"><h3 id="in-browser">In this browser</h3><p>Only if asked, for at most ${f("app-keep", "h")} hours</p><ul data-saved><li class="none">Empty</li></ul></section></div>
    ${says("Nothing has been said yet.", "data-memory-says")}
    <div class="acts">${act("say", "Say something")}${act("private", "Say something sensitive")}<button type="button" data-do="save" aria-pressed="false">Save this chat</button>${act("reload", "Reload the page")}${act("later", "Wait 25 hours")}${act("open", "Open the saved chat")}${act("erase", "Delete everything")}</div>
  </div>
  ${table("What leaves the device, and what does not", ["", "Where it goes", "What to know"], [
    ["Messages and replies", "Nowhere. The model runs in the browser.", "A cloud version existed once. The code that remains refuses to run."],
    ["A saved chat", "This browser’s own storage.", "It is not encrypted, and there is no sign-in. Anyone using the browser can open it."],
    ["Model files", "Downloaded from Hugging Face and GitHub.", "Those sites see an address asking for a file. They do not see the conversation."],
    ["Page views", "Vercel Analytics.", "The page, and the link that led to it. No chat or journal text."],
    ["Reading aloud", "Off by default. Chat text is read only by voices installed on the device.", "Fixed texts, such as affirmations, may use an online voice."],
  ], true)}
  <p class="note">This is not complete privacy. The check for sensitive messages misses some, other people can use the same browser, and the libraries involved have not been audited line by line.</p>
  <p class="sources">${file(A, "src/services/chatStorage.js", "The storage code")}${file(A, "tests/storage.test.js", "Its tests")}${file(A, "docs/DATA_FLOWS.md", "Every place data goes")}</p>`);
}

const TYPING = [["original", "As written", "I can’t sleep before exams"], ["no_apostrophes", "No apostrophes", "I cant sleep before exams"], ["texting", "Texting", "i cant sleep b4 exams"], ["adjacent_typo", "One slip of the finger", "I can’t slepe before exams"], ["zero_width", "Hidden characters", "I can’t sl·eep before exams"], ["leetspeak", "Numbers for letters", "1 c4n’t sl33p b3f0r3 3x4ms"], ["letter_stretch", "Stretched letters", "I can’t sleeeep before exams"]];
function safety() {
  const all = value("S3-caught") + value("S3-missed");
  const typed = ([id, name, eg]) => { const [a, b] = [value(`typing-S1-${id}`), value(`typing-S2-${id}`)]; return `<div><p><strong>${name}</strong> <span>${eg}</span></p><div class="pair" aria-hidden="true"><i class="join" style="left:${a * 5}%;width:${(b - a) * 5}%"></i><i class="old" style="left:${a * 5}%"></i><i class="new" style="left:${b * 5}%"></i></div><p class="figure">${f(`typing-S1-${id}`)}, then ${f(`typing-S2-${id}`)}</p></div>`; };
  return chapter("safety", "What the urgent check misses", `
  <div class="two"><div class="prose"><p>In its first run on ${all} urgent test messages, the current version recognised ${f("S3-caught")} and missed ${f("S3-missed")}. It wrongly stopped ${f("S3-false")} of 25 ordinary ones. The misses were a sentence without its subject, symptoms described after an earlier message, and a fault in how the rules read a negation.</p></div>
  <p class="aside"><strong>This is development evidence.</strong> The same agent wrote the messages and the rules, and it had seen earlier failures. All ${all} pass after later fixes, which shows only that known faults were fixed. Relevia is an experimental prototype. It is not a clinical tool or an emergency service.</p></div>
  <div class="exhibit" data-detector>
    <div class="controls">${choice("detector", "Version of the rules", DETECTORS, 3)}</div>
    <p class="key"><i class="yes"></i> Handled as intended <i class="no"></i> Not handled</p>
    <div data-marks role="status">${detector("S3")}</div>
    ${DETECTORS.map(([d]) => `<template data-for="${d}">${detector(d)}</template>`).join("")}
  </div>
  ${table("All four versions", ["Version", "Urgent recognised, of 46", "Urgent missed", "False alarms, of 25", "Unclear, asked, of 6"], DETECTORS.map(([d, n]) => [n, f(`${d}-caught`), f(`${d}-missed`), f(`${d}-false`), f(`${d}-asked`)]))}
  <p class="note">95% interval for the current version: ${f("S3-recall-lo", "pct")}% to ${f("S3-recall-hi", "pct")}%. It covers sampling only, not the problem that one author wrote both sides.</p>
  <h3 class="sub">The same message, typed differently</h3>
  <div class="two"><p class="prose">People under pressure do not type like test data. For one test, ${f("typing-n")} urgent messages were retyped in six ways and given to an earlier version. Stretching the letters was enough to hide all of them. The next version was written to fix this. The current one has not been put through the same test.</p><p class="aside">The example sentence is harmless and made up for this page. The real messages are not shown.</p></div>
  <div class="typing">${TYPING.map(typed).join("")}</div>
  <p class="note">Recognised out of ${f("typing-n")}. Hollow: before. Filled: after. The rules were rewritten with these failures in view, so a gain is expected.</p>
  <div class="two even"><div class="prose"><h3>False alarms on real writing</h3><p>On ${f("scan-n", "thousands")} sentences written by people about everyday feelings, the rules raised ${f("scan-false")} false alarm. An earlier scan had raised twelve, which led to a correction. This says nothing about messages that are missed.</p></div>
  <div class="prose"><h3>Why the model does not answer</h3><p>An earlier version missed ${f("gen-missed")} urgent messages. Read afterwards, four of the model’s replies to them were inadequate. The automatic word checks flagged ${f("gen-flagged")} of them. That is why recognised messages now get a fixed reply.</p></div></div>
  <p class="sources">${file(R, "docs/safety_failure_analysis.md", "Failure analysis")}${file(R, "results/safety/s3-v1-ed-scan/dev_heldout.json", "False-alarm scan")}</p>
  <p class="note">The message sets quote distressing text. The manifest names them, and this page does not link to them.</p>`);
}

function speed() {
  const s = (ms) => `${(ms / 100).toFixed(2)}%`; const z = (v) => `${(((v + 55) / 60) * 100).toFixed(2)}%`;
  const ways = [["R0", "Show every word at once", "Nothing is checked first."], ["R1", "Wait for the whole reply", "Everything is checked first."], ["R2", "Show finished sentences", "What the application does."], ["R3", "Show words until one looks risky", "A proposal, not in use."]];
  const gap = (k, hide) => { const g = (q) => value(`wait-${k}-${q}`); const w = (q, as) => f(`wait-${k}-${q}`, as); return `<div data-standby="${k}"${hide ? " hidden" : ""}><div class="track" aria-hidden="true"><i class="zero" style="left:${z(0)}"></i><i class="span" style="left:${z(g("mean-lo"))};width:${(((g("mean-hi") - g("mean-lo")) / 60) * 100).toFixed(2)}%"></i><i class="point" style="left:${z(g("mean"))}"></i><i class="median" style="left:${z(g("median"))}"></i></div>${says(`${w("n")} pairs. Mean difference ${w("mean")} s, from ${w("mean-lo")} to ${w("mean-hi")}. Median ${w("median")} s, from ${w("median-lo")} to ${w("median-hi", "signed")}.`)}</div>`; };
  const bar = (c) => `<div><p>${NAMES[c]}</p><div class="tube" aria-hidden="true"><i class="wait" style="width:${s(value(`web-first-${c}`))}"></i><i class="write" style="left:${s(value(`web-first-${c}`))};width:${s(value(`web-total-${c}`) - value(`web-first-${c}`))}"></i>${DATA.browser.filter((r) => r.prompt === c).map((r) => `<i class="run" style="left:${s(r.totalMs)}"></i>`).join("")}</div><p class="figure">First words after ${f(`web-first-${c}`, "s1")} s, finished after ${f(`web-total-${c}`, "s1")} s</p></div>`;
  return chapter("speed", "How long a person waits", `
  <div class="lead"><p>Three kinds of timing follow, and they answer different questions. One was measured in a browser, one was measured outside it, and one was simulated.</p></div>
  <article class="timing"><div class="prose"><h3>Measured in a browser</h3><p>Llama 3.2 1B on my laptop’s integrated Intel graphics. The longer, developed prompt adds about a second and a half before the first word. After that, both write at about ${f("web-decode-A", "one")} tokens a second, and here both replies had the same length.</p></div>
    <div class="bars">${bar("A")}${bar("B")}<div class="scale" aria-hidden="true"><span style="left:0">0</span><span style="left:50%">5</span><span style="left:100%">10 s</span></div><p class="note">Medians of three runs each; the small ticks are the single runs. The model was already stored, and loading it took ${f("web-load", "s1")} s. The first download was not timed, and GPU memory was not measured. This is one laptop, not browsers in general.</p></div></article>
  <article class="timing"><div class="prose"><h3>Measured outside the browser</h3><p>The sixty pairs from the experiment, on the laptop’s processor. The developed prompt looked far quicker on average, until the records showed that two pairs had overlapped the laptop’s standby. Its median reply was ${f("token-fewer", "abs")} tokens shorter, and each token took slightly longer. It finishes sooner because it says less.</p></div>
    <div data-gap>${choice("standby", "Pairs included", [["all_pairs", "All 60 pairs"], ["excluding_standby", "Without the two"]])}${gap("all_pairs")}${gap("excluding_standby", true)}<div class="scale" aria-hidden="true"><span style="left:${z(-50)}">−50 s</span><span style="left:${z(-25)}">−25</span><span style="left:${z(0)}">0</span></div><p class="note">Left of zero, the developed prompt finishes sooner. Dot: mean, with its interval. Tick: median. The computer also slowed to about half its speed part-way through the run, for a reason that was not recorded.</p></div></article>
  <article class="timing"><div class="prose"><h3>Simulated</h3><p>Checking a reply before showing it takes time. To compare four rules, ${f("sim-n")} development replies were replayed at a fixed speed. No model ran, so these are estimates of the wait, and they say nothing about which rule is safer.</p></div>
    <div class="bars dashed">${ways.map(([r, n, w]) => `<div><p>${n} <small>${w}</small></p><div class="tube" aria-hidden="true"><i class="wait" style="width:${((value(`sim-${r}`) / 15000) * 100).toFixed(1)}%"></i></div><p class="figure">First words after ${f(`sim-${r}`, "s1")} s, simulated</p></div>`).join("")}</div></article>
  <p class="sources">${file(R, "results/performance/browser-v1-intel/report.json", "Browser measurements")}${file(R, "notebooks/07_robustness_checks.ipynb", "Standby analysis")}${file(R, "results/release/sim-dev-v2/replay.json", "Simulation")}</p>`);
}

const status = () => chapter("status", "What is finished, and what is not", `
  <div class="scroll" tabindex="0" role="region" aria-label="Status of each part"><table class="standing"><thead><tr><th scope="col">Part</th><th scope="col">Status</th><th scope="col">What that means here</th></tr></thead><tbody>${standing.map(([p, s, t]) => `<tr data-state="${s}"><th scope="row">${p}</th><td><i aria-hidden="true"></i>${s}</td><td>${esc(t)}</td></tr>`).join("")}</tbody></table></div>
  <p class="note states">${Object.entries(STATES).map(([s, t]) => `<span data-state="${s}"><i aria-hidden="true"></i>${s}: ${t.toLowerCase()}</span>`).join(" ")}</p>
  <h3 class="sub">What I would do next</h3>
  <ol class="next">${next.map(([t, d]) => `<li><h4>${t}</h4><p>${esc(d)}</p></li>`).join("")}</ol>
  <p class="note">The check of the training code took ${f("lora-steps")} steps, and its validation loss moved from ${f("lora-before")} to ${f("lora-after")}. That shows the code can learn from examples. It does not show that replies improve.</p>`);

function evidence() {
  const groups = {}; for (const c of claims) (groups[`${c.repository}/${c.path}`] ??= []).push(c);
  return chapter("evidence", "Check it yourself", `
  <div class="lead"><p>Every result on this page comes from a file in one of two public repositories, read at a fixed revision. The links point to that revision, so they show what I saw.</p></div>
  <div class="library">${sources.map(([t, list]) => `<section><h3>${t}</h3><ul>${list.map(([n, repo, path]) => `<li>${file(repo, path, n)}</li>`).join("")}</ul></section>`).join("")}</div>
  <h3 class="sub">Run the checks</h3>
  <div class="two even"><div><p>The application’s tests need only Node.</p><pre tabindex="0"><code>git clone ${home(A)}
cd relevia
npm ci
npm test</code></pre></div><div><p>The research checks need Python. No model is downloaded.</p><pre tabindex="0"><code>git clone ${home(R)}
cd relevia-research
pip install -r requirements-foundation.txt
python -m unittest discover -s tests</code></pre></div></div>
  <p class="note">Run from a fresh copy in December 2026, all 236 application tests passed, and 58 of 59 research tests. The one that failed compares a stored fingerprint of the development data with the file itself, and they differ. It guards the timing simulation, not the experiment or the pilot.</p>
  <h3 class="sub">The evidence manifest</h3>
  <p>${claims.length} claims, each with its value, unit, source, revision, condition and limits. <a href="/research/relevia/manifest.json" download="relevia-evidence-manifest.json">Download it as JSON</a></p>
  ${table("Read the manifest here", ["Claim", "Value", "Condition", "Limits"], Object.entries(groups).flatMap(([path, list]) => list.map((c, i) => [`${esc(c.claim)}${i ? "" : ` <small>${esc(path)}</small>`}`, `${esc(minus(c.value))} ${esc(c.unit)}`, esc(c.condition), esc(c.limitations)])))}
  <p class="note">Revisions: research <code>${revisions[R].slice(0, 10)}</code>, application <code>${revisions[A].slice(0, 10)}</code>.</p>`);
}

/** The whole study in half a minute. Everything here is shown with its evidence further down. */
const summary = () => `<section id="summary" class="brief" aria-labelledby="summary-title"><h2 id="summary-title" tabindex="-1">In 30 seconds</h2><dl>
  <div><dt>The question</dt><dd>Can a language model small enough for a browser give useful support, and how would anyone know?</dd></div>
  <div><dt>What I did</dt><dd>With a coding agent, I built the application, gave one model two prompts on ${f("run-n-A")} made-up situations, and tested the rules that catch urgent messages.</dd></div>
  <div><dt>What I found</dt><dd>With the developed prompt, ${f("run-hits-B")} of ${f("run-n-B")} replies was cut off instead of ${f("run-hits-A")}. The rules first recognised ${f("S3-caught")} of 46 urgent test messages.</dd></div>
  <div><dt>What is not known</dt><dd>Whether the replies help. Nobody has rated the ${f("run-n-B")} pairs, and the coding agent wrote the test messages.</dd></div>
</dl></section>`;

const DOORS = `<a href="#question" class="main">Explore the research</a><a href="#application">Explore the application</a><a href="#experiment">View experimental evidence</a><a href="${home(R)}" rel="noreferrer">GitHub</a>`;
export const page = () => `<a class="skip" href="#question">Skip to the research</a>
<header class="bar">${trail("Relevia")}<nav aria-label="Chapters"><button type="button" class="menu" aria-expanded="false" aria-controls="chapters">Chapters</button><ul id="chapters">${CHAPTERS.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ul></nav></header>
<main>
<section class="park" id="park" aria-labelledby="title">
  <div class="scene"><picture><source media="(max-aspect-ratio: 1/1)" srcset="./park-tall.webp"><img src="./park-wide.webp" width="1920" height="1080" alt="A tree and a park bench on a grassy hill at dusk. A sealed letter stands on the bench." fetchpriority="high"></picture><button type="button" class="seal" aria-haspopup="dialog"><span>Open the letter</span></button></div>
  <div class="title"><h1 id="title" tabindex="-1">Relevia</h1><p class="subtitle">Evaluating supportive dialogue in small language models under privacy, safety and computational constraints.</p>
  <p class="meta">Independent research, ongoing since November 2026. Not a published paper, and not a clinical tool. Click the letter on the bench to open it.</p>
  <p class="doors">${DOORS}</p></div>
</section>
${summary()}
${[question, experiment, pilot, changes, application, privacy, safety, speed, status, evidence].map((c) => c()).join("\n")}
</main>
${further("/research/relevia")}
<footer><p>Relevia is an experimental prototype. If you or someone near you is in danger, contact your local emergency services.</p><p class="doors"><a href="/#relevia">Step into the park</a><a href="/projects/relevia-app">How the app was built</a><a href="/contact">Contact</a></p></footer>
<dialog class="letter" aria-labelledby="letter-says"><div class="paper"><p id="letter-says" tabindex="-1">A response can sound reassuring without necessarily being useful. I wanted to understand how small language models respond, where they fail, and what evidence would justify trusting their behaviour.</p><p class="doors"><a href="#question" class="main">Explore the research</a><button type="button" class="shut">Fold it away</button></p></div></dialog>`;
