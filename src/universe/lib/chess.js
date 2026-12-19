/*
 * The rules of chess, and an opponent that looks two or three moves ahead. Squares run 0–63 from a1.
 * A position is plain data, so a move gives a new one and an old one can always be returned to.
 */
const file = (s) => s & 7; const rank = (s) => s >> 3;
const on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
export const name = (s) => "abcdefgh"[file(s)] + (rank(s) + 1);
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]]; const SLANT = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; const ROYAL = [...STRAIGHT, ...SLANT];
const JUMP = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const WAYS = { r: STRAIGHT, b: SLANT, q: ROYAL, k: ROYAL, n: JUMP };

/** Reads a position written in the usual shorthand (FEN). */
export function read(fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1") {
  const [rows, turn, castle, ep, calm] = fen.split(" "); const board = Array(64).fill(null);
  rows.split("/").forEach((row, i) => { let f = 0; for (const c of row) if (/\d/.test(c)) f += Number(c); else { board[(7 - i) * 8 + f] = (c < "a" ? "w" : "b") + c.toLowerCase(); f += 1; } });
  return { board, turn, castle: castle === "-" ? "" : castle, ep: !ep || ep === "-" ? -1 : "abcdefgh".indexOf(ep[0]) + (Number(ep[1]) - 1) * 8, calm: Number(calm ?? 0) };
}
const other = (c) => (c === "w" ? "b" : "w");

/** Is this square under attack by that colour? */
export function attacked(board, s, by) {
  const f = file(s); const r = rank(s); const up = by === "w" ? -1 : 1;
  for (const d of [-1, 1]) if (on(f + d, r + up) && board[(r + up) * 8 + f + d] === `${by}p`) return true;
  for (const [x, y] of JUMP) if (on(f + x, r + y) && board[(r + y) * 8 + f + x] === `${by}n`) return true;
  for (const [x, y] of ROYAL) for (let k = 1; on(f + x * k, r + y * k); k += 1) { const p = board[(r + y * k) * 8 + f + x * k]; if (!p) continue; if (p[0] === by && (p[1] === "q" || (k === 1 && p[1] === "k") || p[1] === (x && y ? "b" : "r"))) return true; break; }
  return false;
}
export const inCheck = (p, c = p.turn) => attacked(p.board, p.board.indexOf(`${c}k`), other(c));

export function play(p, m) {
  const board = p.board.slice(); const piece = board[m.from]; board[m.from] = null; if (m.taken !== undefined) board[m.taken] = null; board[m.to] = m.promote ? piece[0] + m.promote : piece;
  if (m.rook) { board[m.rook[1]] = board[m.rook[0]]; board[m.rook[0]] = null; }
  let { castle } = p; for (const [s, c] of [[0, "Q"], [7, "K"], [4, "KQ"], [56, "q"], [63, "k"], [60, "kq"]]) if (m.from === s || m.to === s) for (const x of c) castle = castle.replace(x, "");
  return { board, castle, turn: other(p.turn), ep: piece[1] === "p" && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1, calm: piece[1] === "p" || m.taken !== undefined ? 0 : p.calm + 1 };
}

/** Every move that the rules allow, each as { from, to, taken?, promote?, rook? }. */
export function moves(p) {
  const { board, turn } = p; const list = []; const up = turn === "w" ? 1 : -1;
  const add = (from, to, more = {}) => { const m = { from, to, ...(board[to] ? { taken: to } : {}), ...more }; if (board[from][1] === "p" && (rank(to) === 7 || rank(to) === 0)) for (const promote of ["q", "r", "b", "n"]) list.push({ ...m, promote }); else list.push(m); };
  for (let s = 0; s < 64; s += 1) {
    const piece = board[s]; if (!piece || piece[0] !== turn) continue; const f = file(s); const r = rank(s);
    if (piece[1] === "p") {
      if (!board[s + 8 * up]) { add(s, s + 8 * up); if (r === (up > 0 ? 1 : 6) && !board[s + 16 * up]) add(s, s + 16 * up); }
      for (const d of [-1, 1]) { if (!on(f + d, r + up)) continue; const t = s + 8 * up + d; if (board[t] && board[t][0] !== turn) add(s, t); else if (t === p.ep) add(s, t, { taken: t - 8 * up }); }
      continue;
    }
    for (const [x, y] of WAYS[piece[1]]) for (let k = 1; on(f + x * k, r + y * k); k += 1) { const t = (r + y * k) * 8 + f + x * k; if (board[t]?.[0] === turn) break; add(s, t); if (board[t] || piece[1] === "k" || piece[1] === "n") break; }
    if (piece[1] === "k") for (const [right, way, corner, empty] of [["k", 1, s + 3, [1, 2]], ["q", -1, s - 4, [-1, -2, -3]]]) {
      if (!p.castle.includes(turn === "w" ? right.toUpperCase() : right) || empty.some((d) => board[s + d]) || [0, way, 2 * way].some((d) => attacked(board, s + d, other(turn)))) continue;
      add(s, s + 2 * way, { rook: [corner, s + way] });
    }
  }
  return list.filter((m) => !inCheck({ board: play(p, m).board }, turn));
}

/** How a game stands: "play", "check", "mate", "stalemate" or "draw". */
export function state(p, legal = moves(p)) {
  const check = inCheck(p); if (!legal.length) return check ? "mate" : "stalemate";
  const left = p.board.filter((x) => x && x[1] !== "k"); if (p.calm >= 100 || !left.length || (left.length === 1 && "nb".includes(left[0][1]))) return "draw";
  return check ? "check" : "play";
}

const WORTH = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
/** Material, with a little for the centre and for pawns on their way. Seen from the side to move. */
function judge(p) {
  let sum = 0;
  for (let s = 0; s < 64; s += 1) { const x = p.board[s]; if (!x) continue; const f = file(s); const r = x[0] === "w" ? rank(s) : 7 - rank(s); const mid = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs(rank(s) - 3.5)); sum += (x[0] === p.turn ? 1 : -1) * (WORTH[x[1]] + (x[1] === "p" ? r * 6 + mid * 5 : x[1] === "k" ? -mid * 10 : mid * 8)); }
  return sum;
}
const order = (p, list) => list.map((m) => [m, (m.taken !== undefined ? 10 * WORTH[p.board[m.taken][1]] - WORTH[p.board[m.from][1]] : 0) + (m.promote ? WORTH[m.promote] : 0)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
function search(p, depth, a, b) {
  if (depth <= 0) { const now = judge(p); if (now >= b || depth < -3) return now; a = Math.max(a, now); for (const m of order(p, moves(p).filter((x) => x.taken !== undefined))) { const v = -search(play(p, m), depth - 1, -b, -a); if (v >= b) return v; a = Math.max(a, v); } return a; }
  const legal = moves(p); const how = state(p, legal); if (how === "mate") return -99000 - depth; if (how === "stalemate" || how === "draw") return 0;
  let best = -Infinity; for (const m of order(p, legal)) { const v = -search(play(p, m), depth - 1, -b, -a); best = Math.max(best, v); a = Math.max(a, v); if (a >= b) break; } return best;
}
/** The opponent's move: the best it can see, or one nearly as good, so that no two games are the same. */
export function answer(p, depth = 2, chance = Math.random) {
  const found = order(p, moves(p)).map((m) => ({ m, v: -search(play(p, m), depth - 1, -Infinity, Infinity) })); if (!found.length) return null;
  const top = Math.max(...found.map((x) => x.v)); const near = found.filter((x) => x.v >= top - 18); return near[Math.floor(chance() * near.length)].m;
}
