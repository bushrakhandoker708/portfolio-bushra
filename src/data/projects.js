import { repoTree, repoFile } from "./site";
import hexDashboard from "../assets/img/hexalock-dashboard.webp";
import hexStorage from "../assets/img/hexalock-storage-stateflow.webp";
import hexRetrieval from "../assets/img/hexalock-retrieval-stateflow.webp";
import hexBarcode from "../assets/img/hexalock-barcode.webp";
import hexLocker from "../assets/img/hexalock-locker.webp";
import bushalStore from "../assets/img/bushal-store.webp";
import bushalCatalogue from "../assets/img/bushal-catalogue-2026.jpg";
import bushalProduct from "../assets/img/bushal-product-2026.jpg";
import studyBuddy from "../assets/img/studybuddy-home.webp";
import sbSession from "../assets/img/studybuddy-session-2026.png";
import sbGraphing from "../assets/img/studybuddy-2d-2026.png";
import sbSurfaces from "../assets/img/studybuddy-3d-2026.png";
import sbHabits from "../assets/img/studybuddy-habits-2026.png";
import sbLibrary from "../assets/img/studybuddy-library-2026.png";
import releviaHome from "../assets/img/relevia-home-2026.webp";
import releviaCoping from "../assets/img/relevia-coping-2026.webp";
import releviaCheckIn from "../assets/img/relevia-checkin-2026.webp";
import releviaBreathing from "../assets/img/relevia-breathing-2026.jpg";
import releviaGrounding from "../assets/img/relevia-grounding-2026.jpg";
import releviaJournal from "../assets/img/relevia-journal-2026.jpg";

