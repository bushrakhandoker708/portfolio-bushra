import { repoTree } from "../data/site";
import { Link } from "../components/transition";
import { worldOf } from "../data/worlds";
import { step } from "../data/way";
import { projects, otherProjects, coursework } from "../data/projects";
import { Masked, PageHeader, Section, SmartLink } from "../components/ui";
import { RevealGroup, RevealItem } from "../components/motion";
import Glass from "../components/Glass";
import { LibraryWorld } from "../components/viz/SmallWorlds";
import winePlot from "../assets/img/wine-roc-pr.webp";

const by = (slug) => projects.find((p) => p.slug === slug);
/* In the order of the homepage. Each one is the bubble the visitor has already met there. */
const WORLDS = [
  { to: "/projects/relevia-app", title: "Relevia", kind: by("relevia-app").kind, line: "Supportive chat that runs in the browser", more: by("relevia-app").summary },
  { to: "/research/diffusion", title: "Diffusion", kind: "Computer vision · PyTorch coursework", line: step("/research/diffusion").line, more: "Two models restore noisy handwritten digits. The one with a Transformer has the lower overall error at every noise level, 0.015602 against 0.015955 under moderate noise. Under heavy noise it does worse on the strokes themselves." },
  { to: "/projects/hexalock", title: "HEXALOCK", kind: by("hexalock").kind, line: step("/projects/hexalock").line, more: by("hexalock").summary },
  { to: "/projects/wayletter", title: "WayLetter", kind: "Android app · coursework", line: step("/projects/wayletter").line, more: "Find an evening in a city, plan it with a reminder, and invite a friend with a sealed letter. Written in Kotlin with Firebase." },
  { to: "/projects/studybuddy", title: "StudyBuddy", kind: by("studybuddy").kind, line: step("/projects/studybuddy").line, more: by("studybuddy").summary },
  { to: "/projects/bushal", title: "Bushal", kind: by("bushal").kind, line: step("/projects/bushal").line, more: by("bushal").summary },
];
const wine = { title: "Wine quality classification", kind: "Machine learning · coursework", summary: "A comparison of k-nearest neighbours, support vector machines and linear discriminant analysis using the same white-wine dataset, preprocessing and evaluation protocol." };

export default function Projects() {
  return (
    <>
      <PageHeader title="Projects">
        <p className="lede">Each world on the homepage is something I built. Here they are in order, with what each one does.</p>
      </PageHeader>

      <section id="featured-projects" className="wrap" aria-label="Main projects">
        <ul className="drift">
          {WORLDS.map((w, i) => (
            <li key={w.to}>
              <article className="drift__world" data-world={worldOf(w.to)}>
                <Link to={w.to}>
                  <div className="drift__words">
                    <p className="drift__kind">{w.kind}</p>
                    <h2>{w.title}</h2>
                    <p className="drift__line">{w.line}</p>
                    <p className="drift__more">{w.more}</p>
                    <span className="drift__go">Open {w.title}</span>
                  </div>
                  <Glass of={w.to} eager={i === 0} sizes="(max-width: 760px) 92vw, 44vw" data-shared />
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </section>

      <Section id="further-projects" title="A smaller study">
        <ul className="project-list">
          <li>
            <Link to="/projects/wine-quality" className="project-list__link">
              <div className="project-list__image"><img src={winePlot} alt="" width="1211" height="540" loading="lazy" /></div>
              <div>
                <p className="text-sm text-faint">{wine.kind}</p>
                <h3 className="mt-2 text-2xl">{wine.title}</h3>
                <p className="mt-3 max-w-prose text-muted">{wine.summary}</p>
              </div>
              <span className="project-list__cta">Open the study</span>
            </Link>
          </li>
        </ul>
      </Section>

      <section id="smaller" aria-labelledby="smaller-heading" className="pt-12">
        <div className="wrap pb-10"><Masked id="smaller-heading" className="text-4xl">One more coursework app</Masked></div>
        <div className="worlds"><LibraryWorld item={coursework.find((c) => c.title === "BookVerse")} /></div>
      </section>

      <Section id="other" title="Other projects">
        <RevealGroup as="ul" className="grid gap-x-12 md:grid-cols-2">
          {otherProjects.map((p) => (
            <RevealItem as="li" key={p.title} className="rule-top py-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-xl">{p.title}</h3>
                <span className="text-sm text-faint">{p.year}</span>
              </div>
              <p className="mt-3 text-muted">{p.summary}</p>
              <p className="mt-3 text-sm text-faint">{p.tech.join(" · ")}</p>
              <ul className="mt-4 flex gap-4">
                {p.links.map((l) => <li key={l.href}><SmartLink href={l.href}>{l.label}</SmartLink></li>)}
              </ul>
            </RevealItem>
          ))}
        </RevealGroup>
      </Section>
      <Section id="repositories" title="Earlier work and practice">
        <div className="grid gap-7 sm:grid-cols-2">
          {[
            ["Programming practice", ["Data-Structure-And-Algorithm","Leetcode_Solutions_cpp","uri_beecrowd_c","uri_beecrowd_cpp","uri_beecrowd_python"]],
            ["Learning and experiments", ["Ai-Machine-Learning","physics-playground","EmpowerTube","empowereducation","mentalwellbeing","space-invaders","Random-Password-Generator"]],
            ["Portfolio source", ["Art-Portfolio","portfolio-bushra"]]
          ].map(([group,repos]) => <div key={group}><h3 className="mb-3 text-xl">{group}</h3>
            <ul className="space-y-2">{repos.map(repo => <li key={repo}><a href={repoTree(repo)}>{repo.replace(/[-_]/g," ")}</a></li>)}</ul></div>)}
        </div>
      </Section>
    </>
  );
}
