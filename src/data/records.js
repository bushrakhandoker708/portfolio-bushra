import { diffusion } from "./diffusion";
import { relevia } from "./research";
import wine from "./lab/experiments/wine-quality";

/*
 * The same ten questions answered for every study, in the same order, so one can be
 * read against another. `number` is the result that decides the study; a study without
 * results has none, and `brief` says what the number is where it stands alone.
 * Nothing is stated here that is not in the study itself.
 */
export const FIELDS = [
  ["question", "Question"], ["why", "Why it matters"], ["setup", "Setup"], ["method", "Method"], ["baseline", "Compared with"],
  ["limits", "Limits"], ["mine", "My part"], ["repeat", "To repeat it"], ["next", "Next"],
];

export const records = {
  relevia: {
    to: "/research/relevia", title: "Relevia", kind: `Independent project, ${relevia.period}`, state: "In progress",
    number: "+0.125", unit: "points of relevance, out of 5", brief: "points of relevance out of 5, and the interval includes zero",
    result: "The 95% interval runs from −0.875 to +1.125. It includes zero, so the pilot cannot say which prompt is better.",
    also: "A separate, larger run left 30 of 60 replies cut off with the minimal prompt and 1 of 60 with the developed one. Those replies have not been rated for quality.",
    question: "Does a developed prompt make a small model’s replies more relevant than a minimal one?",
    why: "A small model can run on a person’s own laptop. If wording alone improves its replies, nothing has to be retrained.",
    setup: "Qwen2.5-1.5B-Instruct, greedy decoding, a fixed seed and at most 110 new tokens. Eight synthetic scenarios, then 60 more without ratings.",
    method: "Both prompts answer the same scenarios. Replies are rated on five qualities, and the paired differences get a bootstrap interval.",
    baseline: "A minimal safe prompt, with the model, inputs and settings unchanged.",
    limits: "Eight scenarios. The ratings came from an unblinded coding agent; no person has rated the replies.",
    mine: "My own project. The code and documentation were developed with AI coding-assistant support and remain subject to my review.",
    repeat: "The configuration, partition checks and results are public, pinned to one commit.",
    links: [["Configuration", relevia.sources.configuration], ["Pilot results", relevia.pilot.source]],
    next: "Blinded human ratings, then a fine-tuned model under the same prompt.",
  },
  diffusion: {
    to: "/research/diffusion", title: "Diffusion and attention", kind: "PyTorch coursework, December 2026", state: "Complete as coursework",
    number: "+2.99%", unit: "error on the pen strokes under heavy noise", brief: "error on the pen strokes under heavy noise, although the average fell", worse: true,
    result: "Adding a Transformer lowered the overall error by 1.64% at step 175 and raised SSIM. The gain was in the empty background; the strokes got worse.",
    also: "At step 100 the strokes improved as well, by 0.84%. At step 25 they were 0.31% worse.",
    question: "Does attention preserve handwritten strokes?",
    why: "Most of a digit image is empty. An average over every pixel can improve while the writing itself gets worse.",
    setup: "MNIST: 54,000 images to train, 6,000 to validate and 10,000 to test. 200 noise steps, 50 epochs.",
    method: "Both models clean the same corrupted test images. I scored squared error, structural similarity, and strokes apart from background.",
    baseline: "A convolutional denoiser of the same design, without the Transformer.",
    limits: "One training run for each model. The model with the Transformer also has 19% more parameters.",
    mine: "My coursework for CSC345, Lab 2, at Swansea University.",
    repeat: "The notebook with its recorded outputs, the score tables and the figures are public. The trained weights were not kept in the repository.",
    links: [["Repository", diffusion.repository], ["Recorded scores", diffusion.file("results/denoising.csv")]],
    next: "Match the parameter counts and repeat over several seeds.",
  },
  wine: {
    to: "/projects/wine-quality", title: "Three classifiers", kind: "scikit-learn coursework, autumn 2026", state: "Complete as coursework",
    number: "58.02%", unit: "of the poor wines found", brief: "of the poor wines found, with 77.46% accuracy", worse: true,
    result: "The best model was right 77.46% of the time, and still missed 170 of the 405 poor wines.",
    question: "What does overall accuracy hide?",
    why: "Two in three wines are good. A rule that calls every wine good is 65.94% accurate and finds nothing.",
    setup: "3,961 white wines after removing duplicates, 11 measurements each. 2,772 to train and 1,189 to test.",
    method: "k-NN, support vector machines and LDA, tuned by cross-validation on the training wines and tested once.",
    baseline: "A rule that always answers “good”.",
    limits: "A single split. The spread between folds is larger than the gap between the two best models.",
    mine: "My coursework for the Big Data and Machine Learning module, later published as a repository.",
    repeat: "The notebook is public, with a fixed random state and an open dataset.",
    links: wine.links.map((l) => [l.label, l.href]),
    next: "Tune on balanced accuracy, try class weights, and repeat the cross-validation.",
  },
  brfss: {
    to: "/research/brfss", title: "BRFSS", kind: "Literature review and study design", state: "No results yet",
    brief: "Literature review and study design. No model has been trained.",
    result: "No model has been trained. The review comes first, then a fixed protocol.",
    question: "When can two health prediction scores be compared?",
    why: "Papers on the same public survey set their scores side by side, although the year, outcome and test set often differ.",
    setup: "The Behavioral Risk Factor Surveillance System, a yearly public survey of adults in the United States.",
    method: "Record the year, outcome, predictors and split of each study, then test one model three ways: same survey, later year, another dataset.",
    baseline: "Logistic regression, which anything more complex has to beat.",
    limits: "This is a plan. Nothing here is a finding.",
    mine: "The review and the study design.",
    repeat: "The data is public. The protocol will be written down before any training.",
    next: "Finish the review table and fix the protocol.",
  },
};
