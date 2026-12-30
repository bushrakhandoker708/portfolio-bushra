import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { artwork, ART_CATEGORIES, ART_PORTFOLIO } from "../data/archive";
import { Section } from "../components/ui";
import CrystalBackdrop from "../components/cosmos/CrystalBackdrop";

/** Full-size viewer built on <dialog> (focus trap, Escape and backdrop handled natively). */
function Lightbox({ item, onClose, onStep }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (item && d && !d.open) d.showModal?.();
    if (!item && d?.open) d.close();
  }, [item]);
  useEffect(() => {
    if (!item) return undefined;
    const onKey = (e) => {
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onStep]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={item ? `${item.title}, ${item.medium}` : "Artwork viewer"}
      className="m-auto max-h-[92vh] w-[min(92vw,70rem)] rounded-2xl border border-ink/10 bg-canvas/95 p-0 text-ink backdrop:bg-canvas/80 backdrop:backdrop-blur-sm"
    >
      {item && (
        <figure className="flex flex-col">
          <img src={item.src} alt={`${item.title}, ${item.medium.toLowerCase()}`} width={item.w} height={item.h} className="max-h-[78vh] w-full object-contain" />
          <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 px-5 py-3">
            <span className="max-w-xl">
              <span className="font-serif text-lg">{item.title}</span>{" "}
              <span className="text-sm text-faint">
                · {item.medium}
                {item.year ? `, ${item.year}` : ""}
              </span>
              {item.note && <span className="mt-1 block font-sub text-base italic text-champagne/90">{item.note}</span>}
            </span>
            <span className="flex gap-2">
              <button type="button" className="btn btn-quiet min-h-[36px] px-3 py-1 text-sm" onClick={() => onStep(-1)}>
                Previous
              </button>
              <button type="button" className="btn btn-quiet min-h-[36px] px-3 py-1 text-sm" onClick={() => onStep(1)}>
                Next
              </button>
              <button type="button" className="btn btn-primary min-h-[36px] px-3 py-1 text-sm" onClick={onClose} autoFocus>
                Close
              </button>
            </span>
          </figcaption>
        </figure>
      )}
    </dialog>
  );
}

const LEAD = artwork.find((a) => a.title === "Reflections of Serenity");

// The lead work already hangs at the entrance, so on the wall it comes last.
const WALL = [...artwork.filter((a) => a !== LEAD), LEAD];

/** A framed work with its label on the wall beside it. */
function Work({ item, onOpen, priority = false, note = false }) {
  return (
    <button type="button" onClick={onOpen} className="hung w-full">
      <span className="hung__frame"><img {...item.phone} src={item.src} alt="" width={item.w} height={item.h} loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : "low"} decoding="async" /></span>
      <span className="plaque"><b>{item.title}</b>{item.medium}{item.year ? `, ${item.year}` : ""}{note && <span className="block">{item.note}</span>}</span>
      <span className="sr-only">, view larger</span>
    </button>
  );
}

export default function Archive() {
  const [filter, setFilter] = useState("All");
  const [openIndex, setOpenIndex] = useState(null);
  const [crystals, setCrystals] = useState("waiting");
  const [paused, setPaused] = useState(null); // null: whatever the visitor's own settings ask for
  const field = useRef(null);
  const calm = useReducedMotion();
  const still = crystals === "on" && Boolean(paused ?? calm);
  const shown = filter === "All" ? WALL : artwork.filter((a) => a.medium === filter);
  const step = (d) => setOpenIndex((i) => (i === null ? i : (i + d + shown.length) % shown.length));

  return (
    <>
      <CrystalBackdrop moving={crystals === "on" && !still && openIndex === null} api={field} onState={setCrystals} />
      <header className="wrap lead-work" data-accent="rose">
        <div>
          <h1>Painting, drawing, models and 3D</h1>
          <p className="lede mt-7">A collection of my paintings, drawings, handmade models and Blender renders. Open a piece to see it closer.</p>
          <p className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href={ART_PORTFOLIO} className="btn btn-primary" target="_blank" rel="noopener noreferrer">
              Visit my art portfolio<span className="sr-only"> (opens in a new tab)</span>
            </a>
            <button type="button" className={`scene-toggle ${crystals === "on" ? "" : "invisible"}`} onClick={() => setPaused(!still)}>{still ? "Let the crystals move" : "Pause the crystals"}</button>
          </p>
        </div>
        <Work item={LEAD} onOpen={() => { setFilter("All"); setOpenIndex(WALL.indexOf(LEAD)); }} priority note />
      </header>

      <Section id="collection" title="Collection" accent="gold" stack>
        <div role="group" aria-label="Filter by medium" className="mb-8 flex flex-wrap gap-2">
          {["All", ...ART_CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
              className={`btn min-h-[38px] px-4 py-1 text-sm ${filter === c ? "btn-primary" : "btn-quiet"}`}
            >
              {c}
              <span className="sr-only"> ({c === "All" ? artwork.length : artwork.filter((a) => a.medium === c).length} pieces)</span>
            </button>
          ))}
        </div>

        <ul className="hang" aria-label={`${filter === "All" ? "All" : filter} artwork`}>
          <AnimatePresence initial={false}>
            {shown.map((a, i) => (
              <m.li
                key={a.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
              >
                <Work item={a} onOpen={() => setOpenIndex(i)} />
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      </Section>

      {crystals !== "off" && (
        <section id="crystals" aria-label="The crystals" className="wrap section playroom">
          <p className="max-w-prose text-muted">Tap a crystal to energise it. Tap it three times quickly to turn it into bubbles.<span className="[@media(pointer:coarse)]:hidden"> You can also pick one up and throw it.</span></p>
          <p className="mt-5"><button type="button" className="btn btn-quiet" onClick={() => { setPaused(false); field.current?.tapAll(); }}>Tap them all</button></p>
        </section>
      )}

      <Lightbox item={openIndex === null ? null : shown[openIndex]} onClose={() => setOpenIndex(null)} onStep={step} />
    </>
  );
}
