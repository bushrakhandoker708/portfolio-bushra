import { Link } from "../components/transition";
import { profile, interests } from "../data/profile";
import { education } from "../data/education";
import { projects, coursework } from "../data/projects";
import { capabilities } from "../data/skills";
import { achievements, experience } from "../data/achievements";
import { relevia } from "../data/research";
import { credentials } from "../data/credentials";
import Credential from "../components/credentials/Credential";
import { SITE_URL, LAST_UPDATED } from "../data/site";

const SELECTED = ["International Youth Math Challenge", "Bangladesh Physics Olympiad", "Higher Secondary Certificate (Science)", "Bangladesh Mathematical Olympiad"];

/** The whole portfolio on one printable page: no scenes, no reveals, ink on ivory. */
export default function Overview() {
  return (
    <div className="paper">
      <article className="wrap paper__sheet">
        <header>
          <div>
            <h1>{profile.name}</h1>
            <p>{profile.role}, {profile.affiliation}. {profile.location}.</p>
          </div>
          <ul className="paper__links">
            <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
            <li><a href={profile.links.github}>{profile.links.github.replace("https://", "")}</a></li>
            <li><a href={profile.links.cvPdf}>Academic CV (PDF)</a></li>
            <li className="print-only">{SITE_URL.replace("https://", "")}</li>
          </ul>
        </header>

        <section className="paper__lead" aria-label="Summary">
          <p>I build intelligent systems and investigate how they behave, above all which errors an average score hides. I am in my final year and preparing to apply for a master’s in machine learning.</p>
          <p><b>Interests</b> {interests.join(", ")}.</p>
        </section>

        <section>
          <h2>Research</h2>
          <div>
            <h3><Link to="/research/relevia">Relevia: prompting a small language model for supportive dialogue</Link></h3>
            <p className="paper__meta">Independent project, {relevia.period}. Preliminary.</p>
            <p>Compared two prompts on Qwen2.5-1.5B-Instruct. Relevance changed by +0.125 on a five-point scale, 95% interval −0.875 to +1.125 over eight scenarios, so the pilot is inconclusive. Ratings came from an unblinded coding agent. Human ratings and a controlled fine-tuning run are the next steps.</p>
            <h3><Link to="/research/brfss">BRFSS: when can health prediction scores be compared?</Link></h3>
            <p className="paper__meta">Literature review and study design. No results yet.</p>
          </div>
        </section>

        <section>
          <h2>Machine learning results</h2>
          <div>
            <table>
              <thead><tr><th scope="col">Study</th><th scope="col">Headline</th><th scope="col">What it hid</th></tr></thead>
              <tbody>
                <tr>
                  <th scope="row"><Link to="/research/diffusion">Diffusion denoising, MNIST</Link></th>
                  <td>Adding a Transformer lowered squared error by 0.81 to 2.21% and raised SSIM at all three noise levels</td>
                  <td>Stroke error rose by 2.99% at step 175 and 0.31% at step 25. It fell by 0.84% at step 100</td>
                </tr>
                <tr>
                  <th scope="row"><Link to="/projects/wine-quality">Wine quality, three classifiers</Link></th>
                  <td>RBF SVM, 77.46% accuracy on 1,189 wines</td>
                  <td>It found 58.02% of the poor wines</td>
                </tr>
              </tbody>
            </table>
            <p className="paper__meta">University coursework, 2026. Each rests on a single training run or a single split.</p>
          </div>
        </section>

        <section>
          <h2>Education</h2>
          <div>
            {education.map((e) => (
              <div key={e.award} className="paper__item">
                <h3>{e.award}</h3>
                <p className="paper__meta">{e.institution}. {e.detail ? `${e.detail}. ` : ""}{e.period || "Completed"}.</p>
                {e.modules && <p>{e.modules.join(", ")}.</p>}
              </div>
            ))}
          </div>
        </section>

        <section id="credentials">
          <h2>Credentials &amp; Professional Development</h2>
          <div>{credentials.map((c) => <Credential key={c.id} of={c} />)}</div>
        </section>

        <section>
          <h2>Projects</h2>
          <ul className="paper__two">
            <li>
              <h3><Link to="/projects/phycode">PhyCode</Link></h3>
              <p>Interactive computational physics with a small multilingual classifier. Solo project, built with AI coding assistance and submitted to ForgeHacks, December 2026. Python, scikit-learn, TypeScript, Three.js.</p>
            </li>
            {projects.map((p) => (
              <li key={p.slug}>
                <h3><Link to={`/projects/${p.slug}`}>{p.title}</Link></h3>
                <p>{p.tagline}. {p.kind.includes("team") ? "Team of six." : "Individual."} {p.tech.slice(0, 4).join(", ")}.</p>
              </li>
            ))}
            {coursework.map((c) => (
              <li key={c.title}>
                <h3>{c.title === "WayLetter" ? <Link to="/projects/wayletter">{c.title}</Link> : c.title}</h3>
                <p>{c.title === "WayLetter" ? "Android app for local events and reminders." : "Reading community with review and membership rules."} Coursework. {c.tech.join(", ")}.</p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Skills, with evidence</h2>
          <dl>
            {capabilities.map((c) => (
              <div key={c.area} className="paper__item"><dt>{c.area}</dt><dd>{c.items.join(", ")}. <Link to={c.href}>{c.evidence}</Link>.</dd></div>
            ))}
          </dl>
        </section>

        <section>
          <h2>Selected achievements</h2>
          <ul>
            {SELECTED.map((t) => achievements.find((a) => a.title === t)).map((a) => <li key={a.title} className="paper__item"><b>{a.title}</b>, {a.year}. {a.detail}</li>)}
            <li className="paper__item"><b>{experience[0].title}</b>, {experience[0].period}. Led 92 cadets.</li>
          </ul>
        </section>

        <footer>
          <button type="button" className="btn no-print" onClick={() => window.print()}>Print this page</button>
          <Link to="/" className="btn no-print">Open the interactive portfolio</Link>
          <p>Updated {new Date(LAST_UPDATED).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p>
        </footer>
      </article>
    </div>
  );
}
