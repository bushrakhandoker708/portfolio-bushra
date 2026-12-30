import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import { pages } from "../data/pages";
import { readFileSync } from "node:fs";
import { page as study } from "../relevia/page.js";
import { page as diffusion } from "../diffusion/page.js";

const renderAt = (path) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

// Three pages are documents of their own, outside the React app.
const OWN = ["/", "/research/relevia", "/research/diffusion", "/projects/wayletter", "/projects/phycode"];
const home = () => { document.body.innerHTML = readFileSync("src/universe/index.html", "utf8").replace(/^[^]*<body>/, "").replace(/<script[^]*$/, ""); };

describe("public routes", () => {
  it.each(Object.keys(pages).filter((p) => !OWN.includes(p)))("%s has one heading and the main landmark", async (path) => {
    renderAt(path);
    expect(await screen.findAllByRole("heading", { level: 1 }, { timeout: 3000 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
  it("unknown project slugs show the 404 page", async () => {
    renderAt("/projects/not-a-project");
    expect(await screen.findByRole("heading", { level: 1, name: /does not exist/i })).toBeInTheDocument();
  });
  it("old study URLs redirect to the public project", async () => {
    renderAt("/ml-lab/wine-quality");
    expect(await screen.findByRole("heading", { level: 1, name: "White wine quality classification" })).toBeInTheDocument();
  });
});

describe("home page", () => {
  afterEach(() => { document.body.innerHTML = ""; });
  it("presents the student identity without inflated titles", () => {
    home();
    expect(screen.getByRole("heading", { level: 1, name: "Bushra Khandoker" })).toBeInTheDocument();
    expect(screen.getByText(/student at Swansea University, investigating how machine learning models behave/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Research Engineering|Resource-Efficient AI|ML Lab|research scientist|world-class/i);
  });
  it("needs no script to reach the research, projects, CV and contact", () => {
    home();
    for (const url of ["/research", "/projects", "/overview", "/cv", "/about", "/thinking", "/contact"]) { expect(document.querySelector(`a[href="${url}"]`)).toBeTruthy(); expect(pages).toHaveProperty(url); }
    expect(document.querySelector('a[href="https://github.com/bushrakhandoker708"]')).toBeTruthy();
  });
});

describe("research", () => {
  it("keeps evaluation limits and AI assistance visible", () => {
    const text = study().replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    for (const part of ["not a clinical tool", "With a coding agent", "Written by the agent", "experimental prototype", "All figures in this experiment"]) expect(text).toContain(part);
    expect(study()).not.toMatch(/href="[^"]*(prototypes|localhost)/);
  });
});

describe("navigation and contact", () => {
  it("mobile navigation toggles and closes with Escape", () => {
    renderAt("/overview");
    const menu = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(menu).toHaveAttribute("aria-expanded", "false");
  });
  it("copies the email address", async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.assign(navigator, { clipboard: { writeText } });
    renderAt("/contact");
    fireEvent.click(screen.getAllByRole("button", { name: "Copy email" })[0]);
    expect(writeText).toHaveBeenCalledWith("bushrakhandoker2@gmail.com");
    expect(await screen.findByText("Copied ✓")).toBeInTheDocument();
  });
});

describe("art collection", () => {
  it("filters by medium", async () => {
    renderAt("/archive");
    await screen.findByRole("button", { name: /^All/ });
    fireEvent.click(screen.getByRole("button", { name: /^Acrylic/ }));
    expect(screen.getByRole("list", { name: "Acrylic artwork" })).toBeInTheDocument();
  });
});

describe("academic portfolio", () => {
  it("links the CV, the studies and the overview", async () => {
    renderAt("/research");
    await screen.findByRole("heading", { level: 1 });
    for (const url of ["/cv/Bushra-Khandoker-CV.pdf", "/research/relevia", "/research/diffusion", "/projects/wine-quality", "/overview"]) {
      expect(document.querySelector('a[href="' + url + '"]')).toBeTruthy();
    }
  });
  it("keeps the regional comparison and recent coursework visible", async () => {
    renderAt("/projects");
    expect(await screen.findByText(/0\.015602/)).toBeInTheDocument();
    for (const title of ["BookVerse","WayLetter"]) expect(screen.getByText(title)).toBeInTheDocument();
  });
});

describe("new studies", () => {
  it("shows both measures and says what the demonstration is not", async () => {
    document.body.innerHTML = diffusion();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1); expect(screen.getByRole("main")).toBeInTheDocument();
    for (const value of ["0.001984", "0.044776", "0.955823", "0.785098", "0.430010"]) expect(document.body.textContent).toContain(value);
    expect(document.body.textContent).toMatch(/Not an output of the networks/); document.body.innerHTML = "";
  });
  it("marks the survey study as unfinished", async () => {
    renderAt("/research/brfss");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getAllByText("Planned").length).toBeGreaterThan(4);
    expect(document.body.textContent).toMatch(/no results on this page/);
    expect(document.querySelector("main").textContent).not.toMatch(/\d%|AUC|accuracy of/);
  });
  it("fits the essentials on the overview", async () => {
    renderAt("/overview");
    await screen.findByRole("heading", { level: 1 });
    const text = document.querySelector("main").textContent;
    for (const part of ["Swansea University", "Interests", "Education", "Relevia", "77.46%", "BookVerse", "Olympiad", "Academic CV"]) expect(text).toContain(part);
    expect(document.querySelector("main canvas")).toBeNull();
  });
  it("lets the journey map be read with a keyboard", async () => {
    renderAt("/journey");
    const stop = await screen.findByRole("button", { name: "2025 StudyBuddy" });
    fireEvent.keyDown(stop, { key: "Enter" });
    expect(stop).toHaveAttribute("aria-pressed", "true");
  });
});
