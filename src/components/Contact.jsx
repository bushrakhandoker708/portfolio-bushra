import { useEffect, useRef, useState } from "react";
import { Link } from "./transition";

import { profile } from "../data/profile";

export const mailto = (subject = "") =>
  `mailto:${profile.email}${subject ? `?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent("Hi Bushra,\n\n")}` : ""}`;

/** Copies the address; falls back to selecting it when the Clipboard API is unavailable. */
export function CopyEmail({ className = "" }) {
  const [state, setState] = useState("idle"); // idle | copied | select
  const field = useRef(null);
  const timer = useRef();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setState("copied");
    } catch {
      setState("select");
      window.setTimeout(() => field.current?.select(), 0);
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2500);
  };

  return (
    <span className={`inline-flex flex-wrap items-center gap-2 ${className}`}>
      <button type="button" onClick={copy} className="btn btn-quiet min-h-[36px] px-4 py-1 text-sm">
        {state === "copied" ? "Copied ✓" : "Copy email"}
      </button>
      {state === "select" && (
        <input
          ref={field}
          readOnly
          value={profile.email}
          aria-label="Email address, selected for copying"
          className="rounded-md border border-ink/15 bg-surface px-2 py-1 text-sm text-ink"
        />
      )}
      <span role="status" className="sr-only">
        {state === "copied" ? "Email address copied" : ""}
      </span>
    </span>
  );
}

/** Direct contact links without a form or topic picker. */
export function ContactCard() {
  return (
    <div className="max-w-3xl">
      <p className="text-muted">I welcome conversations about postgraduate study, research and software roles. You can reach me by email or explore my work on GitHub.</p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Link to="/contact" className="btn btn-primary">Send a message</Link>
        <a href={mailto()}>{profile.email}</a>
        <CopyEmail />
        <a href={profile.links.github} target="_blank" rel="noopener noreferrer">GitHub<span className="sr-only"> (opens in a new tab)</span></a>
      </div>
    </div>
  );
}
