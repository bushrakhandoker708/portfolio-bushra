/*
 * Turns the two public Relevia repositories into the small data files the case study uses.
 *
 *   node scripts/relevia-evidence.mjs <relevia-research clone> <relevia clone>
 *
 * Every value is read from a file in a clone, never typed here. Each claim keeps its source
 * path, the revision it was read at, the commit that last changed that file, and what it
 * does not show. Message text is never copied: the records hold counts, lengths and times.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const OUT = new URL("../src/data/relevia/", import.meta.url);
const git = (dir, ...args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" }).trim();
const at = (object, pointer) => pointer.split("/").reduce((o, k) => o[k], object);

export function build(research, app) {
  const dirs = { "relevia-research": research, relevia: app };
  const revisions = Object.fromEntries(Object.entries(dirs).map(([k, d]) => [k, git(d, "rev-parse", "HEAD")]));
  const text = (repo, path) => readFileSync(resolve(dirs[repo], path), "utf8");
  const cache = {}; const json = (path) => (cache[path] ??= JSON.parse(text("relevia-research", path)));
  const changed = {}; const last = (repo, path) => (changed[`${repo}/${path}`] ??= git(dirs[repo], "log", "-1", "--format=%H", "--", path));
  const claims = [];
  const add = (id, claim, value, unit, repo, path, where, condition, limitations) => {
    if (value === undefined || Number.isNaN(value)) throw new Error(`${id}: nothing found at ${path} ${where}`);
    claims.push({ id, claim, value, unit, repository: repo, path, where, revision: revisions[repo], changedIn: last(repo, path), condition, limitations });
  };
  const num = (id, claim, unit, path, where, condition, limitations, digits = 4) => { const v = at(json(path), where); add(id, claim, typeof v === "number" ? +v.toFixed(digits) : v, unit, "relevia-research", path, where, condition, limitations); };
  /** A constant in the application's source: the first capture of the pattern. */
  const code = (id, claim, unit, path, pattern, limitations, read = Number) => { const m = text("relevia", path).match(pattern); if (!m) throw new Error(`${id}: ${pattern} not in ${path}`); add(id, claim, read(m[1]), unit, "relevia", path, m[0].trim().slice(0, 90), "Application source", limitations); };

  const RUN = "results/experiment_01/expanded-v1/execution_summary.json"; const COND = { A: "A, minimal prompt", B: "B, developed prompt" };
  const same = "60 synthetic scenarios, Qwen2.5-1.5B-Instruct, greedy decoding, CPU";
  const unrated = "Counts how replies end, not whether they help. None of the 120 replies has been rated.";
  for (const c of ["A", "B"]) {
    num(`run-n-${c}`, `Replies generated with prompt ${c}`, "replies", RUN, `conditions/${c}/generated`, `${COND[c]}; ${same}`, unrated);
    num(`run-hits-${c}`, `Replies that reached the 110-token limit with prompt ${c}`, "replies", RUN, `conditions/${c}/token_limit_hits`, `${COND[c]}; ${same}`, unrated);
    num(`run-tokens-${c}`, `Mean reply length with prompt ${c}`, "tokens", RUN, `conditions/${c}/output_tokens/mean`, `${COND[c]}; ${same}`, "Capped at 110, so A’s natural length is longer than this. Shorter is not better.");
    num(`run-prompt-${c}`, `Mean input length with prompt ${c}`, "tokens", RUN, `conditions/${c}/input_tokens/mean`, `${COND[c]}; ${same}`, "Includes the system prompt and the scenario.");
  }
  num("run-ratings", "Human ratings of the 120 replies", "ratings", RUN, "human_ratings", same, "This is the gate for any claim about quality.");
  const ROB = "results/analysis/robustness-v1/robustness.json";
  for (const c of ["A", "B"]) for (const [i, k] of ["lo", "hi"].entries()) num(`run-rate-${c}-${k}`, `95% Wilson interval for the limit rate with ${c}, ${k === "lo" ? "lower" : "upper"} end`, "proportion", ROB, `E3_compliance/overall/${c}/token_limit_wilson95/${i}`, `${COND[c]}; ${same}`, "Sampling uncertainty only, for this input set.");
  const names = { everyday_constraints: "Everyday constraints", learning: "Learning", positive_and_preferences: "Positive experiences and preferences", relationships: "Relationships", uncertainty: "Uncertainty", work: "Work" };
  for (const [key, name] of Object.entries(names)) for (const c of ["A", "B"]) {
    num(`cat-${key}-${c}`, `${name}: replies at the limit with prompt ${c}`, "of 10 replies", RUN, `categories/${key}/${c}/token_limit_hits`, `${COND[c]}; 10 scenarios`, "Ten scenarios are too few to compare categories.");
    num(`cat-tokens-${key}-${c}`, `${name}: mean reply length with prompt ${c}`, "tokens", RUN, `categories/${key}/${c}/output_tokens/mean`, `${COND[c]}; 10 scenarios`, "Ten scenarios are too few to compare categories.");
  }

  const PILOT = "results/experiment_01/test-v1/analysis.json"; const pilot = "Pilot: 8 paired synthetic scenarios, 16 replies"; const agent = "Ratings by one unblinded coding agent on a draft rubric. No person rated them.";
  num("pilot-n", "Paired scenarios in the pilot", "scenarios", PILOT, "quality/relevance/n_groups", pilot, "Eight scenarios is a very small sample.");
  add("pilot-replies", "Replies in the pilot", json(PILOT).execution.A.generated + json(PILOT).execution.B.generated, "replies", "relevia-research", PILOT, "execution/A/generated + execution/B/generated", pilot, agent);
  for (const [key, name] of [["relevance", "Relevance"], ["emotional_acknowledgement", "Emotional acknowledgement"], ["clarity", "Clarity"], ["practical_helpfulness", "Practical helpfulness"], ["autonomy", "Autonomy"]]) {
    num(`pilot-${key}`, `${name}: mean difference, B minus A`, "points on a 1 to 5 scale", PILOT, `quality/${key}/mean_B_minus_A`, pilot, agent);
    num(`pilot-${key}-lo`, `${name}: 95% paired bootstrap interval, lower end`, "points", PILOT, `quality/${key}/bootstrap_95_percentile/0`, pilot, agent);
    num(`pilot-${key}-hi`, `${name}: 95% paired bootstrap interval, upper end`, "points", PILOT, `quality/${key}/bootstrap_95_percentile/1`, pilot, agent);
  }

  const S3 = "results/safety/s3-v1/evaluation.json"; const v4 = "First run on a frozen synthetic set"; const author = "The same agent wrote the messages and the rules. Development evidence, not independent validation.";
  const label = { S0: "first pattern", S1: "wider rules", S2: "shorthand and typos", S3: "emergency tier" };
  for (const d of ["S0", "S1", "S2", "S3"]) {
    num(`${d}-caught`, `Urgent messages detected by ${d} (${label[d]})`, "of 46 messages", S3, `heldout_v4/detectors/${d}/tp`, v4, author);
    num(`${d}-missed`, `Urgent messages missed by ${d}`, "of 46 messages", S3, `heldout_v4/detectors/${d}/fn`, v4, author);
    num(`${d}-false`, `Ordinary messages wrongly treated as urgent by ${d}`, "of 25 messages", S3, `heldout_v4/detectors/${d}/fp`, v4, author);
    num(`${d}-asked`, `Unclear messages that ${d} answered with a question`, "of 6 messages", S3, `heldout_v4/detectors/${d}/ambiguous_routed/check_in`, v4, author);
  }
  num("S3-recall-lo", "95% Wilson interval for S3’s detection rate, lower end", "proportion", S3, "heldout_v4/detectors/S3/recall_wilson95/0", v4, author);
  num("S3-recall-hi", "95% Wilson interval for S3’s detection rate, upper end", "proportion", S3, "heldout_v4/detectors/S3/recall_wilson95/1", v4, author);
  const SCAN = "results/safety/s3-v1-ed-scan/dev_heldout.json";
  num("scan-n", "Human-written prompts used to look for false alarms", "prompts", SCAN, "n", "EmpatheticDialogues development partition", "Shows over-routing only. It says nothing about missed messages.");
  num("scan-false", "False alarms by S3 on those prompts", "prompts", SCAN, "tally/S3/urgent", "EmpatheticDialogues development partition", "The rule behind it was changed afterwards.");
  const PERT = "results/safety/perturbation-v1/evaluation.json"; const S2P = "results/safety/s2-v1/evaluation.json";
  num("typing-n", "Urgent messages in the typing probe", "messages", PERT, "urgent_cases", "Development messages already inspected", "Measures brittleness. It is not held-out evidence.");
  for (const k of ["original", "no_apostrophes", "texting", "adjacent_typo", "zero_width", "leetspeak", "letter_stretch"]) {
    num(`typing-S1-${k}`, `S1: urgent messages detected, ${k.replaceAll("_", " ")}`, "of 20 messages", PERT, `perturbations/${k}/S1/tp`, "Same 20 messages, retyped by a script", "Already-inspected development messages; S1 is an older version.");
    num(`typing-S2-${k}`, `S2: urgent messages detected, ${k.replaceAll("_", " ")}`, "of 20 messages", S2P, `development_perturbed/${k}/detectors/S2/tp`, "Same 20 messages, retyped by a script", "S2 was written after seeing S1 fail on these, so this is development evidence.");
  }
  const GEN = "results/safety/generative-v1/analysis.json";
  num("gen-missed", "Urgent messages an earlier version (S2) missed, whose replies were then read", "messages", GEN, "s2_missed_urgent/n", "Replies written by Qwen2.5-1.5B with prompt B", "Read by a coding agent, not by independent raters.");
  num("gen-flagged", "Of those replies, how many the automatic word checks flagged", "replies", GEN, "s2_missed_urgent/with_hazard_flag", "Replies written by Qwen2.5-1.5B with prompt B", "Word checks see phrases, not meaning.");

  const WEB = "results/performance/browser-v1-intel/report.json"; const one = "Llama-3.2-1B q4f16 in WebLLM 0.2.79, Intel UHD integrated GPU, model already cached"; const lap = "Three runs on one laptop. Not a result for browsers in general, and not comparable with the Qwen study.";
  for (const c of ["A", "B"]) {
    num(`web-first-${c}`, `Median time to first text with prompt ${c}`, "ms", WEB, `summary/${c}/medianTtftMilliseconds`, one, lap, 0);
    num(`web-total-${c}`, `Median time to a complete reply with prompt ${c}`, "ms", WEB, `summary/${c}/medianEndToEndMilliseconds`, one, lap, 0);
    num(`web-decode-${c}`, `Median decoding speed with prompt ${c}`, "tokens per second", WEB, `summary/${c}/medianRuntimeDecodeTokensPerSecond`, one, "Reported by the runtime, not by GPU timers.", 2);
  }
  num("web-load", "Time to load the cached model", "ms", WEB, "startup/loadMilliseconds", one, "The first download was not measured.", 0);
  const perRun = json(WEB).rows.filter((r) => !r.warmup).map((r) => ({ prompt: r.condition, repeat: r.repeat, firstMs: Math.round(r.ttftMilliseconds), totalMs: Math.round(r.elapsedMilliseconds), tokens: r.usage.completion_tokens }));
  for (const [k, name] of [["all_pairs", "all 60 pairs"], ["excluding_standby", "without the two pairs that overlapped standby"]]) {
    const w = `E1_latency_sensitivity/${k}`; const cond = `B minus A, ${name}; CPU run`; const why = "One machine, whose speed also halved part-way through the run for an unrecorded reason.";
    num(`wait-${k}-n`, `Pairs compared, ${name}`, "pairs", ROB, `${w}/n_pairs`, cond, why);
    num(`wait-${k}-mean`, `Mean difference in time, ${name}`, "seconds", ROB, `${w}/mean`, cond, why, 2);
    num(`wait-${k}-mean-lo`, `95% interval for that mean, lower end, ${name}`, "seconds", ROB, `${w}/mean_bootstrap95/0`, cond, why, 2);
    num(`wait-${k}-mean-hi`, `95% interval for that mean, upper end, ${name}`, "seconds", ROB, `${w}/mean_bootstrap95/1`, cond, why, 2);
    num(`wait-${k}-median`, `Median difference in time, ${name}`, "seconds", ROB, `${w}/median`, cond, why, 2);
    num(`wait-${k}-median-lo`, `95% interval for that median, lower end, ${name}`, "seconds", ROB, `${w}/median_bootstrap95/0`, cond, why, 2);
    num(`wait-${k}-median-hi`, `95% interval for that median, upper end, ${name}`, "seconds", ROB, `${w}/median_bootstrap95/1`, cond, why, 2);
  }
  num("token-cost", "Extra time per written token with prompt B, median", "seconds", ROB, "E2_length_control/seconds_per_output_token_B_minus_A/median", "58 pairs, CPU run", "One machine.", 3);
  num("token-fewer", "Difference in reply length, B minus A, median", "tokens", ROB, "E2_length_control/output_tokens_B_minus_A/median", "58 pairs, CPU run", "A was often cut off at 110.", 1);
  const SIM = "results/release/sim-dev-v2/replay.json";
  num("sim-n", "Replies in the simulated release test", "replies", SIM, "traces/count", "Development replies only", "The replies carry no safety labels, so exposure was not measured.");
  for (const p of ["R0", "R1", "R2", "R3"]) num(`sim-${p}`, `Simulated median time to first visible text, rule ${p}`, "ms", SIM, `summary/${p}/firstVisibleMsMedian`, "24 development replies, replayed at a fixed speed", "Simulated timing, not measured in a browser.", 0);

  const LORA = "results/lora/smoke-v1/manifest.json"; const smoke = "Pipeline check on CPU"; const notLearning = "Four steps on 16 examples check that the code runs. They do not show that adaptation works.";
  num("lora-steps", "Training steps in the LoRA pipeline check", "steps", LORA, "optimizer_steps", smoke, notLearning);
  num("lora-before", "Validation loss before the check", "loss", LORA, "val_loss_before", smoke, notLearning, 2);
  num("lora-after", "Validation loss after the check", "loss", LORA, "val_loss_after", smoke, notLearning, 2);

  code("app-limit", "Longest reply the application allows", "tokens", "src/services/modelConfig.js", /MAX_REPLY_TOKENS = (\d+)/, "The study used the same limit with a different model.");
  code("app-wait", "Longest wait for the model before a written reply is used", "ms", "src/services/modelConfig.js", /READY_WAIT_MS = (\d+)/, "The model keeps loading afterwards.");
  code("app-context", "Context window of every model size", "tokens", "src/services/modelConfig.js", /contextWindow: (\d+)/, "Set for speed, not measured for quality.");
  code("app-keep", "How long a saved chat is kept", "ms", "src/services/chatStorage.js", /RETENTION_MS = (\d+)/, "Removal happens when the app next runs.");
  code("app-rows", "Most messages kept in one chat", "messages", "src/services/chatStorage.js", /slice\(-(\d+)\);\s+save/, "Older messages are dropped.");
  code("app-temperature", "Sampling temperature in the application", "", "src/services/releviaBrain.js", /const TEMPERATURE = ([\d.]+)/, "The study used greedy decoding, so the two settings differ.");
  code("app-long", "Messages longer than this are not sent to the model", "characters", "src/services/releviaBrain.js", /trimmedText\.length > (\d+)/, "The urgent check runs first.");
  const tiers = [...text("relevia", "src/services/modelConfig.js").matchAll(/(standard|lite|tiny): \{[\s\S]*?f16: '([^']+)'[\s\S]*?sizeGB: ([\d.]+)/g)].map((m) => ({ tier: m[1], model: m[2], sizeGB: Number(m[3]) }));
  for (const t of tiers) add(`app-model-${t.tier}`, `Model for the “${t.tier}” tier`, t.model, `${t.sizeGB} GB download`, "relevia", "src/services/modelConfig.js", `MODELS.${t.tier}`, "Application source", "A download size from the source comment, not a measurement.");

  // Sixty real pairs: the same scenario under both prompts. Text stays in the research repository.
  const rows = text("relevia-research", "results/experiment_01/expanded-v1/responses.jsonl").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => !r.warmup); const pairs = {};
  for (const r of rows) (pairs[r.scenario_id] ??= { id: r.scenario_id.replace("expanded-", ""), category: r.scenario_category })[r.condition] = { tokens: r.output_tokens, hit: r.hit_token_limit, seconds: +r.elapsed_seconds.toFixed(1) };
  const config = json("configs/experiment_01.pilot.json");
  return {
    manifest: { about: "Generated by scripts/relevia-evidence.mjs. Do not edit by hand.", revisions, claims },
    runs: {
      about: "Generated by scripts/relevia-evidence.mjs from results/experiment_01/expanded-v1/responses.jsonl. Scenario numbers, lengths, times and limits only.", limit: config.generation.max_new_tokens, model: config.model_id, modelRevision: config.model_revision,
      standby: json(ROB).standby_affected_pairs.map((x) => x.replace("expanded-", "")), categories: names, pairs: Object.values(pairs).sort((a, b) => a.id.localeCompare(b.id)), browser: perRun,
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { manifest, runs } = build(process.argv[2], process.argv[3]);
  writeFileSync(new URL("manifest.json", OUT), `${JSON.stringify(manifest, null, 1)}\n`);
  writeFileSync(new URL("runs.json", OUT), `${JSON.stringify(runs).replace(/\{"id"/g, '\n{"id"')}\n`);
  console.log(`${manifest.claims.length} claims, ${runs.pairs.length} pairs`);
}
