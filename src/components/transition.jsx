import { forwardRef, useCallback } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { preloadRoute } from "../routes";

/*
 * Page transitions, built on the browser's View Transitions API.
 *
 * The link's page is fetched first (usually already done on hover), the URL and
 * the page change together, and the browser animates between the two pictures.
 * Without the API, or with reduced motion, links behave exactly like ordinary
 * router links. Back and forward always use plain navigation.
 *
 * An element marked data-shared inside the link becomes the new page's
 * .shared-media, so a project's picture grows into its case study.
 */
let settle = null;

/** The homepage and the Relevia study are pages of their own, outside the router. */
export const standsAlone = (to) => /^\/(research\/(relevia|diffusion)|projects\/(wayletter|phycode))?([?#]|$)/.test(String(to));

/** Called by the layout once the new route is in the document and scrolled into place. */
export const transitionSettled = () => {
  settle?.();
  settle = null;
};

export function useTransitionNavigate() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    async (to, { shared, ...options } = {}) => {
      if (standsAlone(to)) return window.location.assign(to);
      const target = String(to).split(/[?#]/)[0] || pathname;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || calm || target === pathname) return navigate(to, options);
      // A page that fails to load still navigates; the router then shows its own state.
      await Promise.race([preloadRoute(to).catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
      if (shared) shared.style.viewTransitionName = "shared-media";
      const transition = document.startViewTransition(
        () =>
          new Promise((done) => {
            settle = done;
            setTimeout(done, 450); // never hold the page for long
            navigate(to, options);
          }),
      );
      transition.ready.catch(() => {});
      transition.finished.finally(() => { if (shared) shared.style.viewTransitionName = ""; }).catch(() => {});
      return undefined;
    },
    [navigate, pathname],
  );
}

/** Drop-in replacement for the router's Link. */
export const Link = forwardRef(function Link({ to, onClick, replace, state, ...rest }, ref) {
  const go = useTransitionNavigate();
  if (standsAlone(to)) return <a ref={ref} href={to} onClick={onClick} {...rest} />;
  const warm = () => void preloadRoute(to).catch(() => {});
  return (
    <RouterLink
      ref={ref}
      to={to}
      replace={replace}
      state={state}
      onPointerEnter={warm}
      onFocus={warm}
      onClick={(e) => {
        onClick?.(e);
        const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
        if (e.defaultPrevented || !plain || rest.target === "_blank" || !document.startViewTransition) return;
        e.preventDefault();
        go(to, { replace, state, shared: e.currentTarget.querySelector("[data-shared]") });
      }}
      {...rest}
    />
  );
});
