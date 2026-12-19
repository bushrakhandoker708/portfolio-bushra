/*
 * WayLetter, as its source says it is. Everything the page states about the app comes from here, and every
 * entry names the file it was read from. The rules that the page lets a visitor try (reminders, search
 * checks, who may change a letter, stamp placement) are the app's rules written again in JavaScript,
 * and src/tests/wayletter.test.js holds them to the same cases.
 */
export const COMMITS = ["b0200346dcb68bfa097d6451bb204dc094d1eaa9", "f9b48720909b266c9bcc3e473d7eb9188486f03a"];
const UI = "app/src/main/java/com/example/wayletter/ui";

/* ---- A city to open. The venues and events are invented for this page. ---- */
export const CATEGORIES = ["All", "Music", "Arts & Theatre", "Sports"];
export const CITIES = {
  bath: { name: "Bath", water: 0.2, events: [["jazz", "A small jazz evening", "The Corn Room", "Music", "Fri 12 Mar", "19:30", -0.62, 0.3], ["print", "Print and ink fair", "Pump Yard Hall", "Arts & Theatre", "Sat 13 Mar", "11:00", 0.08, 0.52], ["run", "Sunrise river run", "Weir Steps", "Sports", "Sun 14 Mar", "07:15", 0.6, 0.26]] },
  cambridge: { name: "Cambridge", water: -0.15, events: [["choir", "Choir by candlelight", "St Alder’s", "Music", "Thu 18 Mar", "18:00", 0.55, 0.36], ["puppet", "A night of paper puppets", "Loft Theatre", "Arts & Theatre", "Fri 19 Mar", "19:00", -0.5, 0.5], ["punt", "Beginners’ punt race", "Mill Landing", "Sports", "Sat 20 Mar", "10:30", -0.05, 0.22]] },
  bristol: { name: "Bristol", water: 0.05, events: [["brass", "Brass on the harbour", "Slip 9", "Music", "Wed 24 Mar", "20:00", -0.35, 0.24], ["mural", "Mural walk", "Canvas Lane", "Arts & Theatre", "Sat 27 Mar", "14:00", 0.58, 0.5], ["climb", "Open climbing night", "The Old Foundry", "Sports", "Mon 22 Mar", "18:30", 0.12, 0.4]] },
};
Object.values(CITIES).forEach((c) => { c.events = c.events.map(([id, title, venue, kind, day, time, x, y]) => ({ id, title, venue, kind, day, time, x, y, city: c.name })); });
export const shown = (city, kind) => CITIES[city].events.filter((e) => kind === "All" || e.kind === kind);

