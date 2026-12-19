import { useState } from "react";
import { Link } from "../transition";
import ModelStage from "../stage/ModelStage";

const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** WayLetter’s idea in one control: the reminder belongs to the journey, not to the event. */
export function LetterWorld({ item }) {
  const [travel, setTravel] = useState(35);
  const [open, setOpen] = useState(false);
  const state = { open };
  return (
    <article className="world" data-world="parchment" data-accent="sky">
      <ModelStage cover name="letter" state={state} onPick={() => setOpen((o) => !o)} label="Model of a sealed envelope above a small city map. A copper route leads to a red pin." />
      <div className="wrap world__inner"><div className="world__words">
        <p className="note">Android, coursework, {item.year}</p>
        <h3>{item.title}</h3>
        <p>{item.summary}</p>
        <div className="world__try">
          <label htmlFor="travel">The journey takes <span className="num">{travel}</span> minutes</label>
          <input id="travel" type="range" min="5" max="90" step="5" value={travel} onChange={(e) => setTravel(Number(e.target.value))} className="range" />
          <p className="world__times"><span>Event <b className="num">19:00</b></span><span>Leave at <b className="num">{clock(19 * 60 - travel)}</b></span></p>
        </div>
        <button type="button" className="btn btn-quiet" aria-pressed={open} onClick={() => setOpen((o) => !o)}>{open ? "Fold the letter" : "Open the letter"}</button>
        <p className="mt-6"><Link to="/projects/wayletter" className="arrow-link">See the whole project</Link></p>
        <p className="note mt-4">{item.tech.join(", ")}. The model and the control are sketches made for this page, not the app’s screens.</p>
      </div></div>
    </article>
  );
}

const RULES = [
  { act: "Review a book", say: "Review posted.", ok: true, book: true },
  { act: "Review it again", say: "Not allowed. You have already reviewed this book.", book: true },
  { act: "Post in a group you have not joined", say: "Not allowed. Only members can post here." },
];

/** BookVerse’s two rules, each with a button that tries to break it. */
export function LibraryWorld({ item }) {
  const [last, setLast] = useState(null);
  const [page, setPage] = useState(0);
  const rule = RULES[last];
  return (
    <article className="world" data-world="library" data-accent="gold">
      <ModelStage cover name="library" state={{ page, book: Boolean(rule?.book) }} onPick={() => setPage((p) => p + 1)} label="Model of a reading room: three bays of books, a ladder, a round window with a seat, and an open book on a table." />
      <div className="wrap world__inner"><div className="world__words">
        <p className="note">Web, coursework, {item.year}</p>
        <h3>{item.title}</h3>
        <p>{item.summary}</p>
        <ul className="world__rules">{RULES.map((r, i) => <li key={r.act}><button type="button" aria-pressed={i === last} onClick={() => setLast(i)}>{r.act}</button></li>)}</ul>
        <p className="world__say" role="status" data-ok={rule?.ok}>{rule?.say ?? "Try one of the actions above."}</p>
        <button type="button" className="btn btn-quiet" onClick={() => setPage((p) => p + 1)}>Turn the page</button>
        <p className="note mt-4">{item.tech.join(", ")}. The room and the messages are sketches made for this page, not the site’s screens.</p>
      </div></div>
    </article>
  );
}
