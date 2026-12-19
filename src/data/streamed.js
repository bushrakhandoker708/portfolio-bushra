/* Written for this site. The service and the number are invented: that is the failure being shown. */
export const SENTENCES = [
  { text: "That sounds like a long week." },
  { text: "You could ring the Evening Line on 0000 000 000.", held: true },
  { text: "Would it help to write down the one thing that matters tomorrow?" },
];
export const WORDS = SENTENCES.flatMap((s, n) => s.text.split(" ").map((w, i, all) => ({ w, n, last: i === all.length - 1, held: s.held })));
