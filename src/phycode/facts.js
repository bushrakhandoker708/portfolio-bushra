/*
 * What the PhyCode case study says, with where each figure comes from. Figures were read from the
 * public repository at the revision below; src/tests/phycode.test.js recomputes those it can.
 */
export const REVISION = "1909d6a";
export const LINKS = {
  app: "https://phy-code.vercel.app/", code: "https://github.com/bushrakhandoker708/PhyCode", film: "https://youtu.be/QZrycOl3sgs", filmId: "QZrycOl3sgs",
  file: (path) => `https://github.com/bushrakhandoker708/PhyCode/blob/master/${path}`,
};
export const LINE = "What if your code could change the universe?";
export const SUMMARY = "An interactive computational physics platform where students launch rockets with binary search, navigate lunar terrain with graph algorithms and investigate programming mistakes through multilingual machine learning.";

export const TRAINING = { examples: 1116, ideas: 372, forms: 3, bytes: 2443787, words: 6370, letters: 10429 };
/** The frozen test, docs/AI_MODEL_CARD.md: 50 ideas in three language forms, scored once. */
export const FROZEN = { of: 150, taught: 98, right: 89, wrong: 9, asked: 52, askedWell: 30, askedNeedlessly: 22 };
/** Accuracy on ideas never seen in training, translations kept together, without the option to ask. docs/evidence-2026-12-24/diagnose/GENERALISATION.md */
export const FORCED = 73.7;

/** The first comparison, 23 December: 80 sealed explanations. */
export const MODELS = [
  { name: "TF-IDF and linear SVM", how: "Trained on 600 examples", right: 74, size: "758 KB", ms: "0.1 ms", mine: true },
  { name: "Multilingual E5 embeddings", how: "Embeddings with a trained classifier on top", right: 72, size: "118 MB", ms: "6.8 ms" },
  { name: "Local Gemma", how: "Zero-shot: a prompt and no training", right: 63, size: "6.1 GB", ms: "792 ms" },
];

/** Version 3 against version 4. The first two rows and the verdict are on a slide in the repository; the rest is from my own record of the run. */
export const V4 = {
  of: 144, right: [79, 98], misleading: [55, 36], recognised: [0, 12], correct: 27, before: [119, 116], beforeOf: 150,
  marks: { met: 5, all: 7, misleading: 27, recognised: 19 },
};

export const STEPS = {
  energy: ["Look at the energy", "Replay one launch below the escape speed and one above it, and watch the sign of the total energy."],
  objective: ["Slowest, not just any", "A speed that escapes is only an upper end. Which single test could show that a slower speed also escapes?"],
  interval: ["Which end moves", "After a launch escapes, the answer is that speed or a slower one. Which end of the range should move?"],
  stopping: ["When to stop", "At the end, one side of the gap escapes and the other falls back. Which one should the code return?"],
  cost: ["Right but expensive", "Each test is a whole launch. Which one test removes half of the speeds that are left?"],
  clarify: ["Ask one question", "After your code finds a speed that escapes, what does it do next?"],
};
export const REASONS = { short: "There are too few words to tell.", unknown: "It knows none of these words.", weak: "Nothing points clearly to one step.", close: "Two steps are too close to call.", mixed: "Two parts of the sentence point to two different steps." };

export const SAME_CODE = `def first_escape(low, high, epsilon):
    while high - low > epsilon:
        mid = (low + high) / 2
        if escapes(mid):
            high = mid
        else:
            low = mid
    return low`;
/** What PhyCode's checker calls the run of that code: it returns the end that falls back. */
export const FINDING = "returns-failing-speed";
export const SAID = [
  { id: "en", form: "English", lang: "en", text: "I thought heavier rockets needed a higher escape speed." },
  { id: "bn", form: "Bengali", lang: "bn", text: "আমি ভেবেছিলাম, রকেট ভারী হলে মুক্তিবেগও বেশি হবে।" },
  { id: "banglish", form: "Banglish", lang: "bn-Latn", text: "ami vabsilam rocket heavy hole escape speed o beshi lagbe" },
  { id: "other", form: "Another mind", lang: "en", text: "I don't understand why we need to update the lower boundary." },
];

export const CODE = `def first_escape(speeds):
    low, high = 0, len(speeds) - 1
    while low < high:
        mid = (low + high) // 2
        if escapes(speeds[mid]):
            high = mid
        else:
            low = mid + 1
    return speeds[low]`;

export const STORY = [
  ["August 2025", "The unfinished idea", "I began a programming platform inspired by LeetCode, with accounts, algorithm articles and a C++ workspace. I wanted code to lead to scientific experiments. I didn't yet know how to build that."],
  ["Before the event, December 2026", "Coming back", "With more computer science behind me, I returned to it. I repaired the old platform and built the first physics chapters, the Gravity Lab and an early Phi, a companion that followed written rules."],
  ["20 to 27 December 2026", "ForgeHacks", "In one week the parts met: missions, eleven 3D experiments, the search for wrong ideas and a small classifier I could test. Students could now see what their own algorithm does to a rocket or a rover."],
  ["Next", "Beyond the hackathon", "I want to find out whether experiments like these, with feedback that notices misconceptions, help people understand. Nobody has measured that yet, and neither have I."],
];

