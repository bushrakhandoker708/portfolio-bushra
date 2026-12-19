import { describe, expect, it } from "vitest";
import { exactCurvature, estimatedCurvature, jet, parse, value } from "../lib/expression";
import { STEPS, digits, journey } from "../lib/sampler";
import { accuracyAt, breakEven, changeAtWeight, impliedSd, lazyAccuracyAt, strokeShare, testPoorShare, turningWeight } from "../data/thinking";

describe("expression reader", () => {
  it("follows the usual order of operations", () => {
    expect(value(parse("2+3*4^2"), 0, 0)).toBe(50);
    expect(value(parse("-x^2"), 3, 0)).toBe(-9);
    expect(value(parse("2^3^2"), 0, 0)).toBe(512);
    expect(value(parse("8/4/2"), 0, 0)).toBe(1);
  });
  it("accepts multiplication without a sign", () => {
    expect(value(parse("2x(y+1)"), 3, 4)).toBe(30);
    expect(value(parse("cos(x y)"), 2, 3)).toBeCloseTo(Math.cos(6), 12);
  });
  it("says what is wrong instead of guessing", () => {
    for (const bad of ["", "sin(x", "x +", "foo(x)", "x)", "2 $ 3"]) expect(() => parse(bad)).toThrow();
  });
  it("finds known derivatives", () => {
    // f = x² y³: fx = 2xy³, fy = 3x²y², fxx = 2y³, fxy = 6xy², fyy = 6x²y
    const got = jet(parse("x^2*y^3"), 2, 3);
    [108, 108, 108, 54, 108, 72].forEach((v, i) => expect(got[i]).toBeCloseTo(v, 8));
  });
  it("gives a sphere its curvature, 1 / r²", () => {
    const tree = parse("sqrt(4-x^2-y^2)");
    expect(exactCurvature(tree, 0.3, -0.7)).toBeCloseTo(0.25, 10);
    expect(exactCurvature(parse("3x-2y+1"), 1, 1)).toBeCloseTo(0, 12);
  });
  it("has a finite-difference error that shrinks and then grows again", () => {
    const tree = parse("sin(x)cos(y)");
    const e = (h) => Math.abs(estimatedCurvature(tree, 0.7, 0.3, h) - exactCurvature(tree, 0.7, 0.3));
    expect(e(1e-3)).toBeLessThan(e(0.5));
    expect(e(1e-3)).toBeLessThan(e(1e-8));
  });
});

describe("exact reverse diffusion", () => {
  it("turns noise into one of the ten drawings", () => {
    for (const seed of [3, 9, 27]) {
      const f = journey(seed);
      expect(f).toHaveLength(STEPS + 1);
      const last = f.at(-1);
      const best = last.belief.indexOf(Math.max(...last.belief));
      expect(last.belief[best]).toBeGreaterThan(0.999);
      const d = digits()[best];
      expect(last.x.reduce((a, v, i) => a + (v - d[i]) ** 2, 0) / d.length).toBeLessThan(0.002);
    }
  });
  it("starts undecided and its beliefs always add to one", () => {
    const f = journey(3);
    expect(Math.max(...f[0].belief)).toBeLessThan(0.2);
    for (const x of f) expect(x.belief.reduce((a, v) => a + v, 0)).toBeCloseTo(1, 9);
  });
});

describe("the arguments in How I think", () => {
  it("reproduces the published change at equal weight and flips at the turning point", () => {
    expect(changeAtWeight(1)).toBeCloseTo(-0.016367638, 8);
    expect(changeAtWeight(turningWeight)).toBeCloseTo(0, 10);
    expect(changeAtWeight(turningWeight + 0.5)).toBeGreaterThan(0);
    expect(strokeShare).toBeGreaterThan(0.68);
    expect(strokeShare).toBeLessThan(0.7);
  });
  it("matches the measured accuracy at the test set's own share of poor wines", () => {
    expect(accuracyAt(testPoorShare)).toBeCloseTo(0.7746, 4);
    expect(accuracyAt(breakEven)).toBeCloseTo(lazyAccuracyAt(breakEven), 10);
  });
  it("takes the spread from the pilot's interval", () => expect(impliedSd).toBeCloseTo(1.443, 2));
});
