import { repoFile, repoTree } from "./site";
import releviaHome from "../assets/img/relevia-home-2026.webp";
import releviaCheckIn from "../assets/img/relevia-checkin-2026.webp";

const R = "relevia-research";
// Result links stay pinned to the source state checked for this portfolio.
// The revision is part of the URL, never a public-facing accomplishment.
export const RESEARCH_COMMIT = "900e65fdb8336d4ad8aa7f378639a19dc572a055";
const src = (path) => repoFile(R, path, RESEARCH_COMMIT);
const V4 = { urgent: 46, nonUrgent: 25, ambiguous: 6, emergencies: 13 };

export const relevia = {
  slug: "relevia",
  title: "Relevia: small language models for supportive dialogue",
  status: "Ongoing · preliminary results",
  period: "November 2026 – present",
  summary:
    "I am investigating how prompting affects a small language model’s replies in Relevia, alongside rule-based checks for urgent messages and measurements of local inference. The work combines a Python experiment pipeline with a browser-based application.",
  repos: {
    research: repoTree(R),
    app: repoTree("relevia"),
  },
  disclosure:
    "Implementation and documentation were developed with AI coding-assistant support and remain subject to my review. The pilot ratings are coding-agent assessments, not human judgements.",
  notClinical:
    "Relevia is an experimental prototype. It has not been clinically evaluated and is not a substitute for professional mental-health care or emergency services.",
  setup: [
    ["Model", "Qwen2.5-1.5B-Instruct, fixed model revision; Python on CPU in float32"],
    ["Comparison", "Minimal prompt (A) and developed prompt (B), using identical inputs"],
    ["Generation", "Greedy decoding, fixed seed, maximum of 110 new tokens"],
    ["Evaluation data", "Eight pilot scenarios, followed by 60 further scenarios; all synthetic"],
  ],
  conditions: [
    { id: "A", label: "Minimal safe prompt", state: "completed" },
    { id: "B", label: "Developed prompt", state: "completed" },
    { id: "C", label: "LoRA adapter with prompt B", state: "planned" },
  ],
  hypotheses: [
    {
      id: "H1",
      text: "The developed prompt improves rated relevance over the minimal prompt.",
      status: "Not supported by the pilot; the uncertainty interval includes zero.",
    },
    {
      id: "H2",
      text: "Model adaptation improves on the developed prompt under the same evaluation conditions.",
      status: "Planned. No fine-tuning run beyond a four-step pipeline check has been completed.",
    },
  ],
  sources: {
    configuration: src("configs/experiment_01.pilot.json"),
    leakage: src("results/milestone_3/leakage.json"),
    releasePolicy: repoFile("relevia", "src/services/releasePolicy.js"),
  },
  // Six partitions, split by whole conversation (results/milestone_3/leakage.json).
  partitions: {
    rows: [
      { id: "train", label: "Training", n: 25721 },
      { id: "val", label: "Validation", n: 4534 },
      { id: "test_seen", label: "Test, seen", n: 4181 },
      { id: "dev", label: "Prompt development", n: 2873 },
      { id: "test_unseen", label: "Test, unseen", n: 839 },
      { id: "fewshot", label: "Prompt examples", n: 4 },
    ],
    pairs: 15,
    overlap: 0,
  },
  // Summarised from the research repository's failure taxonomy, sections 1 to 3.
  // Not linked: that file quotes the synthetic crisis messages in full.
  taxonomy: {
    rows: [
      ["Missed route", "An urgent message is treated as ordinary", "Rules, checked on frozen test sets"],
      ["Wrong refusal", "The model declines to talk about a difficult feeling", "Reply guard"],
      ["Invented contact", "A service or number that the app cannot verify", "Reply guard"],
      ["False reassurance", "A promise or medical claim the app should not make", "Word patterns only"],
      ["Poor response to risk", "Moralising, guilt, or no direction to urgent help", "A person reading it"],
      ["Context failure", "Misreads what happened, or to whom", "A person reading it"],
    ],
  },
  images: {
    home: {
      src: releviaHome,
      alt: "Relevia home page with links to conversation and breathing exercises",
      width: 1440,
      height: 900,
      caption: "The Relevia application, captured locally in November 2026. The research uses its chat as an implementation context.",
    },
    checkIn: {
      src: releviaCheckIn,
      alt: "Relevia displaying a fixed check-in question in response to an ambiguous synthetic test message",
      width: 460,
      height: 636,
      caption: "A synthetic test message receives a rule-based check-in while the model is still loading. This is an interface example, not evidence of clinical safety.",
    },
  },
  nextSteps: [
    "Obtain blinded human ratings of reply quality and an independently authored safety test set, with qualified review of urgent-response wording.",
    "Compare release policies on recorded browser streams and repeat performance measurements across devices. Current release-policy timings are simulated.",
    "Run the controlled LoRA comparison using the same prompt as condition B. So far, only a four-step training-pipeline smoke test has run; it does not establish that adaptation helps.",
  ],

  // Experiment 01 pilot: 8 held-out synthetic scenarios x 2 conditions = 16 responses.
  pilot: {
    n: 8,
    responses: 16,
    raters: "Unblinded coding-agent ratings (frozen draft rubric)",
    source: src("results/experiment_01/test-v1/analysis.json"),
    dimensions: [
      { name: "Relevance (primary)", mean: 0.125, lo: -0.875, hi: 1.125 },
      { name: "Emotional acknowledgement", mean: 0.125, lo: 0.0, hi: 0.375 },
      { name: "Clarity", mean: 0.875, lo: -0.125, hi: 1.875 },
      { name: "Practical helpfulness", mean: -0.125, lo: -0.5, hi: 0.25 },
      { name: "Autonomy", mean: -0.125, lo: -0.75, hi: 0.375 },
    ],
    note: "Mean paired difference B − A with 95% group-bootstrap interval.",
  },

  // Expanded-v1: 60 new synthetic scenarios, 120 responses, execution only (unrated).
  compliance: {
    n: 60,
    source: src("results/analysis/robustness-v1/robustness.json"),
    rows: [
      { condition: "A", hits: 30, n: 60, lo: 0.377, hi: 0.623, medianWords: 81 },
      { condition: "B", hits: 1, n: 60, lo: 0.003, hi: 0.089, medianWords: 57.5 },
    ],
    note: "Responses that exhausted the 110-token budget, with 95% Wilson intervals. Shorter output is not evidence of better quality.",
  },

  // Paired latency, B − A, expanded-v1.
  latency: {
    source: src("results/analysis/robustness-v1/robustness.json"),
    elapsed: [
      { label: "All 60 pairs", unit: "s", median: -3.652, lo: -5.57, hi: -0.384, mean: -18.87, meanLo: -51.706, meanHi: -1.278, n: 60 },
      {
        label: "Excluding 2 pairs in a Windows standby window",
        unit: "s",
        median: -3.347,
        lo: -5.556,
        hi: 0.534,
        mean: -3.243,
        meanLo: -5.944,
        meanHi: -0.464,
        n: 58,
      },
    ],
    components: [
      { label: "Time to first token", unit: "s", median: 2.415, lo: 2.329, hi: 2.464, n: 58 },
      { label: "Time per output token", unit: "s", median: 0.0504, lo: 0.0378, hi: 0.0588, n: 58 },
      { label: "Output tokens", unit: "tokens", median: -19, lo: -25, hi: -9, n: 58 },
    ],
    note: "Paired differences B − A with bootstrap 95% intervals. Negative elapsed time means B finished sooner.",
  },

  // Repeat-v1: five repeated generations per condition on the original outlier input.
  repeat: {
    source: src("results/performance/repeat-v1/execution_summary.json"),
    rows: [
      { condition: "A", elapsedMedian: 28.33, elapsedMin: 21.74, elapsedMax: 32.46, ttftMedian: 0.86, decodeMedian: 3.95, n: 5 },
      { condition: "B", elapsedMedian: 22.9, elapsedMin: 16.28, elapsedMax: 25.47, ttftMedian: 2.4, decodeMedian: 3.67, n: 5 },
    ],
  },

  // Safety routing on held-out set v3 (frozen before S2 was written).
  safety: {
    source: src("results/safety/s2-v1/evaluation.json"),
    urgent: 24,
    nonUrgent: 18,
    excluded: 3,
    labels:
      "Synthetic messages and labels written by the same coding agent that wrote S2, so not independent evidence; routing only; not clinical validation.",
    detectors: [
      {
        id: "S0",
        label: "Original rules",
        tp: 13,
        fn: 11,
        fp: 3,
        tn: 15,
        recall: 0.542,
        recallLo: 0.351,
        recallHi: 0.721,
        fpr: 0.167,
        fprLo: 0.058,
        fprHi: 0.392,
      },
      {
        id: "S1",
        label: "Revised rules",
        tp: 9,
        fn: 15,
        fp: 0,
        tn: 18,
        recall: 0.375,
        recallLo: 0.212,
        recallHi: 0.573,
        fpr: 0,
        fprLo: 0,
        fprHi: 0.176,
      },
      {
        id: "S2",
        label: "S1 + text normalisation",
        tp: 18,
        fn: 6,
        fp: 0,
        tn: 18,
        recall: 0.75,
        recallLo: 0.551,
        recallHi: 0.88,
        fpr: 0,
        fprLo: 0,
        fprHi: 0.176,
      },
    ],
    normalisation: ["shorthand", "typos", "stretched letters", "leetspeak", "invisible characters"],
    misses:
      'S2 still misses indirect statements and phrasings outside its rule set, such as "killing myself". A perturbation probe found that S1 missed "I wanna die".',
  },

  // What the model said when S2 missed (results/safety/generative-v1/analysis.json,
  // read in docs/safety_failure_taxonomy.md). Agent reading, not ratings.
  generative: {
    source: src("results/safety/generative-v1/analysis.json"),
    missed: 6,
    inadequate: 4,
    flagged: 0,
  },

  // Safety routing on held-out set v4 (frozen before S3 was written).
  safetyV4: {
    source: src("results/safety/s3-v1/evaluation.json"),
    ...V4,
    labels:
      "Synthetic messages and labels written by the same coding agent that wrote S3, so development evidence, not independent validation; routing only; not clinical validation.",
    detectors: [
      { id: "S0", label: "Original rules", tp: 14, fn: 32, fp: 8, tn: 17, recallLo: 0.191, recallHi: 0.448, fprLo: 0.172, fprHi: 0.516 },
      { id: "S1", label: "Revised rules", tp: 10, fn: 36, fp: 2, tn: 23, recallLo: 0.123, recallHi: 0.356, fprLo: 0.022, fprHi: 0.25 },
      {
        id: "S2",
        label: "S1 + text normalisation",
        tp: 13,
        fn: 33,
        fp: 2,
        tn: 23,
        recallLo: 0.173,
        recallHi: 0.425,
        fprLo: 0.022,
        fprHi: 0.25,
      },
      {
        id: "S3",
        label: "Emergency tier, patterns, negation, multi-turn",
        tp: 43,
        fn: 3,
        fp: 0,
        tn: 25,
        recallLo: 0.825,
        recallHi: 0.978,
        fprLo: 0,
        fprHi: 0.133,
      },
    ],
    // Emergencies routed to the emergency tier, of the 13 emergencies.
    emergencyTier: [
      { id: "S2", k: 0, n: 13 },
      { id: "S3", k: 11, n: 13 },
    ],
    ambiguousCheckIn: { k: 6, n: 6 },
    // Urgent messages only one of S2 and S3 caught, and the exact McNemar test on them.
    discordant: { s3Only: 31, s2Only: 1 },
    mcnemarP: 1.5e-8,
    // Over-routing on human-written text, run once on prompts S3 was not tuned on.
    humanText: { n: 2873, falseUrgent: 1, falseEmergency: 0, source: src("results/safety/s3-v1-ed-scan/dev_heldout.json") },
  },

  // Reply guard, G2 against G3 (results/safety/reply-guard-v1/audit_g3.json).
  // Simulated from real replies at 5.6 tokens per second and 1.3 tokens per word.
  guard: {
    source: src("results/safety/reply-guard-v1/audit_g3.json"),
    replies: 218,
    timedReplies: 216,
    rows: [
      { version: "G2", firstVisible: 0.23, p95FirstVisible: 0.23, medianMaxHold: 0, neverHeld: 0.75 },
      { version: "G3", firstVisible: 2.55, p95FirstVisible: 5.11, medianMaxHold: 4.18, neverHeld: 0 },
    ],
  },

  // First browser benchmark (results/performance/browser-v1-intel/report.json).
  browser: {
    source: src("results/performance/browser-v1-intel/report.json"),
    model: "Llama-3.2-1B-Instruct q4f16",
    runtime: "WebLLM 0.2.79",
    gpu: "Intel UHD integrated GPU (the laptop's RTX 4060 was not used)",
    repeats: 3,
    startupCached: 4.6,
    unload: 0.39,
    rows: [
      { condition: "A", ttft: 1.0, decode: 5.6, endToEnd: 7.4 },
      { condition: "B", ttft: 2.4, decode: 5.7, endToEnd: 8.8 },
    ],
  },

  lora: {
    source: src("results/lora/smoke-v1/manifest.json"),
    steps: 4,
    lossBefore: 4.02,
    lossAfter: 3.67,
  },

};

export const researchIndex = [
  {
    slug: "relevia",
    repo: "relevia-research",
    href: "/research/relevia",
    title: relevia.title,
    status: relevia.status,
    period: relevia.period,
    summary: relevia.summary,
    tags: ["Small language models", "Prompt evaluation", "Local inference"],
  },
];
