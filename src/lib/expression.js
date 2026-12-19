/*
 * A small calculator for z = f(x, y). It parses an expression into a tree, then
 * evaluates the tree in two ways: as plain numbers, and as second-order jets,
 * which carry the exact first and second derivatives along with the value.
 * That gives something true to compare finite differences against.
 * (StudyBuddy itself parses with mathjs; this is written for the portfolio.)
 */
const NAMES = new Set(["sin", "cos", "tan", "exp", "sqrt", "ln", "abs"]);

export function parse(source) {
  const tokens = String(source).toLowerCase().replace(/\s+/g, "").replace(/·|×/g, "*").replace(/−/g, "-").match(/\d+\.?\d*|\.\d+|[a-z]+|[-+*/^()]|./g) ?? [];
  let i = 0;
  const peek = () => tokens[i];
  const fail = (why) => { throw new Error(why); };
  const take = (t) => (peek() === t ? tokens[i++] : fail(t === ")" ? "A bracket is not closed." : `Expected ${t}.`));
  function sum() {
    let a = product();
    while (peek() === "+" || peek() === "-") a = { op: tokens[i++], a, b: product() };
    return a;
  }
  function product() {
    let a = unary();
    for (;;) {
      const t = peek();
      if (t === "*" || t === "/") a = { op: tokens[i++], a, b: unary() };
      // 2x, 3sin(y) and (x+1)(y-1) all mean multiplication.
      else if (t !== undefined && (t === "(" || /^[a-z\d.]/.test(t))) a = { op: "*", a, b: power() };
      else return a;
    }
  }
  function unary() {
    if (peek() === "-") { i += 1; return { op: "neg", a: unary() }; }
    if (peek() === "+") { i += 1; return unary(); }
    return power();
  }
  function power() {
    const a = atom();
    if (peek() !== "^") return a;
    i += 1;
    return { op: "^", a, b: unary() };
  }
  function atom() {
    const t = tokens[i++];
    if (t === undefined) fail("The expression is not finished.");
    if (/^[\d.]/.test(t)) return { op: "num", v: Number(t) };
    if (t === "(") { const a = sum(); take(")"); return a; }
    if (t === "x" || t === "y") return { op: t };
    if (t === "pi") return { op: "num", v: Math.PI };
    if (t === "e") return { op: "num", v: Math.E };
    if (t === "xy") return { op: "*", a: { op: "x" }, b: { op: "y" } };
    if (NAMES.has(t)) { take("("); const a = sum(); take(")"); return { op: t, a }; }
    return fail(`“${t}” is not something I can read.`);
  }
  if (!tokens.length) fail("Type an expression in x and y.");
  const tree = sum();
  if (i < tokens.length) fail(`Unexpected “${tokens[i]}”.`);
  return tree;
}

export function value(n, x, y) {
  switch (n.op) {
    case "num": return n.v;
    case "x": return x;
    case "y": return y;
    case "+": return value(n.a, x, y) + value(n.b, x, y);
    case "-": return value(n.a, x, y) - value(n.b, x, y);
    case "*": return value(n.a, x, y) * value(n.b, x, y);
    case "/": return value(n.a, x, y) / value(n.b, x, y);
    case "^": return value(n.a, x, y) ** value(n.b, x, y);
    case "neg": return -value(n.a, x, y);
    case "ln": return Math.log(value(n.a, x, y));
    default: return Math[n.op](value(n.a, x, y));
  }
}

/* A jet is [f, fx, fy, fxx, fxy, fyy]. */
const chain = (u, g, g1, g2) => [g, g1 * u[1], g1 * u[2], g2 * u[1] * u[1] + g1 * u[3], g2 * u[1] * u[2] + g1 * u[4], g2 * u[2] * u[2] + g1 * u[5]];
const times = (a, b) => [a[0] * b[0], a[1] * b[0] + a[0] * b[1], a[2] * b[0] + a[0] * b[2], a[3] * b[0] + 2 * a[1] * b[1] + a[0] * b[3], a[4] * b[0] + a[1] * b[2] + a[2] * b[1] + a[0] * b[4], a[5] * b[0] + 2 * a[2] * b[2] + a[0] * b[5]];

export function jet(n, x, y) {
  const at = (m) => jet(m, x, y);
  switch (n.op) {
    case "num": return [n.v, 0, 0, 0, 0, 0];
    case "x": return [x, 1, 0, 0, 0, 0];
    case "y": return [y, 0, 1, 0, 0, 0];
    case "+": { const a = at(n.a); const b = at(n.b); return a.map((v, i) => v + b[i]); }
    case "-": { const a = at(n.a); const b = at(n.b); return a.map((v, i) => v - b[i]); }
    case "neg": return at(n.a).map((v) => -v);
    case "*": return times(at(n.a), at(n.b));
    case "/": { const b = at(n.b); return times(at(n.a), chain(b, 1 / b[0], -1 / b[0] ** 2, 2 / b[0] ** 3)); }
    case "^": {
      const a = at(n.a);
      const b = at(n.b);
      if (b.slice(1).every((v) => v === 0)) {
        const p = b[0];
        return chain(a, a[0] ** p, p === 0 ? 0 : p * a[0] ** (p - 1), p === 0 || p === 1 ? 0 : p * (p - 1) * a[0] ** (p - 2));
      }
      const l = times(b, chain(a, Math.log(a[0]), 1 / a[0], -1 / a[0] ** 2));
      const e = Math.exp(l[0]);
      return chain(l, e, e, e);
    }
    case "sin": { const u = at(n.a); return chain(u, Math.sin(u[0]), Math.cos(u[0]), -Math.sin(u[0])); }
    case "cos": { const u = at(n.a); return chain(u, Math.cos(u[0]), -Math.sin(u[0]), -Math.cos(u[0])); }
    case "tan": { const u = at(n.a); const t = Math.tan(u[0]); const s = 1 + t * t; return chain(u, t, s, 2 * t * s); }
    case "exp": { const u = at(n.a); const e = Math.exp(u[0]); return chain(u, e, e, e); }
    case "ln": { const u = at(n.a); return chain(u, Math.log(u[0]), 1 / u[0], -1 / u[0] ** 2); }
    case "sqrt": { const u = at(n.a); const s = Math.sqrt(u[0]); return chain(u, s, 0.5 / s, -0.25 / s ** 3); }
    case "abs": { const u = at(n.a); return chain(u, Math.abs(u[0]), Math.sign(u[0]), 0); }
    default: throw new Error("Unknown operation");
  }
}

const gauss = ([, fx, fy, fxx, fxy, fyy]) => (fxx * fyy - fxy * fxy) / (1 + fx * fx + fy * fy) ** 2;

/** Gaussian curvature from exact derivatives. */
export const exactCurvature = (tree, x, y) => gauss(jet(tree, x, y));

/** The same quantity from central differences with step h, the method StudyBuddy uses. */
export function estimatedCurvature(tree, x, y, h) {
  const f = (a, b) => value(tree, a, b);
  const c = f(x, y);
  return gauss([
    c,
    (f(x + h, y) - f(x - h, y)) / (2 * h),
    (f(x, y + h) - f(x, y - h)) / (2 * h),
    (f(x + h, y) - 2 * c + f(x - h, y)) / (h * h),
    (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h * h),
    (f(x, y + h) - 2 * c + f(x, y - h)) / (h * h),
  ]);
}