/** Each: title, the result in one line, then what failed, why, what I looked into, what changed, the evidence and its file. */
export const CHALLENGES = [
  { title: "The judge that passed impossible physics", gist: "0 of 200 planted faults found, then 200 of 200.",
    rows: ["The Gravity Lab's checker approved functions that broke the law of gravity beyond a hidden distance.", "It looked for suspicious numbers in the code. A boundary written as a fraction or a product is not a number until it is worked out, so it was never tested.", "I froze 200 planted faults in each of three spellings before the repair. Decimals were found every time, fractions and products never.", "The checker now works out constant expressions and tests both sides of every boundary it finds.", "Fractions and products went from 0 to 200 of 200. In 500 new cases, it found 400. A boundary hidden inside a scaled comparison is still missed, 0 of 100."],
    file: "docs/HACKATHON_CHANGELOG.md" },
  { title: "A classifier that was too sure", gist: "Wrong teaching steps fell from 43 to 29 of 210.",
    rows: ["The first model gave a teaching step to people who had contradicted themselves or changed the subject.", "Its training sentences almost all had a clear answer, so it had hardly seen what unclear looks like.", "I went through its misses one by one and wrote the rules for replacing it before scoring the next version.", "306 more training sentences, mostly unclear ones, and a rule that makes it ask when two steps are close.", "On a new frozen set of 210 sentences, wrong steps fell from 43 to 29 and right outcomes rose from 120 to 142."],
    file: "docs/evidence-2026-12-24/diagnose/V2-REPORT.md" },
  { title: "Bengali, cut at the vowels", gist: "Python and the browser agree to 4 × 10⁻¹⁵.",
    rows: ["The browser and the training code could have read the same Bengali sentence differently.", "Python's idea of a word leaves out Bengali vowel signs, so it cuts words at them. JavaScript's own word rule doesn't handle Bengali at all.", "I compared both on sealed sentences and on hard ones: Bengali, Banglish, emoji, empty and very long text.", "The browser copies Python's rule exactly, including the cuts, so the model sees what it was trained on.", "Every choice matches Python, with a largest score difference of 4 × 10⁻¹⁵. Keeping whole Bengali words raised Bengali accuracy from 72.5% to 77.6% in cross-validation. That improvement isn't released yet."],
    file: "docs/evidence-2026-12-24/diagnose/GENERALISATION.md" },
  { title: "Asking the most useful next question", gist: "33 possible causes, settled with one test.",
    rows: ["Fixed rules named the wrong cause when two mistakes looked alike.", "One failing test often fits many explanations. A changed unit and a lost constant can give the same number.", "I compared rules, a small trained model, Gemma and combinations of them on frozen sets of wrong programs.", "Phi now builds possible causes from the equation itself, picks the test expected to separate them best, and asks the student when tests can't decide.", "On 103 new programs with one mistake it pointed to the right kind 83 times, against 53 for the rules. It accused none of 214 correct programs. It missed two of the pass marks I had set, so it asks and never announces a cause."],
    file: "docs/DETECTIVE_MODEL_CARD.md" },
  { title: "Voice, motion and speed, without a mess", gist: "Memory stays level after six 3D visits.",
    rows: ["Pressing jump quickly could start several spoken lines, and 3D pages had to survive leaving in the middle of a run.", "Speech, animation and physics each keep their own time, and a 3D scene holds memory until something releases it.", "I checked eight quick presses, leaving during a run, a hidden tab and browsers without WebGL.", "One sentence plays at a time and stops when you leave. Results appear when the flight on screen ends. Every scene has a flat drawing to fall back on.", "Six visits to 3D pages left memory and listeners level. This was measured on a computer. Speed on a real phone hasn't been measured."],
    file: "docs/RELEASE_REPORT_DEC27.md" },
];

export const DUTIES = [
  ["Runs the student's program", "Skulpt, a Python interpreter, in a worker of its own", "Fixed code"],
  ["Calculates the physics", "The simulation engine, in JavaScript and TypeScript", "Equations"],
  ["Decides right or wrong", "The checker compares numbers with the physics", "Equations"],
  ["Looks for a counterexample", "Break my algorithm tries edges, random cases and physical rules", "Search"],
  ["Chooses the next experiment", "Phi's investigation ranks tests by expected information", "Search"],
  ["Reads the student's explanation", "Phi Diagnose, only in Escape from Earth", "Trained model"],
  ["Draws the experiment", "Three.js and WebGL, from the calculated path", "Graphics"],
];

export const QUESTIONS = [
  ["Do physical simulations help people understand abstract algorithms?", "Compare PhyCode missions with conventional exercises on the same algorithm. Test before, just after, and again weeks later."],
  ["Can a classifier that knows its limits mislead less?", "Calibrate its confidence and measure harm against coverage, instead of accuracy alone."],
  ["What survives the step from synthetic sentences to real students?", "Collect explanations from consenting students and have several people label them independently."],
  ["Can chosen experiments find a misconception in fewer steps?", "Compare tests picked by expected information with fixed and random orders."],
  ["What does informal, mixed language do to reliability?", "Evaluate English, Bengali and Banglish separately, including spellings no one planned for."],
];
