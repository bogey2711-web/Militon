import { PX, REV, rng, clamp, part, smooth } from './draw.js?v=3';
// What the jet does for each score:
//   0 engine coughs, smokes and loses height   10 lights the afterburner
//  30 barrel roll                              60 strafes a truck convoy
//  85 guns down a jet: fire, wing off          100 missile: blows the jet up
const LAND = ['base', 'field', 'sea', 'sea', 'peaks', 'sand', 'front', 'base'];
const PROPS = { base: ['hangar', 'crate', 'hangar', 'truck'], field: ['tree', 'bale', 'farm', 'bush', 'tree'], sea: [], peaks: ['pine', 'rock', 'pine', 'rock'], sand: ['rock', 'bush'], front: ['trap', 'bunker', 'crater', 'wire', 'rubble'] };
const CHUNK = 160, AHEAD = 84;

/** A jet seen side-on, nose to the right, centred on x, y. */
function jet(s, x, y, { roll = 0, tilt = 0, flame = 1, dim = 0, wingOff = false, now = 0, flip = false } = {}) {
  s.shear(x, y, tilt, () => {
    const P = (pts, c) => s.poly(0, 0, pts.map(([a, b]) => [flip ? -a : a, Math.round(b)]), Math.max(0, c - dim));
    const c = Math.cos(roll), w = Math.sin(roll + 0.32); // wings always show a little
    if (flame > 0) {
      const f = flame * (0.8 + 0.2 * Math.sin(now / 23));
      P([[-24, -3], [-24 - 17 * f, 0], [-24, 3]], 6 + dim); P([[-24, -2], [-24 - 9 * f, 0], [-24, 2]], 7 + dim);
    }
    if (!wingOff) P([[-8, 0], [5, 0], [-4, -20 * w], [-11, -20 * w]], 3);
    P([[-24, 0], [-15, 0], [-22, -9 * w], [-26, -9 * w]], 3);
    P([[-24, -2 * c], [-12, -2 * c], [-20, -13 * c], [-25, -13 * c]], 5);
    P([[-25, -3], [-8, -4], [8, -4], [19, -2], [28, 0], [28, 1], [17, 3], [-25, 3]], 6);
    P([[4, -3 * c], [8, -7 * c], [13, -7 * c], [19, -2 * c]], 7);
    P([[-25, 1], [16, 1], [16, 2], [-25, 2]], 4);
    P([[-26, -3], [-22, -3], [-22, 3], [-26, 3]], 7);
    P([[-10, 0], [6, 0], [-5, 22 * w], [-12, 22 * w]], 4);
    P([[-24, 0], [-14, 0], [-22, 10 * w], [-26, 10 * w]], 4);
  }, 150, 110, 75, 55);
}

const truck = (s, x, y, o, now) => {
  const b = s.box.bind(s), t = o.hit ? now - o.hit : -1, d = o.hit ? 2 : 0;
  b(x - 14, y - 15, 19, 11, 4 - d); b(x + 6, y - 12, 8, 8, 5 - d); b(x + 9, y - 10, 4, 3, 1); b(x - 11, y - 4, 5, 4, 5 - d); b(x + 6, y - 4, 5, 4, 5 - d);
  if (o.hit) { s.flames(x - 12, y - 8, 22, 18, now); s.smoke(x, y - 16, now, { n: 8, rise: 34, back: 20, size: 10, pace: 1200, c: 4 }); if (t < 300) s.blast(x, y - 8, t, 0.6); }
};

