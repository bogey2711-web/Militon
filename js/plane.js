import { PX, REV, rng, clamp, part, smooth, mix } from './draw.js?v=6';
import { prop } from './props.js?v=6';
// The jet climbs as you score: one unit of position is 10 feet of height, so a perfect round ends at 70,000 ft.
// What the jet does for each score:
//   0 engine coughs, smokes and loses height   10 lights the afterburner and climbs
//  30 barrel roll                              60 climbs, then dives to strafe a truck convoy
//  85 guns down a jet: fire, wing off          100 missile: blows the jet up
const JET = ['#1d2630', '#2c3844', '#41505e', '#7b8b99', '#94a4b1', '#aebcc7', '#d3dce3', '#22344c'];
const FOE = ['#171a14', '#25291f', '#383d2d', '#535a3f', '#646c4a', '#757d56', '#8c9468', '#2a2118'];
const TRUCK = ['#17181a', '#26282b', '#3a3a30', '#5a5a40', '#75754f', '#55603a', '#8a8a5e', '#ffffff'];
const FIELDS = ['#6fae4a', '#8cc05a', '#5c9a45', '#d3bd5c', '#4a8a48', '#a9c866', '#3f7d46', '#4a90c8'];
const CHUNK = 160, AHEAD = 84;

/** A jet seen side-on, nose to the right, centred on x, y. */
function jet(s, x, y, { roll = 0, tilt = 0, flame = 1, foe = false, wingOff = false, now = 0 } = {}) {
  s.tint(foe ? FOE : JET, () => s.shear(x, y, tilt, () => {
    const P = (pts, c) => s.poly(0, 0, pts.map(([a, b]) => [a, Math.round(b)]), c);
    const c = Math.cos(roll), w = Math.sin(roll + 0.32); // wings always show a little
    if (flame > 0) {
      const f = flame * (0.8 + 0.2 * Math.sin(now / 23));
      P([[-24, -3], [-24 - 17 * f, 0], [-24, 3]], '#ff8a24'); P([[-24, -2], [-24 - 9 * f, 0], [-24, 2]], '#fff0b0');
    }
    if (!wingOff) P([[-8, 0], [5, 0], [-4, -20 * w], [-11, -20 * w]], 3);
    P([[-24, 0], [-15, 0], [-22, -9 * w], [-26, -9 * w]], 3);
    P([[-24, -2 * c], [-12, -2 * c], [-20, -13 * c], [-25, -13 * c]], 5);
    P([[-25, -3], [-8, -4], [8, -4], [19, -2], [28, 0], [28, 1], [17, 3], [-25, 3]], 6);
    P([[4, -3 * c], [8, -7 * c], [13, -7 * c], [19, -2 * c]], 7);
    P([[-25, 1], [16, 1], [16, 2], [-25, 2]], 4);
    P([[-26, -3], [-22, -3], [-22, 3], [-26, 3]], 2);
    P([[-10, 0], [6, 0], [-5, 22 * w], [-12, 22 * w]], 4);
    P([[-24, 0], [-14, 0], [-22, 10 * w], [-26, 10 * w]], 4);
  }, 150, 110, 75, 55));
}

const truck = (s, x, y, o, now) => s.tint(TRUCK, () => {
  const b = s.box.bind(s), t = o.hit ? now - o.hit : -1, d = o.hit ? 2 : 0;
  b(x - 14, y - 15, 19, 11, 4 - d); b(x + 6, y - 12, 8, 8, 5 - d); b(x + 9, y - 10, 4, 3, 1); b(x - 11, y - 4, 5, 4, 5 - d); b(x + 6, y - 4, 5, 4, 5 - d);
  if (o.hit) { s.flames(x - 12, y - 8, 22, 18, now); s.smoke(x, y - 16, now, { n: 8, rise: 34, back: 20, size: 10, pace: 1200, c: 4 }); if (t < 300) s.blast(x, y - 8, t, 0.6); }
});

