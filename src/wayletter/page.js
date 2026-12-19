import { APP, CASES, CATEGORIES, CHECKS, CITIES, DATA, FILM, JOURNEYS, LANES, LAYERS, PAPERS, PEOPLE, POST, RECORDED, SEARCH, STAMPS, STATES, TRIES, stamp } from "../data/wayletter.js";
import { chapter, choice, esc, further, says } from "../relevia/parts.js";

/*
 * The WayLetter page as plain HTML, written while the page is built. Every chapter can be read, and every
 * diagram has its words, without a script. The browser adds the paper, the envelopes and the passport.
 */
const VIDEO = "/wayletter/wayletter.mp4";
const pad = (n) => String(n).padStart(2, "0");
const code = (text, file) => `<figure class="code"><pre tabindex="0"><code>${esc(text)}</code></pre>${file ? `<figcaption><code>${esc(file)}</code></figcaption>` : ""}</figure>`;
const path = (file) => `<code class="path">${esc(file.replace("app/src/main/java/com/example/wayletter/", ""))}</code>`;
const screen = (name, alt, caption, kind = "") => `<figure class="screen ${kind}"><button type="button" data-enlarge aria-label="Enlarge: ${esc(alt)}"><img src="./art/${name}-sm.webp" srcset="./art/${name}-sm.webp 960w, ./art/${name}.webp 1920w" sizes="(max-width: 900px) 92vw, 46vw" width="1920" height="1080" loading="lazy" decoding="async" alt="${esc(alt)}"></button><figcaption>${caption}</figcaption></figure>`;
const stage = (id, label, inside = "") => `<div class="stage" data-stage="${id}"><canvas tabindex="0" role="img" aria-label="${esc(label)}"></canvas>${inside}</div>`;
const film = (t, text) => `<a href="#film" data-film="${t}">${text}</a>`;
const act = (attr, text, kind = "") => `<button type="button" ${attr} class="${kind}">${text}</button>`;

/* The app's own screens, in a plain frame. Every one was taken from the recording of 19 December 2026. */
const shot = (on, name, alt, big = false) => `<img src="./app/${on}-${name}.webp" width="${on === "phone" ? 640 : 1280}" height="${on === "phone" ? 1436 : 800}" alt="${esc(alt)}" decoding="async"${big ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
const device = (on, name, alt, caption) => `<figure class="held ${on}-held"><button type="button" class="device ${on}" data-enlarge aria-label="Enlarge: ${esc(alt)}">${shot(on, name, alt)}</button><figcaption>${caption}</figcaption></figure>`;
const shelf = (...figures) => `<div class="shelf">${figures.join("")}</div>`;
const SHOWS = { start: "the events of the week in Bath", jazz: "one evening found after a search for jazz", event: "the evening of jazz, with the forecast", plan: "the sheet for making a plan", write: "an invitation being written", fold: "the letter being folded", sealed: "the sealed envelope", sent: "the letter has been sent", posted: "the letter has been posted", answer: "the friend has said yes", arrived: "a letter has arrived", address: "the envelope with its address up", seal: "the envelope with its seal", letter: "the opened letter", yes: "the answer, a ticket torn in two" };
const handOn = (t, text) => `<a href="#app" data-use="${t}">${text}</a>`;

export const CHAPTERS = [["app", "The app"], ["city", "City"], ["search", "Search"], ["plan", "Plans"], ["letter", "Letters"], ["after", "After sending"], ["passport", "Passport"], ["inside", "Inside"], ["checked", "Checks"], ["learned", "Learned"]];

const trail = `<nav class="trail" aria-label="Where you are"><a href="/">Universe</a><span class="upper"><a href="/projects">Projects</a></span><span><a href="#title" aria-current="page">WayLetter</a></span></nav>`;

const brief = `<section id="summary" class="brief" aria-labelledby="summary-title"><h2 id="summary-title" tabindex="-1">In 30 seconds</h2><dl>
  <div><dt>What it is</dt><dd>An Android app for finding events, planning them and inviting a friend by letter.</dd></div>
  <div><dt>What I built</dt><dd>The app in Kotlin with XML layouts, the Firebase rules that protect it, and the server function that searches for events.</dd></div>
  <div><dt>What to look at</dt><dd>One invitation travelling between two accounts, and the rules that decide who may touch it.</dd></div>
  <div><dt>What it is not</dt><dd>A released product. It is university coursework, shown to work in recordings and by its tests.</dd></div>
