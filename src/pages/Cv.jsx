import { Link } from "../components/transition";
import { profile, interests } from "../data/profile";
import { education } from "../data/education";
import { credentials, issuedOn } from "../data/credentials";
import { relevia } from "../data/research";
import { projects } from "../data/projects";
import { capabilities } from "../data/skills";
import { achievements, additionalAchievements, experience } from "../data/achievements";
import { experiments } from "../data/lab";
import { SITE_URL } from "../data/site";

function CvSection({ title, children }) {
  return (
    <section className="cv__part grid gap-3 border-t border-rule py-6 md:grid-cols-[11rem_1fr] md:gap-7">
      <h2 className="font-body text-base font-semibold text-ink md:pt-1">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

export default function Cv() {
  return (
    <div className="wrap cv pb-10 pt-12 sm:pt-16">
      <header className="mb-8">
        <div>
          <h1 className="text-4xl font-medium">{profile.name}</h1>
          <p className="mt-2 text-muted">{profile.role}, {profile.affiliation} · {profile.location}</p>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            <a href={profile.links.github}>GitHub</a>
            <a href={SITE_URL}>Portfolio</a>
          </p>
        </div>
        <div className="no-print mt-5 lg:mt-0">
          {profile.links.cvPdf ? (
            <a href={profile.links.cvPdf} className="btn btn-primary" download>Download PDF</a>
          ) : (
            <button type="button" className="btn btn-quiet" onClick={() => window.print()}>Print or save as PDF</button>
          )}
        </div>
      </header>

      <CvSection title="Research interests">
        <p className="text-muted">{interests.join("; ")}.</p>
      </CvSection>

      <CvSection title="Education">
        <ul className="space-y-5">
          {education.map((e) => (
            <li key={e.award}>
              <p className="font-medium text-ink">{e.award}</p>
              <p className="mt-1 text-muted">{e.institution}{e.detail ? ` · ${e.detail}` : ""}</p>
              <p className="mt-1 text-sm text-faint">{e.period || "Completed"}</p>
              {e.modules && <p className="mt-2 text-sm text-muted">{e.modulesNote} {e.modules.join("; ")}.</p>}
            </li>
          ))}
        </ul>
      </CvSection>

      <CvSection title="Credentials">
        <ul className="space-y-5">
          {credentials.map((c) => (
            <li key={c.id}>
              <p className="font-medium text-ink"><a href={c.view} className="text-ink">{c.title}</a></p>
              <p className="mt-1 text-muted">{c.provider} · {c.issuer}</p>
              <p className="mt-1 text-sm text-faint">Achievement badge, {issuedOn(c, undefined)} · {c.duration}</p>
            </li>
          ))}
        </ul>
      </CvSection>

      <CvSection title="Research project">
        <p className="font-medium text-ink"><Link to="/research/relevia" className="text-ink">{relevia.title}</Link></p>
        <p className="mt-1 text-sm text-faint">Independent project · {relevia.period}</p>
        <ul className="list-dash mt-3 space-y-2 text-muted">
          <li>Built a Python experiment pipeline comparing minimal and developed prompts on Qwen2.5-1.5B-Instruct, with recorded configurations and conversation-level data splits.</li>
          <li>Ran an exploratory prompting pilot and a larger generation study. An independently rated improvement in response quality has not yet been established.</li>
          <li>Evaluated rule-based urgent-message routing on synthetic cases and investigated filtering of generated replies. These are development tests, not independent safety or clinical validation.</li>
          <li>Measured WebLLM inference on one laptop, separating model startup, time to first token and decoding throughput. Independent human ratings, broader device testing and a controlled fine-tuning comparison remain future work.</li>
        </ul>
        <p className="mt-3 text-sm text-faint">Implementation and documentation were developed with AI coding-assistant support, as disclosed in the project repository.</p>
      </CvSection>

      <CvSection title="Further studies">
        <p><Link to="/research/diffusion">MNIST diffusion denoising</Link> · Compared two PyTorch models across 10,000 test images. Adding a Transformer lowered the overall error at all three noise levels, but stroke error rose at two of them.</p>
        <p className="mt-3"><Link to="/research/brfss">BRFSS</Link> · Reviewing evaluation protocols across health survey studies.</p>
        <p className="mt-3"><Link to="/projects/wayletter">WayLetter</Link> and <Link to="/projects#smaller">BookVerse</Link> · Android event scheduling and Laravel community software.</p>
      </CvSection>
      <CvSection title="Software and ML projects">
        <ul className="space-y-5">
          {projects.map((p) => (
            <li key={p.slug}>
              <p className="font-medium text-ink"><Link to={`/projects/${p.slug}`} className="text-ink">{p.title}</Link></p>
              <p className="mt-1 text-sm text-faint">{p.kind} · {p.period}</p>
              <p className="mt-2 text-muted">{p.summary}</p>
            </li>
          ))}
          {experiments.map((e) => (
            <li key={e.slug}>
              <p className="font-medium text-ink"><Link to={`/projects/${e.slug}`} className="text-ink">{e.title}</Link></p>
              <p className="mt-1 text-sm text-faint">University coursework · {e.period}</p>
              <p className="mt-2 text-muted">{e.summary}</p>
            </li>
          ))}
        </ul>
      </CvSection>

      <CvSection title="Technical skills">
        <dl className="space-y-3">
          {capabilities.map((c) => (
            <div key={c.area}>
              <dt className="font-medium text-ink">{c.area}</dt>
              <dd className="mt-1 text-muted">{c.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </CvSection>

      <CvSection title="Achievements and awards">
        <ul className="space-y-5">
          {achievements.map((a) => (
            <li key={a.title}>
              <p className="font-medium text-ink">{a.title} <span className="font-normal text-faint">· {a.year}</span></p>
              <p className="mt-2 text-muted">{a.detail}</p>
            </li>
          ))}
        </ul>
      </CvSection>

      <CvSection title="Leadership and experience">
        <ul className="space-y-5">
          {experience.map((e) => (
            <li key={e.title}>
              <p className="font-medium text-ink">{e.title}</p>
              <p className="mt-1 text-sm text-faint">{e.organisation} · {e.period}</p>
              <p className="mt-2 text-muted">{e.detail}</p>
            </li>
          ))}
        </ul>
      </CvSection>

      <CvSection title="Further awards">
        <dl className="space-y-4">
          {additionalAchievements.map((a) => (
            <div key={a.title}>
              <dt className="font-medium text-ink">{a.title}</dt>
              <dd className="mt-2 text-muted">{a.detail}</dd>
            </div>
          ))}
        </dl>
      </CvSection>
    </div>
  );
}
