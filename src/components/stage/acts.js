/*
 * What each exhibit does. An act is given the named parts from Blender and
 * returns `set(state)`, called when the page's state changes, and `step(dt)`,
 * called every frame, which returns true while anything is still moving.
 */
const near = (a, b) => Math.abs(a - b) < 0.0008;
const go = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** HEXALOCK. The doors, bolts, parcels, lights and display all follow the state machine. */
function locker({ nodes, own, paint, Color }) {
  const doors = Array.from({ length: 6 }, (_, i) => ({
    door: nodes[`door${i + 1}`], bolt: nodes[`bolt${i + 1}`], parcel: nodes[`parcel${i + 1}`], led: own(`led${i + 1}`, { color: "#58e0c0" }),
    open: 0, openTo: 0, unlocked: 0, slide: 1, slideTo: 1, full: false, light: new Color("#58e0c0"),
  }));
  const screen = paint(512, 264);
  own("screen", { map: screen.texture });
  const keys = {};
  let buffer = "";
  const LIGHT = { empty: "#58e0c0", occupied: "#f0a860", open: "#fff0c8", fault: "#ff6d6d", service: "#7f8ea0" };

  function display(s) {
    const { context: c, w, h } = screen;
    c.fillStyle = "#0b1d22";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#58e0c0";
    c.font = "600 22px 'Manrope Variable', sans-serif";
    c.fillText("HEXALOCK", 26, 44);
    c.fillStyle = "#8fb3b5";
    c.font = "19px 'IBM Plex Mono', monospace";
    c.textAlign = "right";
    c.fillText(s.left > 0 ? `${s.left} s` : s.state, w - 26, 44);
    c.textAlign = "left";
    c.fillStyle = "#c07a4e";
    c.fillRect(26, 74, 4, 120);
    c.fillStyle = "#f4f0e2";
    if (s.state === "PinEntry") {
      c.font = "64px 'IBM Plex Mono', monospace";
      c.fillText(s.buffer.padEnd(6, "·"), 50, 156);
    } else {
      c.font = "30px 'Manrope Variable', sans-serif";
      let line = "";
      let y = 104;
      for (const word of s.message.split(" ")) {
        if (c.measureText(`${line}${word}`).width > w - 90) { c.fillText(line, 50, y); line = ""; y += 40; }
        line += `${word} `;
      }
      c.fillText(line, 50, y);
    }
    s.boxes.forEach((b, i) => { c.fillStyle = b.fault ? LIGHT.fault : b.service ? LIGHT.service : b.pin ? LIGHT.occupied : "#24484c"; c.fillRect(26 + i * 34, 222, 26, 12); });
    screen.texture.needsUpdate = true;
  }

  return {
    picks: (name) => /^door\d|^key/.test(name),
    set(s, first) {
      display(s);
      doors.forEach((d, i) => {
        const b = s.boxes[i];
        const here = s.at === i;
        const open = here && (s.state === "DoorOpen" || s.state === "CollectOpen");
        const full = Boolean(b.pin) || (here && s.state === "CheckPIN");
        if (full && !d.full) { d.slide = first ? 0 : 1; }
        // A placed parcel slides in before its door closes; a collected one slides out.
        d.slideTo = full ? 0 : 1;
        d.full = full;
        d.openTo = open ? 1 : b.fault ? 0.22 : 0;
        d.light.set(open ? LIGHT.open : b.fault ? LIGHT.fault : b.service ? LIGHT.service : b.pin ? LIGHT.occupied : LIGHT.empty);
        if (first) { d.slide = d.slideTo; d.open = d.openTo; d.led.color.copy(d.light); }
      });
      if (s.buffer.length > buffer.length) keys[s.buffer.at(-1)] = 1;
      buffer = s.buffer;
    },
    step(dt) {
      let busy = false;
      for (const d of doors) {
        const waiting = d.openTo === 0 && Math.abs(d.slide - d.slideTo) > 0.12;
        const want = waiting ? Math.max(d.open, 0.9) : d.openTo;
        // The bolt draws back first, and shoots home only once the door has shut.
        d.unlocked = go(d.unlocked, want > 0 || d.open > 0.04 ? 1 : 0, 14, dt);
        if (want === 0 || d.unlocked > 0.85) d.open = go(d.open, want, 4.2, dt);
        if (d.open > 0.55 || d.slideTo === 0) d.slide = go(d.slide, d.slideTo, 5, dt);
        d.door.rotation.y = -d.open * 1.95;
        d.bolt.position.x = d.bolt.userData.home.x - d.unlocked * 0.09;
        d.parcel.visible = d.slide < 0.97 && (d.full || d.slide < 0.9);
        d.parcel.position.z = d.parcel.userData.home.z + d.slide * 1.25;
        d.parcel.position.y = d.parcel.userData.home.y + Math.sin(d.slide * Math.PI) * 0.12;
        d.led.color.lerp(d.light, 1 - Math.exp(-8 * dt));
        busy ||= !near(d.open, want) || !near(d.slide, d.slideTo) || !near(d.unlocked, want > 0 ? 1 : 0) || Math.abs(d.led.color.r - d.light.r) > 0.004;
      }
      for (const k of Object.keys(keys)) {
        const n = nodes[`key${k}`];
        keys[k] = Math.max(0, keys[k] - dt * 5);
        if (n) { const p = Math.sin(keys[k] * Math.PI) * 0.022; n.position.z = n.userData.home.z - p * 0.83; n.position.y = n.userData.home.y - p * 0.56; }
        if (keys[k] === 0) delete keys[k];
        busy = true;
      }
      return busy;
    },
  };
}