export const plane = {
  drift: 70,
  plan(s, a) {
    const p = a.points, at = (T, dx) => a.to * PX + s.drift + (s.still ? 0 : (this.drift * T) / 1000) + dx;
    a.foeAt = a.stop + 650;
    if (p === 60) { for (let i = 0; i < 3; i++) s.things.push({ kind: 'truck', wx: at(a.stop + 1200, 48 + i * 34), i }); a.end = a.stop + 3600; }
    else if (p >= 85) { a.thing = { kind: 'jet', how: p, wx: a.to * PX + s.drift + AHEAD - 8, dy: 0, lock: true, x: s.w }; s.things.push(a.thing); a.end = a.foeAt + 4300; }
    else a.end = p === 30 ? a.stop + 700 : p ? a.stop + 300 : REV + 4600;
    if (!s.still) s.onsound?.(p ? 'jet' : 'jetdie');
  },
  settle(s) { s.things = s.things.filter((o) => o.kind === 'truck'); for (const o of s.things) o.hit ||= performance.now() - 9000; },
  step(s, a, t, now) {
    const X = s.sx + -8, Y = this.alt;
    if (a.points === 30 && t > REV + a.drive * 0.35) s.once('roll', () => s.onsound?.('whoosh'));
    if (a.points === 60) {
      if (t > a.stop + 750) s.once('gun', () => s.onsound?.('gun'));
      for (const o of s.things) if (o.kind === 'truck' && !o.hit && o.wx && t > a.stop + 1000 + o.i * 260) {
        o.hit = now; s.onsound?.('bang'); s.burst(22, o.wx, 8, { speed: 90, life: 900, c: 7, size: 2, g: 150 });
      }
    }
    const f = a.thing;
    if (!f) { if (!a.points && t > REV + 3300) s.once('back', () => s.onsound?.('jet')); return; }
    f.x = (1 - smooth(part(t, REV * 0.3, a.stop))) * s.w; // flies in from ahead
    if (f.how === 85) {
      if (t > a.foeAt) s.once('gun', () => s.onsound?.('gun'));
      if (t > a.foeAt + 450) s.once('hit', () => { f.hit = now; s.onsound?.('hit'); s.burst(20, f.wx - 14, Y, { speed: 80, life: 600, c: 7, size: 1 }); });
      if (f.hit && !f.down) {
        const u = (now - f.hit) / 1000;
        f.dy = 9 * u + 13 * u * u; f.wx -= 0.25;
        if (u > 0.8) s.once('wing', () => { f.wing = now; s.onsound?.('clank'); s.burst(14, f.wx - 6, Y - f.dy, { speed: 60, life: 700, c: 6, size: 2 }); });
        if (now - (f.puff || 0) > 55) { f.puff = now; s.burst(1, f.wx - 18, Y - f.dy + 2, { speed: 6, life: 1500, c: 4, size: 5, g: -10, grow: 9 }); }
        if (f.dy > Y - 6) { f.down = now; f.lock = false; s.onsound?.('explode'); s.burst(50, f.wx, 6, { speed: 110, life: 1300, c: 6, size: 3, g: 130 }); }
      }
    } else {
      if (t > a.foeAt) s.once('launch', () => s.onsound?.('missile'));
      const u = part(t, a.foeAt, a.foeAt + 620);
      a.missile = u > 0 && u < 1 ? u : 0;
      if (a.missile) s.burst(2, X + 10 + u * u * (AHEAD - 28), Y - 6 + 6 * u, { speed: 8, life: 800, c: 5, size: 3, g: -4, grow: 6 });
      if (u === 1) s.once('hit', () => {
        f.hit = now; f.lock = false; s.onsound?.('explode');
        s.burst(80, f.wx, Y, { speed: 130, life: 1700, c: 7, size: 3, g: 95, from: -0.6, arc: 4.4 });
        s.burst(40, f.wx, Y, { speed: 40, life: 2300, c: 4, size: 5, g: -10, wide: 36, tall: 18, grow: 9, arc: 6.3 });
      });
    }
  },
  need: () => 0,
  draw(s, now) {
    const { w, h, ground: G } = s, a = s.act_, t = a ? now - a.t0 : 1e9;
    this.alt = clamp(Math.round(G * 0.17), 28, 60);
    s.sky(now);
    s.ridge(0.1, G - 12, 26, 1, 2);
    // Land arrives from the right, of whatever kind the current zone has.
    const land = (s.land ||= {}), k0 = Math.floor((s.sx - s.X0) / CHUNK), k1 = Math.floor((s.sx - s.X0 + w) / CHUNK);
    for (const k in land) if (k < k0 - 1 || k > k1 + 3) delete land[k];
    const kind = LAND[Math.min(7, Math.floor((s.pos + 40) / 1000))];
    for (let k = k0; k <= k1; k++) land[k] ||= kind;
    if (land[k0] !== 'sea' || land[k1] !== 'sea') s.ridge(0.3, G - 1, 16, 2, 9);
    s.box(0, G, w, h - G, 2); s.box(0, G, w, 1, 4);
    for (let k = k0; k <= k1; k++) {
      const x = s.X(k * CHUNK), ld = land[k], r = rng(k * 31 + 5);
      if (ld === 'sea') { s.box(x, G, CHUNK + 1, h - G, 1); for (let i = 0; i < 26; i++) s.box(x + r() * CHUNK, G + 3 + r() * (h - G), 6, 1, 3); if (r() < 0.3) { s.box(x + 40, G - 3, 16, 4, 4); s.box(x + 46, G - 7, 5, 4, 4); } }
      else for (let i = 0; i < 30; i++) s.box(x + r() * CHUNK, G + 4 + r() * (h - G), 4, 1, i % 3 ? 3 : 1);
      const ps = PROPS[ld], n = ps.length ? 3 : 0;
      if (ld === 'base') s.box(x, G + 6, CHUNK * 0.8, 2, 6);
      for (let i = 0; i < n; i++) { const px = x + ((i + 0.2 + r() * 0.6) * CHUNK) / n, kd = ps[Math.floor(r() * ps.length)], q = r(); if (!s.things.some((o) => Math.abs(s.X(o.wx) - px) < 40 && o.kind === 'truck')) s.prop({ kind: kd, s: q * 0.5 }, px, G); }
    }
    s.clouds(now, 0.55, 3);
    for (const o of s.things) if (o.kind === 'truck') truck(s, Math.round(s.X(o.wx)), G + 8, o, now);

    // the jet itself
    let dy = Math.sin(now / 700) * 2, tilt = 0, roll = Math.sin(now / 1100) * 0.08, flame = 0.45, jx = 0;
    if (s.still) dy = 0;
    if (a) {
      if (t < REV) { flame = 0.45 + 0.55 * (t / REV); jx = Math.sin(now / 19) * (t / REV); }
      else if (a.points && t < a.stop) flame = 1.25;
      if (!a.points && t > REV) {
        const k = part(t, REV, REV + 4300), drop = Math.min(24, this.alt - 13);
        dy += drop * Math.sin(Math.PI * k) ** 1.4; tilt = 0.24 * Math.sin(Math.PI * 2 * k); jx = Math.sin(now / 16) * 2 * (1 - k);
        flame = t < REV + 3300 ? (Math.sin(now / 47) > 0.75 ? 0.5 : 0) : 1;
        if (t < REV + 3300 && now - (this.puff || 0) > 45) { this.puff = now; s.burst(1, s.sx - 34, this.alt - dy, { speed: 8, life: 1700, c: 5, size: 5, g: -9, grow: 10 }); }
      }
      if (a.points === 30) { const k = smooth(part(t, REV + a.drive * 0.35, a.stop + 500)); roll = k * Math.PI * 2; dy -= Math.sin(k * Math.PI) * 10; }
      if (a.points === 60) {
        const down = smooth(part(t, a.stop, a.stop + 900)), up = smooth(part(t, a.stop + 1700, a.stop + 2900));
        dy += (this.alt - 26) * (down - up); tilt = 0.22 * Math.sin(Math.PI * part(t, a.stop, a.stop + 1300)) - 0.3 * Math.sin(Math.PI * part(t, a.stop + 1600, a.stop + 2900));
      }
    }
    const x = s.X0 - 8 + jx, y = G - this.alt + dy, f = a?.thing;
    const guns = a && ((a.points === 60 && t > a.stop + 750 && t < a.stop + 1700) || (a.points === 85 && t > a.foeAt && t < a.foeAt + 700));
    if (guns) {
      const tx = f ? x + AHEAD - 22 : x + 62, ty = f ? y : G + 2;
      for (let i = 0; i < 5; i++) { const u = (now / 190 + i / 5) % 1; s.box(x + 28 + (tx - x - 28) * u, y + 2 + (ty - y - 2) * u, 5, 1, 7); }
      if (Math.floor(now / 40) % 2) s.poly(x + 28, y - 2, [[0, 0], [9, 3], [0, 6]], 7);
    }
    if (f && !f.down && !(f.hit && f.how === 100)) {
      const fx = s.X(f.wx) + f.x, fy = G - this.alt + f.dy + (f.hit || s.still ? 0 : Math.sin(now / 500) * 2);
      jet(s, fx, fy, { dim: 1, now, flame: f.hit ? 0 : 0.6, tilt: f.hit ? Math.min(0.5, (now - f.hit) / 5200) : 0, roll: f.wing ? (now - f.wing) / 420 : 0, wingOff: !!f.wing });
      if (f.hit) { s.flames(fx - 24, fy + 1, 20, 17, now); }
      if (f.wing) { const u = (now - f.wing) / 1000, wy = fy + 20 * u + 30 * u * u; if (wy < G) s.poly(Math.round(fx - 14 - 26 * u), Math.round(wy), Math.floor(now / 90) % 2 ? [[0, 0], [13, 2], [6, 7], [0, 6]] : [[0, 2], [15, 0], [15, 2], [0, 4]], 5); }
    }
    if (f?.hit && f.how === 100 && now - f.hit < 480) s.blast(s.X(f.wx), G - this.alt, now - f.hit, 1.1);
    if (f?.down && now - f.down < 400) s.blast(s.X(f.wx), G - 4, now - f.down, 0.8);
    if (a?.missile) { const u = a.missile, mx = x + 8 + u * u * (AHEAD - 26), my = y + 6 - 6 * u; s.box(mx, my, 10, 2, 7); s.box(mx - 5, my, 5, 2, 6); }
    jet(s, x, y, { roll, tilt, flame, now });
  },
};
