import { useParams } from "react-router-dom";
import Glass from "../components/Glass";
import { Link } from "../components/transition";
import { getProject, projects } from "../data/projects";
import { looks } from "../data/projectLooks";
import { architectures } from "../data/architecture";
import { PageIndex, Section, SmartLink, TagList } from "../components/ui";
import NotFound from "./NotFound";
import ProjectGallery from "../components/ProjectGallery";
import ProjectDecisions from "../components/ProjectDecisions";
import ArchitectureMap from "../components/ArchitectureMap";
import HexalockSim from "../components/viz/HexalockSim";
import Grapher from "../components/viz/Grapher";
import ModelStage from "../components/stage/ModelStage";
import ReleaseGate from "../components/viz/ReleaseGate";
import StockRace from "../components/viz/StockRace";
import { MediaReveal } from "../components/MediaMotion";

function Bullets({ items }) {
  return <ul className="list-dash space-y-3 text-muted">{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

function Facts({ p }) {
  return (
    <dl className="case__facts">
      <div><dt>Period</dt><dd>{p.period}</dd></div>
      <div><dt>Status</dt><dd>{p.status}</dd></div>
      <div><dt>Contribution</dt><dd>{p.contribution}</dd></div>
      <div><dt>Links</dt><dd className="flex flex-wrap gap-x-5 gap-y-1">{p.links.map((l) => <SmartLink key={l.href} href={l.href}>{l.label}</SmartLink>)}</dd></div>
    </dl>
  );
}

const INDEX = [["try", "Try it"], ["overview", "Overview"], ["decisions", "Decisions"], ["architecture", "Architecture"], ["implementation", "How it works"], ["screenshots", "Screenshots"], ["validation", "Checks and limits"]];
/* Each project opens with the one idea that is easiest to understand by doing it. */
const PIECES = { hexalock: HexalockSim, studybuddy: Grapher, "relevia-app": ReleaseGate, bushal: StockRace };

export default function ProjectCase() {
  const { slug } = useParams();
  const p = getProject(slug);
  if (!p) return <NotFound />;
  const look = looks[slug];
  const arch = architectures[slug];
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  const Piece = PIECES[slug];

  return (
    <article className="case" data-accent={look.accent} data-project={slug}>
      {slug === "studybuddy" ? (
        <>
          <header className="wrap case__head case__intro">
            <div>
              <p className="eyebrow mb-4">{p.kind}</p>
              <h1 className="page-header__title">{p.title}</h1>
            </div>
            <p className="lede mt-6">{p.summary}</p>
          </header>
          <div className="desk">
            <ModelStage name="study" cover shared priority label="Model of a sunlit desk with an open notebook. A wavy mathematical surface stands above its pages, beside squared paper, a set square, an hourglass and a small tree." />
          </div>
          <div className="wrap case__top">
            <Piece stage={{}} />
            <Facts p={p} />
          </div>
        </>
      ) : (
        <div className="wrap case__top">
          <header className="case__head">
            <p className="eyebrow mb-4">{p.kind}</p>
            <h1 className="page-header__title">{p.title}</h1>
            <p className="lede mt-6">{p.summary}</p>
            <Facts p={p} />
          </header>
          <Piece key={slug} stage={{ shared: true, priority: true, cover: true }} />
        </div>
      )}
      <PageIndex items={INDEX} accent={look.accent} />

      <Section id="overview" title="What it does" accent={look.accent}>
        <p className="prose-body text-lg">{p.overview}</p>
        <div className="mt-8"><Bullets items={p.features} /></div>
        <div className="mt-8"><TagList items={p.tech} label="Technologies" /></div>
      </Section>
      <MediaReveal as="figure" className="wrap case__cover">
        <img src={p.cover.src} alt={p.cover.alt} width={p.cover.w} height={p.cover.h} loading="lazy" />
        <figcaption className="note mt-3">The project itself. {p.cover.alt}.</figcaption>
      </MediaReveal>

      <ProjectDecisions slug={slug} accent={look.accent} />

      {arch && (
        <Section id="architecture" title="How the parts connect" accent={look.accent} stack>
          <ArchitectureMap arch={arch} />
        </Section>
      )}

      <Section id="implementation" title="How it works" accent={look.accent}>
        <dl className="detail-list">
          {p.implementation.map((item) => (
            <MediaReveal key={item.title}>
              <dt>{item.title}</dt>
              <dd>
                <p>{item.detail}</p>
                {item.source && <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm"><SmartLink href={item.source.href}>{item.source.label}</SmartLink>{item.sources?.map((source) => <SmartLink key={source.href} href={source.href}>{source.label}</SmartLink>)}</p>}
              </dd>
            </MediaReveal>
          ))}
        </dl>
      </Section>

      {p.gallery.length > 0 && (
        <Section id="screenshots" title={p.galleryTitle ?? "Screenshots"} accent={look.accent} stack>
          <ProjectGallery figures={p.gallery} />
        </Section>
      )}

      <Section id="validation" title="Checks and limits" accent={look.accent}>
        <p className="prose-body text-lg">{p.checked}</p>
        <h3 className="mb-5 mt-10 text-2xl">What is still missing</h3>
        <Bullets items={p.limitations} />
      </Section>

      <nav aria-label="Next project" className="wrap next-up">
        <Link to={`/projects/${next.slug}`}>
          <span><small>Next project</small><strong>{next.title}</strong><span>{next.tagline}</span></span>
          <Glass of={`/projects/${next.slug}`} sizes="26rem" />
        </Link>
        <p><Link to="/projects">All projects</Link></p>
      </nav>
    </article>
  );
}
