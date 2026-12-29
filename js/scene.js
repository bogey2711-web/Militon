// The battlefield: a side-on, low-resolution scene seen through a thermal sight.
// Everything is drawn from heat levels 0 (cold) to 7 (hot) and coloured by the palette.
export const GOAL = 7000; // metres in a perfect advance
export const ZONES = [
  [0, 'HOME DEPOT'], [1000, 'OPEN FIELDS'], [2000, 'RUINED TOWN'], [3000, 'RIVER CROSSING'],
  [4000, 'DEEP FOREST'], [5000, 'MOUNTAIN PASS'], [6000, 'ENEMY LINES'], [7000, 'ENEMY HQ'],
];
export const zoneAt = (m) => ZONES.filter(([at]) => at <= m).at(-1)[1];

const PALETTES = {
  green: ['#020a07', '#06180f', '#0b2a1a', '#124228', '#1d6b3c', '#37a55a', '#86e38f', '#eaffe0'],
  white: ['#050607', '#101316', '#1d2226', '#30373d', '#525c64', '#87929a', '#c3ccd2', '#ffffff'],
  black: ['#d9dedb', '#c2c9c5', '#a9b1ad', '#8b9490', '#69726e', '#454d49', '#242a27', '#050706'],
};
const PX_PER_M = 0.6;