export const plane = {
  drift: 70, palette: JET,
  // Height on screen: the score's height, less any dive.
  shown(s) { const a = s.act_; if (!a) return s.pos; const t = performance.now() - a.t0; if (a.points === 60) return s.pos + (Math.min(s.pos, 6) - s.pos) * (smooth(part(t, a.stop, a.stop + 1100)) - smooth(part(t, a.stop + 2300, a.stop + 3700))); return a.points ? s.pos : s.pos - Math.min(s.pos, 150) * Math.max(0, Math.sin(Math.PI * part(t, REV, REV + 4300))); },
  plan(s, a) {
    const p = a.points, at = (T, dx) => a.to * PX + s.drift + (s.still ? 0 : (this.drift * T) / 1000) + dx;
    a.foeAt = a.stop + 650;
    if (p === 60) { for (let i = 0; i < 3; i++) s.things.push({ kind: 'truck', wx: at(a.stop + 1700, 40 + i * 34), i }); a.end = a.stop + 4100; }
    else if (p >= 85) { a.thing = { kind: 'jet', how: p, wx: a.to * PX + s.drift + AHEAD - 8, dy: 0, lock: true, x: s.w }; s.things.push(a.thing); a.end = a.foeAt + 4300; }
    else a.end = p === 30 ? a.stop + 700 : p ? a.stop + 300 : REV + 4600;
    if (!s.still) s.onsound?.(p ? 'jet' : 'jetdie');
  },
  settle(s) { s.things = s.things.filter((o) => o.kind === 'truck'); for (const o of s.things) o.hit ||= performance.now() - 9000; },
  step(s, a, t, now) {
    const X = s.sx + -8, Y = this.alt;
    if (a.points === 30 && t > REV + a.drive * 0.35) s.once('roll', () => s.onsound?.('whoosh'));
    if (a.points === 60) {
      if (t > a.stop + 1200) s.once('gun', () => s.onsound?.('gun'));
      for (const o of s.things) if (o.kind === 'truck' && !o.hit && o.wx && t > a.stop + 1450 + o.i * 260) {
        o.hit = now; s.onsound?.('bang'); s.burst(22, o.wx, 8, { speed: 90, life: 900, c: 7, size: 2, g: 150 });
      }
    }
    const f = a.thing;
    if (a.points === 60 && t > a.stop + 100) s.once('dive', () => s.onsound?.('whoosh'));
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
        if (f.dy > s.h) { f.down = now; f.lock = false; }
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
  /** Height marks down the right-hand side, sliding past as we climb. */
  ruler(s) {
    const H = this.shown(s), y0 = s.ground - this.alt, k = 0.24;
    for (let m = Math.max(0, Math.ceil((H - 700) / 100) * 100); m <= Math.min(7000, H + 900); m += 100) {
      const y = Math.round(y0 - (m - H) * k), big = m % 500 === 0;
      s.box(s.w - (big ? 9 : 5), y, 9, 1, '#ffffff');
      if (big) s.labels.push({ x: s.w - 11, y: y - 4, text: s.unit(m), cls: 'end' });
    }
    for (const [m, text] of s.zones) { const y = y0 - (m + 60 - H) * k; if (y > 0 && y < s.h) s.labels.push({ x: s.w - 4, y, text, cls: 'zone end' }); }
  },
  /** Fields below, drawn in perspective: smaller and hazier the higher we are. */
  below(s, H, haze) {
    const { w, h, ground: G } = s, y0 = Math.round(G - 14 + 22 * (1 - Math.exp(-H / 900))), up = 1 + H / 90, cell = 2 ** Math.floor(Math.log2(up)) * 5, far = clamp(H / 6200, 0, 0.8);
    s.box(0, y0, w, h - y0, mix('#6fae4a', haze, far));
    for (let y = y0; y < h; y += y - y0 < 12 ? 1 : 3) {
      const d = 14 / (y - y0 + 1.5), row = Math.floor((d * up * 26) / cell), tall = y - y0 < 12 ? 1 : 3, u = clamp(far + d * 0.075, 0, 1);
      let last = -1, from = 0;
      for (let x = 0; x <= w; x += 3) {
        const col = x >= w ? -2 : Math.floor(((x - w / 2) * d * up * 0.5 + s.sx * 0.9) / cell), c = col === -2 ? -2 : (Math.imul(col * 374761 + row * 668265 + 77, 1274126177) >>> 13) % 8;
        if (c !== last) { if (last >= 0) s.box(from, y, x - from, tall, mix(FIELDS[last], haze, u)); last = c; from = x; }
      }
    }
    return y0;
  },
  draw(s, now) {
    const { w, h, ground: G } = s, a = s.act_, t = a ? now - a.t0 : 1e9, H = this.shown(s), high = part(H, 0, 7000);
    this.alt = clamp(Math.round(G * 0.17), 28, 60);
    const haze = mix('#cdeafb', '#86bdea', high);
    s.day(mix('#3c93e4', '#123f8f', high), haze, G + 8);
    const y0 = this.below(s, H, haze);
    // Clouds stay at their own height, so they sink past as we climb. Above about 45,000 ft they are all below us.
    const span = Math.max(260, G * 1.5), r = rng(29), wide = w + 130;
    for (let i = 0; i < 9; i++) {
      const near = 0.5 + r() * 0.7, base = r() * span, X = r() * wide, move = (base + H * near * 0.55) / span, lap = Math.floor(move);
      if ((lap * span - base) / (near * 0.55) > 4300) continue; // would be too high for a cloud
      const y = (move - lap) * (span + 40) - 20;
      if (H < 500 && y > y0 - 6) continue; // nor lie on the ground
      s.cloud(((((X + lap * 61 - s.sx * 0.45 * near) % wide) + wide) % wide) - 65, y, 22 + near * 30);
    }
    if (H > 1800) { const k = part(H, 1800, 4200), q = rng(83); for (let i = 0; i < 16 * k; i++) { const d = q(), y = y0 + 5 + d * d * (h - y0); s.cloud((((q() * wide - s.sx * (0.06 + d * 0.22)) % wide) + wide) % wide - 40, y, 12 + d * 34, '#f4faff', '#b9d8ef'); } }
    // The ground close by, only seen near the start or in a dive
    const gy = Math.round(G + H * 1.1 - 2);
    if (gy < h + 40) {
      const land = (s.land ||= {}), k0 = Math.floor((s.sx - s.X0) / CHUNK), k1 = Math.floor((s.sx - s.X0 + w) / CHUNK);
      for (const k in land) if (k < k0 - 1 || k > k1 + 3) delete land[k];
      s.box(0, gy, w, h, '#5d9c40'); s.box(0, gy, w, 1, '#86c25c');
      for (let k = k0; k <= k1; k++) {
        const x = s.X(k * CHUNK), base = (land[k] ||= s.pos < 60 ? 'base' : 'field') === 'base', q = rng(k * 31 + 5);
        for (let i = 0; i < 30; i++) s.box(x + q() * CHUNK, gy + 4 + q() * (h - G), 4, 1, i % 3 ? '#6fae4a' : '#4f8a38');
        if (base) { s.box(x, gy + 5, CHUNK + 1, 13, '#5a5f66'); for (let i = 0; i < CHUNK; i += 20) s.box(x + i, gy + 11, 10, 1, '#ffffff'); }
        for (let i = 0; i < 3; i++) { const px = x + ((i + 0.2 + q() * 0.6) * CHUNK) / 3, list = base ? ['hangar', 'crate', 'bush'] : ['oak', 'bush', 'farm', 'oak', 'bale'], kd = list[Math.floor(q() * list.length)], z = q(); if (!s.things.some((o) => o.kind === 'truck' && Math.abs(s.X(o.wx) - px) < 44)) prop(s, kd, px, gy + 1, z); }
      }
      for (const o of s.things) if (o.kind === 'truck') truck(s, Math.round(s.X(o.wx)), gy + 9, o, now);
    }

    // the jet itself
    let dy = Math.sin(now / 700) * 2, tilt = 0, roll = Math.sin(now / 1100) * 0.08, flame = 0.45, jx = 0;
    if (s.still) dy = 0;
    if (a) {
      if (t < REV) { flame = 0.45 + 0.55 * (t / REV); jx = Math.sin(now / 19) * (t / REV); }
      else if (a.points && t < a.stop) { flame = 1.25; tilt = -0.3 * Math.sin(Math.PI * part(t, REV, a.stop)) ** 0.6; }
      if (!a.points && t > REV) {
        const k = part(t, REV, REV + 4300), drop = Math.min(16, this.alt - 13);
        dy += drop * Math.sin(Math.PI * k) ** 1.4; tilt = 0.24 * Math.sin(Math.PI * 2 * k); jx = Math.sin(now / 16) * 2 * (1 - k);
        flame = t < REV + 3300 ? (Math.sin(now / 47) > 0.75 ? 0.5 : 0) : 1;
        if (t < REV + 3300 && now - (this.puff || 0) > 45) { this.puff = now; s.burst(1, s.sx - 34, this.alt - dy, { speed: 8, life: 1700, c: 5, size: 5, g: -9, grow: 10 }); }
      }
      if (a.points === 30) { const k = smooth(part(t, REV + a.drive * 0.35, a.stop + 500)); roll = k * Math.PI * 2; dy -= Math.sin(k * Math.PI) * 10; }
      if (a.points === 60) {
        const low = smooth(part(t, a.stop + 500, a.stop + 1100)) - smooth(part(t, a.stop + 2300, a.stop + 2900));
        dy += (this.alt - 30) * low; tilt += 0.38 * Math.sin(Math.PI * part(t, a.stop, a.stop + 1150)) + 0.1 * low - 0.36 * Math.sin(Math.PI * part(t, a.stop + 2200, a.stop + 3700));
        if (t > a.stop + 2300) flame = 1.2;
      }
    }
    const x = s.X0 - 8 + jx, y = G - this.alt + dy, f = a?.thing;
    const guns = a && ((a.points === 60 && t > a.stop + 1200 && t < a.stop + 2250) || (a.points === 85 && t > a.foeAt && t < a.foeAt + 700));
    if (guns) {
      const tx = f ? x + AHEAD - 22 : x + 62, ty = f ? y : gy;
      for (let i = 0; i < 5; i++) { const u = (now / 190 + i / 5) % 1; s.box(x + 28 + (tx - x - 28) * u, y + 2 + (ty - y - 2) * u, 5, 1, '#ffe27a'); }
      if (Math.floor(now / 40) % 2) s.poly(x + 28, y - 2, [[0, 0], [9, 3], [0, 6]], '#fff0b0');
    }
    if (f && !f.down && !(f.hit && f.how === 100)) {
      const fx = s.X(f.wx) + f.x, fy = G - this.alt + f.dy + (f.hit || s.still ? 0 : Math.sin(now / 500) * 2);
      jet(s, fx, fy, { foe: true, now, flame: f.hit ? 0 : 0.6, tilt: f.hit ? Math.min(0.5, (now - f.hit) / 5200) : 0, roll: f.wing ? (now - f.wing) / 420 : 0, wingOff: !!f.wing });
      if (f.hit) { s.flames(fx - 24, fy + 1, 20, 17, now); }
      if (f.wing) { const u = (now - f.wing) / 1000, wy = fy + 20 * u + 30 * u * u; if (wy < h) s.poly(Math.round(fx - 14 - 26 * u), Math.round(wy), Math.floor(now / 90) % 2 ? [[0, 0], [13, 2], [6, 7], [0, 6]] : [[0, 2], [15, 0], [15, 2], [0, 4]], '#646c4a'); }
    }
    if (f?.hit && f.how === 100 && now - f.hit < 480) s.blast(s.X(f.wx), G - this.alt, now - f.hit, 1.1);
    if (a?.missile) { const u = a.missile, mx = x + 8 + u * u * (AHEAD - 26), my = y + 6 - 6 * u; s.box(mx, my, 10, 2, '#ffffff'); s.box(mx - 5, my, 5, 2, '#ff9a2e'); }
    jet(s, x, y, { roll, tilt, flame, now });
  },
};
