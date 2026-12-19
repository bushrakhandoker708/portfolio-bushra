import { useEffect, useReducer } from "react";
import { initial, reduce, token } from "./lockerMachine";
import ModelStage from "../stage/ModelStage";

const draw = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));

/** Bars drawn from the digits for show. This is not a scannable code. */
const Bars = ({ digits }) => (
  <svg viewBox="0 0 160 34" aria-hidden="true" className="locker__bars">
    {[...digits].map((d, i) => [0, 1, 2].map((k) => <rect key={`${i}${k}`} x={i * 20 + k * 6.4} width={1.2 + ((Number(d) * (k + 3)) % 4)} height="34" />))}
  </svg>
);

export default function HexalockSim({ stage }) {
  const [s, send] = useReducer(reduce, initial);
  useEffect(() => {
    if (s.left <= 0) return undefined;
    const t = window.setInterval(() => send({ type: "tick" }), 1000);
    return () => window.clearInterval(t);
  }, [s.left]);
  useEffect(() => {
    if (s.state !== "CheckPIN") return undefined;
    const t = window.setTimeout(() => send({ type: "pin", pin: draw() }), 900);
    return () => window.clearTimeout(t);
  }, [s.state, s.log]);

  const open = s.state === "DoorOpen" || s.state === "CollectOpen";
  const picking = s.state === "SelectLocker" || s.state === "Maintenance";
  const stored = s.boxes.map((b, i) => ({ ...b, i })).filter((b) => b.pin);
  const status = (b, i) => (open && s.at === i ? "open" : b.fault ? "fault" : b.service ? "out of service" : b.pin ? "occupied" : "empty");

  // Doors and keys on the model do the same as the buttons beside it.
  const onPick = (part) => {
    if (/^door/.test(part)) return send({ type: "pick", box: Number(part.slice(4)) - 1 });
    if (/^key\d/.test(part)) return send({ type: "key", digit: part.slice(3) });
    if (part === "keys") return send({ type: "clear" });
    return part === "keyh" ? send({ type: "confirm" }) : undefined;
  };

  return (
    <div className="try">
      <ModelStage name="locker" state={s} onPick={onPick} label="Model of a steel parcel locker with six numbered doors, a small display and a keypad." {...stage} />
      <section id="try" aria-label="Try it" className="try__panel locker">
        <h2>Work the locker</h2>
        <p>Store a parcel, then collect it with its PIN or a simulated scan. You can also jam a door, or get the PIN wrong three times.</p>
        <p className="locker__message" role="status">{s.message}{s.left > 0 && <span className="num" aria-hidden="true"> {s.left} s</span>}</p>
        <ul className="locker__boxes">
          {s.boxes.map((b, i) => {
            const st = status(b, i);
            return <li key={i}><button type="button" disabled={!picking} data-status={st.split(" ")[0]} data-pick={picking && !b.pin} onClick={() => send({ type: "pick", box: i })}><b className="num"><span className="sr-only">Compartment </span>{i + 1}<span className="sr-only">, </span></b><span>{st === "out of service" ? "service" : st}</span></button></li>;
          })}
        </ul>
        {s.state === "Idle" && (
          <div className="locker__actions">
            <button type="button" className="btn btn-primary" onClick={() => send({ type: "store" })}>Store a parcel</button>
            <button type="button" className="btn btn-quiet" onClick={() => send({ type: "collect" })}>Collect a parcel</button>
          </div>
        )}
        {open && (
          <div className="locker__actions">
            <button type="button" className="btn btn-primary" onClick={() => send({ type: "parcel" })}>{s.state === "DoorOpen" ? "Place parcel and close" : "Take parcel and close"}</button>
            <button type="button" className="btn btn-quiet" onClick={() => send({ type: "fault" })}>Jam the door</button>
          </div>
        )}
        {s.state === "PinEntry" && (
          <div className="locker__entry">
            <p className="locker__buffer num" aria-label={`${s.buffer.length} of 6 digits entered`}>{s.buffer.padEnd(6, "·")}</p>
            <div className="locker__keys">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" onClick={() => send({ type: "key", digit: d })}>{d}</button>)}
              <button type="button" onClick={() => send({ type: "clear" })}>Clear</button>
              <button type="button" onClick={() => send({ type: "key", digit: "0" })}>0</button>
              <button type="button" onClick={() => send({ type: "confirm" })}>OK</button>
            </div>
          </div>
        )}
        {(s.state === "Idle" || s.state === "PinEntry") && stored.length > 0 && (
          <div className="locker__scan">
            <p className="note">Simulated scans. Parcels stored now:</p>
            {stored.map((b) => <button key={b.i} type="button" onClick={() => send({ type: "scan", token: token(b.i, b.pin) })}>Scan {token(b.i, b.pin)}<span> PIN {b.pin}</span></button>)}
            <button type="button" onClick={() => send({ type: "scan", token: "03999999" })}>Scan a wrong code</button>
          </div>
        )}
        {s.receipt && <div className="locker__receipt"><Bars digits={s.receipt.token} /><p className="num">{s.receipt.token}</p><p>Compartment {s.receipt.box + 1}, PIN {s.receipt.pin}</p></div>}
        <div className="locker__actions locker__actions--small">
          {(s.state === "Idle" || s.state === "Fault" || s.state === "Maintenance") && <button type="button" onClick={() => send({ type: "maintenance" })}>{s.state === "Maintenance" ? "Finish maintenance" : "Maintenance"}</button>}
          {!["Idle", "Lockout", "CheckPIN", "Maintenance"].includes(s.state) && <button type="button" onClick={() => send({ type: "cancel" })}>Cancel</button>}
        </div>
        <ol className="locker__log" aria-label="States visited">{s.log.map((x, i) => <li key={`${i}${x}`}>{x}</li>)}</ol>
        <p className="note">A recreation made for this page, with a Blender model and a small JavaScript state machine. The team’s own version is in Simulink and Stateflow, shown below. The waiting times here are not the team’s.</p>
      </section>
    </div>
  );
}