// Descriptions checked against the public repositories in November 2026.
// Repository links support implementation details, not performance guarantees.
export const projects = [
  {
    slug: "relevia-app",
    repo: "relevia",
    title: "Relevia",
    tagline: "Browser-based chat and coping tools",
    cover: { src: releviaHome, alt: "Relevia home page with links to chat and coping tools", w: 1440, h: 900 },
    kind: "Web application · individual project",
    status: "Ongoing prototype",
    period: "April 2025 – present",
    summary: "A React app combining breathing and grounding exercises with a chat model running in the browser. It is also the application I use to investigate local inference and message filtering.",
    overview: "I built Relevia around two types of interaction: fixed exercises that work without a language model, and a chat interface powered by an open-weight model. The app gives me a practical setting for studying how model loading, message handling and local storage affect the experience of using a small language model.",
    features: [
      "Breathing and grounding exercises, a journal, and a chat interface with visible model-loading status.",
      "Device-dependent model selection and fixed fallback replies when inference is unavailable.",
      "Optional local chat storage, restoration and deletion controls.",
    ],
    implementation: [
      {
        title: "Local model execution",
        detail: "WebLLM runs quantised Llama 3.2 models through WebGPU in a worker. A smaller Qwen model is configured for devices with less memory. The application uses stock models; it does not ship a fine-tuned model.",
        source: { label: "Model configuration", href: repoFile("relevia", "src/services/modelConfig.js") },
      },
      {
        title: "Input routing and streamed output",
        detail: "Rules check incoming messages before inference and can return a fixed response instead of invoking the model. A separate guard checks generated text. The default release policy holds incomplete sentences and displays completed sentences only after they pass those checks. These rules cover specific patterns, so they can still miss harmful meaning.",
        source: { label: "Streaming release policy", href: repoFile("relevia", "src/services/releasePolicy.js") },
      },
      {
        title: "Storage boundaries",
        detail: "Chats stay in memory unless saving is enabled. The localStorage implementation expires saved turns after 24 hours and disables saving when its sensitive-content rules match. Session identifiers separate conversations, and invalidating pending writes prevents an older response from restoring deleted chat data.",
        source: { label: "Chat storage implementation", href: repoFile("relevia", "src/services/chatStorage.js") },
      },
    ],
    gallery: [
      { src: releviaCoping, alt: "Relevia coping page with breathing and grounding exercises", caption: "The coping tools in the November 2026 interface. These fixed exercises do not require model inference.", width: 1440, height: 900 },
      { src: releviaBreathing, title: "Breathing patterns", alt: "Relevia breathing guide with a start control and four selectable timing patterns", caption: "The breathing tool pairs a visual guide with selectable inhale, hold and exhale timings. Sound and background motion have separate controls.", width: 1280, height: 720 },
      { src: releviaGrounding, title: "Step-by-step grounding", alt: "Relevia grounding exercise showing the sight step, progress markers and an optional text field", caption: "The grounding exercise moves through the senses with progress markers, an optional note field, and controls to skip a step or stop.", width: 1265, height: 712 },
      { src: releviaJournal, title: "Journal and storage choice", alt: "Relevia journal with writing prompts and an explicit choice to keep entries on the device", caption: "A blank journal with optional prompts. Entries remain in memory for the visit unless the user chooses to keep them on the device. Captured from the local November 2026 build without personal entries.", width: 1265, height: 712 },
      { src: releviaCheckIn, alt: "Relevia chat showing a fixed check-in question while the model is loading", caption: "A fixed check-in response while the model is loading. This shows the routing interface, not a clinical assessment.", width: 460, height: 636 },
    ],
    checked: "The repository includes automated checks for chat isolation, retention, deletion, input routing and streamed-text release. The README records a passing test run on 21 November 2026. Browser lifecycle cases, including two-tab deletion and GPU loss, still need end-to-end confirmation.",
    limitations: [
      "This is an experimental application, not clinically evaluated care. The rules and information pages need independent review.",
      "Saved content is not encrypted or protected by an account login; it is accessible to someone using the same browser profile.",
      "Downloads and generation speed depend on the device. Browser performance has only been measured on one laptop.",
    ],
    contribution: "Individual project, with agent-assisted development documented in the repository.",
    tech: ["React", "Vite", "WebLLM", "WebGPU", "Web Workers", "localStorage"],
    links: [
      { label: "Repository", href: repoTree("relevia") },
      { label: "Research study", href: "/research/relevia" },
    ],
  },
  {
    slug: "studybuddy",
    repo: "study-buddy",
    title: "StudyBuddy",
    tagline: "Study tools and interactive maths graphs",
    cover: { src: studyBuddy, alt: "StudyBuddy landing page", w: 1200, h: 750 },
    kind: "Web application · individual project",
    status: "Working prototype; symbolic analysis incomplete",
    period: "January 2025 – June 2026",
    summary: "A React application for focused study sessions, habit tracking, organising learning resources and exploring 2D and 3D maths graphs. The graphing tools use mathjs for expression evaluation and Plotly for interactive plots.",
    overview: "StudyBuddy brings planning, revision and mathematical exploration into one application. I worked on the account-based study tools and the browser-side graphing code: recording time by subject, following habits, organising resources and turning mathematical expressions into interactive plots.",
    features: [
      "Stopwatch, Pomodoro and Deep Work sessions, with subject fields, tasks and daily or weekly summaries.",
      "Habit tracking built around an existing routine, a new habit and a reward, with completion history and streaks.",
      "A searchable resource library with saved items, completion states, personal links and learning paths; separate notes and flashcard tools support revision.",
      "Multiple 2D expressions and 3D surfaces in a shared plot, with equation presets, visibility controls and adjustable views.",
    ],
    implementation: [
      {
        title: "Recording study time",
        detail: "The session timer calculates elapsed time from timestamps rather than counting timer callbacks. Study time is recorded by subject and date in Firestore; failed offline writes are queued in IndexedDB for a later sync. Pomodoro and Deep Work add countdown modes. Optional Strict Mode pauses a running session after the tab is left for two seconds.",
        source: { label: "Session implementation", href: repoFile("study-buddy", "src/pages/Session.jsx") },
      },
      {
        title: "Habits and learning resources",
        detail: "Habit entries store an anchor routine, a new action, a reward and date-keyed completions. These records drive streak totals and the tree's growth stage. The resource library filters links by title, subject, format and difficulty. Firestore stores saved or completed states, resource notes and playlists for each account.",
        source: { label: "Habit tracking", href: repoFile("study-buddy", "src/pages/HabitStacking.jsx") },
        sources: [{ label: "Resource library", href: repoFile("study-buddy", "src/pages/ResourceLibrary.jsx") }],
      },
      {
        title: "From an expression to a 2D plot",
        detail: "mathjs parses and evaluates expressions, then sampled coordinates become Plotly traces. The interface supports explicit, implicit, polar and parametric equations. Each expression has its own colour and visibility control, so functions can be compared on the same axes. The trace generator can break lines at supplied discontinuities; the unfinished symbolic worker limits automatic detection.",
        source: { label: "Trace generation", href: repoFile("study-buddy", "src/services/casTraceGenerator.js") },
      },
      {
        title: "3D surfaces and numerical analysis",
        detail: "Expressions in x and y are evaluated on a grid and displayed as Plotly surfaces, with opacity controls and front, side, top and isometric views. The page also includes curves and vector fields. Its analysis routines estimate first and second partial derivatives with central finite differences to calculate Gaussian curvature; these estimates depend on step size and the sampled function.",
        source: { label: "3D graphing implementation", href: repoFile("study-buddy", "src/pages/3D.jsx") },
      },
    ],
    galleryTitle: "StudyBuddy in use",
    gallery: [
      { src: sbSession, title: "Plan and time a study session", alt: "StudyBuddy session page with a stopwatch, focus modes, subject fields, task tabs and a weekly overview", caption: "Choose a subject, start the stopwatch, or switch to a Pomodoro or Deep Work countdown. The same screen brings together tasks, session statistics, subject fields and distraction records.", width: 1885, height: 950 },
      { src: sbHabits, title: "Build a habit routine", alt: "StudyBuddy habit grove with growth stages, daily completion counts and streak statistics", caption: "The habit tracker connects an existing routine to a new action and a reward. Daily completions update the streak and change the tree from seedling to sapling to bloom. Pending and completed filters help organise the day's habits.", width: 1877, height: 936 },
      { src: sbLibrary, title: "Organise learning resources", alt: "StudyBuddy resource library showing search, type and subject filters, saved and completed tabs, and resource cards", caption: "Search videos, articles, courses and tools by subject or tag, save links for later, mark them complete, or group them into learning paths. The catalogue's displayed star values are preset metadata, not independently collected reviews.", width: 1876, height: 942 },
      { src: sbGraphing, title: "Compare functions in 2D", alt: "StudyBuddy 2D graph showing sin(x) and x cubed minus 3x, with equation entries and preset controls", caption: "The screenshot compares sin(x) with x³ − 3x on shared axes. Expression controls, equation-type choices and searchable presets let the user build and adjust a plot without writing plotting code.", width: 1875, height: 944 },
      { src: sbSurfaces, title: "Explore surfaces in 3D", alt: "StudyBuddy 3D graph comparing sin(x) times cos(y) and x squared plus y squared with opacity and camera controls", caption: "Two surfaces, sin(x)cos(y) and x² + y², share the same 3D scene. Colour and opacity help distinguish overlapping surfaces, while hover coordinates and camera presets support inspection.", width: 1875, height: 941 },
    ],
    checked: "The public source contains the study workflows and numerical routines described here, and these screenshots show the current interface. The repository does not publish an automated graphing correctness suite or a comparative benchmark.",
    limitations: [
      "The symbolic worker returns empty results; SymPy-derived asymptotes and critical points are not implemented. Its response can replace numerical metadata, so discontinuity handling needs further work.",
      "Numerical derivatives and sampled surfaces need tests against known mathematical results across a range of functions.",
      "Offline synchronisation and session recovery need end-to-end testing across reconnects, reloads and multiple tabs.",
    ],
    contribution: "Individual project.",
    tech: ["React", "mathjs", "Plotly.js", "Firebase", "Web Workers", "IndexedDB"],
    links: [
      { label: "Repository", href: repoTree("study-buddy") },
      { label: "Live application", href: "https://study-buddy-seven-blush.vercel.app/" },
    ],
  },
  {
    slug: "bushal",
    repo: "bushal",
    title: "Bushal",
    tagline: "E-commerce with inventory and analytics",
    cover: { src: bushalStore, alt: "Bushal storefront showing the Crafted for Modern Heritage headline", w: 700, h: 500 },
    kind: "Full-stack application · individual project",
    status: "Application with experimental analytics",
    period: "2026",
    summary: "A Next.js storefront with customer accounts, product search, order management and bKash payment integration. PostgreSQL handles inventory changes, while a separate Python service computes analytics.",
    overview: "Bushal combines the customer-facing shop with administrative tools for products, orders and sales analysis. I worked across the Next.js application, Supabase database and Python analytics service. The implementation is available to inspect; commercial usage and model-quality results are not established by the repository.",
    features: [
      "Product browsing and search, a shopping cart, customer accounts and order tracking.",
      "Administrative product and order controls, with stock and delivery-status updates.",
      "bKash payment integration and background customer-segmentation, forecasting and recommendation jobs.",
    ],
    implementation: [
      {
        title: "Transactional checkout",
        detail: "The published checkout function locks each product row with SELECT FOR UPDATE, checks stock and the submitted unit price, decrements inventory and creates order items within one PostgreSQL transaction. It sets inventory_reduced on the order so later confirmation does not deduct the same stock again. Earlier migrations deferred deduction until confirmation; the later checkout migration changes that behaviour.",
        source: { label: "Checkout database function", href: repoFile("bushal", "supabase/migrations/043_atomic_checkout_rpc.sql") },
      },
      {
        title: "Application and data access",
        detail: "Next.js serves the storefront and API routes. Supabase supplies authentication and PostgreSQL, with row-level policies for customer and administrative access. Redis supports cached search and analytics data. Payment handling is implemented through server-side bKash routes.",
        source: { label: "Application source", href: repoTree("bushal", "app") },
      },
      {
        title: "Analytics outside the request path",
        detail: "A separate FastAPI service runs scheduled jobs and writes results back to PostgreSQL. The public forecasting code aggregates fulfilled orders into monthly revenue, holds back recent months to calculate forecast error, and falls back from Holt–Winters to a moving average when that error is high. Customer segmentation uses k-means with silhouette-based selection.",
        source: { label: "Analytics implementations", href: repoTree("bushal", "ml-service/tasks") },
      },
    ],
    gallery: [
      { src: bushalCatalogue, title: "Browse and filter products", alt: "Bushal catalogue with clothing cards, category filters, stock filter and price sorting", caption: "The public storefront's catalogue, captured in November 2026. Category and stock filters narrow the listing, and the sorting control changes its order. Product cards lead to individual detail pages.", width: 1265, height: 712 },
      { src: bushalProduct, title: "Inspect a product", alt: "Bushal product page showing image thumbnails, a larger product image, pricing and a feature panel", caption: "The product-detail page pairs selectable image thumbnails with pricing and a description. The Key Features and The Story tabs organise the product information.", width: 1265, height: 712 },
    ],
    checked: "The SQL migrations and service code document these behaviours. The public repository does not provide a reproducible evaluation supporting its README's model-quality or business-performance figures, so those figures are not repeated here.",
    limitations: [
      "Checkout concurrency, payment retries and failure recovery need a published integration-test record before production reliability can be claimed.",
      "Forecasting and recommendation quality need evaluation on held-out sales data, with simple baselines and clearly reported errors.",
    ],
    contribution: "Individual project.",
    tech: ["Next.js", "TypeScript", "Supabase", "PostgreSQL", "FastAPI", "scikit-learn"],
    links: [{ label: "Repository", href: repoTree("bushal") }],
  },
  {
    slug: "hexalock",
    repo: "HEXALOCK",
    title: "HEXALOCK",
    tagline: "A simulated smart parcel locker",
    cover: { src: hexDashboard, alt: "HEXALOCK dashboard beside its Simulink model", w: 1600, h: 708 },
    kind: "Embedded systems · team project",
    status: "Academic simulation",
    period: "2026–27 · Swansea University",
    summary: "A six-compartment parcel-locker simulation built with MATLAB, Simulink and Stateflow. It models storage, PIN and barcode retrieval, timeouts, fault handling and maintenance operations.",
    overview: "I worked in a six-person team on HEXALOCK for CSC368, Embedded Systems Design. We modelled how a locker coordinates user input, compartment records and simulated doors and sensors. The description below covers the shared system; the repository credits the full team.",
    features: [
      "Parcel storage and retrieval across six compartments, with occupancy records and PIN or simulated barcode entry.",
      "A keypad buffer with confirmation and clearing, active-PIN collision checks, transaction timeouts and failed-PIN lockout.",
      "Maintenance controls and a dashboard showing door movement, parcel state and operation status.",
    ],
    implementation: [
      {
        title: "State-based control",
        detail: "Stateflow coordinates selection, authentication, opening, parcel detection, closing and completion. Guarded transitions check the conditions for the next step, while timeout and fault paths handle incomplete operations. Simulink connects those decisions to simulated input and output signals.",
      },
      {
        title: "Compartment records and retrieval tokens",
        detail: "In-memory arrays hold occupancy, PINs and barcode tokens. A generated PIN is checked against active records before being assigned. An eight-digit token encodes a locker/PIN pair and is rendered as Code 128C; retrieval checks it against the occupied compartment's record. This reversible encoding is not cryptographic protection.",
      },
      {
        title: "Dashboard integration",
        detail: "The interface displays controller outcomes rather than deciding access. Some display states are reconstructed from controller messages because the corresponding internal signals are not exposed directly. The scan controls supply simulated tokens; they do not perform optical barcode recognition.",
      },
    ],
    gallery: [
      { src: hexLocker, alt: "HEXALOCK dashboard while compartment two opens for parcel storage", caption: "A storage operation: the selected door is opening and the display indicates the placement stage.", width: 542, height: 842 },
      { src: hexBarcode, alt: "HEXALOCK displaying a generated barcode alongside the occupied-compartment indicator", caption: "The generated Code 128C receipt and the dashboard after a compartment is booked.", width: 1600, height: 791 },
      { src: hexStorage, alt: "Stateflow parcel storage chart showing selection, opening, detection, closing and PIN checking", caption: "The actual Stateflow storage model, including its timeout path and PIN collision check.", width: 1600, height: 849 },
      { src: hexRetrieval, alt: "Stateflow retrieval chart with PIN and barcode branches and lockout state", caption: "The retrieval model. The lockout branch shown here is model structure, not a captured runtime test.", width: 1600, height: 771 },
    ],
    checked: "Repository screenshots demonstrate selected simulation stages, including opening a door and generating a barcode. The documented regression checklist covers valid and invalid retrieval, occupied lockers, timeouts and maintenance. It describes expected behaviour, not a measured pass rate.",
    limitations: [
      "Sensors, motors, scanning and doors are simulated, and compartment records do not survive a restart.",
      "Repeated invalid barcodes, PIN boundaries and full fault-recovery sequences need explicit regression testing.",
      "The model uses demonstration credentials and requires redesigned authentication and hardware interlocks before any physical deployment.",
    ],
    contribution: "Team project for CSC368. The implementation described here is shared team work.",
    tech: ["MATLAB", "Simulink", "Stateflow", "Code 128C"],
    links: [{ label: "Repository and team credits", href: repoTree("HEXALOCK") }],
  },
];

