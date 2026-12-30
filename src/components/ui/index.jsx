import { Fragment, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "../transition";
import { Reveal } from "../motion";

/** External link that always opens safely and announces that it leaves the site. */
export function ExternalLink({ href, children, className = "" }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** Internal links use the router; anything else becomes an ExternalLink. */
export function SmartLink({ href, children, className = "" }) {
  if (href.startsWith("/") || href.startsWith("#")) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    );
  }
  if (href.startsWith("mailto:")) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <ExternalLink href={href} className={className}>
      {children}
    </ExternalLink>
  );
}

const STATUS_STYLES = {
  completed: "border-teal/50 bg-teal/10 text-teal",
  current: "border-lavender/50 bg-lavender/10 text-lavender",
  partial: "border-amber/60 bg-amber/10 text-amber",
  planned: "border-rule text-faint",
  upcoming: "border-rule text-faint",
  preliminary: "border-amber/60 bg-amber/10 text-amber",
  inconclusive: "border-lavender/50 bg-lavender/10 text-lavender",
  unverified: "border-dashed border-rose/60 text-rose",
};
const STATUS_LABELS = {
  completed: "Completed",
  current: "Current",
  partial: "In progress",
  planned: "Planned",
  upcoming: "Upcoming",
  preliminary: "Preliminary",
  inconclusive: "Inconclusive",
  unverified: "Unverified",
};

/** Small status pill. Text always carries the meaning; colour is secondary. */
export function StatusBadge({ state, children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-label text-xs font-semibold tracking-normal ${STATUS_STYLES[state] ?? STATUS_STYLES.planned}`}
    >
      {children ?? STATUS_LABELS[state] ?? state}
    </span>
  );
}

export function Tag({ children }) {
  return (
    <li className="rounded-full border border-ink/10 bg-ink/5 px-2.5 py-0.5 font-label text-xs font-semibold text-muted">{children}</li>
  );
}

export function TagList({ items, label }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {items.map((t) => (
        <Tag key={t}>{t}</Tag>
      ))}
    </ul>
  );
}

/** A heading whose words rise out of a mask the first time they are seen. The text itself is ordinary text. */
export function Masked({ as: Tag = "h2", children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.classList.add("is-seen");
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} {...rest} className={`masked ${rest.className ?? ""}`}>
      {String(children).split(" ").map((word, i, all) => (
        <Fragment key={i}>
          <span className="mask"><span style={{ "--w": i }}>{word}</span></span>
          {i < all.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </Tag>
  );
}

/**
 * How a page opens: the title, then its words. On wide screens the words stand
 * beside the title; with a `visual` they stay under it and the visual is beside.
 */
export function PageHeader({ eyebrow, title, children, visual, accent }) {
  return (
    <header className="page-header" data-accent={accent} data-visual={Boolean(visual)}>
      <div className="wrap page-header__grid">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
          <h1 className="page-header__title">{title}</h1>
        </div>
        {children && <div className="page-header__words">{children}</div>}
        {visual && <div className="page-header__visual min-w-0">{visual}</div>}
      </div>
    </header>
  );
}

/**
 * A linkable section. By default the heading stays in a rail while the content
 * scrolls beside it; `stack` puts the heading above full-width content.
 */
export function Section({ id, eyebrow, title, children, accent, stack = false, className = "" }) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} data-accent={accent} className={`wrap section ${stack ? "section--stack" : "section--rail"} ${className}`}>
      <div className="section__head">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <Masked id={headingId}>{title}</Masked>
      </div>
      {/* Each section is its own hydration unit, so React can yield between
          sections instead of hydrating the whole page in one long task. */}
      <Suspense fallback={null}>
        <Reveal className="min-w-0">{children}</Reveal>
      </Suspense>
    </section>
  );
}

/** Links to the sections of a long page; marks the one being read. */
export function PageIndex({ items, accent }) {
  const [here, setHere] = useState(null);
  const list = useRef(null);
  useEffect(() => {
    const parts = items.map(([id]) => document.getElementById(id)).filter(Boolean);
    // The last section that has reached the upper part of the screen; above the first, none. Measured
    // rather than remembered, so a jump back to the top clears the mark too.
    const io = new IntersectionObserver(
      () => setHere(parts.filter((el) => el.getBoundingClientRect().top <= window.innerHeight * 0.35).pop()?.id ?? null),
      { rootMargin: "-25% 0px -65% 0px" },
    );
    parts.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);
  useEffect(() => {
    const el = list.current?.querySelector("[aria-current]");
    // Scroll the bar, never the page.
    if (el) list.current.scrollTo?.({ left: el.offsetLeft - 60, behavior: "smooth" });
  }, [here]);
  return (
    <nav aria-label="On this page" className="page-index" data-accent={accent}>
      <ul ref={list} className="wrap">
        {items.map(([id, label]) => <li key={id}><a href={`#${id}`} aria-current={here === id ? "location" : undefined}>{label}</a></li>)}
      </ul>
    </nav>
  );
}

/** Image figure with intrinsic dimensions (prevents layout shift). */
export function Figure({ src, alt, caption, width, height, eager = false, className = "" }) {
  return (
    <figure className={className}>
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="w-full rounded-xl border border-ink/10 bg-raised"
      />
      {caption && <figcaption className="mt-2 text-sm text-faint">{caption}</figcaption>}
    </figure>
  );
}

export function Callout({ tone = "note", title, children }) {
  const tones = {
    note: "border-l-lavender",
    warning: "border-l-amber",
  };
  return (
    <aside className={`card max-w-prose rounded-xl border-l-4 p-4 sm:p-5 ${tones[tone]}`} role="note">
      {title && <p className="mb-1 font-medium text-ink">{title}</p>}
      <div className="text-sm text-muted">{children}</div>
    </aside>
  );
}

/**
 * Horizontally scrollable container for wide tables. It is focusable and
 * labelled so keyboard users can scroll it (WCAG 2.1.1).
 */
export function ScrollRegion({ label, children, className = "" }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={`relative overflow-x-auto rounded-sm ${className}`}>
      {children}
    </div>
  );
}
