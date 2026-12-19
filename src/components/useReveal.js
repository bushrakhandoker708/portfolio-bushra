import { useEffect, useRef } from "react";

/*
 * Scroll reveals that cannot hide content for good. Markup is always visible:
 * in the static HTML, without JavaScript, and when printed. Only once the page
 * is running, and only for something still below the fold, is an element marked
 * "waiting" (src/styles/index.css fades it). It is released when it comes near
 * the screen, when it is passed, when anything inside takes focus, or as soon
 * as the visitor jumps past it.
 */
let observer;
const release = (el) => {
  el.removeAttribute("data-waiting");
  observer?.unobserve(el);
};
const watch = (el) => {
  observer ??= new IntersectionObserver(
    // The root reaches far above the screen, so a section jumped over counts as seen.
    (entries) => entries.forEach((e) => e.isIntersecting && release(e.target)),
    { rootMargin: "100000px 0px -6% 0px" },
  );
  observer.observe(el);
};

export function useReveal(delay = 0) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    // A part the browser has not laid out yet cannot be watched, so it simply stays visible.
    if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true })) return undefined;
    if (el.getBoundingClientRect().top < window.innerHeight) return undefined;
    el.setAttribute("data-waiting", "");
    if (delay) el.style.transitionDelay = `${delay}ms`;
    const show = () => release(el);
    el.addEventListener("focusin", show, { once: true });
    watch(el);
    return () => {
      release(el);
      el.removeEventListener("focusin", show);
    };
  }, [delay]);
  return ref;
}
