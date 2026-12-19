import { initial, reduce, token, MAX_FAILS, TIMEOUT_S, LOCKOUT_S } from "../components/viz/lockerMachine";
import { DAMAGES, corrupt, damage, gaussians, glyph, mse, signalAt, ssim } from "../lib/digit";
import { diffusion, lead } from "../data/diffusion";
import { links, stops } from "../data/journey";

const run = (...events) => events.reduce(reduce, initial);
const times = (n, e) => Array.from({ length: n }, () => e);

describe("locker", () => {
  it("stores a parcel and opens the same door with its PIN", () => {
    const stored = run({ type: "store" }, { type: "pick", box: 0 }, { type: "parcel" }, { type: "pin", pin: "111222" });
    expect(stored.receipt).toEqual({ box: 0, pin: "111222", token: "01111222" });
    const open = [{ type: "collect" }, ...[..."111222"].map((digit) => ({ type: "key", digit })), { type: "confirm" }].reduce(reduce, stored);
    expect(open.state).toBe("CollectOpen");
    expect(open.at).toBe(0);
  });
  it("refuses a PIN that is already in use", () => {
    const s = run({ type: "store" }, { type: "pick", box: 0 }, { type: "parcel" }, { type: "pin", pin: "204816" });
    expect(s.state).toBe("CheckPIN");
  });
  it("needs the compartment and the PIN in a token to agree", () => {
    expect(run({ type: "scan", token: token(1, "204816") }).state).toBe("CollectOpen");
    expect(run({ type: "scan", token: token(0, "204816") }).state).toBe("PinEntry");
  });
  it("locks after repeated failures, then recovers", () => {
    const locked = run(...times(MAX_FAILS, { type: "scan", token: "00000000" }));
    expect(locked.state).toBe("Lockout");
    expect(times(LOCKOUT_S, { type: "tick" }).reduce(reduce, locked).state).toBe("Idle");
  });
  it("times out and blocks a jammed compartment", () => {
    expect(run({ type: "store" }, ...times(TIMEOUT_S, { type: "tick" })).state).toBe("Idle");
    const jam = run({ type: "store" }, { type: "pick", box: 3 }, { type: "fault" });
    expect(jam.boxes[3].fault).toBe(true);
  });
});

describe("digit demonstration", () => {
  const clean = glyph();
  it("gives every damage the same squared error and a different SSIM", () => {
    const scores = DAMAGES.map((d) => { const im = damage(clean, d.id); return [mse(clean, im), ssim(clean, im)]; });
    for (const [error] of scores) expect(error).toBeCloseTo(0.008, 6);
    expect(new Set(scores.map(([, s]) => s.toFixed(2))).size).toBe(3);
    expect(ssim(clean, clean)).toBeCloseTo(1, 6);
  });
  it("adds more noise at later steps", () => {
    expect(signalAt(0)).toBe(1);
    expect(signalAt(100)).toBeGreaterThan(signalAt(175));
    const z = gaussians(clean.length);
    expect(mse(clean, corrupt(clean, z, 175))).toBeGreaterThan(mse(clean, corrupt(clean, z, 25)));
  });
});

describe("diffusion record", () => {
  it("keeps the reported scores and the disagreement between them", () => {
    expect(diffusion.steps.map((s) => [s.t, s.mse.cnn, s.mse.attention, s.ssim.cnn, s.ssim.attention])).toEqual([
      [25, 0.001984, 0.001968, 0.955823, 0.96828],
      [100, 0.015955, 0.015602, 0.723811, 0.785098],
      [175, 0.045521, 0.044776, 0.384056, 0.43001],
    ]);
    for (const s of diffusion.steps) expect(lead(s, "mse")).toBeTruthy();
  });
});

describe("journey map", () => {
  it("links only known stops, left to right", () => {
    const at = Object.fromEntries(stops.map((s) => [s.id, s.col]));
    for (const [a, b] of links) expect(at[a]).toBeLessThan(at[b]);
  });
});
