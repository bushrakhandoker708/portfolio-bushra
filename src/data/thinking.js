import { diffusion } from "./diffusion";
import wine from "./lab/experiments/wine-quality";
import { relevia } from "./research";

/*
 * Three arguments worked out from numbers published elsewhere on the site.
 * Nothing here is a new measurement; each function says what it assumes.
 */

/**
 * Step 175, where the two regions disagree most. The overall error is the regional errors
 * weighted by their number of pixels, so the three scores fix the share of stroke pixels.
 * From there we can ask how the verdict moves if an error on a stroke pixel counts `weight`
 * times as much as one in the background.
 */
export const heavy = diffusion.steps.find((s) => s.t === 175);
const { cnn, attention } = heavy.scores;
const errorAt = (m, weight) => { const p = heavy.strokePixels; return (p * weight * m.fg + (1 - p) * m.bg) / (p * weight + 1 - p); };
/** How much of the CNN's squared error sits on the strokes. */
export const strokeShare = (heavy.strokePixels * cnn.fg) / cnn.mse;
export const changeAtWeight = (weight) => errorAt(attention, weight) / errorAt(cnn, weight) - 1;
export const turningWeight = (heavy.crossover / (1 - heavy.crossover)) * ((1 - heavy.strokePixels) / heavy.strokePixels);

/** Accuracy if the share of poor wines changed while each class was still recognised at the rate measured in the study. */
const svm = wine.confusion.find((m) => m.label.startsWith("SVM"));
export const poorRecall = svm.poorPoor / (svm.poorPoor + svm.poorGood);
export const goodRecall = svm.goodGood / (svm.goodGood + svm.goodPoor);
export const testPoorShare = (svm.poorPoor + svm.poorGood) / 1189;
export const accuracyAt = (poor) => poor * poorRecall + (1 - poor) * goodRecall;
export const lazyAccuracyAt = (poor) => 1 - poor;
export const breakEven = (1 - goodRecall) / (1 - goodRecall + poorRecall);

/**
 * Spread of one paired difference implied by the pilot's interval:
 * half-width ≈ 1.96 · sd / √n, with n = 8.
 */
const primary = relevia.pilot.dimensions[0];
export const impliedSd = ((primary.hi - primary.lo) / 2 / 1.96) * Math.sqrt(relevia.pilot.n);
// Two-sided 95% t values for the study sizes offered.
export const SIZES = [{ n: 8, t: 2.365 }, { n: 20, t: 2.093 }, { n: 60, t: 2.001 }, { n: 200, t: 1.972 }];

/** Repeats an imaginary study many times. `normal` is a source of standard normal values. */
export function repeatStudy({ n, t }, effect, times, normal) {
  return Array.from({ length: times }, () => {
    const d = Array.from({ length: n }, () => effect + impliedSd * normal());
    const mean = d.reduce((a, v) => a + v, 0) / n;
    const sd = Math.sqrt(d.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1));
    const half = (t * sd) / Math.sqrt(n);
    return { mean, lo: mean - half, hi: mean + half };
  });
}
