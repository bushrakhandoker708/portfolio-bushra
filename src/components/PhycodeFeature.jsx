import { Link } from "./transition";
import { LINE, LINKS, SUMMARY } from "../phycode/facts";
import { search, trace } from "../phycode/orbit";
import earth from "../phycode/art/earth.webp";
import earthSmall from "../phycode/art/earth-sm.webp";
import earthMiddle from "../phycode/art/earth-md.webp";
import rocket from "../phycode/art/rocket.webp";
import bird from "../phycode/art/phi-explaining.webp";

const { launches } = search();
const paths = launches.map((l) => ({ v: l.v, ok: l.ok, d: trace(l.v, 3.4, 5).d }));

/** PhyCode at the head of the projects: the Earth, and the ten launches its search really makes. */
export default function PhycodeFeature() {
  return (
    <section id="phycode" className="phycode" aria-labelledby="phycode-title">
      <div className="orbit-sky">
        <img className="earth" src={earth} srcSet={`${earthSmall} 760w, ${earthMiddle} 1000w, ${earth} 1500w`} sizes="(max-width: 860px) 126vw, 58vw" width="1500" height="1500" alt="" decoding="async" loading="lazy" fetchpriority="low" />
        <svg className="orbits" viewBox="0 -3 2.2 3" aria-hidden="true">{paths.map((p) => <path key={p.v} className="launch" data-ok={p.ok} d={p.d} />)}</svg>
        <img className="rocket" src={rocket} width="160" height="720" alt="" loading="lazy" />
        <img className="phi" src={bird} width="360" height="531" loading="lazy" fetchpriority="low" alt="Phi, PhyCode’s teal bird, watching ten launches leave the Earth" />
      </div>
      <div className="phycode__words">
        <h2 id="phycode-title">PhyCode</h2>
        <p className="phycode__line">{LINE}</p>
        <p>{SUMMARY}</p>
        <ul className="phycode__doors">
          <li><Link className="phycode__main" to="/projects/phycode">Explore case study</Link></li>
          <li><a href={LINKS.app} rel="noreferrer">Launch PhyCode</a></li>
          <li><a href={LINKS.code} rel="noreferrer">View source code</a></li>
        </ul>
        <dl>
          <div><dt>Role</dt><dd>Solo developer and project creator</dd></div>
          <div><dt>Focus</dt><dd>Machine learning, scientific computing, algorithms, interactive 3D visualisation and educational technology</dd></div>
          <div><dt>Submitted to</dt><dd>ForgeHacks December 2026, AI and Education track</dd></div>
        </dl>
      </div>
      <figure className="phycode__code">
        <pre tabIndex={0} aria-label="Python: the test inside the search"><code>{"mid = (low + high) // 2\nif escapes(speeds[mid]):\n    high = mid\nelse:\n    low = mid + 1"}</code></pre>
        <figcaption>These lines chose the ten launches drawn here.</figcaption>
      </figure>
    </section>
  );
}
