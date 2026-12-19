import { Link } from "../components/transition";
import { ART_PORTFOLIO, artwork } from "../data/archive";
import { interests, profile } from "../data/profile";
import { education } from "../data/education";
import { achievements, additionalAchievements, experience } from "../data/achievements";
import { moments } from "../data/moments";
import bridge from "../assets/img/bridge.webp";
import bridgeSm from "../assets/img/bridge-sm.webp";

const [olympiad, scienceFair, stage] = moments;
const [degree, ...earlier] = education;
const [prefect, ...roles] = experience;
const pieces = ["Echoes of Resilience", "Bottled Celestial Reverie", "Quiet Stratagem", "Celestial Harmony", "Terra's Gambit"].map((t) => artwork.find((a) => a.title === t));
const of = (category) => achievements.filter((a) => a.category === category);

/** A full-width band of colour: smoked olive, archive paper or the dark wall itself. */
function Band({ id, tone, title, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={`band band--${tone} band-${id}`}>
      <div className="wrap band__grid">
        <h2 id={`${id}-heading`} className="band__title">{title}</h2>
        {children}
      </div>
    </section>
  );
}

function Photo({ shot, className }) {
  return (
    <figure className={`snap ${className}`}>
      <img src={shot.src} alt={shot.alt} width={shot.w} height={shot.h} loading="lazy" decoding="async" />
      <figcaption>{shot.caption}</figcaption>
    </figure>
  );
}

const Years = ({ items }) => (
  <ol className="years">
    {items.map((a) => (
      <li key={a.title}><span className="years__n">{a.year}</span><div><h4>{a.title}</h4><p>{a.detail}</p></div></li>
    ))}
  </ol>
);

export default function About() {
  return (
    <div className="about">
      <header className="band band--night hello">
        <div className="wrap hello__grid">
          <h1 className="hello__name">Hello, I’m <span className="red">Bushra</span></h1>
          <figure className="hello__me">
            <picture>
              <source media="(max-width: 600px)" srcSet={bridgeSm} width="780" height="900" />
              <img src={bridge} alt="Bushra Khandoker taking a selfie by the Thames at night, in a black headscarf, round glasses and a long green coat. Tower Bridge is lit up behind." width="1600" height="900" fetchPriority="high" />
            </picture>
          </figure>
          <div className="hello__words">
            <p>
              I’m a final-year Computer Science student at {profile.affiliation}. I enjoy working through a problem in mathematics,
              building something I can use, and understanding where it falls short. My projects bring together these interests through
              language models, browser-based learning tools and web applications.
            </p>
            <p>
              Before university, I took part in mathematics and physics Olympiads, led science-fair teams and served as a house prefect.
              I want to pursue a master’s in machine learning to study experimental design, uncertainty and efficient inference. Alongside computing, I draw, paint and make models.
            </p>
            <nav aria-label="About sections">
              <a href="#education">Education</a>
              <a href="#achievements">Achievements</a>
              <a href="#experience">Leadership</a>
              <a href="#beyond">Art</a>
              <Link to="/cv">Full CV</Link>
            </nav>
          </div>
        </div>
      </header>

      <Band id="education" tone="paper" title="Education">
        <div className="degree">
          <p className="degree__when">{degree.period}</p>
          <h3>{degree.institution}</h3>
          <p className="degree__award">{degree.award}</p>
          <p className="degree__note">{degree.modulesNote}</p>
          <ul>{degree.modules.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
        <div className="aside">
          <h3>Research interests</h3>
          <ul>{interests.map((i) => <li key={i}>{i}</li>)}</ul>
          <h3>Before the degree</h3>
          {earlier.map((e) => <p key={e.award}>{e.award}. {e.institution}{e.detail ? `, ${e.detail}` : ""}.</p>)}
        </div>
      </Band>

      <Band id="achievements" tone="olive" title="Achievements">
        <Photo shot={olympiad} className="achievements__photo" />
        <div className="achievements__maths"><h3>Mathematics and science</h3><Years items={of("Mathematics and science")} /></div>
        <div className="achievements__school">
          <h3>Academic awards</h3><Years items={of("Academic awards")} />
          <details>
            <summary>More awards in astronomy, writing, art and speaking</summary>
            <dl>{additionalAchievements.map((a) => <div key={a.title}><dt>{a.title}</dt><dd>{a.detail}</dd></div>)}</dl>
          </details>
        </div>
      </Band>

      <Band id="experience" tone="paper" title="Leadership and experience">
        <div className="lead">
          <p className="lead__when">{prefect.period}</p>
          <h3>{prefect.title}</h3>
          <p className="lead__place">{prefect.organisation}</p>
          <p>{prefect.detail}</p>
        </div>
        <Photo shot={stage} className="experience__stage" />
        <Photo shot={scienceFair} className="experience__fair" />
        <ul className="roles">
          {roles.map((e) => (
            <li key={e.title}><h3>{e.title}</h3><p className="roles__place">{e.organisation}. {e.period}.</p><p>{e.detail}</p></li>
          ))}
        </ul>
      </Band>

      <Band id="beyond" tone="night" title="Beyond the screen">
        <p className="beyond__words">
          I work with pencil, acrylic, watercolour and clay, and use Blender for 3D modelling. A selection is in
          {" "}<Link to="/archive">Art &amp; making</Link>, with more work on
          {" "}<a href={ART_PORTFOLIO} target="_blank" rel="noopener noreferrer">my art portfolio<span className="sr-only"> (opens in a new tab)</span></a>.
        </p>
        <ul className="hang">
          {pieces.map((a) => (
            <li key={a.name}><figure><img src={a.src} alt={`${a.title}. ${a.note}`} width={a.w} height={a.h} loading="lazy" decoding="async" /><figcaption>{a.title}<span>{a.medium}{a.year ? `, ${a.year}` : ""}</span></figcaption></figure></li>
          ))}
        </ul>
      </Band>
    </div>
  );
}
