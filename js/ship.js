import { PX, REV, rng, part, smooth } from './draw.js?v=9';
// What the destroyer does for each score:
//   0 engine dies, smokes and drifts        10 speeds up
//  30 smashes a small wooden boat           60 depth charges force a submarine up
//  85 shells a ship: fire, heavy list       100 torpedo: breaks a ship in half and it sinks
// Blue sky and blue water all the way, with different things on the horizon.
const ZONE = ['port', 'coast', 'open', 'ice', 'storm', 'isles', 'mines', 'port'];
// Colours, dark to light.
const HULL = ['#12181e', '#1f2a33', '#36434e', '#8a3a30', '#5f6d79', '#8494a1', '#b7c3cd', '#2b3035'];
const FOE_HULL = ['#120f10', '#201c1c', '#3a2320', '#4a443c', '#6b6252', '#857a62', '#9c9078', '#ff9a3c'];
const SUB_HULL = ['#0d1114', '#1a2126', '#252e35', '#303b43', '#3c4851', '#4d5a64', '#67757f', '#ffffff'];
const WOOD = ['#2a1a10', '#3f2817', '#5c3b21', '#75502e', '#8f6439', '#b07f4c', '#ffffff', '#ffffff'];
const WATER = '#eef9ff';
const CHUNK = 150, FOE = 100, SUB = -78;

/** Our destroyer, bow to the right, centred on x with its waterline at y. */
function destroyer(s, x, y, tilt, { aim = 0 } = {}) {
  const hot = 7;
  s.tint(HULL, () => s.shear(x, y, tilt, () => {
    const b = s.box.bind(s), P = (p, c) => s.poly(0, 0, p, c);
    P([[-47, -8], [6, -8], [22, -10], [47, -14], [39, 6], [-44, 6]], 5);
    P([[-46, -1], [42, -1], [40, 2], [-45, 2]], 3); b(-46, -9, 50, 1, 6);
    b(6, -19, 13, 10, 6); b(8, -24, 9, 5, 5); b(9, -22, 8, 1, 1); b(8, -16, 9, 1, 1); b(11, -27, 5, 3, 4); // bridge
    b(5, -40, 1, 24, 4); b(1, -35, 9, 1, 4); b(3, -38, 5, 2, 5); // mast
    P([[-8, -9], [-1, -9], [-3, -21], [-9, -21]], 5); b(-9, -22, 7, 2, hot);
    P([[-24, -9], [-17, -9], [-19, -20], [-25, -20]], 5); b(-25, -21, 7, 2, hot);
    b(-15, -11, 6, 2, 6); b(-13, -13, 9, 1, 5); // torpedo tubes
    for (const [gx, gy, d] of [[27, -11, 1], [20, -15, 1], [-31, -9, -1], [-39, -9, -1]]) { b(gx - 3, gy - 5, 7, 5, 6); b(d > 0 ? gx + 4 : gx - 11, gy - 4 - (d > 0 ? aim : 0), 8, 1, 6); }
    b(-46, -11, 4, 2, 7); b(45, -18, 1, 4, 4); // depth charges, jackstaff
  }, 130, 80, 65, 60));
}
/** The enemy cruiser, bow to the left. side: only draw one half of it. */
function cruiser(s, x, y, tilt, side, dim) {
  s.tint(FOE_HULL, () => s.shear(x, y, tilt, () => {
    const c = (v) => Math.max(1, v - dim), b = (X, Y, W, H, v) => s.box(X, Y, W, H, c(v)), P = (p, v) => s.poly(0, 0, p, c(v));
    P([[-33, -12], [-18, -9], [31, -8], [29, 8], [-27, 8]], 4); P([[-29, 0], [30, 0], [29, 3], [-28, 3]], 2);
    b(-14, -18, 11, 9, 5); b(-12, -24, 6, 6, 4); b(-10, -34, 1, 12, 4); b(-13, -22, 8, 1, 1);
    P([[1, -9], [8, -9], [8, -20], [2, -20]], 4); b(2, -21, 7, 2, 6); P([[12, -9], [18, -9], [18, -18], [13, -18]], 4);
    b(-24, -14, 7, 4, 5); b(-31, -13, 8, 1, 5); b(21, -12, 7, 4, 5); b(27, -11, 8, 1, 5);
    if (side) { s.g.clearRect(side < 0 ? 0 : -60, -60, 60, 90); s.box(side < 0 ? -2 : 0, -8, 2, 14, 7); }
  }, 100, 80, 50, 55));
}
function submarine(s, x, y, tilt) {
  s.tint(SUB_HULL, () => s.shear(x, y, tilt, () => {
    const b = s.box.bind(s);
    s.poly(0, 0, [[-29, -3], [-22, -6], [22, -6], [29, -3], [26, 4], [-26, 4]], 4); b(-24, -7, 46, 1, 6);
    s.poly(0, 0, [[-5, -7], [-4, -16], [6, -16], [8, -7]], 5); b(0, -23, 1, 7, 5); b(3, -21, 1, 5, 5); b(13, -10, 7, 3, 5);
  }, 100, 80, 50, 55));
}

