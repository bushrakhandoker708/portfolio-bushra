import { loadEnv } from "vite";

// Server-side only. Never use a VITE_ prefix for mail credentials.
export function loadMailEnv(mode = "development") {
  const values = loadEnv(mode, process.cwd(), "");
  for (const key of ["RESEND_API_KEY", "CONTACT_FROM", "RESEND_FROM_EMAIL", "RESEND_FROM", "CONTACT_ORIGIN"]) {
    if (!process.env[key] && values[key]) process.env[key] = values[key];
  }
}
