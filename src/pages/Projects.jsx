import { repoTree } from "../data/site";
import { Link } from "../components/transition";
import { worldOf } from "../data/worlds";
import { step } from "../data/way";
import { projects, otherProjects, coursework } from "../data/projects";
import { Masked, PageHeader, Section, SmartLink } from "../components/ui";
import PhycodeFeature from "../components/PhycodeFeature";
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

const PRACTICE = [
  ["Programming practice", ["Data-Structure-And-Algorithm", "Leetcode_Solutions_cpp", "uri_beecrowd_c", "uri_beecrowd_cpp", "uri_beecrowd_python"]],
  ["Learning and experiments", ["Ai-Machine-Learning", "physics-playground", "EmpowerTube", "empowereducation", "mentalwellbeing", "space-invaders", "Random-Password-Generator"]],
  ["Portfolio source", ["Art-Portfolio", "portfolio-bushra"]],
];

export default function Projects() {
  return (
    <>
      <PageHeader title="Projects">
        <p className="lede">I build computational systems that help people investigate how the world works.</p>
      </PageHeader>

      <PhycodeFeature />

      <section id="featured-projects" className="wrap" aria-label="Main projects">
        <ul className="drift">
          {WORLDS.map((w) => (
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
                  <Glass of={w.to} sizes="(max-width: 760px) 92vw, 44vw" data-shared />
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </section>

      <section id="smaller" aria-labelledby="smaller-heading" className="smaller">
        <div className="wrap"><Masked id="smaller-heading">Smaller coursework</Masked></div>
        <div className="worlds"><LibraryWorld item={coursework.find((c) => c.title === "BookVerse")} /></div>
        <div id="further-projects" className="wrap">
          <Link to="/projects/wine-quality" className="project-list__link">
            <div className="project-list__image"><img src={winePlot} alt="" width="1211" height="540" loading="lazy" /></div>
            <div>
              <p className="text-sm text-faint">{wine.kind}</p>
              <h3 className="mt-2">{wine.title}</h3>
              <p className="mt-3 max-w-prose text-muted">{wine.summary}</p>
            </div>
            <span className="project-list__cta">Open the study</span>
          </Link>
        </div>
      </section>

      <Section id="repositories" title="Earlier work and practice">
        <ul className="earlier">
          {otherProjects.map((p) => (
            <li key={p.title} className="earlier__lead">
              <h3>{p.title}</h3>
              <p>{p.summary}</p>
              <p className="note">{p.year}. {p.tech.join(", ")}. {p.links.map((l) => <SmartLink key={l.href} href={l.href}>{l.label}</SmartLink>)}</p>
            </li>
          ))}
          {PRACTICE.map(([group, repos]) => (
            <li key={group}>
              <h4>{group}</h4>
              <ul>{repos.map((repo) => <li key={repo}><a href={repoTree(repo)}>{repo.replace(/[-_]/g, " ")}</a></li>)}</ul>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
