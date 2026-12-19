/*
 * A browser recreation of HEXALOCK's behaviour: six compartments, six-digit
 * PINs, an eight-digit token made of the compartment and PIN, a timeout, a
 * lockout after repeated wrong PINs, and maintenance. The team's own model is
 * in Simulink and Stateflow; its exact timings are not published, so the two
 * durations below are this page's choice.
 */
export const TIMEOUT_S = 30;
export const LOCKOUT_S = 15;
export const MAX_FAILS = 3;

const free = () => ({ pin: null, service: false, fault: false });
export const initial = {
  state: "Idle",
  boxes: [free(), { ...free(), pin: "204816" }, free(), free(), free(), free()],
  at: null, // compartment in use
  buffer: "",
  fails: 0,
  left: 0, // seconds until timeout or end of lockout
  message: "Choose what to do.",
  receipt: null,
  log: ["Idle"],
};

export const token = (box, pin) => String(box + 1).padStart(2, "0") + pin;
export const readToken = (t) => (/^\d{8}$/.test(t) ? { box: Number(t.slice(0, 2)) - 1, pin: t.slice(2) } : null);
const usable = (b) => !b.service && !b.fault;

function go(s, state, patch = {}) {
  return { ...s, ...patch, state, log: [...s.log, state].slice(-9) };
}
const patchBox = (s, i, patch) => s.boxes.map((b, k) => (k === i ? { ...b, ...patch } : b));

/** The PIN is drawn outside and passed in, so the machine itself stays predictable. */
export function reduce(s, e) {
  switch (e.type) {
    case "store":
      if (s.state !== "Idle") return s;
      if (!s.boxes.some((b) => !b.pin && usable(b))) return { ...s, message: "Every compartment is in use or out of service." };
      return go(s, "SelectLocker", { left: TIMEOUT_S, receipt: null, message: "Pick an empty compartment." });
    case "collect":
      if (s.state !== "Idle") return s;
      return go(s, "PinEntry", { left: TIMEOUT_S, buffer: "", receipt: null, message: "Enter the six-digit PIN, then confirm." });
    case "pick": {
      const b = s.boxes[e.box];
      if (s.state === "Maintenance") {
        if (b.pin) return { ...s, message: `Compartment ${e.box + 1} holds a parcel, so it stays in service.` };
        return { ...s, boxes: patchBox(s, e.box, b.fault ? { fault: false } : { service: !b.service }), message: b.fault ? `Fault cleared on ${e.box + 1}.` : `Compartment ${e.box + 1} ${b.service ? "back in" : "out of"} service.` };
      }
      if (s.state !== "SelectLocker") return s;
      if (b.pin || !usable(b)) return { ...s, message: `Compartment ${e.box + 1} is not available.` };
      return go(s, "DoorOpen", { at: e.box, left: TIMEOUT_S, message: `Compartment ${e.box + 1} is open. Put the parcel inside.` });
    }
    case "parcel":
      if (s.state === "DoorOpen") return go(s, "CheckPIN", { left: 0, message: "Parcel detected. Door closing, PIN being checked." });
      if (s.state === "CollectOpen") return go(s, "Idle", { boxes: patchBox(s, s.at, { pin: null }), at: null, left: 0, fails: 0, message: "Parcel taken. The compartment is free again." });
      return s;
    case "pin":
      if (s.state !== "CheckPIN") return s;
      if (s.boxes.some((b) => b.pin === e.pin)) return { ...go(s, "CheckPIN"), message: "That PIN is already in use. Drawing another." };
      return go(s, "Idle", { boxes: patchBox(s, s.at, { pin: e.pin }), receipt: { box: s.at, pin: e.pin, token: token(s.at, e.pin) }, at: null, message: "Stored. Here is the receipt." });
    case "key":
      if (s.state !== "PinEntry" || s.buffer.length >= 6) return s;
      return { ...s, buffer: s.buffer + e.digit, left: TIMEOUT_S };
    case "clear":
      return s.state === "PinEntry" ? { ...s, buffer: "" } : s;
    case "confirm": {
      if (s.state !== "PinEntry") return s;
      if (s.buffer.length < 6) return { ...s, message: "A PIN has six digits." };
      return open(s, s.boxes.findIndex((b) => b.pin === s.buffer), "That PIN does not match.");
    }
    case "scan": {
      if (s.state !== "PinEntry" && s.state !== "Idle") return s;
      const t = readToken(e.token);
      const ok = t && s.boxes[t.box]?.pin === t.pin;
      return open(s.state === "Idle" ? go(s, "PinEntry") : s, ok ? t.box : -1, "That barcode does not match a stored parcel.");
    }
    case "fault":
      if (s.at === null) return s;
      return go(s, "Fault", { boxes: patchBox(s, s.at, { fault: true }), left: 0, message: `Compartment ${s.at + 1} did not close. It is blocked until maintenance clears it.` });
    case "maintenance":
      if (s.state === "Maintenance") return go(s, "Idle", { message: "Choose what to do." });
      if (s.state !== "Idle" && s.state !== "Fault") return s;
      return go(s, "Maintenance", { at: null, receipt: null, left: 0, message: "Pick an empty compartment to take it in or out of service." });
    case "cancel":
      if (["Idle", "Lockout", "CheckPIN"].includes(s.state)) return s;
      return go(s, "Idle", { at: null, buffer: "", left: 0, message: "Choose what to do." });
    case "tick": {
      if (s.left <= 0) return s;
      if (s.left > 1) return { ...s, left: s.left - 1 };
      if (s.state === "Lockout") return go(s, "Idle", { fails: 0, left: 0, message: "The lockout is over. Choose what to do." });
      return go(go(s, "Timeout"), "Idle", { at: null, buffer: "", left: 0, message: "Nothing happened for a while, so the operation was cancelled." });
    }
    default:
      return s;
  }
}

function open(s, box, refusal) {
  if (box >= 0) return go(s, "CollectOpen", { at: box, buffer: "", fails: 0, left: TIMEOUT_S, message: `Compartment ${box + 1} is open. Take the parcel.` });
  const fails = s.fails + 1;
  if (fails >= MAX_FAILS) return go(s, "Lockout", { fails, buffer: "", left: LOCKOUT_S, message: "Three wrong attempts. Entry is paused." });
  return { ...s, fails, buffer: "", left: TIMEOUT_S, message: `${refusal} ${MAX_FAILS - fails} ${MAX_FAILS - fails === 1 ? "try" : "tries"} left.` };
}
