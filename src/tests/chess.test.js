import { describe, expect, it } from "vitest";
import { answer, moves, name, play, read, state } from "../universe/lib/chess";

const perft = (p, d) => (d === 0 ? 1 : moves(p).reduce((n, m) => n + perft(play(p, m), d - 1), 0));
describe("chess on the table", () => {
  // Known counts of positions: castling, en passant, promotion and pins are all in them.
  it.each([
    ["the opening", undefined, [20, 400, 8902]],
    ["castling and pins", "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", [48, 2039]],
    ["en passant", "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", [14, 191, 2812]],
    ["promotion", "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", [6, 264, 9467]],
  ])("knows every legal move: %s", (_, fen, counts) => { counts.forEach((n, i) => expect(perft(read(fen), i + 1)).toBe(n)); }, 30000);
  it("recognises the end of a game", () => {
    expect(state(read("rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3"))).toBe("mate");
    expect(state(read("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1"))).toBe("stalemate");
    expect(state(read("7k/8/6K1/8/8/8/8/8 b - - 0 1"))).toBe("draw");
  });
  it("has an opponent who plays by the rules, mates in one and takes a free queen", () => {
    let p = read(); let s = 7; const chance = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 24 && !/mate|draw/.test(state(p)); i += 1) { const m = answer(p, 2, chance); expect(moves(p)).toContainEqual(m); p = play(p, m); }
    const mate = read("6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1"); expect(name(answer(mate).to)).toBe("d8");
    expect(name(answer(read("rnb1kbnr/pppppppp/8/8/3q4/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 1")).to)).toBe("d4");
  }, 30000);
});
