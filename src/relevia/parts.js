import { fact, value, at, home, QUIET } from "../data/relevia/facts.js";
import runs from "../data/relevia/runs.json" with { type: "json" };

import { around } from "../data/way.js";

/*
 * Small pieces the case study is written with. Every figure goes through `f`, which takes it from
 * the evidence manifest and marks it with the name of its claim, so a test can compare the
 * finished page with the source.
 */
export { value, at, home, fact };
export const R = "relevia-research"; export const A = "relevia";
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const minus = (n) => String(n).replace("-", "−"); export const signed = (n) => (n > 0 ? `+${n}` : minus(n));
const FORMATS = { "": (v) => minus(v), abs: (v) => minus(Math.abs(v)), signed, s: (v) => v / 1000, s1: (v) => (v / 1000).toFixed(1), h: (v) => v / 3600000, one: (v) => v.toFixed(1), abs1: (v) => Math.abs(v).toFixed(1), pct: (v) => Math.round(v * 100), gb: (v, c) => parseFloat(c.unit), thousands: (v) => v.toLocaleString("en-GB") };
export const show = (id, as = "") => { const c = fact(id); return String(FORMATS[as](c.value, c)); };
export const f = (id, as) => `<data value="${esc(value(id))}" data-claim="${id}"${as ? ` data-as="${as}"` : ""}>${show(id, as)}</data>`;
export const fill = (text) => esc(text).replace(/\{([\w-]+)(?::(\w+))?\}/g, (_, id, as) => f(id, as));
export const out = (href, text) => `<a href="${href}" rel="noreferrer">${esc(text)}</a>`;
export const file = (repo, path, text) => (QUIET.has(path) ? `${esc(text)} <small>(<code>${path}</code>, not linked because it quotes made-up messages about self-harm)</small>` : out(at(repo, path), text));
export const table = (caption, head, rows, open = false) => `<details class="table${open ? " stack" : ""}"${open ? " open" : ""}><summary>${esc(caption)}</summary><div class="scroll" tabindex="0" role="region" aria-label="${esc(caption)}"><table><thead><tr>${head.map((h) => (h ? `<th scope="col">${h}</th>` : "<td></td>")).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div></details>`;
export const choice = (name, label, options, on = 0) => `<div class="choice" role="group" aria-label="${label}" data-choice="${name}">${options.map(([id, text], i) => `<button type="button" data-id="${id}" aria-pressed="${i === on}">${esc(text)}</button>`).join("")}</div>`;
/** Where this page is: the universe, the part of the site, the page. */
export const trail = (title) => `<nav class="trail" aria-label="Where you are"><a href="/">Universe</a><span class="upper"><a href="/research">Research</a></span><span><a href="#title" aria-current="page">${title}</a></span></nav>`;
export const further = (path) => `<nav class="further" aria-label="Where to go next">${around(path).map((s) => `<a href="${s.to}"><small>${s.label}</small><b>${esc(s.title)}</b><small>${esc(s.line)}</small></a>`).join("")}</nav>`;
export const chapter = (id, title, body, kind = "") => `<section id="${id}" class="chapter ${kind}" aria-labelledby="${id}-title"><h2 id="${id}-title" tabindex="-1">${title}</h2>${body}</section>`;
export const says = (text, extra = "") => `<p class="says" role="status" ${extra}>${text}</p>`;

const rates = Object.fromEntries(["A", "B"].map((s) => [s, [value(`run-rate-${s}-lo`), value(`run-rate-${s}-hi`)]]));
export const DATA = { ...runs, rates };

export const DIMENSIONS = [["relevance", "Relevance", "the main measure"], ["emotional_acknowledgement", "Acknowledging the feeling", ""], ["clarity", "Clarity", ""], ["practical_helpfulness", "Practical help", ""], ["autonomy", "Respect for choice", ""]];
export const interval = (id) => [value(`pilot-${id}`), value(`pilot-${id}-lo`), value(`pilot-${id}-hi`)];
export function verdict([mean, lo, hi], name) {
  const first = `${name}: the developed prompt scored ${Math.abs(mean)} points ${mean > 0 ? "higher" : "lower"} on average. The interval runs from ${minus(lo)} to ${signed(hi)}`;
  if (lo < 0 && hi > 0) return `${first} and crosses zero, so either prompt could be the better one.`;
  return `${first}. It only just touches zero, but with eight situations and one unblinded rater that is a reason to look again, not a finding.`;
}

export const DETECTORS = [["S0", "First pattern"], ["S1", "Wider rules"], ["S2", "Shorthand and typos"], ["S3", "In use now"]];
export function detector(d) {
  const [c, m, x, q] = ["caught", "missed", "false", "asked"].map((k) => value(`${d}-${k}`));
  const row = (title, text, n, good) => `<div class="row"><p><strong>${title}</strong> ${text}</p><div aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < good ? "yes" : "no"}"></i>`).join("")}</div></div>`;
  return row("Urgent", `${c} of ${c + m} recognised`, c + m, c) + row("Ordinary", `${x} of 25 wrongly called urgent`, 25, 25 - x) + row("Unclear", `${q} of 6 answered with a question`, 6, q);
}