</dl></section>`;

const city = () => chapter("city", "A city, waiting to be discovered.", `
  <p class="lead">The app opens on a city as if it were a newspaper about it. The cards turn one at a time, and a search or a filter narrows them down.</p>
  ${shelf(device("phone", "jazz", "The same screen after a search for jazz. The word stands under the search field with a cross to remove it.", "A search for jazz. Each filter comes off on its own."), device("phone", "event", "Event details with a forecast of 4 degrees and a clear sky for the hour the event begins.", "The forecast is for the venue and the hour of the event. Without a date, a time or a place, or more than 16 days ahead, the app says so and doesn’t guess."), device("tablet", "start", "Discover on a tablet, with the navigation in a rail at the side and the event cards across the width.", "Discover on a tablet. The navigation moves to a rail at the side."))}
  <p class="doors">${handOn(1.6, "Do this yourself")}</p>
  <h3 class="sub">The city in the envelope</h3><p class="lead">The app’s painted cities, cut out and folded into a letter. Click the seal.</p>
  <div class="exhibit" data-city>
    <div class="controls" data-after-open hidden>${choice("place", "City", Object.entries(CITIES).map(([id, c]) => [id, c.name]))}${choice("kind", "Kind of event", CATEGORIES.map((k) => [k, k]))}</div>
    <div class="bench">${stage("city", "An envelope on a desk. It opens, and a paper city unfolds from the letter inside.")}
      <div class="panel" aria-live="polite" data-city-panel>
        <div data-city-closed><p class="says">The letter is sealed.</p><p class="doors">${act("data-open-city", "Open the letter", "main")}</p></div>
        <div data-city-open><p class="says" data-city-says>Three things are on in Bath this week.</p><ul class="events" data-events>${CITIES.bath.events.map((e) => `<li><button type="button" data-event="${e.id}" aria-pressed="false"><b>${esc(e.title)}</b><small>${e.day}, ${e.time}. ${esc(e.venue)}</small></button></li>`).join("")}</ul><div data-event-more hidden></div></div>
        <p class="note">The paintings of the cities are the app’s own. The events and venues are invented for this page.</p>
      </div></div>
  </div>`, "wide");

const search = () => chapter("search", "What happens when someone searches for an event?", `
  <div class="two"><div class="prose"><p>Finding events needs a key to somebody else’s service. A key inside an Android app can be taken out of it, so mine stays on a server and the app has to ask politely.</p></div><p class="aside">Press a step to read what it does. Then change what happens on the way.</p></div>
  <div class="exhibit" data-search>
    ${choice("case", "What happens", Object.entries(CASES).map(([id, c]) => [id, c.name]))}
    <div class="post" data-post><ol class="route">${SEARCH.map((s, i) => `<li data-stop="${i}"><button type="button" aria-pressed="${i === 4}"><i>${i + 1}</i><b>${s.name}</b></button></li>`).join("")}</ol><i class="pulse" aria-hidden="true"></i></div>
    <p class="acts">${act("data-run", "Run this search")}</p>
    ${says(esc(CASES.found.says), "data-case-says")}<p class="aside" data-case-sure></p>
    <div class="stops">${SEARCH.map((s, i) => `<article data-detail="${i}"${i === 4 ? " data-on" : ""}><div><h3>${s.name}</h3><p>${s.does}</p><dl class="facts"><div><dt>In and out</dt><dd>${s.goes}</dd></div><div><dt>Why</dt><dd>${s.why}</dd></div></dl><p class="note">${path(s.file)}</p></div>${s.code ? code(s.code) : ""}</article>`).join("")}</div>
    <form class="checker" data-checker novalidate><h3>Try the server’s check</h3><p class="aside">These are the function’s rules for text, running in your browser. Nothing is sent.</p><label>City <input name="city" value="Bath" maxlength="80" autocomplete="off"></label><label>Words <input name="words" value="jazz" maxlength="120" autocomplete="off"></label><p class="says" role="status" data-check-says>This search may go on.</p></form>
  </div>`, "wide");

const R = RECORDED;
const plan = () => chapter("plan", "Saving an event is different from making a plan.", `
  <div class="two"><div class="prose"><p>The listing says when the doors open. It doesn’t say when I want to be there. So the app keeps two times, and never overwrites the first with the second.</p></div><p class="aside">The ticket below uses the numbers from the recording I submitted: an event at ${R.official}, my own plan at ${R.mine}, and a reminder ${R.lead} minutes earlier.</p></div>
  ${shelf(device("phone", "plan", "The sheet Make a plan in WayLetter, with a date, a time, two hours set aside and a reminder about one hour before.", "Making a plan. The sheet says that Android may deliver a reminder late."), device("phone", "planned", "The event after saving. The button now reads Edit plan.", "Saved. The button has become Edit plan, and the listing is untouched."), device("tablet", "event", "The same event on the tablet, with the picture on the left and the details on the right.", "The same event on a tablet. There is room for the picture beside the details."))}
  <p class="doors">${handOn(24.6, "Make this plan yourself")}</p>
  <h3 class="sub">Two times on one ticket</h3>
  <div class="exhibit bench" data-plan>
    <div class="desk"><div class="ticket" data-ticket data-state="plan"><div class="stub"><small>Listing</small><b>${R.official}</b><small>${R.day}</small></div><div class="body"><small>Music</small><h3>${R.title}</h3><p>${R.venue}</p><p class="mine" data-mine>My plan: <b>${R.mine}</b></p><i class="ribbon" aria-hidden="true"></i></div></div>
      <div class="line" aria-hidden="true"><span data-at="bell"><b>10:22</b><small>Reminder</small></span><span data-at="mine"><b>${R.mine}</b><small>My plan</small></span><span data-at="official"><b>${R.official}</b><small>Listing</small></span><i data-now></i></div>
      <div class="notice" role="status" data-notice hidden><b>WayLetter</b><p>${R.title}</p><small data-notice-time></small></div></div>
    <div class="panel"><p class="says" role="status" data-plan-says>A plan for 10:37, with a reminder aimed at 10:22.</p>
      <p class="acts" data-bookmark>${act('data-do="save" aria-pressed="true"', "Saved")}${act('data-do="plan" aria-pressed="true"', "In My Plans")}</p>
      <div data-times><label>My time <input type="time" value="${R.mine}" data-time></label>${choice("lead", "Remind me", [["15", "15 minutes before"], ["60", "1 hour"], ["1440", "1 day"]])}
        <label class="slide">Move the clock <output data-clock>09:30</output><input type="range" min="540" max="780" value="570" data-hand></label></div>
      <p class="acts">${act('data-do="reset"', "Start again")}</p><p class="note">This is a browser demonstration. The notification is drawn here and comes from no phone.</p></div>
  </div>
  <div class="two"><div class="prose"><h3>Late is allowed. Early is not.</h3><p>A reminder is set twice, as an alarm and as a background job, because either can be held back or lost after a restart. Whichever wakes first reads the plan again from the server, checks that it hasn’t changed, and posts one notification.</p><p>Android may delay this kind of alarm to save battery. An exact alarm would need an extra permission, and an outing can bear a few minutes.</p></div>${code("fun trigger(start: Long, minutes: Long): Long? =\n    if (minutes in choices && start > minutes * 60_000L)\n        start - minutes * 60_000L else null\n\nfun due(start: Long, minutes: Long, now: Long): Boolean =\n    trigger(start, minutes)\n        ?.let { now >= it && now < start } ?: false", "ui/plans/ReminderPolicy.kt")}</div>
  <div class="two"><div class="prose"><p>The picture is from the recording I submitted. The reminder was aimed at 10:22 and the phone’s clock reads 10:24, which is the delay I describe above.</p><p class="doors">${film(74, "Watch the reminder arrive")}</p></div>${screen("reminder", "An Android notification from WayLetter for Sunday Soul Sessions at 10:37. The phone’s clock shows 10:24.", "The reminder on the phone.")}</div>`, "wide");

const letter = () => chapter("letter", "A letter for a friend", `
  <p class="lead">An invitation in WayLetter isn’t a link. It is folded, sealed and opened by one person. A phone wrote this one. A tablet opened it.</p>
  ${shelf(device("phone", "write", "A letter on navy stationery: Dear Theo, there is a small jazz night on Tuesday. I saved you the seat by the piano. With love, Mina.", "Written on the phone."), device("tablet", "seal", "A sealed navy envelope with a gold wax seal, lying on a dark desk in WayLetter on a tablet.", "Waiting on the tablet. It opens when the seal is tapped."), device("phone", "answer", "The ticket in the letter. It says: Theo said yes.", "The answer, back on the phone."))}
  <p class="doors">${handOn(64.8, "Send it yourself")}</p>
  <h3 class="sub">Write one here</h3><p class="lead">This one is yours. The paper and the order of the movements are taken from the app.</p>
  <div class="exhibit" data-letter>
    <ol class="stepper" data-steps>${["Write", "Fold", "Seal", "Send", "Open", "Answer"].map((s, i) => `<li${i ? "" : ' aria-current="step"'}>${s}</li>`).join("")}</ol>
    <div class="bench">${stage("letter", "A sheet of letter paper and an envelope on a dark desk.", `<p class="side" data-side>Your desk</p>`)}
      <div class="panel">
        ${says("Write something to a friend. It stays in this page.", "data-letter-says")}
        <div data-write><label class="sr">Your letter<textarea rows="3" maxlength="240" data-words>I found something I think you would like. Will you come with me?</textarea></label>
          <label class="pick">Invite to <select data-invite>${Object.values(CITIES).flatMap((c) => c.events).map((e) => `<option value="${e.id}">${esc(e.title)}, ${e.city}</option>`).join("")}</select></label>
          ${choice("paper", "Paper", Object.entries(PAPERS).map(([id, p]) => [id, p.name]), 2)}</div>
        <div data-answer hidden>${act('data-rsvp="going"', "I’ll be there", "main plain")}<p class="acts">${act('data-rsvp="maybe"', "Maybe")}${act('data-rsvp="declined"', "Can’t go")}</p></div>
        <p class="doors" data-onward>${act("data-next", "Fold the letter", "main")}</p>
        <p class="acts">${act("data-again hidden", "Start again")}${act("data-swap hidden", "See the other side")}</p>
        <p class="note">Nothing you write leaves this page or is kept.</p>
      </div></div>
  </div>
  <h3 class="sub">One invitation. Two accounts.</h3>
  <div class="two"><div class="prose"><p>The recording has two signed-in accounts. One writes and seals a navy letter on a phone. It appears on the other’s tablet, is opened there and gets an answer, and the phone shows it without being refreshed.</p></div><p class="aside">That shows the whole chain working once, on these two devices. It doesn’t measure how fast or how reliable it is.</p></div>
  ${shelf(device("tablet", "letter", "The opened letter on the tablet, lying on the desk.", "The letter, opened on the tablet."), device("tablet", "yes", "The ticket on the tablet. It says: You said yes. Your half of the ticket is kept.", "The recipient’s half of the ticket."))}`, "wide");

/* The letter's way between the phones. Four lanes and seven messages, with straight lines only. */
const X = [110, 400, 690, 980]; const rowY = (i) => 120 + i * 58;
const sequence = () => `<svg class="sequence" viewBox="0 0 1090 ${rowY(POST.length) - 8}" role="img" aria-label="Seven messages between the sender’s phone, Firestore, a Cloud Function and the recipient’s phone. The list below says what each one does."><g>${LANES.map((l, i) => `<rect x="${X[i] - 105}" y="10" width="210" height="46" rx="8"/><text x="${X[i]}" y="39" class="lane">${l}</text><path d="M${X[i]} 56V${rowY(POST.length) - 24}"/>`).join("")}</g>${POST.map((m, i) => { const y = rowY(i); const [a, b] = [X[m.from], X[m.to]]; const self = a === b; const way = Math.sign(b - a); return `<g data-message="${i}"><path class="hit" d="M${self ? a : Math.min(a, b)} ${y - 26}h${self ? 260 : Math.abs(b - a)}v42h-${self ? 260 : Math.abs(b - a)}z"/>${self ? `<path d="M${a} ${y - 12}h44v22h-36"/><path class="head" d="M${a + 2} ${y + 10}l10 -5v10z"/><text x="${a + 56}" y="${y + 4}">${i + 1}. ${m.short}</text>` : `<path d="M${a} ${y}H${b - way * 10}"/><path class="head" d="M${b} ${y}l${-way * 11} -5.5v11z"/><text x="${(Math.min(a, b) + Math.max(a, b)) / 2 - (Math.abs(b - a) > 400 ? 145 : 0)}" y="${y - 9}" class="mid">${i + 1}. ${m.short}</text>`}</g>`; }).join("")}</svg>`;
const after = () => chapter("after", "What happens after the envelope closes?", `
  <div class="exhibit" data-sequence>${sequence()}
    <p class="acts" data-seq-acts>${act("data-prev", "Back")}${act("data-step", "Next")}${act('data-play aria-pressed="false"', "Play")}</p>
    <ol class="messages">${POST.map((m, i) => `<li data-line="${i}"${i ? "" : " data-on"}><button type="button"><i>${i + 1}</i> ${m.short}</button><p>${m.text}</p><p class="note">${path(m.file)}</p></li>`).join("")}</ol></div>
  <h3 class="sub">Who may touch the letter?</h3>
  <div class="two"><div class="prose"><p>Hiding a button isn’t security. Somebody could change the app and ask the database directly, so the database itself has to refuse.</p></div><p class="aside">Choose a person and what they try. The answer follows the rules in the repository. No server is contacted.</p></div>
  <div class="exhibit" data-rules>${choice("who", "Who", PEOPLE, 1)}<div class="tries">${choice("what", "What they try", TRIES, 3)}</div><div class="two ruling"><p class="says" role="status" data-ruling><b class="yes">Allowed.</b> Going, maybe or declined, until the event starts.</p>${code("request.resource.data.rsvp in ['going','maybe','declined']", "firestore.rules")}</div></div>`, "wide");

const passport = () => chapter("passport", "Memories worth keeping.", `
  <p class="lead">Doing things in the app earns stamps, and the stamps go into a passport. Where they go is up to the person who earned them.</p>
  ${shelf(device("phone", "cover", "The WayLetter passport, closed. A burgundy cover with a gold compass.", "The passport, closed."), device("phone", "sticker", "The sticker page. A stamp for a first letter has just been put near the top.", "The stamp for a first letter, just put on the page."), device("tablet", "passport", "The passport open on the tablet, with two pages side by side: stamps on the left, the Circle on the right.", "On a tablet it opens to two pages."))}
  <p class="doors">${handOn(111, "Place this stamp yourself")}</p>
  <h3 class="sub">Arrange your own page</h3>
  <div class="exhibit" data-passport><div class="bench">${stage("passport", "A burgundy passport with a gold compass. It opens to pages of stamps.")}
    <div class="panel">${says("Click the passport to open it.", "data-pass-says")}<p class="aside" data-pass-how></p>
      <p class="acts" data-pass-acts>${act("data-turn=\"-1\"", "Page back")}${act("data-turn=\"1\"", "Open the passport")}</p>
      <p class="acts" data-stamp-acts hidden>${act("data-keep", "Put it on my page")}${act("data-tilt=\"-10\" aria-label=\"Turn the stamp left\"", "Turn left")}${act("data-tilt=\"10\" aria-label=\"Turn the stamp right\"", "Turn right")}${act("data-off", "Take it off")}</p>
      <p class="acts">${act("data-clear hidden", "Empty my page")}</p>
      <p class="note">The cover, the pages and all 30 stamps are the app’s own pictures. Nothing here is a real achievement. Your page is kept in this browser only.</p></div></div>
    <details class="table"><summary>All 30 stamps and how they are earned</summary><ul class="album">${STAMPS.map((s) => `<li><i style="--c:${s.i % 6};--r:${Math.floor(s.i / 6)}" aria-hidden="true"></i><b>${esc(s.name)}</b><span>${s.how}</span></li>`).join("")}</ul></details></div>
  <div class="two"><div class="prose"><h3>A personal page, not a scoreboard</h3><p>A stamp’s place is four small numbers: across, down, how far it is turned and what it lies on top of. They are saved to the account, so the page looks the same on another phone. Accepted friends can look at it. Nobody else can.</p></div><p class="aside">The rules check that a stamp on the page was earned according to the saved progress. They can’t prove that someone was really at a place, because the phone itself reports that. I would need a different design for awards that matter.</p></div>
  <div class="two"><div class="prose"><p>The recording I submitted shows the same page before and after the app was closed and started again. The stamps lie where they were put.</p><p class="doors">${film(124, "Watch the restart")}</p></div>${screen("passport", "The sticker page twice, before and after a restart. City Discovery and First Letter lie in the same places.", "Before and after the restart.")}</div>`, "wide");

const inside = () => chapter("inside", "Behind the stationery.", `
  <div class="two"><div class="prose"><p>Five layers, from what people touch to what other companies run. Follow one action through them.</p></div><p class="aside">I would not call this a textbook architecture. Some screens have view models and repositories, and some older ones still talk to Firebase themselves.</p></div>
  <div class="exhibit" data-layers>${choice("journey", "Follow an action", Object.entries(JOURNEYS).map(([id, j]) => [id, j.name]), 2)}
    <div class="stack">${LAYERS.map((l, i) => `<div class="layer" data-layer="${l.id}" style="--i:${i}"><h3>${l.name}</h3><div>${l.parts.map(([id, name]) => `<button type="button" data-part="${id}" aria-pressed="false">${name}</button>`).join("")}</div></div>`).join("")}</div>
    <div class="two"><div>${says(JOURNEYS.letter.text, "data-journey-says")}<ol class="walk" data-walk>${JOURNEYS.letter.path.map((id) => `<li>${LAYERS.flatMap((l) => l.parts).find((p) => p[0] === id)[1]}</li>`).join("")}</ol></div><div class="about" data-about><h3>${LAYERS[1].name}</h3><p class="aside">${LAYERS[1].text}</p></div></div></div>
  <h3 class="sub">How WayLetter represents relationships.</h3>
  <div class="two"><div class="prose"><p>Every document belongs to one person, to two, or to more. Which of the three it is decides where it is stored and which rule guards it.</p></div><p class="aside">The examples are invented. Real identifiers are long and random.</p></div>
  <div class="exhibit tree" data-tree><div class="root"><b>A document belongs to</b></div><div class="branches">${["One person", "Two people", "More people"].map((g) => `<div class="branch"><b>${g}</b><ul>${DATA.filter((d) => d.in === g).map((d) => `<li${d.under ? ' class="child"' : ""}><button type="button" data-doc="${d.id}" aria-pressed="${d.id === "messages"}">${d.name}</button></li>`).join("")}</ul></div>`).join("")}</div>
    <div class="docs">${DATA.map((d) => `<article data-doc-of="${d.id}"${d.id === "messages" ? " data-on" : ""}><div><h4>${d.name}</h4><p>${d.holds}.</p><dl class="facts"><div><dt>Who may</dt><dd>${d.who}</dd></div><div><dt>Why like this</dt><dd>${d.why}</dd></div></dl></div>${code(d.doc)}</article>`).join("")}</div></div>`, "wide");

const checked = () => chapter("checked", "How I checked that it worked.", `
  <p class="verdict">For this page I ran the app’s <data value="515" data-claim="unit">515</data> unit tests and <data value="31" data-claim="server">31</data> server tests again from the source. All of them passed.</p>
  <div class="exhibit" data-checks><ul class="states">${Object.entries(STATES).map(([id, [name, text]]) => `<li data-state="${id}"><h3>${name}</h3><p class="note">${text}</p><ul>${CHECKS.filter((c) => c.state === id).map((c) => `<li><b>${c.name}</b> <span>${c.what}.</span>${c.at !== undefined ? film(c.at, "See it") : c.app !== undefined ? handOn(c.app, "See it") : ""}${c.file ? ` ${path(c.file.replace("app/src/test/java/com/example/wayletter/", "test/"))}` : ""}</li>`).join("")}</ul></li>`).join("")}</ul></div>
  <p class="note">Passing tests show that the logic does what I wrote down. They don’t show that the live server has the same rules as the repository.</p>`, "wide");

/* The opening: seven scenes the visitor scrolls through. Without a script they are a heading and six short paragraphs. */
const BEATS = [["Find an evening.", "Discover shows what is on in a city. Search it, filter it, or turn the cards one at a time."], ["Make it yours.", "Choose your own time and a reminder before it. The listing is never overwritten."], ["Write to a friend.", "An invitation here isn’t a link. It is a letter, on paper you choose."], ["It leaves the phone.", "Folded, sealed and posted. From here on nobody can change the words."], ["It lands on theirs.", "The same app on a tablet, with a rail at the side and room to read."], ["Both halves of the ticket.", "Theo says yes on the tablet. Mina’s phone shows the answer."]];
const layers = (on, names) => names.map((n) => `<img data-screen="${n}" src="./app/${on}-${n}.webp" alt="WayLetter on a ${on}: ${SHOWS[n]}" decoding="async" loading="lazy" width="${on === "phone" ? 640 : 1280}" height="${on === "phone" ? 1436 : 800}">`).join("");
const opening = () => `<section class="tale" id="opening" aria-labelledby="title"><div class="stage-flat">
  <div class="desk-light" aria-hidden="true"></div>
  <div class="device tablet">${shot("tablet", "start", "WayLetter on a tablet, with its navigation in a rail at the side.")}${layers("tablet", ["address", "seal", "letter", "yes"])}</div>
  <div class="device phone">${shot("phone", "start", "WayLetter on an Android phone. A card for an evening of jazz in Bath.", true)}${layers("phone", ["jazz", "event", "plan", "write", "sealed", "posted", "answer"])}</div>
  <div class="mail" aria-hidden="true"><img src="./app/envelope-back.webp" alt="The back of a navy envelope, closed with a gold seal" width="760" height="536" loading="lazy"><img src="./app/envelope-front.webp" alt="The front of the envelope, addressed to Theo, with a stamp" width="900" height="630" loading="lazy"></div>
  <div class="title" data-beat data-on><p class="kind">An Android app for phones and tablets</p><h1 id="title" tabindex="-1">WayLetter</h1><p class="subtitle">Discover a city, plan an evening, and invite a friend with a letter.</p>
    <p class="doors"><a href="#app" class="main">Use the app</a><a href="#inside">How it is built</a></p></div>
  ${BEATS.map(([h, t]) => `<div class="beat" data-beat><h2>${h}</h2><p>${t}</p></div>`).join("")}
  <p class="scroll-hint" aria-hidden="true">Scroll to follow a letter</p></div></section>`;

const film2 = (id, on, alt) => `<div class="device ${on}"><video playsinline muted preload="none" poster="./app/${on}-start.webp" width="${on === "phone" ? 648 : 1440}" height="${on === "phone" ? 1454 : 900}" aria-label="${alt}" tabindex="-1"><source src="/wayletter/${id}.mp4" type="video/mp4"></video><button type="button" class="ring" hidden></button></div>`;
const app = () => chapter("app", "Use it yourself.", `
  <p class="lead">This is the real app, recorded on a phone and a tablet at the same moment. The recording stops wherever the app was waiting for a finger. It goes on when you tap.</p>
  <div class="exhibit duo" data-duo data-active="phone">
    <div class="devices">${film2("phone", "phone", "Recording of WayLetter on a phone, used by Mina")}${film2("tablet", "tablet", "Recording of WayLetter on a tablet, used by Theo")}</div>
    <div class="guide"><p class="whose" aria-hidden="true"><span>Mina’s phone</span><span>Theo’s tablet</span></p>${says(APP.steps[0].ask, "data-app-says")}
      <p class="acts">${act('data-all aria-pressed="false"', "Play it all")}${act("data-over hidden", "Start again")}</p>
      <ol class="stops-bar" aria-label="Parts of the recording">${APP.parts.map(([name, t], i) => `<li><button type="button" data-part-at="${t}"${i ? "" : ' aria-current="true"'}>${name}</button></li>`).join("")}</ol></div></div>
  <noscript><p class="doors"><a href="/wayletter/phone.mp4">Watch the phone</a><a href="/wayletter/tablet.mp4">Watch the tablet</a></p></noscript>
  <details class="table"><summary>The recording in words</summary><ol class="transcript">${APP.steps.map((x) => `<li><b>${stamp(x.t)}</b> ${x.ask} ${x.then}</li>`).join("")}</ol></details>
  <p class="note">Recorded on 19 December 2026 on two Android emulators, a phone and a tablet. The app’s code is unchanged. Its server ran on my computer with two test accounts, Mina and Theo. The events, venues and posters are invented, so the line “Events and images from Ticketmaster” doesn’t apply to them. The forecast is real.</p>
  <details class="table" id="film"><summary>The recording I submitted for the coursework</summary>
    <p class="aside">Two and a half minutes on phones, with live events and no sound. It also shows a reminder arriving and the app being closed and started again.</p>
    <div class="cinema" data-cinema><div class="reel"><video controls playsinline preload="none" poster="./art/invitation.webp" width="1920" height="1080" aria-label="Recording of WayLetter on Android, with captions"><source src="${VIDEO}" type="video/mp4"><track kind="captions" src="/wayletter/wayletter.vtt" srclang="en" label="English" default><a href="${VIDEO}">Download the recording</a></video></div>
    <ol class="parts">${FILM.map(([t, name, text], i) => `<li><button type="button" data-seek="${t}"${i ? "" : ' aria-current="true"'}><i>${pad(Math.floor(t / 60))}:${pad(t % 60)}</i><span><b>${name}</b><small>${text}</small></span></button></li>`).join("")}</ol></div>
    <div class="controls">${choice("speed", "Speed", [["1", "Normal speed"], ["0.5", "Half"], ["1.5", "One and a half"]])}</div>
    <details class="table"><summary>This recording in words</summary><ol class="transcript">${[[0, "The city journal shows live events. The user combines search filters and removes one."], [18, "Event details include the venue, forecast and map marker."], [30, "The user saves an event, then chooses a personal time and reminder."], [44, "My Plans shows the schedule before and after relaunch. The user removes a plan."], [74, "A reminder for Sunday Soul Sessions appears. Tapping it opens the event."], [94, "Two accounts are shown side by side. The sender chooses stationery and seals an invitation."], [106, "The recipient opens the letter and responds. A separate example compares both ticket views."], [124, "The Journey Passport displays earned stamps and locked milestones."], [135, "The user arranges a sticker. Its position survives an app restart."]].map(([t, x]) => `<li><b>${stamp(t)}</b> ${x}</li>`).join("")}</ol></details>
    <p class="note">The first 26 seconds, which showed the account being set up, are left out. Event pictures in it belong to their owners.</p></details>`, "wide");

const learned = () => chapter("learned", "What building WayLetter taught me.", `
  <div class="two"><div class="prose"><p>The envelope is what people see. Most of what protects a letter is out of sight. A letter that two people share has to be right on two phones, in the database and in the rules between them.</p><p>It also pays to keep decisions away from screens. The code that says when a reminder is due has no Android in it, so a test can ask about 10:21 and 10:22 without waiting for either.</p></div>
  <div class="aside"><p>Artificial intelligence helped me. I used it for generating pictures, refining the interface, parts of the code, debugging and documentation. The idea, the direction of the design and the choice of features are mine.</p></div></div>
  <h3 class="sub">What it still can’t do</h3>
  <ul class="limits"><li><b>Reminders can be late.</b> Android decides when a battery-friendly alarm may ring.</li><li><b>App Check only watches.</b> The function records requests from a changed app and doesn’t yet refuse them all.</li><li><b>Postcards leak a little.</b> A former friend could still list the text of a postcard until it expires after 24 hours.</li><li><b>Stamps can be forged.</b> The phone reports what a person did, and the rules can’t check it.</li><li><b>The answer to a bad connection is simple.</b> A failed letter can be sent again without being doubled, but I haven’t tested it on a truly poor network.</li></ul>
  <h3 class="sub">Where this could go next.</h3><p class="lead">None of this exists yet.</p>
  <div class="next"><div><h4>Suggestions that explain themselves</h4><p>Rank events from what somebody has kept before, and say why. The question is whether people agree with the reasons, not only with the ranking.</p></div><div><h4>Taste that stays on the phone</h4><p>Learn those preferences on the device and compare them with a version that knows everything on the server. How much is lost?</p></div><div><h4>A day that fits together</h4><p>Turn several plans into one route with travel time, opening hours and weather. That is a small scheduling problem with real constraints.</p></div></div>`, "wide");

export const page = () => `<a class="skip" href="#summary">Skip to the project</a>
<header class="bar">${trail}<nav aria-label="Chapters"><button type="button" class="menu" aria-expanded="false" aria-controls="chapters">Chapters</button><ul id="chapters">${CHAPTERS.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ul></nav></header>
<main>
${opening()}
${brief}
<p class="stuff">Individual coursework, Swansea University, 2026. Kotlin and XML, Firebase, Google Maps, Ticketmaster, Open-Meteo.</p>
${[app, city, search, plan, letter, after, passport, inside, checked, learned].map((x) => x()).join("\n")}
</main>
${further("/projects/wayletter")}
<footer><p>Individual coursework for CSC306 at Swansea University. The code is in a private repository.</p><p class="doors"><a href="/#wayletter">See this in its bubble</a><a href="/projects">All projects</a><a href="/contact">Contact</a></p></footer>
<dialog class="viewer" aria-label="Enlarged picture"><button type="button" class="shut">Close</button><img alt=""><p></p></dialog>`;