export const ship = {
  drift: 11, palette: ['#0f3f78', '#17539a', '#1f66b0', '#3f8bd0', '#7fbdec', '#cfeafb', '#ffd86b', '#ffffff'],
  plan(s, a) {
    const p = a.points, sx = a.to * PX + s.drift;
    a.act = a.stop + 500;
    if (p === 30) { a.thing = { kind: 'boat', wx: a.from * PX + s.drift + (s.still ? 230 : 150) }; a.end = a.stop + 1500; }
    else if (p === 60) { a.thing = { kind: 'sub', wx: sx + SUB - 14, lock: true }; a.end = a.act + 5200; }
    else if (p >= 85) { a.thing = { kind: 'foe', how: p, wx: sx + FOE - 14, lock: true }; a.end = a.act + (p === 85 ? 5400 : 7000); }
    else a.end = p ? a.stop + 400 : REV + 5000;
    if (a.thing) s.things.push(a.thing);
    if (!s.still) s.onsound?.(p ? 'engine' : 'enginedie');
  },
  settle(s) { for (const o of s.things) o.hit ||= performance.now() - 9000; },
  column(s, wx, n = 26) { s.burst(n, wx, 0, { speed: 95, life: 1100, c: WATER, size: 2, g: 130, from: 1.2, arc: 0.75, wide: 8 }); },
  step(s, a, t, now) {
    const o = a.thing; if (!o) return;
    if (o.kind === 'boat' && !o.hit && s.sx + 31 > o.wx - 9) {
      o.hit = now; s.onsound?.('crack');
      s.burst(34, o.wx, 8, { speed: 85, life: 1500, c: '#a8743e', size: 2, g: 120, wide: 20, tall: 10 }); this.column(s, o.wx, 14);
    }
    if (o.kind === 'sub') {
      for (let i = 0; i < 3; i++) {
        const T = a.act + i * 330;
        if (t > T) s.once('lob' + i, () => s.onsound?.('thump'));
        if (t > T + 650) s.once('splash' + i, () => { s.onsound?.('splash'); this.column(s, o.wx + 18 - i * 16, 8); });
        if (t > T + 1500) s.once('blow' + i, () => { s.onsound?.('depth'); this.column(s, o.wx + 18 - i * 16, 46); });
      }
      if (t > a.act + 2500) s.once('up', () => { o.hit = now; s.onsound?.('splash'); this.column(s, o.wx - 12, 20); });
    }
    if (o.kind === 'foe' && o.how === 85) {
      for (let i = 0; i < 2; i++) {
        const T = a.act + i * 700;
        if (t > T) s.once('gun' + i, () => { o.shell = now; s.onsound?.('shot'); s.burst(9, s.sx + 24, 21, { speed: 36, life: 700, c: 4, size: 3, g: -9, grow: 5, from: -0.5, arc: 1 }); });
        if (t > T + 260) s.once('land' + i, () => {
          if (!i) { s.onsound?.('splash'); this.column(s, o.wx - 42, 24); return; } // the first falls short
          o.hit = now; s.onsound?.('explode'); s.burst(46, o.wx, 18, { speed: 95, life: 1200, c: 7, size: 2, g: 130 });
        });
      }
    }
    if (o.kind === 'foe' && o.how === 100) {
      if (t > a.act) s.once('drop', () => { s.onsound?.('thump'); });
      if (t > a.act + 420) s.once('in', () => { s.onsound?.('torpedo'); this.column(s, s.sx + 6, 10); });
      a.run = part(t, a.act + 420, a.act + 2100);
      if (a.run === 1) s.once('hit', () => {
        o.hit = now; s.onsound?.('explode'); this.column(s, o.wx, 90);
        s.burst(70, o.wx, 12, { speed: 130, life: 1700, c: 7, size: 3, g: 120 });
        s.burst(30, o.wx, 20, { speed: 40, life: 2400, c: 4, size: 5, g: -14, wide: 30, tall: 16, grow: 8 });
      });
    }
  },
  need(s, a) { return a?.thing?.kind === 'sub' ? Math.min(0, s.X0base - 126) : 0; }, // room behind for the submarine
  sea(s, y, c, crest, seed, now, speed) {
    const { w, h } = s, t = s.still ? 0 : now;
    s.g.fillStyle = c;
    for (let x = 0; x < w; x += 2) { const u = (x + s.sx * speed) * 0.09; const yy = Math.round(y + Math.sin(u + t / 700 + seed) * this.swell + Math.sin(u * 2.3 - t / 500) * this.swell * 0.4); s.g.fillRect(x, yy, 2, h - yy); if ((x + seed) % 10 < 6) { s.g.fillStyle = crest; s.g.fillRect(x, yy, 2, 1); s.g.fillStyle = c; } }
  },
  thing(s, o, now) {
    const x = Math.round(s.X(o.wx)), y = s.ground, b = s.box.bind(s), t = o.hit ? now - o.hit : -1;
    if (x < -90 || x > s.w + 90) return;
    if (o.kind === 'boat') s.tint(WOOD, () => {
      const k = o.hit ? Math.min(1, t / 900) : 0, sink = o.hit ? Math.min(14, t / 260) : 0;
      if (!o.hit) { s.poly(x - 13, y - 7, [[0, 0], [27, 0], [22, 9], [4, 9]], 5); b(x - 13, y - 5, 26, 1, 3); b(x, y - 34, 1, 28, 4); s.poly(x + 2, y - 33, [[0, 0], [12, 22], [0, 22]], 6); s.poly(x - 10, y - 30, [[9, 0], [9, 19], [0, 19]], 5); }
      else {
        s.shear(x - 6 - k * 9, y + sink, -0.7 * k, () => { s.poly(0, 0, [[-13, -7], [0, -7], [2, -2], [-1, 4], [-9, 4]], 4); }, 60, 50, 30, 30);
        s.shear(x + 8 + k * 10, y + sink, 0.8 * k, () => { s.poly(0, 0, [[0, -7], [13, -7], [8, 4], [1, 4], [-2, -3]], 4); s.box(1, -24, 1, 18, 3); }, 60, 50, 30, 30);
        const r = rng(4); for (let i = 0; i < 9; i++) b(x - 26 + r() * 56, y + 1 + r() * 5, 3 + r() * 4, 1, 5);
      }
    }); else if (o.kind === 'sub') {
      if (!o.hit) return;
      const up = smooth(Math.min(1, t / 1500));
      submarine(s, x, y + 26 - 27 * up, 0.42 * (1 - part(t, 700, 2400)));
      if (up > 0.6) s.smoke(x + 4, y - 20, now, { n: 10, rise: 34, back: 18, size: 9, pace: 1300, c: 4 });
    } else {
      const bob = s.still ? 0 : Math.sin(now / 800) * 1.2;
      if (!o.hit) return cruiser(s, x, y + bob, 0, 0, 0);
      if (o.how === 85) {
        const k = smooth(Math.min(1, t / 3200));
        cruiser(s, x, y + 6 * k, 0.17 * k, 0, 1);
        s.flames(x - 14, y - 12 + 5 * k, 32, 24, now); s.flames(x + 16, y - 6 + 7 * k, 12, 14, now);
        s.smoke(x + 4, y - 26, now, { n: 16, rise: 74, back: -20, size: 16, pace: 1900, c: 4 });
      } else {
        const k = smooth(Math.min(1, t / 1500)), sink = Math.max(0, t - 900) / 90;
        if (sink < 62) {
          cruiser(s, x - 3 - 5 * k, y + sink * 0.8, 0.62 * k, -1, 1); cruiser(s, x + 3 + 5 * k, y + sink * 0.8, -0.62 * k, 1, 1);
          if (t < 4200) s.flames(x - 14, y - 2, 28, 26 * (1 - t / 5200), now);
        }
        if (t < 480) s.blast(x, y - 10, t, 1.1);
        if (t < 9000) s.smoke(x, y - 12, now, { n: 16, rise: 80, back: -22, size: 18, pace: 2100, c: 3 });
        const r = rng(8); for (let i = 0; i < 12; i++) b(x - 34 + r() * 70, y + 1 + r() * 6, 3 + r() * 3, 1, '#6b4b30');
      }
    }
  },
  draw(s, now) {
    const { w, h, ground: G } = s, a = s.act_, t = a ? now - a.t0 : 1e9;
    const zone = Math.min(7, Math.floor((s.pos + 40) / 1000)), rough = zone === 4 ? 1 : 0;
    this.swell = (this.swell ?? 1.2) + ((rough ? 3.2 : 1.2) - (this.swell ?? 1.2)) * (s.still ? 1 : 0.05);
    s.day('#3f97e6', '#c9e8fa', G - 8);
    const sx = Math.round(w * 0.84), sy = Math.round(G * 0.42); s.puff(sx, sy, 22, '#ffe98f'); s.puff(sx, sy, 16, '#fff6c8');
    s.clouds(0.2, rough ? 7 : 4);
    s.box(0, G - 9, w, 12, '#3d8fd6'); s.box(0, G - 9, w, 1, '#8cc8f2');
    // things on the horizon
    const far = (s.land ||= {}), off = s.sx * 0.5, k0 = Math.floor(off / CHUNK) - 1, k1 = Math.floor((off + w) / CHUNK) + 1;
    for (const k in far) if (k < k0 - 1 || k > k1 + 3) delete far[k];
    for (let k = k0; k <= k1; k++) {
      const kd = (far[k] ||= ZONE[zone]), r = rng(k * 17 + 3), x = Math.round(k * CHUNK - off), y = G - 9, q = r(), b = s.box.bind(s);
      if (kd === 'port') { for (const d of [12, 74]) { const c = d === 12 ? '#d2523c' : '#e0a53a'; b(x + d, y - 34, 3, 34, c); b(x + d - 14, y - 34, 36, 2, c); b(x + d - 10, y - 32, 1, 12, '#4a5560'); b(x + d + 12, y - 6, 34, 6, '#8a7f74'); } for (let i = 0; i < 5; i++) { const t = 12 + (i % 3) * 5; b(x + 92 + i * 9, y - t, 8, t, ['#c9b79a', '#b08d72', '#d8cbb4'][i % 3]); b(x + 94 + i * 9, y - t + 3, 2, 2, '#5a6a78'); } }
      if (kd === 'coast') { s.poly(x, y - 18, [[0, 18], [20, 7], [55, 3], [90, 0], [120, 9], [150, 18]], '#5fa35a'); b(x + 6, y - 2, 138, 2, '#e8d69a'); if (q < 0.6) { b(x + 86, y - 38, 5, 22, '#ffffff'); b(x + 86, y - 32, 5, 4, '#d8392b'); b(x + 86, y - 24, 5, 4, '#d8392b'); b(x + 85, y - 42, 7, 4, '#ffd24a'); } }
      if (kd === 'ice') { s.poly(x + 10, y - 26, [[0, 26], [8, 10], [20, 0], [31, 8], [42, 5], [55, 26]], '#93c4e2'); s.poly(x + 10, y - 26, [[8, 10], [20, 0], [24, 14]], '#ffffff'); s.poly(x + 92, y - 11, [[0, 11], [12, 0], [26, 3], [34, 11]], '#a9d2ea'); }
      if (kd === 'isles') { const t = Math.round(q * 9); s.poly(x + 14, y - 13 - t, [[0, 13 + t], [18, 6], [30, 0], [48, 9], [70, 13 + t]], '#4c9a55'); b(x + 12, y - 2, 74, 2, '#f0dfa0'); for (const d of [30, 52]) { b(x + d, y - 26, 2, 14, '#7a5636'); b(x + d - 6, y - 27, 13, 2, '#2f8a45'); b(x + d - 3, y - 29, 7, 2, '#2f8a45'); } }
      if (kd === 'open' && q < 0.4) { b(x + 40, y - 4, 26, 4, '#6d8296'); b(x + 46, y - 9, 5, 5, '#dfe7ec'); b(x + 55, y - 8, 3, 4, '#c4513c'); }
      if (kd === 'mines') for (const d of [15, 60, 112]) { b(x + d, y + 2, 7, 6, '#23282d'); b(x + d + 3, y, 1, 2, '#23282d'); b(x + d - 1, y + 4, 9, 1, '#444c54'); }
    }
    for (const o of s.things) if (o.kind !== 'boat') this.thing(s, o, now);
    this.sea(s, G + 1, '#2a7ac6', '#7fc0ee', 1, now, 0.8);
    for (const o of s.things) if (o.kind === 'boat') this.thing(s, o, now);

    let tilt = s.still ? 0 : Math.sin(now / 900) * 0.012 * this.swell, dy = s.still ? 0 : Math.sin(now / 750) * this.swell * 0.6, jx = 0, speed = 0.4;
    if (a) {
      if (t < REV) jx = Math.round(Math.sin(now / 23) * (t / REV) * 0.7);
      else if (a.points && t < a.stop) { speed = 1; tilt -= 0.035; }
      else if (!a.points) { speed = 0; tilt += Math.sin((t - REV) / 420) * 0.035; }
    }
    const cx = s.X0 - 14 + jx, y = G + 4 + dy;
    if (a?.run && a.run < 1) { const x0 = cx + 20, x1 = s.X(a.thing.wx); for (let i = 0; i < 26; i++) { const u = a.run - i * 0.022; if (u > 0) s.box(x0 + (x1 - x0) * u, G + 13 - 10 * u + (i % 3), 4, 1, i ? 5 : 7); } }
    destroyer(s, cx, y, tilt, { aim: a?.points === 85 && t > a.stop ? 2 : 0 });
    if (a?.points === 100 && t > a.act && t < a.act + 420) { const u = (t - a.act) / 420; s.box(cx - 10 + 30 * u, y - 12 - 10 * Math.sin(Math.PI * u) + 14 * u, 12, 2, '#2b3035'); }
    if (a?.points === 60) for (let i = 0; i < 3; i++) {
      const u = part(t, a.act + i * 330, a.act + i * 330 + 650), d = part(t, a.act + i * 330 + 650, a.act + i * 330 + 1500), tx = s.X(a.thing.wx) + 18 - i * 16;
      if (u > 0 && u < 1) s.box(cx - 44 + (tx - cx + 44) * u, y - 11 - 26 * Math.sin(Math.PI * u) + 8 * u, 5, 4, '#2b3035');
      a.sink ||= []; a.sink[i] = d > 0 && d < 1 ? [tx, G + 6 + d * 26] : null;
    }
    this.sea(s, G + 6, '#1f69b4', '#9ad0f4', 4, now, 1);
    this.sea(s, G + 34, '#195a9f', '#5da6df', 7, now, 1.3); this.sea(s, G + 64, '#144c8a', '#4a92cf', 2, now, 1.6);
    for (const q of a?.sink || []) if (q) s.box(q[0], q[1], 5, 4, '#0f2f55');
    if (speed) { const n = speed === 1 ? 22 : 9, r = rng(Math.floor(now / 110)); for (let i = 0; i < n; i++) { s.box(cx + 36 + r() * 9 - i * 0.5, y + 1 - r() * 7 * speed, 3, 1, 7); s.box(cx - 46 - r() * 50 * speed, y + 2 + r() * 4, 6, 1, 5); } }
    if (a?.thing?.shell && now - a.thing.shell < 260) { const u = (now - a.thing.shell) / 260, x0 = cx + 36, x1 = s.X(a.thing.wx) - (a.done.gun1 ? 0 : 42); s.box(x0 + (x1 - x0) * u, y - 18 - 16 * Math.sin(Math.PI * u), 7, 2, 6); if (u < 0.45) s.poly(cx + 34, y - 21, [[0, 3], [8, 0], [14, 4], [8, 8], [0, 5]], 6); }
    const dead = a && !a.points && t > REV, busy = a && t < a.stop;
    for (const fx of [-6, -22]) s.smoke(cx + fx, y - 24, now, dead ? { n: 15, rise: 58, back: 8, size: 14, pace: 1600, c: 5 } : { n: 6, rise: busy ? 16 : 9, back: busy ? 40 : 24, size: busy ? 9 : 5, pace: 800, c: 4 });
  },
};
