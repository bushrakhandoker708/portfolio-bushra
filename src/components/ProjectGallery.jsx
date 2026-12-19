import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { m } from "framer-motion";
import { MediaReveal, useMediaDepth } from "./MediaMotion";

/** The picture grows out of its place in the page where the browser can do that. */
const morph = (from, change, to, done) => {
  const update = () => { flushSync(change); done?.(); };
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || still) return update();
  if (from) from.style.viewTransitionName = "lightbox";
  const run = document.startViewTransition(() => {
    if (from) from.style.viewTransitionName = "";
    update();
    const end = to?.();
    if (end) end.style.viewTransitionName = "lightbox";
  });
  run.finished.finally(() => { const end = to?.(); if (end) end.style.viewTransitionName = ""; });
  return undefined;
};

function Lightbox({ figures, at, setAt, close }) {
  const dialog = useRef(null);
  const figure = figures[at];
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el.open) el.showModal?.();
    document.documentElement.style.overflow = "hidden";
    // Closed before it leaves the page, so the rest of the page can take focus again.
    return () => { document.documentElement.style.overflow = ""; el.close?.(); };
  }, []);
  const step = (by) => setAt((at + by + figures.length) % figures.length);
  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label="Image viewer"
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => e.target === e.currentTarget && close()}
      onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
    >
      <img data-lightbox src={figure.src} alt={figure.alt} width={figure.width} height={figure.height} />
      <div className="lightbox__bar">
        <p aria-live="polite">{figure.title || figure.caption} <span className="num">{at + 1} / {figures.length}</span></p>
        <div>
          {figures.length > 1 && <><button type="button" onClick={() => step(-1)}>Previous</button><button type="button" onClick={() => step(1)}>Next</button></>}
          <button type="button" onClick={close} autoFocus>Close</button>
        </div>
      </div>
    </dialog>
  );
}

function GalleryImage({ figure, onOpen }) {
  const { reset, ...depth } = useMediaDepth({ max: 2.5 });
  return (
    <m.a
      {...depth}
      href={figure.src}
      target="_blank"
      rel="noopener noreferrer"
      className="project-gallery__image media-depth"
      aria-label={`View full image: ${figure.alt}`}
      aria-haspopup="dialog"
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return; // still a normal link to the file
        e.preventDefault();
        onOpen(e.currentTarget);
      }}
      onBlur={reset}
    >
      <div className="project-gallery__canvas">
        <img src={figure.src} alt={figure.alt} width={figure.width} height={figure.height} loading="lazy" decoding="async" />
      </div>
      <span className="media-depth__light" aria-hidden="true" />
      <span className="project-gallery__sweep" aria-hidden="true" />
      <span className="project-gallery__open" aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M7 3H3v4m10-4h4v4M3 13v4h4m10-4v4h-4" /></svg>
        View full image
      </span>
    </m.a>
  );
}

export default function ProjectGallery({ figures }) {
  const [at, setAt] = useState(null);
  const open = (index, link) => {
    morph(link.querySelector("img"), () => setAt(index), () => document.querySelector("[data-lightbox]"));
  };
  const close = useCallback(() => {
    const link = document.querySelectorAll(".project-gallery__image")[at];
    morph(document.querySelector("[data-lightbox]"), () => setAt(null), () => link?.querySelector("img"), () => link?.focus());
  }, [at]);
  return (
    <div className="project-gallery">
      {figures.map((figure, index) => (
        <MediaReveal as="figure" key={figure.src} index={index % 2} className="project-gallery__figure">
          <GalleryImage figure={figure} onOpen={(link) => open(index, link)} />
          <figcaption className="mt-5 text-muted">
            {figure.title && <h3 className="mb-2 text-xl font-semibold text-ink">{figure.title}</h3>}
            <p className="text-base">{figure.caption}</p>
          </figcaption>
        </MediaReveal>
      ))}
      {at !== null && <Lightbox figures={figures} at={at} setAt={setAt} close={close} />}
    </div>
  );
}
