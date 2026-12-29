// Draws every scene on one low-resolution canvas.
// The tank is seen through a thermal sight: heat levels 0 (cold) to 7 (hot), coloured by the palette.
// The other scenes are in full colour. A colour is a level in the current palette, or a CSS colour.
// This file holds the shared tools, the battlefield and the tank. The jet, destroyer, soldier
// and map each have a file of their own.
import { PX as PX_PER_M, REV, rng, mix, SMOKE, SPARK, FIRE } from './draw.js?v=4';
import { plane } from './plane.js?v=4';
import { ship } from './ship.js?v=4';
import { soldier } from './soldier.js?v=4';
import { map } from './map.js?v=4';
export const GOAL = 7000; // units of distance in a perfect round
const WORLDS = { tank: null, plane, ship, soldier, map };

const PALETTES = {
  green: ['#020a07', '#06180f', '#0b2a1a', '#124228', '#1d6b3c', '#37a55a', '#86e38f', '#eaffe0'],
  white: ['#050607', '#101316', '#1d2226', '#30373d', '#525c64', '#87929a', '#c3ccd2', '#ffffff'],
  black: ['#d9dedb', '#c2c9c5', '#a9b1ad', '#8b9490', '#69726e', '#454d49', '#242a27', '#050706'],
};

// What the tank does for each score. Times are in milliseconds.
//   0 revs, dies, rattles and smokes      10 revs and drives off
//  30 crushes a car                       60 smashes through a brick house
//  85 shoots a tank: engine fire, track off   100 shoots a tank: blows it up
const OBSTACLE = { 30: 'car', 60: 'house', 85: 'enemy', 100: 'enemy' };
const AIM = 650, SHELL = 190, AFTER = 3200;
const RIVER = [3450, 3700];

function makeProps() {
  const r = rng(1916), out = [];
  const kinds = [
    ['hangar', 'truck', 'crate', 'mast'], ['tree', 'bale', 'farm', 'bush', 'bale'], ['ruin', 'ruin', 'rubble', 'ruin', 'lamp'],
    ['reed', 'bush', 'tree'], ['pine', 'pine', 'pine', 'bush'], ['rock', 'pine', 'rock'], ['trap', 'wire', 'bunker', 'crater', 'trap'],
    ['bunker', 'mast', 'hangar', 'flag'],
  ];
  const gap = [150, 130, 95, 150, 45, 110, 105, 130];
  for (let z = 0; z < 8; z++) {
    let m = z * 1000 + (z ? 20 : -500);
    const end = z === 7 ? 8200 : (z + 1) * 1000 - 20;
    while (m < end) {
      if (!(z === 3 && m > RIVER[0] - 50 && m < RIVER[1] + 50)) out.push({ m, kind: kinds[z][Math.floor(r() * kinds[z].length)], s: r() });
      m += gap[z] * (0.6 + r() * 0.8);
    }
  }
  return out;
}