// What the tank does for each score, as it drives forward. Give a level its own entry to change it.
const ACTIONS = {
  0: () => {},
  10: (scene) => scene.fire(),
  30: (scene) => scene.fire(),
  60: (scene) => scene.fire(),
  85: (scene) => scene.fire(),
  100: (scene) => scene.fire(),
};

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
      if (!(z === 3 && m > 3300 && m < 3750)) out.push({ m, kind: kinds[z][Math.floor(r() * kinds[z].length)], s: r() });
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
    this.pos = 0; this.from = 0; this.target = 0; this.t0 = 0; this.dur = 1;
    this.palette = PALETTES.green;
    this.still = false;
    this.shots = [];
    this.resize();
    addEventListener('resize', () => this.resize());
    const loop = (now) => { this.draw(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  setPalette(name) { this.palette = PALETTES[name] || PALETTES.green; this.dirty = true; }
  resize() {
    this.scale = Math.max(2, Math.round(innerHeight / 290));
    this.w = this.canvas.width = Math.ceil(innerWidth / this.scale);
    this.h = this.canvas.height = Math.ceil(innerHeight / this.scale);
    this.dirty = true;
  }
  jump(m) { this.pos = this.from = this.target = m; this.dirty = true; }
  advance(m) {
    if (this.still) return this.jump(m);
    this.from = this.pos; this.target = m; this.t0 = performance.now();
    this.dur = 900 + Math.abs(m - this.pos) * 1.6;
  }
  act(points) { ACTIONS[points](this); }
  fire() { if (!this.still) this.shots.push(performance.now()); }
  get moving() { return this.pos !== this.target; }

  box(x, y, w, h, c) { this.g.fillStyle = this.palette[c]; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  // Hard-edged polygon fill, so shapes stay pixelated.
  poly(ox, oy, pts, c) {
    this.g.fillStyle = this.palette[c];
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
    this.g.fillStyle = this.palette[c];
    const off = this.pos * PX_PER_M * speed;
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
  tank(x, y, now) {
    const b = this.box.bind(this), run = this.moving && !this.still;
    const bob = run ? Math.round(Math.sin(now / 70)) : 0, spin = run ? Math.floor(now / 60) % 4 : 0;
    const ty = y - 24 + bob;
    // track and running gear
    this.poly(x, y - 11, [[4, 0], [54, 0], [59, 4], [54, 11], [7, 11], [0, 4]], 5);
    this.poly(x, y - 11, [[6, 2], [53, 2], [56, 4], [52, 9], [9, 9], [3, 4]], 1);
    for (let i = 0; i < 7; i++) { b(x + 7 + i * 6.6, y - 8, 5, 6, 6); b(x + 9 + i * 6.6 + (spin % 2), y - 6 + (spin >> 1), 1, 1, 2); }
    for (let i = 0; i < 12; i++) b(x + 7 + i * 4 + (3 - spin), y - 1, 2, 1, 7);
    // hull with skirt, hot engine deck at the rear
    this.poly(x, ty + 10, [[1, 0], [49, 0], [61, 4], [57, 7], [2, 7]], 5);
    b(x + 3, ty + 14, 50, 2, 4); b(x + 1, ty + 10, 11, 3, 7); b(x, ty + 13, 3, 3, 7);
    // turret and gun
    this.poly(x + 14, ty, [[0, 2], [4, 1], [22, 1], [32, 6], [28, 10], [3, 10], [0, 8]], 6);
    b(x + 16, ty + 5, 9, 1, 5); b(x + 20, ty - 2, 7, 3, 5); b(x + 25, ty - 2, 2, 2, 7); b(x + 17, ty - 9, 1, 11, 4);
    const shot = this.shots.at(-1), kick = shot && now - shot < 160 ? 3 : 0;
    b(x + 44 - kick, ty + 5, 27, 2, 5); b(x + 55 - kick, ty + 4, 5, 4, 6); b(x + 70 - kick, ty + 4, 2, 4, 6);
    if (shot && now - shot < 130) { this.poly(x + 72, ty - 1, [[0, 5], [9, 0], [7, 5], [16, 7], [7, 8], [9, 13], [0, 8]], 7); }
    this.shots = this.shots.filter((t) => now - t < 700);
    for (const t of this.shots) b(x + 74 + (now - t) * 0.9, ty + 5, 9, 1, 7);
    if (run) for (let i = 0; i < 7; i++) { const a = ((now / 420 + i / 7) % 1); b(x - 3 - a * 26, y - 2 - a * 9 - (i % 3) * 2, 2 + a * 4, 2 + a * 3, a > 0.55 ? 3 : 4); }
  }
  draw(now) {
    if (this.pos !== this.target) {
      const u = Math.min(1, (now - this.t0) / this.dur), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
      this.pos = u >= 1 ? this.target : this.from + (this.target - this.from) * Math.max(0, e);
      this.dirty = true;
    }
    if (!this.dirty && (this.still || now - (this.last || 0) < 66)) return;
    this.dirty = false; this.last = now;
    const { w, h } = this, wide = innerWidth > innerHeight;
    const ground = Math.round(h - Math.max(150 / this.scale, (this.lift || 0.27) * h));
    this.g.fillStyle = this.palette[0]; this.g.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 50; i++) this.box(r() * w, r() * ground * 0.6, 1, 1, i % 5 ? 2 : 4);
    const high = this.pos > 4600 && this.pos < 6400 ? Math.min(1, Math.min(this.pos - 4600, 6400 - this.pos) / 600) : 0;
    this.ridge(0.12, ground - 22, 34 + high * 50, 1, 2);
    this.ridge(0.35, ground - 4, 22 + high * 14, 2, 9);
    // ground, with the river cut across it
    const tankX = Math.round(wide ? w * 0.3 : w * 0.16), toX = (m) => tankX + 30 + (m - this.pos) * PX_PER_M;
    this.box(0, ground, w, h - ground, 2); this.box(0, ground, w, 1, 4);
    const rx = toX(3300), rw = 450 * PX_PER_M;
    if (rx < w && rx + rw > 0) {
      this.box(rx, ground + 5, rw, h, 0);
      for (let i = 0; i < 40; i++) this.box(rx + ((i * 53 + (this.still ? 0 : now / 90)) % rw), ground + 12 + ((i * 17) % 60), 7, 1, 1);
      this.box(rx - 6, ground, rw + 12, 5, 4);
      for (let i = 0; i <= rw; i += 27) { this.box(rx + i, ground + 5, 4, h, 3); this.box(rx + i, ground - 9, 1, 9, 3); }
      this.box(rx, ground - 9, rw, 1, 3);
    }
    for (const p of this.props) { const x = toX(p.m); if (x > -70 && x < w + 70) this.prop(p, x, ground); }
    const g2 = rng(5);
    for (let i = 0; i < 900; i++) { const m = g2() * 9000 - 700, y = ground + 14 + g2() * (h - ground), x = toX(m); if (x > 0 && x < w && !(m > 3280 && m < 3760)) this.box(x, y, 3, 1, i % 3 ? 3 : 1); }
    this.tank(tankX, ground + 2, now);
    // range marks along the ground
    this.g.font = '8px VT323, monospace'; this.g.textBaseline = 'top';
    for (let m = Math.ceil((this.pos - 400) / 100) * 100; m < this.pos + w / PX_PER_M; m += 100) {
      if (m < 0 || m > GOAL) continue;
      const x = Math.round(toX(m)), big = m % 500 === 0;
      this.box(x, ground + 7, 1, big ? 6 : 3, big ? 6 : 4);
    }
    this.onframe?.(toX, ground * this.scale, this.scale);
  }
}
