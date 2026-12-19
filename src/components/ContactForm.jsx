import { useRef, useState } from "react";
import { m } from "framer-motion";
import { mailto } from "./Contact";
import { MediaReveal } from "./MediaMotion";

/** The same message as an email draft, for when the site can’t send it. */
const draft = ({ name, message }) => `${mailto()}?subject=${encodeURIComponent("Message from your portfolio")}&body=${encodeURIComponent(`Hi Bushra,\n\n${message}${name ? `\n\n${name}` : ""}`)}`;

/** The message form used on the contact page and at the end of the homepage. Sends through /api/contact. */
export default function ContactForm({ as: Heading = "h2" }) {
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [length, setLength] = useState(0);
  const submission = useRef(null);
  const status = useRef(null);

  const submit = async (event) => {
    event.preventDefault();
    if (state === "sending") return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const fingerprint = JSON.stringify(fields);
    if (submission.current?.fingerprint !== fingerprint) submission.current = { fingerprint, id: crypto.randomUUID() };
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fields, requestId: submission.current.id }), signal: AbortSignal.timeout(18_000) });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw new Error(result.error || "Your message wasn’t sent. Please try again or email me directly.");
      setState("sent");
      form.reset();
      setLength(0);
      submission.current = null;
    } catch (failure) {
      setState("error");
      setEmail(draft(fields));
      setError(failure.name === "TimeoutError" || failure instanceof TypeError ? "Delivery could not be confirmed. Your message is still here; you can try again or email me directly." : failure.message);
    }
    requestAnimationFrame(() => status.current?.focus());
  };

  return (
    <MediaReveal className="letter-sheet" data-state={state}>
      {state === "sent" ? <m.div initial={{ opacity: 0, rotateX: -70 }} animate={{ opacity: 1, rotateX: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.75, 0.2, 1] }} className="letter-sent">
        <span className="wax" aria-hidden="true">B</span>
        <div ref={status} role="status" tabIndex={-1}><p>Message sent</p><Heading>Thank you for getting in touch.</Heading><p>I’ll reply to the email address you provided.</p></div>
        <button type="button" className="letter-again" onClick={() => setState("idle")}>Write another message</button>
      </m.div> : <form onSubmit={submit} aria-busy={state === "sending"}>
        <Heading>Dear Bushra,</Heading>
        <label htmlFor="contact-message" className="letter-label">Message</label>
        <textarea id="contact-message" name="message" rows={7} required minLength={10} maxLength={5000} disabled={state === "sending"} aria-describedby="message-length" onChange={(event) => setLength(event.target.value.length)} />
        <p id="message-length" className="letter-count">{length.toLocaleString("en-GB")} / 5,000 characters</p>
        <div className="letter-from">
          <label htmlFor="contact-name">Your name <span>(optional)</span><input id="contact-name" name="name" autoComplete="name" maxLength={100} disabled={state === "sending"} /></label>
          <label htmlFor="contact-email">Your email address<input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} disabled={state === "sending"} /></label>
          <div hidden aria-hidden="true"><label htmlFor="contact-website">Leave this field empty<input id="contact-website" name="website" tabIndex={-1} autoComplete="off" /></label></div>
        </div>
        {error && <div ref={status} tabIndex={-1} role="alert" className="letter-error"><p>{error}</p><a href={email}>Open it in your email app</a></div>}
        <div className="letter-end">
          <button type="submit" className="letter-send" disabled={state === "sending"}><span className="wax" aria-hidden="true">B</span>{state === "sending" ? "Sending…" : "Send message"}</button>
          <p>It goes to my inbox with your address, so I can reply.</p>
        </div>
      </form>}
    </MediaReveal>
  );
}