/* ---- Search: functions/ticketmaster.js, SearchRules.kt. ---- */
const CITY = /^[\p{L}][\p{L} .'-]{0,59}$/u; const WORDS = /^[\p{L}\p{M}\p{N} .,'&!?:/()#+"-]{1,100}$/u; const CONTROL = /[\p{Cc}\p{Zl}\p{Zp}]/u;
export const clean = (v) => String(v ?? "").replace(/[\u2018\u2019]/g, "'").replace(/\p{Zs}+/gu, " ").replace(/^ +| +$/g, "");
/** Checks a search as the server does: null when it may go on, otherwise the field that stopped it. */
export function refuse(city, words = "") { const c = clean(city); const w = clean(words); if (CONTROL.test(c) || !CITY.test(c)) return "city"; if (w && (CONTROL.test(w) || !WORDS.test(w))) return "words"; return null; }
export const SEARCH = [
  { id: "screen", name: "The search screen", does: "Takes the city, the words, a category and the dates, and shows whatever state the search is in.", goes: "Filters in, a list of events or one clear message out.", why: "Each filter can be removed on its own, so one wrong choice never costs the rest.", file: `${UI}/discover/DiscoverFragment.kt` },
  { id: "model", name: "View model", does: "Keeps the filters and the results while the screen is rebuilt, for example when the phone is turned.", goes: "Saved filters in, loading, results or a problem out.", why: "SavedStateHandle keeps the five filters, so a search survives rotation and process death.", file: `${UI}/discover/DiscoverViewModel.kt` },
  { id: "latest", name: "Only the latest search", does: "Numbers every search. An answer is used only if nothing newer has started.", goes: "A query in, its answer or silence out.", why: "Without it, a slow answer for Bath could land on top of a newer one for Bristol.", file: `${UI}/discover/LatestSearch.kt`, code: "val token = ++newest\nrunning = true\nbackground(Runnable {\n    if (token != newest) return@Runnable\n    val result = runCatching { fetch(query, page) }\n    foreground(Runnable {\n        if (token != newest) return@Runnable\n        running = false\n        done(result)\n    })\n})" },
  { id: "api", name: "Request from the phone", does: "Checks for a network and a signed-in account, then calls one Cloud Function.", goes: "City, words, category, dates and page in, events or a named problem out.", why: "There is no Ticketmaster key in the app, and no way round the function.", file: `${UI}/discover/DiscoverApi.kt`, code: "if (!online()) {\n    throw DiscoverException(DiscoverProblem.OFFLINE)\n}" },
  { id: "gate", name: "Cloud Function", does: "Checks the account, the shape of the request and its limits. It answers from a ten-minute cache when it can.", goes: "Six permitted fields in, events and a page count out. Anything else is refused.", why: "The key stays on the server. Limits: 40 searches per account in ten minutes, 4,000 upstream calls a day.", file: "functions/ticketmaster.js", code: "for (const key of Object.keys(data)) {\n  if (!FIELDS.has(key)) throw bad();\n}\n…\nif (!city || !CITY.test(city)) throw bad();" },
  { id: "source", name: "Ticketmaster", does: "Answers one request with events in Great Britain.", goes: "A checked query in, public event listings out.", why: "One call a second for each running copy, with an eight-second limit, keeps the app inside the service’s quota.", file: "functions/ticketmaster.js" },
];
/** What can happen: how far the request gets, whether it comes back, and what the app says. */
export const CASES = {
  found: { name: "Events are found", far: 5, says: "The events come back through the function, which keeps only what the app needs. The list appears.", sure: "" },
  none: { name: "Nothing matches", far: 5, says: "“No events found. Tap the filter button beside the search to try another city, category or dates.”", sure: "" },
  late: { name: "A newer search starts", far: 5, stop: 2, says: "The old answer arrives, its number is no longer the newest, and it is dropped. Only the newer search may change the screen.", sure: "" },
  offline: { name: "No connection", far: 3, stop: 3, says: "“Could not reach event search. Check your connection and try again.”", sure: "The request never leaves the phone. The app watches for the connection and tries again when it returns." },
  invalid: { name: "The search isn’t valid", far: 4, stop: 4, says: "“That search isn't valid. Change the city, words or dates and try again.”", sure: "The server refuses before it spends any of the quota." },
  denied: { name: "Location refused", far: 5, says: "Location is only an offer. Without it, the visitor picks a city from the list and the search runs the same way.", sure: "Only foreground location is asked for." },
  slow: { name: "The event service fails", far: 5, stop: 5, says: "“Event search isn't answering right now. Try again in a minute.”", sure: "The function turns every upstream failure into a general code, and never passes on the key or the address." },
};

/* ---- Reminders: ReminderPolicy.kt, PlanReminders.kt. ---- */
export const LEADS = [15, 60, 1440];
export const toMinutes = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
export const clock = (min) => { const m = ((min % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
/** When the reminder is aimed at, in milliseconds, or null when the lead is not one of the three. */
export const trigger = (start, minutes) => (LEADS.includes(minutes) && start > minutes * 60000 ? start - minutes * 60000 : null);
/** A reminder may be late. It is never early, and never after the start. */
export const due = (start, minutes, now) => { const t = trigger(start, minutes); return t !== null && now >= t && now < start; };
export const RECORDED = { title: "Sunday Soul Sessions", venue: "Boisdale, Canary Wharf", day: "Sun 6 Dec 2026", official: "12:30", mine: "10:37", lead: 15 };

/* ---- Letters: AtelierTheme.kt, EnvelopeChoreography.kt, firestore.rules. ---- */
export const PAPERS = {
  heritage: { name: "Heritage", line: "Cream paper, a burgundy lining and a red seal", envelope: "#EEE3C9", inside: "#C9B892", liner: "#5A1824", linerInk: "#B89157", paper: "#F8F1E1", ink: "#2A1F17", wax: "#7A1A29", mark: "lighthouse" },
  botanical: { name: "Botanical", line: "Sage paper with ferns and a pale seal", envelope: "#CFD6BE", inside: "#A4AE90", liner: "#F1EAD6", linerInk: "#6B8A5E", paper: "#F5F5EA", ink: "#1F2A22", wax: "#D8CBA4", mark: "sprig" },
  celestial: { name: "Celestial", line: "Navy paper with stars and a gold seal", envelope: "#2C3554", inside: "#1E2540", liner: "#1A2040", linerInk: "#D8B96E", paper: "#F1F2F3", ink: "#1C2036", wax: "#9A7B3C", mark: "moon" },
  wanderlust: { name: "Wanderlust", line: "Kraft paper with map contours and an orange seal", envelope: "#D9C29A", inside: "#AD936A", liner: "#2F5D62", linerInk: "#E3D6B4", paper: "#F6ECD8", ink: "#2B2620", wax: "#A9502B", mark: "peaks" },
};
/** The app’s own timings, in milliseconds: one window and one curve for each movement. */
export const OPENING = { lift: [0, 520, 0.2, 0, 0, 1], seal: [360, 980, 0, 0, 1, 1], flap: [900, 1900, 0.45, 0, 0.2, 1], rise: [1760, 2760, 0.35, 0, 0.15, 1], present: [2760, 3520, 0.4, 0, 0.1, 1], away: [2760, 3420, 0.45, 0, 0.9, 0.6], top: [3340, 3990, 0.5, 0, 0.15, 1], bottom: [3700, 4350, 0.5, 0, 0.15, 1], settle: [4250, 4750, 0.25, 0, 0.1, 1] };
const S = [0.45, 0, 0.25, 1];
export const SEALING = { pick: [0, 300, ...S], bottom: [150, 800, ...S], top: [600, 1250, ...S], back: [900, 1600, ...S], carry: [1250, 2000, ...S], sink: [2000, 2850, ...S], close: [2750, 3600, ...S], lower: [3450, 3900, ...S], press: [3700, 4400, ...S] };
const cubic = (u, a, b) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3;
export function bezier(x1, y1, x2, y2, t) { if (t <= 0) return 0; if (t >= 1) return 1; let lo = 0; let hi = 1; let u = t; for (let i = 0; i < 24; i += 1) { const x = cubic(u, x1, x2); if (Math.abs(x - t) < 1e-5) break; if (x < t) lo = u; else hi = u; u = (lo + hi) / 2; } return cubic(u, y1, y2); }
export const beat = (set, name, ms) => { const [a, b, ...c] = set[name]; return bezier(...c, Math.min(1, Math.max(0, (ms - a) / (b - a)))); };
export const lasts = (set) => Math.max(...Object.values(set).map((w) => w[1]));

/** Who may do what with a letter already sent, as firestore.rules decides it. */
export const PEOPLE = [["sender", "The sender"], ["recipient", "The recipient"], ["stranger", "Anybody else"]];
export const TRIES = [["read", "Read it"], ["edit", "Change the words"], ["open", "Mark it as opened"], ["answer", "Answer the invitation"], ["late", "Answer after it has started"], ["delete", "Delete it for both"]];
export function may(who, what) {
  if (who === "stranger") return { ok: false, why: "Only the two people in the friendship can reach its letters.", rule: "allow read: if participant();" };
  if (what === "read") return { ok: true, why: "Both people in the friendship may read it.", rule: "allow read: if participant();" };
  if (what === "delete") return who === "sender" ? { ok: true, why: "The person who sent a letter may take it back.", rule: "allow delete: if participant()\n  && request.auth.uid == resource.data.senderId;" } : { ok: false, why: "The recipient can hide a letter for themselves, not remove it for both.", rule: "allow delete: if participant()\n  && request.auth.uid == resource.data.senderId;" };
  const fields = "affectedKeys().hasOnly(['openedAt','rsvp'])";
  if (what === "edit") return { ok: false, why: "A letter is never edited, by either person. Only two of its fields can ever change.", rule: fields };
  if (who === "sender") return { ok: false, why: "Opening and answering belong to the recipient alone.", rule: "allow update: if participant()\n  && request.auth.uid == resource.data.recipientId" };
  if (what === "late") return { ok: false, why: "Answers close when the event starts. The server works that out from the event’s own date.", rule: "eventStart(e) > request.time" };
  return what === "open" ? { ok: true, why: "Once, and with the server’s time.", rule: "request.resource.data.openedAt == request.time" } : { ok: true, why: "Going, maybe or declined, until the event starts.", rule: "request.resource.data.rsvp in ['going','maybe','declined']" };
}

/** What happens after Send. From and to are lanes. */
export const LANES = ["Sender’s phone", "Firestore and its rules", "Cloud Function", "Recipient’s phone"];
export const POST = [
  { from: 0, to: 1, short: "Write the letter", text: "One transaction reads the friendship and both profiles, then writes the letter under an identifier chosen beforehand. A repeated attempt finds the same letter, so a shaky connection doesn’t send it twice.", file: `${UI}/circle/CircleRepository.kt` },
  { from: 1, to: 1, short: "Check it", text: "The rules allow it only if the friendship is accepted, the sender is who they say they are, both names match their profiles and the event has not started. Otherwise nothing is stored.", file: "firestore.rules" },
  { from: 1, to: 2, short: "A letter was created", text: "Creating the document starts a function. It checks the friendship again before it tells anyone.", file: "functions/index.js" },
  { from: 2, to: 3, short: "Four identifiers, no words", text: "The message holds identifiers and a time. The words of the letter never pass through the notification service.", file: "functions/index.js" },
  { from: 3, to: 1, short: "Fetch the letter", text: "The phone reads the letter itself, under the recipient’s own permission. If the message never came, a check about every 15 minutes finds the letter.", file: `${UI}/circle/CirclePush.kt` },
  { from: 3, to: 1, short: "Opened, and an answer", text: "Opening writes the server’s time. An answer changes one field. The rules let the recipient change nothing else.", file: "firestore.rules" },
  { from: 1, to: 0, short: "The sender’s screen changes", text: "The sender’s screen is listening to the letter, so the answer appears without a refresh. The listener stops when the screen closes.", file: `${UI}/letters/LetterReadFragment.kt` },
];

/* ---- The passport: JourneyRules.kt, PassportStickers.kt. ---- */
export const STAMPS = [["first_day", "First steps", "Open WayLetter for the first time."], ["streak_3", "Three days running", "Come back three days in a row."], ["streak_7", "A week of stories", "Come back seven days in a row."], ["streak_30", "Part of the city", "Come back thirty days in a row."], ["perfect_1", "A perfect day", "Finish all three of the day’s quests."], ["perfect_7", "Seven perfect days", "Have seven perfect days."], ["area_1", "Explorer", "Unlock your first area of the city."], ["area_5", "Wanderer", "Unlock five areas."], ["area_15", "Cartographer", "Unlock fifteen areas."], ["letter_1", "First letter", "Send a letter to someone in your Circle."], ["letter_10", "Pen pal", "Send ten letters."], ["place_left_1", "Hidden treasure", "Leave a letter at a place."], ["place_opened_1", "Treasure hunter", "Open a letter by reaching its place."], ["plans_1", "City discovery", "Add an event to My Plans."], ["outings_3", "Journey", "Plan an outing on three different days."], ["circle_3", "Circle time", "Have three friends in your Circle."], ["host_1", "Special event", "Host a gathering."], ["keepsake_1", "First keepsake", "Keep a memory of an event you planned."], ["kept_photo", "Photo walk", "Keep a photo from an event."], ["kept_music", "Live event", "Keep a memory of a music event."], ["kept_arts", "Art & creativity", "Keep a memory of an arts, theatre or film event."], ["kept_food", "Café trail", "Keep a memory of a food or café outing."], ["kept_learning", "Book club", "Keep a memory of a book club, talk or workshop."], ["kept_community", "Volunteer", "Keep a memory of a community or volunteering event."], ["kept_festival", "Festival", "Keep a memory of a festival or fair."], ["kept_winter", "Winter event", "Keep a memory of an event in December, January or February."], ["kept_historic", "Historic site", "Keep a memory of an event at a castle, museum or historic place."], ["kept_nature", "Nature escape", "Keep a memory of an event in a park, garden or the countryside."], ["kept_stars", "Stargazing", "Keep a memory of a night-sky or astronomy event."], ["kept_picnic", "Picnic", "Keep a memory of a picnic."]].map(([id, name, how], i) => ({ id, name, how, i }));
export const SPAN = 1000; export const TILT = 45;
const within = (v, a, b) => Math.min(b, Math.max(a, v));
/** A stamp on the page: across and down from 0 to 1000, turned at most 45 degrees either way. */
export const settle = (s) => ({ id: s.id, x: Math.round(within(s.x, 0, SPAN)), y: Math.round(within(s.y, 0, SPAN)), r: Math.round(within(s.r, -TILT, TILT)) });
/** Reads saved stamps back: unknown names, broken numbers and repeats are left out. */
export function readPage(raw) { const seen = new Set(); return (Array.isArray(raw) ? raw : []).filter((s) => s && STAMPS.some((m) => m.id === s.id) && [s.x, s.y, s.r].every(Number.isFinite) && !seen.has(s.id) && seen.add(s.id)).slice(0, 30).map(settle); }

/* ---- Where each job lives. ---- */
export const LAYERS = [
  { id: "screens", name: "What people see", parts: [["discover", "Discover", `${UI}/discover`], ["plans", "My Plans", `${UI}/plans`], ["letters", "Letters", `${UI}/letters`], ["passport", "Passport", `${UI}/journey`]], text: "Two activities, for signing in and for everything after. Inside the second, fragments and one navigation graph. Screens are XML layouts, mostly through view binding, with some findViewById left over." },
  { id: "logic", name: "State and rules", parts: [["models", "View models", `${UI}/discover/DiscoverViewModel.kt`], ["rules", "Rules in plain Kotlin", `${UI}/plans/ReminderPolicy.kt`], ["motion", "Letter timings", `${UI}/letters/atelier/EnvelopeChoreography.kt`]], text: "Screens with a lot to remember have a view model. Decisions such as when a reminder is due are plain Kotlin with no Android in them, so unit tests can reach them." },
  { id: "data", name: "Reading and writing", parts: [["repos", "Repositories", `${UI}/circle/CircleRepository.kt`], ["search", "Event requests", `${UI}/discover/DiscoverApi.kt`], ["alarms", "Alarm and worker", `${UI}/plans/PlanReminders.kt`]], text: "Objects and small classes that talk to Firebase and to the phone’s own services. Some screens still reach Firebase directly, so this is a mixed design and not a strict pattern." },
  { id: "backend", name: "Firebase", parts: [["auth", "Authentication", "firestore.rules"], ["store", "Firestore and rules", "firestore.rules"], ["functions", "Cloud Functions", "functions/index.js"], ["photos", "Photo storage", "storage.rules"]], text: "The phone asks, the rules decide. Whatever the app promises about privacy has to hold here, because a changed app could ask for anything." },
  { id: "outside", name: "Services by others", parts: [["tickets", "Ticketmaster", "functions/ticketmaster.js"], ["weather", "Open-Meteo", `${UI}/discover/WeatherApi.kt`], ["maps", "Google Maps", `${UI}/discover/DiscoverMapFragment.kt`], ["push", "Cloud Messaging", "functions/index.js"]], text: "Event search goes through my function because it needs a secret key. The weather service needs no key, so the phone asks it directly." },
];
export const JOURNEYS = {
  discover: { name: "Discover an event", path: ["discover", "models", "search", "functions", "tickets"], text: "The screen hands the filters to its view model. The request checks the connection and the account, and the function asks Ticketmaster." },
  remind: { name: "Schedule a reminder", path: ["plans", "store", "rules", "alarms"], text: "The plan is saved first. The rule works out the moment, and both an alarm and a background worker are set for it. Whichever wakes first posts the one notification." },
  letter: { name: "Send an invitation", path: ["letters", "motion", "repos", "store", "functions", "push"], text: "The letter is folded and sealed on the screen. The envelope leaves only once the server has accepted it, and then a function tells the other phone." },
  stamp: { name: "Earn a stamp", path: ["plans", "rules", "repos", "store", "passport"], text: "Adding a plan raises a count. The rules compare it with each milestone, the progress is saved, and the passport shows the stamp." },
};

/* ---- What is stored. Example values are invented. ---- */
export const DATA = [
  { id: "users", name: "users", in: "One person", holds: "Plans, bookmarks, keepsakes, progress, and the phones to notify", who: "Only that person", why: "Everything private hangs under one identifier, so one rule covers it.", doc: "users/ada/plans/ticketmaster:evt-101\n{\n  title: \"A small jazz evening\",\n  date: \"2027-03-12\",  time: \"19:30\",\n  startsAt: 12 March, 18:45,\n  endsAt: 12 March, 20:45,\n  reminderMinutes: 60\n}" },
  { id: "profiles", name: "publicProfiles", in: "One person", holds: "The name and picture others may see", who: "Anyone verified reads. The owner writes.", why: "Letters copy the name at the moment of sending, and the rules check that it matches this document.", doc: "publicProfiles/ada\n{\n  displayName: \"Ada\"\n}" },
  { id: "stickers", name: "passportStickers", in: "One person", holds: "Where each stamp sits on the page", who: "The owner writes. Accepted friends read.", why: "Kept apart from progress, so a friend can see the page without seeing the rest.", doc: "passportStickers/ada\n{\n  stickers: {\n    plans_1: { x: 420, y: 310, r: -8, z: 2 }\n  }\n}" },
  { id: "friendships", name: "friendships", in: "Two people", holds: "Who is connected, and whether both agreed", who: "The two members", why: "The document’s name is worked out from both people, so a pair can only exist once.", doc: "friendships/{pair}\n{\n  memberIds: [\"ada\", \"ben\"],\n  fromId: \"ada\",  toId: \"ben\",\n  status: \"accepted\"\n}" },
  { id: "messages", name: "messages", in: "Two people", under: "friendships", holds: "Letters and invitations, with a copy of the event", who: "The two members read. The sender creates. The recipient marks it opened and answers.", why: "The event is copied, so an invitation still makes sense if the listing changes. The price is that the copy can go out of date.", doc: "friendships/{pair}/messages/{id}\n{\n  senderId: \"ada\",  recipientId: \"ben\",\n  kind: \"invitation\",\n  body: \"Will you come with me?\",\n  event: { title, date, time, venue … },\n  stationery: \"celestial\",\n  openedAt: null,\n  rsvp: \"pending\"\n}" },
  { id: "hosted", name: "hostedEvents", in: "More people", holds: "Gatherings that people host themselves", who: "The host, their friends or everyone verified, as the host chose", why: "One word decides the audience, and the rules check it at every read.", doc: "hostedEvents/{id}\n{\n  hostId: \"ada\",\n  title: \"Tea and letters\",\n  visibility: \"friends\",\n  startsAt: 2 April, 15:00\n}" },
  { id: "postcards", name: "postcards", in: "More people", holds: "Short notes to chosen friends, gone after 24 hours", who: "The author and the people chosen", why: "The audience is stored in the card, which makes the feed one query. A former friend can still list its text until it expires. That is a known weakness.", doc: "postcards/{id}\n{\n  authorId: \"ada\",\n  audience: [\"ben\", \"cam\"],\n  expiresAt: in 24 hours\n}" },
];

/* ---- What was checked, and how. ---- */
export const STATES = { run: ["Passed, and run again for this page", "The whole suite was run from the source on 18 December 2026."], written: ["Written, not run again here", "The tests are in the repository. They need an emulator that was not started for this page."], shown: ["Shown on two devices", "Seen in the recording. It is a demonstration, not an automated test."], open: ["Still to be tested", "Nothing here settles it yet."] };
export const CHECKS = [
  { state: "run", name: "Reminder times", what: "Never early, never after the start, only the three permitted leads", file: "app/src/test/java/com/example/wayletter/ui/plans/ReminderPolicyTest.kt" },
  { state: "run", name: "Letter movements", what: "The order of the folds, and that sealing runs the opening backwards", file: "app/src/test/java/com/example/wayletter/ui/letters" },
  { state: "run", name: "Passport stamps", what: "Placement limits, overlap and saved data that is damaged", file: "app/src/test/java/com/example/wayletter/ui/profile" },
  { state: "run", name: "Search function", what: "31 server tests of the request checks, limits, cache and errors", file: "functions/test" },
  { state: "written", name: "Who may read and write", what: "Rules for letters, invitations, stamps, postcards and deleting an account", file: "firestore-tests" },
  { state: "written", name: "Functions with the emulator", what: "The callable function from request to answer", file: "functions/test" },
  { state: "written", name: "Signing in, on a device", what: "Five instrumented Android tests, most of them of the sign-in form", file: "app/src/androidTest" },
  { state: "shown", name: "An invitation between two accounts", what: "Sent from a phone, then received, opened and answered on a tablet", app: 64.8 },
  { state: "shown", name: "A reminder that opens its event", what: "The notification arrives and leads back to the right place", at: 74 },
  { state: "shown", name: "Stamps stay after a restart", what: "The same arrangement before and after", at: 124 },
  { state: "open", name: "Delivery on a failing network", what: "How long letters take, and whether any are lost", file: "" },
  { state: "open", name: "Reminder delay by phone maker", what: "Android may hold an inexact alarm back, and makers differ", file: "" },
  { state: "open", name: "People using it", what: "No user study was carried out", file: "" },
];

/* ---- The film. ---- */
export const FILM = [[0, "The city journal", "Search, filters, and removing one"], [18, "An event", "Venue, forecast and map"], [30, "Saving and planning", "A bookmark, then a time of my own"], [50, "Restart and removal", "My Plans before and after a restart"], [74, "The reminder", "It arrives and leads back to the event"], [94, "The letter", "Two accounts, one invitation"], [124, "The passport", "Stamps that stay where they were put"]];
export const chapterAt = (t) => FILM.reduce((now, [at], i) => (t + 0.05 >= at ? i : now), 0);
export const stamp = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/*
 * The app on a phone and on a tablet, recorded at the same moment. Each step is a place where the app waited for a
 * finger: when (seconds), on which device, where on its screen (parts of the width and height), what to do, and what follows.
 */
export const APP = {
  end: 136.2, done: "The stamp is in Mina’s passport. That is the whole way round, from finding an evening to keeping it.",
  parts: [["Find", 1.6], ["Plan", 24.6], ["Invite", 36.6], ["Write", 51], ["Send", 64.8], ["Open", 73], ["Answer", 94], ["Keep", 111]],
  steps: [
    { t: 1.6, on: "phone", x: 0.5, y: 0.5, ask: "Mina is in Bath. Tap the card to see what else is on.", then: "The cards turn one at a time." },
    { t: 8.9, on: "phone", x: 0.35, y: 0.22, ask: "Tap the search field.", then: "Mina looks for jazz. The search goes through a function on the server." },
    { t: 15.8, on: "phone", x: 0.66, y: 0.778, ask: "One evening fits. Tap View event.", then: "The forecast is for the venue, at the hour it begins." },
    { t: 25, on: "phone", x: 0.7, y: 0.925, ask: "Tap Add to schedule.", then: "A plan has its own time and its own reminder." },
    { t: 29.4, on: "phone", x: 0.5, y: 0.92, ask: "Tap Save my plan.", then: "Saved, with a reminder about an hour before." },
    { t: 37, on: "phone", x: 0.34, y: 0.756, ask: "Now tap Invite a friend.", then: "Only people from Mina’s Circle can be asked." },
    { t: 41.4, on: "phone", x: 0.16, y: 0.406, ask: "Theo is one of them. Tap the stamp.", then: "The invitation gets a line for the ticket." },
    { t: 51.4, on: "phone", x: 0.6, y: 0.2, ask: "Choose the navy stationery.", then: "“There is a small jazz night on Tuesday. I saved you the seat by the piano.”" },
    { t: 65, on: "phone", x: 0.84, y: 0.748, ask: "The letter is written. Tap Send.", then: "Folded, sealed and sent. Watch the tablet.", follow: "phone" },
    { t: 73.3, on: "tablet", x: 0.5, y: 0.5, ask: "It has arrived on Theo’s tablet. Tap the letter.", then: "It lies on the desk with its address up." },
    { t: 76.8, on: "tablet", x: 0.54, y: 0.54, ask: "Tap the envelope to turn it over.", then: "The seal is still whole." },
    { t: 80, on: "tablet", x: 0.535, y: 0.56, ask: "Tap the seal to break it.", then: "The seal gives, the flap opens and the letter comes out." },
    { t: 94.3, on: "tablet", x: 0.54, y: 0.965, ask: "“Will you come?” Tap the green button to say yes.", then: "The ticket is torn in two. One half stays with Theo." },
    { t: 98.5, on: "phone", x: 0.42, y: 0.83, ask: "Back on the phone. Tap the letter to see the answer.", then: "“Theo said yes.” Nobody had to refresh anything." },
    { t: 111.3, on: "phone", x: 0.82, y: 0.094, ask: "Tap the small picture at the top to open the passport.", then: "Sending a first letter has earned a stamp." },
    { t: 126.4, on: "phone", x: 0.23, y: 0.59, ask: "Tap the new stamp to stick it on the page.", then: "It stays wherever it is put." },
  ],
};
export const partAt = (t) => APP.parts.reduce((now, [, at], i) => (t + 0.05 >= at ? i : now), 0);
export const stepAfter = (t) => { const i = APP.steps.findIndex((s) => s.t > t - 0.05); return i < 0 ? APP.steps.length : i; };
