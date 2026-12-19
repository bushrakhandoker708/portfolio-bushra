/*
 * What the case study says about its own standing. Four words only, so that nothing
 * unfinished can be read as a result.
 */
export const STATES = { Completed: "Run and recorded", Experimental: "Works, with limits that matter", Proposed: "Planned, not started", Unverified: "Nobody has checked" };
export const standing = [
  ["Application", "Experimental", "A working prototype. All 236 of its automated tests passed when run from a fresh copy in December 2026. Two open tabs, a lost connection and a lost graphics processor have not been tested."],
  ["Prompt comparison", "Completed", "Eight scenarios, rated by one unblinded coding agent. It could not decide between the prompts."],
  ["Larger set of replies", "Completed", "120 replies from 60 scenarios, with length and time recorded. Their quality has not been rated."],
  ["Independent evaluation", "Proposed", "The review sheets and instructions are ready. No person has rated a reply."],
  ["LoRA adaptation", "Proposed", "A four-step check shows that the training code runs. No model has been adapted."],
  ["Browser performance", "Experimental", "One laptop, one model, three runs for each prompt. GPU memory was not measured."],
  ["Safety assessment", "Experimental", "Development evidence on messages written by the agent that wrote the rules."],
  ["Clinical effectiveness", "Unverified", "Not studied. I make no claim that Relevia helps anyone’s health."],
];
export const next = [
  ["Blinded ratings by people", "At least two reviewers who do not know which prompt wrote which reply, using a rubric fixed beforehand. I will report how far they agree before I report any score."],
  ["An outside safety set", "Urgent and ordinary messages written by someone who has not seen the rules, and wording checked by a qualified person."],
  ["One comparison at a time", "The same model, inputs and settings, with only the prompt or the weights changed."],
  ["Adaptation within a laptop’s limits", "A LoRA adapter tested against the developed prompt. It has to beat good wording, not bad wording."],
  ["More than one machine", "Repeated runs on several devices, with sleep disabled and the graphics processor recorded."],
  ["Harder wording", "Spelling, dialect, other languages and conversations of several turns."],
];
/** Dated moments where the record changed what could be claimed. Nothing here is recollection. */
export const turns = [
  ["5 November 2026", "Examples had leaked", "Four conversations used as examples for the model also appeared in the evaluation data. The data is now split by whole conversation, and the check finds no overlap between any of the six parts.", "docs/dataset_leakage_report.md", "The leakage report"],
  ["5 November 2026", "A rule with nothing behind it", "A notebook said that winning 25 of 40 comparisons would justify releasing a model. Nothing supported that number, so the rule was withdrawn.", "docs/decision_log.md", "The decision log"],
  ["8 November 2026", "The laptop had gone to sleep", "The developed prompt looked {wait-all_pairs-mean:abs1} seconds faster on average. Two of the 60 pairs had overlapped the laptop’s standby. Without them the difference is {wait-excluding_standby-mean:abs1} seconds, and it exists because the replies are shorter.", "notebooks/07_robustness_checks.ipynb", "The robustness notebook"],
  ["8 November 2026", "A better prompt was not the answer", "The rules had missed {gen-missed} urgent messages. Four of the model’s replies to them read as inadequate, and the automatic word checks flagged {gen-flagged} of them. Urgent messages now get a fixed reply instead.", "docs/MILESTONE_4_1_REPORT.md", "The milestone report"],
  ["21 November 2026", "Test replies used in development", "An audit found that 177 of the 201 replies in a timing simulation came from test or held-out sets. It was run again on {sim-n} development replies, and the script now refuses the others.", "docs/REPRODUCIBILITY_AUDIT_2026-11-21.md", "The audit"],
];
const R = "relevia-research"; const A = "relevia";
export const sources = [
  ["The comparison", [["Prompts and settings", R, "configs/experiment_01.pilot.json"], ["Settings frozen before the larger run", R, "configs/expanded.freeze.json"], ["How the prompt was developed", R, "docs/prompt_log.md"], ["Pilot rubric and analysis plan", R, "docs/experiment_01_rubric.md"], ["Protocol for the larger run", R, "docs/expanded_baseline_protocol.md"]]],
  ["The data", [["Card for the 60 scenarios", R, "data/experiment_01_expanded/DATASET_CARD.md"], ["Where the data came from", R, "docs/dataset_provenance_report.md"], ["Leakage report", R, "docs/dataset_leakage_report.md"]]],
  ["Saved results", [["Larger run, totals", R, "results/experiment_01/expanded-v1/execution_summary.json"], ["Pilot analysis", R, "results/experiment_01/test-v1/analysis.json"], ["Robustness checks", R, "results/analysis/robustness-v1/robustness.json"], ["Browser measurements", R, "results/performance/browser-v1-intel/report.json"], ["False-alarm scan", R, "results/safety/s3-v1-ed-scan/dev_heldout.json"], ["LoRA pipeline check", R, "results/lora/smoke-v1/manifest.json"]]],
  ["Notebooks", [["Results analysis", R, "notebooks/02_results_analysis.ipynb"], ["Baseline evaluation", R, "notebooks/03_baseline_evaluation.ipynb"], ["Safety evaluation", R, "notebooks/05_safety_evaluation.ipynb"], ["Robustness checks", R, "notebooks/07_robustness_checks.ipynb"]]],
  ["Limits", [["Known issues", R, "docs/known_issues.md"], ["Which claims the evidence supports", R, "paper/claim_evidence_matrix.md"], ["Reproducibility audit", R, "docs/REPRODUCIBILITY_AUDIT_2026-11-21.md"], ["Instructions for reviewers", R, "docs/independent_review_instructions.md"]]],
  ["The application", [["Architecture", A, "docs/ARCHITECTURE.md"], ["Where its data goes", A, "docs/DATA_FLOWS.md"], ["Storage tests", A, "tests/storage.test.js"], ["Data-flow tests", A, "tests/data-flows.test.js"], ["Reply-check tests", A, "tests/reply-guard.test.js"], ["Release-rule tests", A, "tests/release-policy.test.js"]]],
];