export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.props = makeProps();
    this.pos = 0; this.cam = 0; this.act_ = null; this.things = []; this.parts = []; this.stall = 0;
    this.drift = 0; this.mode = 'map'; this.world = map; this.labels = []; this.zones = [];
    this.heat = PALETTES.green; this.palette = map.palette;
    this.still = false;
    this.resize();
    addEventListener('resize', () => this.resize());
    const loop = (now) => { this.draw(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  /** Choose the scene: tank, plane, ship, soldier or map. */
  setMode(mode) { this.mode = mode; this.world = WORLDS[mode]; this.palette = this.world?.palette || this.heat; this.land = null; this.reset(0); }
  get sx() { return this.pos * PX_PER_M + this.drift; } // our place in the world, in world pixels
  X(wx) { return this.X0 + wx - this.sx; }              // world pixels to screen pixels
  setPalette(name) { this.heat = PALETTES[name] || PALETTES.green; if (!this.world) this.palette = this.heat; this.dirty = true; }
  /** The position to show, which can dip during an action. */
  get shown() { return this.world?.shown?.(this) ?? this.pos; }
  /** Draw with other colours for a moment. */
  tint(palette, paint) { const old = this.palette; this.palette = palette; paint(); this.palette = old; }
  ink(c) { return typeof c === 'string' ? c : this.palette[c]; }
  resize() {
    this.scale = Math.max(2, Math.min(Math.round(innerHeight / 290), Math.round(innerWidth / 190)));
    this.w = this.canvas.width = Math.ceil(innerWidth / this.scale);
    this.h = this.canvas.height = Math.ceil(innerHeight / this.scale);
    this.dirty = true;
  }
  /** Go straight to a distance with an empty road. */
  reset(m) { this.act_ = null; this.things = []; this.parts = []; this.cam = 0; this.stall = 0; this.pos = m; this.dirty = true; }

  /** Play the action for a score, ending at the given distance. */
  play(points, to) {
    this.settle();
    const now = performance.now(), from = this.pos, drive = points ? 900 + (to - from) * 2.6 : 0;
    const a = this.act_ = { points, from, to, t0: now, drive, stop: REV + drive, done: {} };
    a.end = points >= 85 ? a.stop + AIM + SHELL + AFTER : points ? a.stop + 300 : REV + 4500;
    if (this.world) { this.world.plan(this, a); if (this.still) this.settle(); return; }
    const kind = OBSTACLE[points];
    if (kind) {
      let m = to - 100;
      if (kind === 'enemy') {
        const space = this.w - this.tankX() - 156;
        m = to - 50 + (74 + Math.min(80, Math.max(20, space)) + 27) / PX_PER_M;
      } else if (kind === 'house') { // never on the bridge
        for (let k = m; k >= from + 110; k -= 10) if (k < RIVER[0] - 45 || k > RIVER[1] + 45) { m = k; break; }
      }
      a.thing = { kind, m, hit: 0, how: points };
      this.things.push(a.thing);
    }
    if (this.still) return this.settle();
    this.onsound?.(points ? 'rev' : 'revdie');
  }
  /** Skip to how the current action ends. */
  settle() {
    const a = this.act_;
    this.parts = []; this.stall = 0;
    if (a) { this.pos = a.to; if (a.thing) a.thing.hit ||= performance.now() - 9000; this.world?.settle?.(this); }
    this.act_ = null; this.dirty = true;
  }
  tankX() { return Math.round(this.w * (innerWidth > innerHeight ? 0.3 : 0.22)); }

  once(name, fn) { const d = this.act_.done; if (!d[name]) { d[name] = 1; fn(); } }
  // Flying bits. x is in world pixels, y is height above the ground.
  burst(n, x, y, o) {
    for (let i = 0; i < n; i++) {
      const ang = (o.from ?? 0) + Math.random() * (o.arc ?? Math.PI), v = o.speed * (0.3 + Math.random() * 0.9);
      this.parts.push({ x: x + (Math.random() - 0.5) * (o.wide || 4), y: y + (Math.random() - 0.5) * (o.tall || 4), vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: o.g ?? 90, t: performance.now(), life: o.life * (0.6 + Math.random() * 0.7), s: o.size || 2, c: o.c, grow: o.grow || 0 });
    }
  }
  step(now) {
    const a = this.act_;
    this.parts = this.parts.filter((p) => now - p.t < p.life);
    if (!a) return;
    const t = now - a.t0, rear = a.to * PX_PER_M;
    if (!a.points && this.world) { /* the scene's own step shows the failure */ } else if (!a.points) {
      if (t > REV) { this.stall = a.t0 + REV; this.once('die', () => this.burst(14, this.pos * PX_PER_M - 26, 20, { speed: 26, life: 1300, g: -14, c: 5, size: 3, grow: 5, arc: 2, from: 1 })); }
    } else if (t > REV) {
      const u = Math.min(1, (t - REV) / a.drive), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
      this.pos = a.from + (a.to - a.from) * e;
    }
    const th = a.thing;
    if (this.world) this.world.step(this, a, t, now);
    else if (th) {
      const tx = th.m * PX_PER_M, front = this.pos * PX_PER_M + 29;
      if (th.kind === 'car' && !th.hit && front > tx - 13) {
        th.hit = now; this.onsound?.('crunch');
        this.burst(16, tx - 8, 8, { speed: 60, life: 700, c: 7, size: 1 });
      }
      if (th.kind === 'house' && !th.hit && front > tx - 22) {
        th.hit = now; this.onsound?.('bricks');
        this.burst(70, tx, 18, { speed: 95, life: 1700, c: 5, size: 3, g: 170, wide: 40, tall: 30 });
        this.burst(26, tx, 10, { speed: 34, life: 1900, c: 3, size: 4, g: -4, wide: 44, tall: 14, grow: 9 });
      }
      if (th.kind === 'enemy') {
        const fire = a.stop + AIM, hit = fire + SHELL;
        if (t > fire) this.once('fire', () => { this.shot = now; this.onsound?.('shot'); this.burst(12, rear + 46, 21, { speed: 40, life: 800, c: 4, size: 3, g: -10, grow: 5, from: -0.6, arc: 1.2 }); });
        if (t > hit) this.once('hit', () => {
          th.hit = now;
          this.burst(24, tx + 56, 17, { speed: 130, life: 500, c: 7, size: 1, from: -0.4, arc: 0.9 }); // out of the far side
          if (th.how === 100) {
            this.onsound?.('explode');
            this.burst(70, tx + 28, 16, { speed: 150, life: 1500, c: 7, size: 3, g: 130 });
            this.burst(36, tx + 28, 20, { speed: 52, life: 2000, c: 4, size: 3, g: -18, wide: 40, tall: 20, grow: 5 });
          } else this.onsound?.('hit');
        });
        if (th.how === 85 && t > hit + 900) this.once('track', () => { this.onsound?.('clank'); this.burst(8, tx + 10, 3, { speed: 30, life: 500, c: 6, size: 1 }); });
      }
    }
    if (t > a.end) { this.stall = 0; if (a.points) this.pos = a.to; this.act_ = null; this.parts = []; }
  }

  box(x, y, w, h, c) { this.g.fillStyle = this.ink(c); this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  // Hard-edged polygon fill, so shapes stay pixelated.
  poly(ox, oy, pts, c) {
    this.g.fillStyle = this.ink(c);
    const ys = pts.map((p) => p[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], c0 = y + 0.5;
        if ((y1 <= c0) !== (y2 <= c0)) xs.push(x1 + ((c0 - y1) / (y2 - y1)) * (x2 - x1));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.round(xs[i]), b = Math.round(xs[i + 1]);
        this.g.fillRect(Math.round(ox) + a, Math.round(oy) + y, Math.max(1, b - a), 1);
      }
    }
  }
  ridge(speed, base, amp, c, seed) {
    this.g.fillStyle = this.ink(c);
    const off = this.sx * speed;
    for (let x = 0; x < this.w; x += 2) {
      const u = (x + Math.floor(off / 2) * 2) * 0.012 + seed;
      const n = Math.sin(u) * 0.5 + Math.sin(u * 2.3 + 1) * 0.3 + Math.sin(u * 5.1) * 0.12;
      const y = Math.round(base - amp * (0.6 + n));
      this.g.fillRect(x, y, 2, this.h - y);
    }
  }
  prop(p, x, y) {
    const b = this.box.bind(this), s = p.s;
    switch (p.kind) {
      case 'tree': b(x - 1, y - 12, 3, 12, 3); this.poly(x - 10, y - 30, [[4, 0], [16, 0], [21, 8], [17, 20], [3, 20], [0, 9]], 3); b(x - 5, y - 26, 6, 4, 4); break;
      case 'pine': { const h = 26 + Math.floor(s * 20); b(x - 1, y - 5, 2, 5, 2); this.poly(x - 9, y - h, [[9, 0], [18, h - 4], [0, h - 4]], s > 0.5 ? 3 : 2); break; }
      case 'bush': this.poly(x - 7, y - 7, [[3, 0], [10, 1], [15, 7], [0, 7]], 3); break;
      case 'reed': for (let i = 0; i < 6; i++) b(x + i * 3, y - 5 - ((i * 7) % 5), 1, 9, 4); break;
      case 'bale': b(x - 6, y - 9, 12, 9, 4); b(x - 4, y - 7, 8, 1, 3); b(x - 4, y - 4, 8, 1, 3); break;
      case 'farm': this.poly(x - 20, y - 26, [[8, 0], [32, 0], [40, 11], [0, 11]], 3); b(x - 17, y - 15, 34, 15, 2); b(x - 11, y - 11, 5, 5, 6); b(x + 5, y - 10, 6, 10, 1); b(x + 9, y - 30, 4, 7, 5); break;
      case 'ruin': {
        const w = 24 + Math.floor(s * 16), h = 30 + Math.floor(s * 34);
        this.poly(x, y - h, [[0, 6], [w * 0.3, 0], [w * 0.45, 9], [w * 0.7, 4], [w, 16], [w, h], [0, h]], 2);
        for (let r = 0; r * 12 + 16 < h - 8; r++) for (let c = 0; c * 9 + 4 < w - 6; c++) b(x + 4 + c * 9, y - h + 18 + r * 12, 4, 6, (r * 3 + c * 5 + Math.floor(s * 9)) % 7 === 0 ? 6 : 0);
        break;
      }
      case 'rubble': this.poly(x - 12, y - 8, [[4, 3], [10, 0], [17, 4], [25, 8], [0, 8]], 3); b(x - 2, y - 4, 3, 2, 6); break;
      case 'lamp': b(x, y - 26, 1, 26, 3); b(x, y - 26, 6, 1, 3); b(x + 5, y - 25, 3, 2, 7); break;
      case 'rock': this.poly(x - 14, y - 18, [[6, 4], [14, 0], [24, 7], [29, 18], [0, 18]], 3); this.poly(x - 6, y - 17, [[6, 0], [14, 6], [8, 10]], 4); break;
      case 'trap': for (let i = 0; i < 3; i++) this.poly(x + i * 11, y - 8, [[3, 0], [6, 0], [9, 8], [0, 8]], 4); break;
      case 'wire': for (let i = 0; i < 30; i += 6) { b(x + i, y - 7, 1, 7, 3); b(x + i, y - 6, 6, 1, 4); b(x + i + 2, y - 3, 3, 1, 4); } break;
      case 'crater': this.poly(x - 12, y - 3, [[0, 3], [5, 0], [19, 0], [24, 3]], 1); b(x - 3, y - 1, 6, 1, 6); break;
      case 'bunker': this.poly(x - 18, y - 15, [[6, 0], [30, 0], [37, 15], [0, 15]], 3); b(x - 9, y - 11, 18, 3, 0); b(x - 3, y - 11, 4, 2, 7); break;
      case 'hangar': this.poly(x - 24, y - 26, [[0, 26], [0, 12], [8, 3], [18, 0], [30, 0], [40, 3], [48, 12], [48, 26]], 2); b(x - 15, y - 16, 30, 16, 1); b(x - 13, y - 14, 5, 2, 6); b(x + 8, y - 14, 5, 2, 6); break;
      case 'truck': b(x - 14, y - 15, 19, 11, 3); b(x + 6, y - 12, 8, 8, 4); b(x + 9, y - 10, 4, 3, 1); b(x + 12, y - 5, 3, 3, 7); b(x - 11, y - 4, 5, 4, 5); b(x + 6, y - 4, 5, 4, 5); break;
      case 'crate': b(x - 6, y - 8, 9, 8, 3); b(x + 4, y - 6, 7, 6, 4); break;
      case 'mast': b(x, y - 52, 1, 52, 4); b(x - 6, y - 42, 13, 1, 3); b(x - 4, y - 48, 9, 1, 3); b(x - 1, y - 54, 3, 3, 7); break;
      case 'flag': b(x, y - 40, 1, 40, 5); b(x + 1, y - 40, 15, 9, 6); break;
    }
  }
  /** Draw on a spare canvas, then copy it in narrow strips, so tilted things stay crisp. ox, oy: where 0,0 sits on it. */
  shear(x, y, tilt, paint, w = 140, h = 70, ox = 40, oy = 55) {
    const main = this.g, pad = ((this.pads ||= {})[w + 'x' + h] ||= Object.assign(document.createElement('canvas'), { width: w, height: h })), g = (this.g = pad.getContext('2d'));
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.translate(ox, oy);
    paint();
    this.g = main; x = Math.round(x); y = Math.round(y);
    for (let i = 0; i < w; i += 2) main.drawImage(pad, i, 0, 2, h, x - ox + i, y - oy + Math.round((i - ox) * tilt), 2, h);
  }
  /** The flash of an explosion, t milliseconds after it starts. */
  blast(x, y, t, size = 1) {
    const r = (14 + t / 9) * size;
    if (this.world && this.palette !== FIRE) return this.tint(FIRE, () => this.blast(x, y, t, size));
    for (let k = 0; k < 3; k++) { const q = r * (1 - k * 0.25); this.poly(x, y, Array.from({ length: 14 }, (_, i) => { const w = q * (i % 2 ? 0.75 : 1.1); return [Math.round(Math.cos((i * Math.PI) / 7) * w), Math.round(Math.sin((i * Math.PI) / 7) * w)]; }), 5 + k); }
  }
  sky(now) {
    this.box(0, 0, this.w, this.h, 0);
    const r = rng(7);
    for (let i = 0; i < 50; i++) this.box(r() * this.w, r() * this.ground * 0.6, 1, 1, i % 5 ? 2 : 4);
  }
  /** A daytime sky, from the top colour down to the horizon at y1. */
  day(top, low, y1) { const n = 16; for (let i = 0; i < n; i++) { const y = Math.round((i * y1) / n); this.box(0, y, this.w, Math.ceil(y1 / n) + 1, mix(top, low, (i / (n - 1)) ** 1.3)); } }
  /** One white cloud, l wide, with its flat base at y. */
  cloud(x, y, l, white = '#ffffff', shade = '#d3e6f4') {
    x = Math.round(x); y = Math.round(y); const k = l / 40;
    this.box(x, y - 5 * k, l, 5 * k, white); this.box(x + 6 * k, y - 10 * k, l * 0.62, 6 * k, white); this.box(x + 13 * k, y - 14 * k, l * 0.3, 5 * k, white); this.box(x - 5 * k, y - 2 * k, l + 9 * k, 2 * k, white); this.box(x + 2 * k, y, l - 3 * k, 2 * k, shade); this.box(x + 9 * k, y - 4 * k, l * 0.3, k + 1, shade);
  }
  clouds(speed, n, white, shade) {
    const wide = Math.max(260, this.w + 110), r = rng(61);
    for (let i = 0; i < n; i++) { const q = r(), x = ((((r() * wide - this.sx * speed * (0.6 + q * 0.6)) % wide) + wide) % wide) - 60; this.cloud(x, this.ground * (0.14 + r() * 0.5), 24 + q * 26, white, shade); }
  }
  smoke(x, y, now, o = {}) { if (this.world) this.tint(SMOKE, () => this.fumes(x, y, now, o)); else this.fumes(x, y, now, o); }
  fumes(x, y, now, { n = 7, rise = 9, back = 26, size = 4, pace = 420, c = 4 } = {}) {
    for (let i = 0; i < n; i++) { const a = (now / pace + i / n) % 1, sway = Math.sin(i * 2.4 + now / 600) * a * size * 0.6; this.puff(x - a * back + sway, y - a * rise - (i % 3) * 2, 2 + a * size * (0.6 + (i % 4) * 0.15), a > 0.75 ? c - 2 : a > 0.4 ? c - 1 : c); }
  }
  puff(x, y, s, c) { const k = s > 4 ? Math.round(s / 4) : 0; this.box(x - s / 2 + k, y - s / 2, s - 2 * k, s, c); if (k) this.box(x - s / 2, y - s / 2 + k, s, s - 2 * k, c); }
  flames(x, y, w, h, now) {
    const [outer, inner] = this.world ? ['#ff7a1c', '#ffd85a'] : [6, 7];
    for (let i = 0; i < w; i += 2) {
      const f = 0.45 + 0.3 * Math.sin(now / 70 + i * 1.7) + 0.25 * Math.sin(now / 43 + i * 2.9), k = Math.sin((Math.PI * (i + 1)) / (w + 1));
      const fh = Math.max(2, h * f * (0.4 + k));
      this.box(x + i, y - fh, 2, fh, outer); this.box(x + i, y - fh * 0.55, 2, fh * 0.55, inner);
    }
  }
  /** Running gear, hull and turret, facing right from x. o: spin, kick, dim (cooler), hot (engine), hull/turret/track off. */
  body(x, y, o) {
    const cool = (c) => Math.max(0, c - (o.dim || 0));
    const b = (bx, by, w, h, c) => this.box(bx, by, w, h, cool(c)), poly = (px, py, pts, c) => this.poly(px, py, pts, cool(c));
    const ty = y - 24, spin = o.spin || 0;
    if (!o.noTrack) poly(x, y - 11, [[4, 0], [54, 0], [59, 4], [54, 11], [7, 11], [0, 4]], 5);
    poly(x, y - 11, [[6, 2], [53, 2], [56, 4], [52, 9], [9, 9], [3, 4]], 1);
    for (let i = 0; i < 7; i++) { b(x + 7 + i * 6.6, y - 8, 5, 6, 6); b(x + 9 + i * 6.6 + (spin % 2), y - 6 + (spin >> 1), 1, 1, 2); }
    if (!o.noTrack) for (let i = 0; i < 12; i++) b(x + 7 + i * 4 + (3 - spin), y - 1, 2, 1, 7);
    poly(x, ty + 10, [[1, 0], [49, 0], [61, 4], [57, 7], [2, 7]], 5);
    b(x + 3, ty + 14, 50, 2, 4); b(x + 1, ty + 10, 11, 3, o.hot ?? 7); b(x, ty + 13, 3, 3, o.hot ?? 7);
    if (!o.noTurret) this.turret(x, ty, o.kick || 0, cool, o.dome);
  }
  turret(x, ty, kick, cool, dome) {
    const b = (bx, by, w, h, c) => this.box(bx, by, w, h, cool(c));
    if (dome) { this.poly(x + 15, ty, [[2, 5], [8, 1], [20, 0], [28, 4], [31, 10], [0, 10]], cool(6)); b(x + 21, ty - 2, 6, 2, 5); }
    else {
      this.poly(x + 14, ty, [[0, 2], [4, 1], [22, 1], [32, 6], [28, 10], [3, 10], [0, 8]], cool(6));
      b(x + 16, ty + 5, 9, 1, 5); b(x + 20, ty - 2, 7, 3, 5); b(x + 25, ty - 2, 2, 2, 7); b(x + 17, ty - 9, 1, 11, 4);
    }
    b(x + 44 - kick, ty + 5, 27, 2, 5); b(x + 55 - kick, ty + 4, 5, 4, 6); b(x + 70 - kick, ty + 4, 2, 4, 6);
  }
  tank(x, y, now) {
    const a = this.act_, t = a ? now - a.t0 : 1e9, revving = a && t < REV;
    const run = a && a.points && t > REV && t < a.stop;
    let dx = 0, dy = 0, tilt = 0;
    if (revving) { const k = t / REV; dx = Math.round(Math.sin(now / 21) * (0.5 + k)); dy = Math.round(Math.sin(now / 17) * k); tilt = -0.03 * Math.sin(k * Math.PI * 2); }
    if (run) dy = Math.round(Math.sin(now / 70));
    if (this.stall) { const k = Math.max(0, 1 - (now - this.stall) / 1600); dx = Math.round(Math.sin(now / 14) * 3 * k); dy = Math.round(Math.sin(now / 19) * 2 * k); tilt = Math.sin(now / 60) * 0.05 * k; }
    const th = a?.thing;
    if (th?.kind === 'car' && th.hit) { // nose up onto the car, level on top, nose down off it
      const d = this.pos - th.m, k = Math.max(0, 1 - (d / 62) ** 2);
      dy -= Math.round(6 * k); tilt += 0.0021 * d * (k > 0 ? 1 : 0);
    }
    const since = this.shot ? now - this.shot : 1e9;
    if (since < 260) { tilt -= 0.05 * (1 - since / 260); dx -= 2; }
    this.shear(x + dx + 30, y + dy, tilt, () => {
      this.body(-30, 0, { spin: run ? Math.floor(now / 60) % 4 : revving ? Math.floor(now / 130) % 2 : 0, kick: since < 160 ? 5 : 0, hot: this.stall ? 4 : 7 });
      if (since < 130) this.poly(42, -25, [[0, 6], [10, 0], [8, 6], [19, 8], [8, 9], [10, 15], [0, 9]], 7);
    });
    if (revving) this.smoke(x - 2, y - 11, now, { n: 10, rise: 16, back: 30, size: 8, pace: 330, c: 5 });
    if (run) this.smoke(x - 2, y - 3, now);
    if (this.stall) this.smoke(x + 9, y - 14, now, { n: 16, rise: 58, back: 14, size: 13, pace: 1500, c: 5 });
    if (since < SHELL + 170 && th?.kind === 'enemy') { // the shell carries on out of the far side
      const x0 = x + 72, x1 = this.toX(th.m) + 60; this.box(x0 + ((x1 - x0) * since) / SHELL, y - 18, 11, 2, 7);
    }
  }
  thing(o, x, y, now) {
    const b = this.box.bind(this), t = o.hit ? now - o.hit : -1;
    if (o.kind === 'car') {
      const k = o.hit ? Math.min(1, t / 420) : 0;
      if (k < 1) { const h = Math.round(9 * (1 - k)); this.poly(x - 7, y - 7 - h, [[4, 0], [12, 0], [17, Math.max(1, h)], [0, Math.max(1, h)]], 4); b(x - 3, y - 5 - h, 4, Math.max(1, h - 3), 1); b(x + 3, y - 5 - h, 3, Math.max(1, h - 3), 1); }
      const h = Math.round(7 - 4 * k);
      b(x - 13 - k * 2, y - h - 2 * (1 - k), 27 + k * 4, h, 5); b(x + 11, y - h, 3, 2, 7);
      if (k < 0.8) { b(x - 9, y - 4, 5, 4, 2); b(x + 6, y - 4, 5, 4, 2); }
      else { b(x - 17, y - 2, 5, 2, 3); b(x + 16, y - 2, 5, 2, 3); b(x - 6, y - 4, 7, 1, 7); b(x + 4, y - 5, 5, 1, 4); }
    } else if (o.kind === 'house') {
      const k = o.hit ? Math.min(1, t / 750) : 0, top = Math.round(26 * (1 - k * k));
      if (k < 1) {
        b(x - 21, y - top, 42, top, 4);
        for (let r = 0; r * 4 < top; r++) { b(x - 21, y - r * 4 - 1, 42, 1, 2); for (let c = 0; c < 6; c++) b(x - 19 + c * 8 - (r % 2) * 4 + 2, y - r * 4 - 4, 1, 3, 2); }
        if (top > 18) { b(x - 14, y - 18, 7, 7, 6); b(x + 7, y - 18, 7, 7, 6); b(x - 11, y - 18, 1, 7, 2); b(x + 10, y - 18, 1, 7, 2); b(x - 3, y - 13, 7, 13, 1); }
        this.poly(x - 25, y - top - 13, [[11, 0], [39, 0], [50, 13], [0, 13]], 3); b(x + 11, y - top - 18, 5, 9, 5);
      }
      if (k > 0.3) { this.poly(x - 29, y - 8, [[0, 8], [5, 4], [12, 5], [20, 1], [28, 4], [36, 0], [44, 5], [52, 3], [59, 8]], 4); const r = rng(3); for (let i = 0; i < 26; i++) b(x - 27 + r() * 52, y - 1 - r() * 6, 3, 2, i % 4 ? 5 : 2); }
    } else {
      const g = this.g, blown = o.hit && o.how === 100, holed = o.hit && o.how === 85;
      const off = holed ? Math.min(1, Math.max(0, (t - 900) / 500)) : 0;
      g.save(); g.translate(Math.round(x) + 58, y); g.scale(-1, 1); // faces left, so its engine is on the far side
      const shake = o.hit && t < 350 ? Math.round(Math.sin(now / 15) * 2) : 0;
      this.body(shake, 0, { dome: true, dim: blown ? 3 : 1, noTrack: off > 0, noTurret: blown, hot: o.hit ? 7 : 6 });
      if (blown) { // turret thrown off, landing upside down behind the hull
        const f = Math.min(1, t / 1300), tx = -34 * f, ty = -24 - Math.sin(f * Math.PI) * 62 + f * 14;
        g.save(); g.translate(30 + tx, ty + 5); if (f < 1) g.rotate(-f * Math.PI); else g.scale(1, -1); g.translate(-30, -5);
        this.turret(0, 0, 0, (c) => Math.max(0, c - 2), true); g.restore();
        b(16, -15, 24, 2, 7);
      }
      if (holed) b(47, -12, 3, 3, 7);
      if (off > 0) { // the near track peels off and lies on the ground in front
        const s = Math.round(off * 22), drop = Math.round((1 - off) * 9);
        for (let i = 0; i < 15; i++) b(6 + s + i * 4, -2 - Math.round(drop * (1 - i / 15)) + 3, 3, 2, i % 2 ? 5 : 6);
        b(6 + s + 60, -1, 3, 4, 5);
      }
      g.restore();
      if (holed) { this.flames(x + 45, y - 14, 13, 17, now); this.smoke(x + 52, y - 24, now, { n: 14, rise: 60, back: -18, size: 13, pace: 1700, c: 4 }); }
      if (blown) {
        this.smoke(x + 30, y - 26, now, { n: 18, rise: 95, back: -26, size: 20, pace: 2200, c: 3 });
        this.flames(x + 8, y - 10, 42, 30, now); this.flames(x + 50, y - 4, 12, 12, now);
        if (t < 420) this.blast(x + 28, y - 18, t);
      }
    }
  }
  draw(now) {
    const busy = this.act_ || this.parts.length;
    if (!this.dirty && (this.still || now - (this.last || 0) < (busy ? 30 : 66))) return;
    if (this.world?.drift && !this.still && this.last) {
      const d = (this.world.drift * Math.min(100, now - this.last)) / 1000;
      this.drift += d; for (const o of this.things) if (o.lock && this.act_) o.wx += d; // keeps level with us
      this.things = this.things.filter((o) => this.act_ || this.X(o.wx) > -200);
    }
    this.step(now);
    this.dirty = false; this.last = now; this.labels = [];
    const { w, h } = this, ground = (this.ground = Math.round(h - Math.max((innerHeight < 500 ? 150 : 200) / this.scale, (this.lift || 0.27) * h)));
    // Slide the view along if the other tank would not fit on a narrow screen.
    const foe = this.act_?.thing?.kind === 'enemy' ? this.act_ : null;
    const need = this.world?.need ? this.world.need(this, this.act_) : foe ? Math.max(0, this.tankX() + 30 + (foe.thing.m - foe.to) * PX_PER_M + 64 - w) : 0;
    this.cam += (need - this.cam) * 0.1;
    const tankX = Math.round(this.tankX() - this.cam), toX = this.toX = (m) => tankX + 30 + (m - this.pos) * PX_PER_M;
    this.X0 = tankX + 30; this.X0base = this.tankX() + 30;
    if (this.world) this.world.draw(this, now); else this.battlefield(now, ground, tankX, toX);
    const colours = this.palette;
    for (const p of this.parts) {
      if (this.world) this.palette = p.grow ? SMOKE : SPARK;
      const t = (now - p.t) / 1000, y = Math.max(0, p.y + p.vy * t - (p.g * t * t) / 2), s = p.s + p.grow * t;
      this.puff(this.X(p.x + p.vx * (y ? t : Math.min(t, 0.7))), ground + 2 - y - s / 2, s, typeof p.c === 'number' && now - p.t > p.life * 0.6 ? Math.max(2, p.c - 2) : p.c);
    }
    this.palette = colours;
    if (this.world?.ruler) this.world.ruler(this); else if (this.mode !== 'map') this.ruler(ground, toX);
    this.onframe?.(this.labels, this.scale);
  }
  // range marks along the bottom of the scene
  ruler(ground, toX) {
    for (let m = Math.max(0, Math.ceil((this.pos - 600) / 100) * 100); m <= Math.min(GOAL, this.pos + this.w / PX_PER_M); m += 100) {
      const x = Math.round(toX(m)), big = m % 500 === 0;
      this.box(x, ground + 7, 1, big ? 6 : 3, this.world ? '#ffffff' : big ? 6 : 4);
      if (big) this.labels.push({ x: x + 2, y: ground + 10, text: this.unit(m), cls: '' });
    }
    for (const [m, text] of this.zones) { const x = toX(m + 60); if (x > -100 && x < this.w) this.labels.push({ x, y: ground + 21, text, cls: 'zone' }); }
  }
  battlefield(now, ground, tankX, toX) {
    const { w, h } = this;
    this.sky(now);
    const high = this.pos > 4600 && this.pos < 6400 ? Math.min(1, Math.min(this.pos - 4600, 6400 - this.pos) / 600) : 0;
    this.ridge(0.12, ground - 22, 34 + high * 50, 1, 2);
    this.ridge(0.35, ground - 4, 22 + high * 14, 2, 9);
    // ground, with the river cut across it
    this.box(0, ground, w, h - ground, 2); this.box(0, ground, w, 1, 4);
    const rx = toX(RIVER[0]), rw = (RIVER[1] - RIVER[0]) * PX_PER_M;
    if (rx < w && rx + rw > 0) {
      this.box(rx, ground + 5, rw, h, 0);
      for (let i = 0; i < 40; i++) this.box(rx + ((i * 53 + (this.still ? 0 : now / 90)) % rw), ground + 12 + ((i * 17) % 60), 7, 1, 1);
      this.box(rx - 6, ground, rw + 12, 5, 4);
      for (let i = 0; i <= rw; i += 27) { this.box(rx + i, ground + 5, 4, h, 3); this.box(rx + i, ground - 9, 1, 9, 3); }
      this.box(rx, ground - 9, rw, 1, 3);
    }
    const clear = (m) => this.things.some((o) => m > o.m - (o.kind === 'enemy' ? 190 : 75) && m < o.m + (o.kind === 'enemy' ? 170 : 75));
    for (const p of this.props) { const x = toX(p.m); if (x > -70 && x < w + 70 && !clear(p.m)) this.prop(p, x, ground); }
    const g2 = rng(5);
    for (let i = 0; i < 900; i++) { const m = g2() * 9000 - 700, y = ground + 14 + g2() * (h - ground), x = toX(m); if (x > 0 && x < w && !(m > RIVER[0] - 20 && m < RIVER[1] + 10)) this.box(x, y, 3, 1, i % 3 ? 3 : 1); }
    for (const o of this.things) { const x = toX(o.m); if (x > -120 && x < w + 120) this.thing(o, Math.round(x), ground + 2, now); }
    this.tank(tankX, ground + 2, now);
  }
}
