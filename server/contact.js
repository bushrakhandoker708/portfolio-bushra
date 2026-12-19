import { createHash } from "node:crypto";

const INBOX = "bushrakhandoker2@gmail.com";
const MAX_BYTES = 16_384;
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function readBody(req) {
  if (Number(req.headers["content-length"]) > MAX_BYTES) throw new Error("too_large");
  if (req.body !== undefined) {
    const raw = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(raw) > MAX_BYTES) throw new Error("too_large");
    return JSON.parse(raw);
  }
  let length = 0;
  const chunks = [];
  for await (const chunk of req) {
    const bytes = Buffer.from(chunk);
    length += bytes.length;
    if (length > MAX_BYTES) throw new Error("too_large");
    chunks.push(bytes);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function createContactHandler({ env = process.env, fetchImpl = fetch, now = Date.now } = {}) {
  // Best-effort per-instance throttling; production can additionally use the host firewall.
  const attempts = new Map();
  return async function contact(req, res) {
    const send = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
      res.end(JSON.stringify(body));
    };
    if (req.method !== "POST") { res.setHeader("Allow", "POST"); return send(405, { error: "Use the contact form to send a message." }); }
    const origins = new Set(["https://portfolio-bushra-khandoker.vercel.app", env.CONTACT_ORIGIN, env.VERCEL_URL && `https://${env.VERCEL_URL}`, env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`].filter(Boolean));
    if (env.NODE_ENV !== "production") [4173, 4174, 5173].forEach((port) => { origins.add(`http://localhost:${port}`); origins.add(`http://127.0.0.1:${port}`); });
    if (!origins.has(req.headers.origin)) return send(403, { error: "Please send your message from the portfolio contact page." });
    if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? "")) return send(415, { error: "Please use the contact form." });

    let data;
    try { data = await readBody(req); }
    catch (error) { return send(error.message === "too_large" ? 413 : 400, { error: "The message could not be read. Please check its length and try again." }); }
    if (!data || typeof data !== "object" || Array.isArray(data)) return send(400, { error: "Please check your message." });
    if (data.website) return send(400, { error: "The message could not be submitted." });
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim() : "";
    const message = typeof data.message === "string" ? data.message.trim() : "";
    if (name.length > 100 || [...name].some(c => c.charCodeAt(0) < 32)) return send(400, { error: "Please keep your name to one line, up to 100 characters." });
    if (email.length > 254 || !EMAIL.test(email)) return send(400, { error: "Please enter a valid email address." });
    if (message.length < 10 || message.length > 5000 || [...message].some(c => c.charCodeAt(0) < 32 && !"\t\n\r".includes(c))) return send(400, { error: "Please write a message between 10 and 5,000 characters." });
    if (!UUID.test(data.requestId ?? "")) return send(400, { error: "Please refresh the page and try again." });

    const key = env.RESEND_API_KEY;
    const from = env.CONTACT_FROM || env.RESEND_FROM_EMAIL || env.RESEND_FROM || "Portfolio <onboarding@resend.dev>"; // Resend's shared sender, which only delivers to the account owner's address
    if (!key) return send(503, { error: "The form can’t send messages at the moment. Your message is ready to send from your own email instead." });
    const ip = String(req.headers["x-vercel-forwarded-for"] || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0];
    const bucket = createHash("sha256").update(ip).digest("hex");
    const time = now();
    for (const [id, entry] of attempts) if (entry.until <= time) attempts.delete(id);
    const entry = attempts.get(bucket) ?? { count: 0, until: time + 15 * 60_000 };
    if (entry.count >= 5 || attempts.size >= 2000) { res.setHeader("Retry-After", "900"); return send(429, { error: "Please wait before sending another message, or email me directly." }); }
    entry.count += 1;
    attempts.set(bucket, entry);

    const payload = { from, to: [INBOX], reply_to: email, subject: "New message from Bushra’s portfolio", text: `From: ${name || "Portfolio visitor"}\nEmail: ${email}\n\n${message}` };
    const idempotency = createHash("sha256").update(`${data.requestId}:${JSON.stringify(payload)}`).digest("hex");
    try {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `portfolio/${idempotency}` },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12_000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.id) return send(502, { error: "Your message wasn’t sent. Please try again, or email me directly." });
      return send(200, { ok: true });
    } catch {
      return send(502, { error: "Delivery could not be confirmed. Please retry the same message, or email me directly." });
    }
  };
}

export default createContactHandler();
