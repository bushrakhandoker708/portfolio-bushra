import { useState } from "react";
import { Link } from "../components/transition";
import { credentialOf } from "../data/credentials";
import { hope, links, stops, strands } from "../data/journey";
import { PageHeader, Section } from "../components/ui";

const COL = 152;
const ROW = 160;
const BW = 130;
const BH = 80;
const X = (s) => 14 + s.col * COL;
const Y = (s) => 70 + strands.findIndex((r) => r.id === s.strand) * ROW;
const byId = Object.fromEntries(stops.map((s) => [s.id, s]));
const accentOf = (s) => strands.find((r) => r.id === s.strand).accent;

// Right angles only: along, one turn in the gap before the target, along again.
const route = ([a, b]) => {
  const [p, q] = [byId[a], byId[b]];
  const [x1, y1, x2, y2] = [X(p) + BW, Y(p) + BH / 2, X(q), Y(q) + BH / 2];
  return y1 === y2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${x2 - 12}V${y2}H${x2}`;
};

function Milestone({ id }) {
  const c = credentialOf(id);
  return <div className="milestone"><img src={c.artSm} alt={c.alt} className="badge-chip" width="320" height="320" loading="lazy" /><a className="btn btn-quiet" href={c.verify}>Verify authenticity</a></div>;
}

export default function Journey() {
  const [at, setAt] = useState("relevia");
  const stop = byId[at];
  const near = new Set([at, ...links.filter((l) => l.includes(at)).flat()]);
  return (
    <>
      <PageHeader title="Competitions, paint and code" accent="gold">
        <p className="lede max-w-3xl">Mathematics, making things and computing grew up side by side. Choose a point to see what sits next to it. The same story is written out below.</p>
      </PageHeader>
      <section aria-label="Journey map" className="wrap journey">
        <div className="journey__scroll" tabIndex={0} role="region" aria-label="Map, scrolls sideways on small screens">
          <svg viewBox="0 0 1372 474">
            {strands.map((s, i) => <text key={s.id} x="14" y={52 + i * ROW} className="journey__strand" data-accent={s.accent}>{s.label}</text>)}
            {links.map((l) => <path key={l.join()} d={route(l)} className="journey__link" data-on={l.includes(at)} />)}
            {stops.map((s) => (
              <g
                key={s.id} role="button" tabIndex={0} aria-pressed={s.id === at} data-accent={accentOf(s)} data-near={near.has(s.id)}
                onClick={() => setAt(s.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setAt(s.id); } }}
              >
                <rect x={X(s)} y={Y(s)} width={BW} height={BH} rx="5" />
                <foreignObject x={X(s)} y={Y(s)} width={BW} height={BH}><div className="journey__box">{s.credential && <img src={credentialOf(s.credential).artSm} alt="" className="badge-chip" width="320" height="320" />}<small>{s.mapWhen ?? s.when}</small> <span>{s.short ?? s.label}</span></div></foreignObject>
              </g>
            ))}
          </svg>
        </div>
        <div className="journey__detail" aria-live="polite" data-accent={accentOf(stop)}>
          <div>
            <p className="num">{stop.when}</p>
            <h2>{stop.label}</h2>
          </div>
          <div>
            <p>{stop.text}</p>
            {stop.credential && <Milestone id={stop.credential} />}
            <p><Link to={stop.to} className="arrow-link">See {stop.label}</Link></p>
          </div>
        </div>
        <p className="note">Lines join things that share a theme. They do not claim that one led to the other.</p>
      </section>
      <Section id="written" title="In order" accent="lavender">
        <ol className="path">
          {stops.map((s) => <li key={s.id}><p className="num">{s.when}</p><div><h3><Link to={s.to} className="text-ink">{s.label}</Link></h3><p>{s.text}</p>{s.credential && <Milestone id={s.credential} />}</div></li>)}
          <li data-now><p className="num">{hope.when}</p><div><h3>{hope.label}</h3><p>{hope.text}</p></div></li>
        </ol>
        <p className="mt-8 flex flex-wrap gap-x-8"><Link to="/about" className="arrow-link">More about me</Link><Link to="/cv">Full CV</Link></p>
      </Section>
    </>
  );
}
