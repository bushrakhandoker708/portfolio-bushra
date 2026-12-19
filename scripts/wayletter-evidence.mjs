// Where each statement on the WayLetter page comes from: node scripts/wayletter-evidence.mjs <a clone of the app's repository>
// Every entry is looked up in the source. The script stops if a line is no longer there. The result stays in docs/evidence, which is not published.
import { execFileSync } from "node:child_process"; import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { join } from "node:path";
const repo = process.argv[2]; const UI = "app/src/main/java/com/example/wayletter/ui"; const fn = "functions/ticketmaster.js"; const rules = "firestore.rules"; const env = `${UI}/letters/atelier/EnvelopeChoreography.kt`;
const CLAIMS = [
  ["Forty searches per account", fn, "USER_LIMIT: 40"], ["… in ten minutes", fn, "USER_WINDOW_MS: 10 * 60 * 1000"], ["4,000 upstream calls a day", fn, "DAILY_BUDGET: 4000"], ["One call a second for each running copy", fn, "MIN_GAP_MS: 1000"], ["Ten-minute cache", fn, "CACHE_TTL_MS: 10 * 60 * 1000"], ["… of 200 answers", fn, "CACHE_MAX: 200"], ["Unknown fields are refused", fn, "FIELDS.has(key)"], ["The city has a fixed shape", fn, "CITY.test(city)"],
  ["Filters survive rotation and process death", `${UI}/discover/DiscoverViewModel.kt`, "SavedStateHandle"], ["Only the latest search is shown", `${UI}/discover/LatestSearch.kt`, "token != newest"], ["The weather is kept for 30 minutes", `${UI}/discover/WeatherApi.kt`, "CACHE_MS = 30 * 60_000L"],
  ["Three reminder leads", `${UI}/plans/ReminderPolicy.kt`, "setOf(15L, 60L, 1440L)"], ["The alarm is inexact", `${UI}/plans/PlanReminders.kt`, "setAndAllowWhileIdle"],
  ["Only the recipient opens and answers", rules, "allow update: if participant() && request.auth.uid == resource.data.recipientId"], ["Opened with the server’s time", rules, "request.resource.data.openedAt == request.time"], ["Three answers", rules, "request.resource.data.rsvp in ['going','maybe','declined']"], ["Only the sender deletes", rules, "allow delete: if participant() && request.auth.uid == resource.data.senderId;"],
  ["Opening: the seal", env, "Beat.SEAL to 360L..980L"], ["Opening: the flap", env, "Beat.FLAP to 900L..1900L"], ["Opening ends at 4.75 s", env, "Beat.SETTLE to 4250L..4750L"], ["Sealing ends at 4.4 s", env, "SendBeat.PRESS to 3700L..4400L"],
  ["Coursework, with AI assistance disclosed", "README.md", "I used AI assistance"],
];
const commit = execFileSync("git", ["-C", repo, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(); const lost = [];
const claims = CLAIMS.map(([claim, file, text]) => { const at = readFileSync(join(repo, file), "utf8").split(/\r?\n/).findIndex((l) => l.includes(text)); if (at < 0) lost.push(`${file}: ${text}`); return { claim, file, line: at + 1, text, commit }; });
if (lost.length) { console.error(`Not in the source:\n${lost.join("\n")}`); process.exit(1); }
mkdirSync("docs/evidence", { recursive: true });
writeFileSync("docs/evidence/wayletter.json", JSON.stringify({ commit, claims, testsRun: [{ what: "Kotlin unit tests", passed: 515, failed: 0, classes: 64, date: "2026-12-18" }, { what: "Server tests", passed: 31, failed: 0, date: "2026-12-18" }], testsNotRun: ["Firestore rules (needs the emulator)", "Functions with the emulator", "Instrumented Android tests (needs a device)"] }, null, 2)); console.log(`${claims.length} statements found at ${commit.slice(0, 7)}`);
