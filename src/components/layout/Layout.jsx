import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useOutlet } from "react-router-dom";
import { m, useScroll } from "framer-motion";
import { profile } from "../../data/profile";
import { LAST_UPDATED, ART_PORTFOLIO } from "../../data/site";
import { usePageMeta } from "../../hooks/usePageMeta";
import { MotionProvider } from "../motion";
import { CopyEmail, mailto } from "../Contact";
import { Link, transitionSettled } from "../transition";
import { worldOf, worlds } from "../../data/worlds";
import { around } from "../../data/way";
import Glass from "../Glass";
import { projects } from "../../data/projects";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// Deterministic formatting so server and client render identical text.
const formatDate = (iso) => {
  const [y, mo, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[mo - 1]} ${y}`;
};

const NAV = [
  { to: "/", label: "Universe" },
  { to: "/research", label: "Research" },
  { to: "/projects", label: "Projects" },
  { to: "/journey", label: "Journey" },
  { to: "/archive", label: "Art" },
  { to: "/about", label: "About" },
  { to: "/cv", label: "CV" },
  { to: "/contact", label: "Contact" },
];
const within = (pathname, to) => pathname === to || to !== "/" && pathname.startsWith(`${to}/`);

function SiteHeader() {
  const { scrollYProgress } = useScroll();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const button = useRef(null);
  const list = useRef(null);
  const [mark, setMark] = useState(null);
  const overview = pathname === "/overview";

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
      // Keep the keyboard inside the open menu: the button, then its links.
      if (e.key === "Tab") {
        const stops = [button.current, ...list.current.querySelectorAll("a")];
        const at = stops.indexOf(document.activeElement);
        const next = e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at === stops.length - 1 ? 0 : at + 1);
        e.preventDefault();
        stops[next].focus();
      }
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const close = () => setOpen(false);
    wide.addEventListener("change", close);
    window.addEventListener("keydown", onKey);
    document.documentElement.classList.add("menu-open");
    return () => {
      wide.removeEventListener("change", close);
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("menu-open");
    };
  }, [open]);

  // One underline slides between items, so the change of section is visible.
  useIsoLayoutEffect(() => {
    const place = () => {
      const active = list.current?.querySelector('[aria-current]');
      setMark(active && active.offsetWidth ? { x: active.offsetLeft, w: active.offsetWidth } : null);
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [pathname]);

  return (
    <header data-site-header className="site-header">
      <m.div aria-hidden="true" className="reading-progress" style={{ scaleX: scrollYProgress }} />
      <div className="wrap site-header__row">
        <Link to="/" className="site-header__name">{profile.name}</Link>
        <nav id="site-nav" aria-label="Main" data-open={open} className="site-nav">
          <ul ref={list}>
            {NAV.map((n, i) => (
              <li key={n.to} style={{ "--i": i }}>
                <Link to={n.to} aria-current={within(pathname, n.to) ? "page" : undefined}>{n.label}</Link>
              </li>
            ))}
            {mark && <li aria-hidden="true" className="site-nav__mark" style={{ transform: `translateX(${mark.x}px) scaleX(${mark.w / 100})` }} />}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Link to={overview ? "/" : "/overview"} className="mode-switch">
            <span className="max-sm:hidden">{overview ? "Interactive portfolio" : "Academic overview"}</span>
            <span className="sm:hidden">{overview ? "Portfolio" : "Overview"}</span>
          </Link>
          <button ref={button} type="button" className="menu-button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((v) => !v)}>
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
    </header>
  );
}

/** The step before and the step after this page. A project page brings its own, with a picture. */
function Further({ pathname }) {
  if (projects.some((p) => pathname === `/projects/${p.slug}`)) return null;
  return (
    <nav aria-label="Where to go next" className="further wrap streak">
      {around(pathname).map((s) => <Link key={s.to} to={s.to}><Glass of={s.to} sizes="21rem" /><small>{s.label}</small><strong>{s.title}</strong><span>{s.line}</span></Link>)}
    </nav>
  );
}

function SiteFooter() {
  return (
    <footer data-site-footer className="site-footer">
      <div className="wrap grid gap-8 py-12 text-sm text-muted lg:grid-cols-[1.2fr_2fr_auto]">
        <div>
          <p className="font-serif text-2xl text-ink">{profile.name}</p>
          <p className="mt-1">{profile.role}, {profile.affiliation}</p>
          <p className="mt-3 text-xs text-faint">Last updated <time dateTime={LAST_UPDATED}>{formatDate(LAST_UPDATED)}</time></p>
        </div>
        <ul className="flex flex-wrap content-start gap-x-6 gap-y-1 [&_a]:inline-flex [&_a]:min-h-[32px] [&_a]:items-center" aria-label="Contact">
          <li className="flex flex-wrap items-center gap-3"><a href={mailto("Hello from your portfolio")}>{profile.email}</a><CopyEmail /></li>
          <li><Link to="/contact">Contact form</Link></li>
          <li><a href={profile.links.github} target="_blank" rel="noopener noreferrer">GitHub<span className="sr-only"> (opens in a new tab)</span></a></li>
          <li><a href={profile.links.cvPdf}>Academic CV (PDF)</a></li>
          <li><Link to="/overview">Academic overview</Link></li>
          <li><Link to="/thinking">How I think</Link></li>
          <li><a href={ART_PORTFOLIO} target="_blank" rel="noopener noreferrer">Art portfolio<span className="sr-only"> (opens in a new tab)</span></a></li>
        </ul>
        <p><a href="#main" className="inline-flex min-h-[32px] items-center">Back to top</a></p>
      </div>
    </footer>
  );
}

/** Scroll to the top on navigation, or to the hash target when present. */
function useScrollManagement() {
  const { pathname, hash, key } = useLocation();
  useIsoLayoutEffect(() => {
    // Timers rather than animation frames: while a view transition is being
    // prepared the browser draws nothing, so frame callbacks would not run.
    let timer;
    if (!hash || hash === "#main") {
      window.scrollTo(0, 0);
      // The new page counts as arrived when its placeholder has gone and the picture
      // that the old page turns into can be drawn. transition.jsx sets the longest wait.
      let gone = false;
      const arrived = () => {
        if (gone) return;
        if (document.querySelector("main [aria-busy='true']")) { timer = window.setTimeout(arrived, 8); return; }
        const img = document.querySelector("img.shared-media, .shared-media img");
        const done = () => !gone && transitionSettled();
        if (img?.decode) img.decode().then(done, done);
        else done();
      };
      timer = window.setTimeout(arrived, 8);
      return () => { gone = true; window.clearTimeout(timer); };
    }
    // The target may be on a page that is still loading (pages are lazy), so
    // keep looking for it for a moment before giving up.
    const id = decodeURIComponent(hash.slice(1));
    const started = performance.now();
    const seek = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView();
        transitionSettled();
      } else if (performance.now() - started < 3000) timer = window.setTimeout(seek, 30);
    };
    seek();
    return () => window.clearTimeout(timer);
  }, [pathname, hash, key]);
}

/** The colour of the section being read tints the sky behind it. */
function useAmbient(pathname) {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const glow = document.querySelector(".cosmos i");
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries.filter((x) => x.isIntersecting).pop();
        if (e) glow?.style.setProperty("--ambient", `rgb(${getComputedStyle(e.target).getPropertyValue("--accent")})`);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    const t = window.setTimeout(() => document.querySelectorAll("main [data-accent]").forEach((el) => io.observe(el)), 300);
    return () => {
      window.clearTimeout(t);
      io.disconnect();
      glow?.style.removeProperty("--ambient");
    };
  }, [pathname]);
}

/** Puts the page's world on <html> before it is painted, so a transition carries the colours across. */
function useWorld(pathname) {
  useIsoLayoutEffect(() => {
    const root = document.documentElement;
    const name = worldOf(pathname);
    root.dataset.world = name;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", worlds[name].bar);
  }, [pathname]);
  useEffect(() => {
    const mark = () => document.documentElement.toggleAttribute("data-scrolled", window.scrollY > 24);
    mark();
    window.addEventListener("scroll", mark, { passive: true });
    return () => window.removeEventListener("scroll", mark);
  }, []);
}

export default function Layout() {
  usePageMeta();
  useScrollManagement();
  const { pathname } = useLocation();
  useWorld(pathname);
  useAmbient(pathname);
  const outlet = useOutlet();
  const first = useRef(true);
  useEffect(() => { first.current = false; }, []);
  return (
    <MotionProvider>
      <div aria-hidden="true" className="cosmos"><i /></div>
      <a href="#main" className="sr-only z-50 rounded-md bg-champagne px-4 py-2 text-canvas focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <SiteHeader />
      <main id="main" tabIndex={-1} data-page={pathname} className="focus:outline-none">
        {/* Keyed so each page starts fresh. The fade is only for browsers without view transitions (layout.css). */}
        <div key={pathname} className={first.current ? undefined : "page-in"}>{outlet}</div>
      </main>
      <Further pathname={pathname} />
      <SiteFooter />
    </MotionProvider>
  );
}