export const coursework = [
  { title: "WayLetter", year: "2026", summary: "I built an Android app for finding events by location and organising a personal schedule. I separated reminder times from event times so that a user can plan when to leave. I also added map markers and a letter-writing feature.", tech: ["Kotlin", "Firebase", "Google Maps"], links: [] },
  { title: "BookVerse", year: "2026", summary: "For this reading community, I implemented review validation and group membership rules in Laravel. I checked for duplicate reviews and added a regression test after a group comment caused a profile page to fail.", tech: ["Laravel", "PHP", "TypeScript"], links: [] },
];
export const otherProjects = [
  {
    title: "PhyCode",
    repo: "PhyCode",
    year: "2025",
    summary: "A programming-practice application with physics-themed problems, a code editor and submissions sent through a Judge0 API route.",
    tech: ["Next.js", "TypeScript", "Judge0", "Firebase Auth"],
    links: [{ label: "Repository", href: repoTree("PhyCode", "", "master") }],
  },
  {
    title: "Periodic table visualiser",
    repo: "periodic_table_visualizer",
    year: "2024–25",
    summary: "A Streamlit app for filtering element data and using Plotly charts to compare property trends against atomic number and explore relationships in 3D.",
    tech: ["Python", "Streamlit", "Plotly", "pandas"],
    links: [{ label: "Repository", href: repoTree("periodic_table_visualizer") }],
  },
];

export const getProject = (slug) => projects.find((p) => p.slug === slug);