/** WayLetter. One value runs from sealed (0) to read (1); every part takes its place from it. */
function letter({ nodes }) {
  const LEAN = 0.62;
  const up = [0, Math.sin(LEAN), -Math.cos(LEAN)];
  const out = [0, Math.cos(LEAN), Math.sin(LEAN)];
  let at = 0;
  let to = 0;
  const sheet = nodes.letter;
  const home = sheet.userData.home;
  const pose = () => {
    nodes.flap.rotation.x = -smooth(0.02, 0.3, at) * 2.75;
    const rise = smooth(0.28, 0.58, at);
    const settle = smooth(0.56, 0.92, at);
    const open = smooth(0.6, 1, at);
    const u = rise * 0.95 - settle * 0.75;
    const n = settle * 0.95;
    sheet.position.set(home.x + settle * 0.1, home.y + up[1] * u + out[1] * n, home.z + up[2] * u + out[2] * n);
    sheet.scale.setScalar(sheet.userData.size * (1 - settle * 0.4));
    sheet.rotation.x = settle * 0.22;
    nodes.top.rotation.x = (1 - open) * 3.1;
    nodes.bottom.rotation.x = -(1 - smooth(0.56, 0.9, at)) * 3.12;
    sheet.visible = at > 0.2;
  };
  return {
    set(s, first) { to = s?.open ? 1 : 0; if (first) at = to; pose(); },
    step(dt) {
      if (at === to) return false;
      at += Math.sign(to - at) * Math.min(Math.abs(to - at), dt / 2.6);
      pose();
      return true;
    },
  };
}

/** BookVerse. The leaf turns with a bend in it, and the chosen book comes off the shelf. */
function library({ nodes }) {
  let turn = 0;
  let pages = 0;
  let pull = 0;
  let pullTo = 0;
  const leaf = nodes.leaf.isMesh ? nodes.leaf : nodes.leaf.children[0];
  const bend = (v) => { if (leaf.morphTargetInfluences) leaf.morphTargetInfluences[0] = v; };
  return {
    set(s) { if ((s?.page ?? 0) !== pages) { pages = s.page; turn = 0.0001; } pullTo = s?.book ? 1 : 0; },
    step(dt) {
      let busy = !near(pull, pullTo);
      pull = go(pull, pullTo, 4, dt);
      const p = nodes.pick;
      p.position.z = p.userData.home.z + pull * 0.42;
      p.position.y = p.userData.home.y + pull * 0.05;
      p.rotation.x = pull * 0.22;
      if (turn > 0) {
        turn = Math.min(1, turn + dt / 1.5);
        const e = smooth(0, 1, turn);
        nodes.leaf.rotation.z = e * Math.PI * 0.985;
        bend(Math.sin(e * Math.PI));
        busy = true;
        // At the end the leaf lies on the other side, where it looks like the page below it.
        if (turn === 1) { turn = 0; nodes.leaf.rotation.z = 0; bend(0); }
      }
      return busy;
    },
  };
}

/** Bushal. The last box on the stand goes when an order claims it. */
function shop({ nodes }) {
  let gone = 0;
  let to = 0;
  return {
    picks: (n) => n === "item",
    set(s, first) { to = (s?.stock ?? 1) > 0 ? 0 : 1; if (first) gone = to; },
    step(dt) {
      const item = nodes.item;
      const busy = !near(gone, to);
      gone = go(gone, to, 4.5, dt);
      item.position.y = item.userData.home.y + gone * 0.7;
      item.rotation.y = gone * 1.6;
      item.scale.setScalar(item.userData.size * Math.max(0.0001, 1 - smooth(0.35, 0.98, gone)));
      item.visible = gone < 0.97;
      return busy;
    },
  };
}


/** StudyBuddy. The surface rises and settles a little when the desk comes into view. */
function study({ nodes }) {
  let t = 0;
  const s = nodes.surface;
  return {
    step(dt) {
      if (t >= 1) return false;
      t = Math.min(1, t + dt / 1.6);
      s.position.y = s.userData.home.y + Math.sin(t * Math.PI) * 0.09;
      return true;
    },
  };
}

export const ACTS = { study, locker, letter, library, shop };
