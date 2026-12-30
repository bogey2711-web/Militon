import { PX, REV, rng, part, smooth, mix } from './draw.js?v=9';
import { prop } from './props.js?v=9';
// The soldier walks through a different biome every 1,000 metres.
// What the soldier does for each score:
//   0 trips and loses the helmet            10 walks on
//  30 vaults a sandbag wall                 60 throws a grenade into a brick house
//  85 rocket into a lorry: fire, wheel off  100 guided missile: blows a tank up from above
const BODY = -10;
const KIT = ['#17190f', '#25281a', '#3a3f28', '#4a5132', '#5c5a3a', '#7d7650', '#9a9165', '#59663a'], SKIN = '#e0a77c', GUN = '#23231f', TUBE = '#39422b';
const TANK = ['#121314', '#1e2022', '#2f3236', '#474b51', '#5d626a', '#747a83', '#8d949e', '#2a2c2f'];
const HOUSE = ['#1a1210', '#3b2a20', '#d9b79c', '#6b3a2e', '#b5523b', '#8a4030', '#ffe9a0', '#ffffff'];
const LORRY = ['#101112', '#1d1e1f', '#33312a', '#3f4238', '#8a7f52', '#5f6b40', '#9a9a7a', '#fff2b0'];
const BAGS = ['#000000', '#5a4a2c', '#7d6a42', '#b39a62', '#c9b077', '#e3cf9a', '#ffffff', '#ffffff'];
// sky top and bottom, far hills, near hills, hill height, ground, two ground flecks, top edge, gap between things, things
const BIOMES = [
  { sky: ['#4a9ee8', '#cfeafa'], far: '#9cc7a0', near: '#6fae5c', hill: 14, floor: '#5fa544', fleck: ['#7cc05a', '#4c8a38'], edge: '#8fd066', gap: 70, things: ['oak', 'flowers', 'bush', 'flowers', 'fence', 'oak'] },
  { sky: ['#6fa9d8', '#fbe6c4'], far: '#c99a6a', near: '#b06a35', hill: 20, floor: '#8a5a32', fleck: ['#d98a2e', '#6e4426'], edge: '#c47a35', gap: 34, things: ['autumn', 'autumn', 'autumn', 'stump', 'autumn', 'bush'] },
  { sky: ['#4fa6e6', '#ffe9b8'], far: '#e3b878', near: '#d9a45e', hill: 12, floor: '#e2b765', fleck: ['#f1d08a', '#c4954a'], edge: '#f4d690', gap: 86, things: ['cactus', 'mesa', 'cactus', 'bones', 'rock'] },
  { sky: ['#4fb0c4', '#d6f2d2'], far: '#5a9f78', near: '#2f7a4e', hill: 30, floor: '#3f6b32', fleck: ['#5c8f3e', '#2c4f28'], edge: '#58a045', gap: 30, things: ['jungle', 'fern', 'palm', 'fern', 'jungle', 'fern'] },
  { sky: ['#8fa9a0', '#dfe3c0'], far: '#93a585', near: '#6d8060', hill: 8, floor: '#5e6a3e', fleck: ['#7c8a4c', '#48523a'], edge: '#87935a', gap: 40, things: ['reeds', 'dead', 'pool', 'reeds', 'dead', 'pool'] },
  { sky: ['#3f8fe0', '#d9edf9'], far: '#a3b4c8', near: '#7f8fa0', hill: 74, floor: '#8a9080', fleck: ['#a7ad9a', '#6b7266'], edge: '#b0b7a4', gap: 54, things: ['rock', 'fir', 'rock', 'fir', 'rock'] },
  { sky: ['#8fbfe6', '#f2f8fc'], far: '#d5e5f1', near: '#bcd3e4', hill: 34, floor: '#eef5fa', fleck: ['#ffffff', '#cfe0ec'], edge: '#ffffff', gap: 46, things: ['snowfir', 'drift', 'snowfir', 'rock', 'drift'] },
  { sky: ['#b0705a', '#f3c89a'], far: '#8a6258', near: '#6a4c46', hill: 18, floor: '#5a4a42', fleck: ['#74625a', '#443832'], edge: '#7c6a60', gap: 74, things: ['trap', 'bunker', 'wire', 'flag', 'crater', 'bunker'] },
];
/** The biome colours at a distance, blended over the last stretch before each border. */
function blend(m) {
  const i = Math.max(0, Math.min(7, Math.floor(m / 1000))), a = BIOMES[i], b = BIOMES[Math.min(7, i + 1)], u = smooth(part(m - i * 1000, 760, 1000)), c = (p, q) => mix(p, q, u);
  return { top: c(a.sky[0], b.sky[0]), low: c(a.sky[1], b.sky[1]), far: c(a.far, b.far), near: c(a.near, b.near), hill: a.hill + (b.hill - a.hill) * u };
}
const PLANTS = (() => { const r = rng(2024), out = []; for (let i = 0; i < 8; i++) for (let m = i * 1000 + (i ? 12 : -600); m < (i === 7 ? 8300 : i * 1000 + 990); m += BIOMES[i].gap * (0.6 + r() * 0.8)) out.push([m, BIOMES[i].things[Math.floor(r() * BIOMES[i].things.length)], r()]); return out; })();
/** One soldier, facing right, feet at y. */
const figure = (s, ...o) => s.tint(KIT, () => drawFigure(s, ...o));
function drawFigure(s, x, y, { pose = 'stand', ph = 0, helmet = true, tube = 0, arm = 0 } = {}) {
  const L = (a, b, c, d, col, w = 2) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)))); for (let i = 0; i <= n; i++) s.box(x + a + ((c - a) * i) / n, y + b + ((d - b) * i) / n, w, w, col); };
  if (pose === 'flat') {
    L(-14, -3, -3, -3, 5, 3); L(-3, -4, 6, -4, 6, 4); s.box(x + 8, y - 5, 4, 4, SKIN); if (helmet) s.box(x + 7, y - 6, 6, 3, 7); L(6, -2, 14, -1, 5); L(12, -1, 22, -1, GUN, 1);
    return;
  }
  const kneel = pose === 'kneel', jump = pose === 'jump', hy = kneel ? -8 : -12, sy = hy - 10, lean = pose === 'run' ? 3 : 1;
  const wide = pose === 'walk' ? 6 : 8, lift = pose === 'walk' ? 3 : 5;
  const leg = (p, c) => { const f = Math.sin(p) * wide, l = Math.max(0, Math.cos(p)) * lift; L(0, hy, f * 0.5 + 2, hy / 2 - l * 0.4, c); L(f * 0.5 + 2, hy / 2 - l * 0.4, f, -2 - l, c); s.box(x + f, y - 2 - l, 4, 2, 2); };
  if (kneel) { L(0, hy, 6, -7, 5); L(6, -7, 6, -2, 5); L(0, hy, -3, -2, 4); L(-3, -2, -8, -2, 4); }
  else if (jump) { L(0, hy, 7, hy + 1, 5); L(7, hy + 1, 9, hy + 6, 5); L(0, hy, -5, hy + 3, 4); L(-5, hy + 3, -10, hy + 1, 4); }
  else if (pose === 'run' || pose === 'walk') { leg(ph + Math.PI, 4); leg(ph, 5); }
  else { L(0, hy, -3, -2, 4); L(0, hy, 3, -2, 5); s.box(x + 3, y - 2, 4, 2, 2); }
  s.box(x + lean - 7, y + sy + 1, 4, 7, 3); // pack
  L(0, hy, lean, sy + 1, 6, 4);
  s.box(x + lean + 1, y + sy - 5, 4, 5, SKIN); if (helmet) { s.box(x + lean - 1, y + sy - 7, 7, 3, 7); s.box(x + lean + 5, y + sy - 5, 2, 1, 7); }
  if (tube) { L(-10, sy + 1 - tube * -3, 15, sy + 1 - tube * 5, TUBE, tube > 1 ? 3 : 2); L(lean + 2, sy + 3, 7, sy + 3, 5); }
  else if (pose === 'throw') { const q = -2.4 + arm * 2.6; L(lean + 1, sy + 3, lean + 1 + Math.cos(q) * 9, sy + 3 + Math.sin(q) * 9, 6); L(lean, sy + 5, 6, sy + 8, 5); }
  else { L(lean + 1, sy + 3, 7, sy + 7, 5); L(1, sy + 7, 16, sy + 4, GUN, 1); L(2, sy + 7, 6, sy + 6, GUN); }
}

export const soldier = {
  drift: 0, palette: KIT,
  plan(s, a) {
    if (a.points) { a.drive *= 1.35; a.stop = REV + a.drive; } // walking takes longer than driving
    const p = a.points, at = (px) => a.to + px / PX;
    a.act = a.stop + 650;
    const put = (kind, m, how) => { a.thing = { kind, m, hit: 0, how }; s.things.push(a.thing); };
    if (p === 30) { put('bags', a.from + 170); a.end = a.stop + 300; }
    else if (p === 60) { put('house', at(84), 60); a.end = a.act + 4200; }
    else if (p === 85) { put('lorry', at(92), 85); a.end = a.act + 4600; }
    else if (p === 100) { put('enemy', at(56), 100); a.end = a.act + 5200; }
    else a.end = p ? a.stop + 200 : REV + 4300;
    if (!s.still) s.onsound?.(p ? 'boots' : 'trip');
  },
  step(s, a, t, now) {
    const o = a.thing, X = s.sx + BODY; if (!o) return;
    const ox = o.m * PX;
    if (o.kind === 'house') {
      if (t > a.act) s.once('throw', () => s.onsound?.('whoosh'));
      if (t > a.act + 1500) s.once('hit', () => {
        o.hit = now; s.onsound?.('explode'); s.onsound?.('bricks');
        s.burst(80, ox, 16, { speed: 115, life: 1700, c: 6, size: 3, g: 170, wide: 36, tall: 26 });
        s.burst(26, ox, 10, { speed: 34, life: 1900, c: 3, size: 4, g: -4, wide: 44, tall: 14, grow: 9 });
      });
    }
    if (o.kind === 'lorry') {
      if (t > a.act) s.once('fire', () => { s.onsound?.('missile'); s.burst(12, X - 12, 17, { speed: 60, life: 700, c: 5, size: 3, g: -8, grow: 6, from: 2.6, arc: 1 }); });
      a.fly = part(t, a.act, a.act + 330);
      if (a.fly === 1) s.once('hit', () => { o.hit = now; s.onsound?.('explode'); s.burst(50, ox + 6, 14, { speed: 110, life: 1100, c: 7, size: 2, g: 140 }); });
      if (o.hit && now - o.hit > 900) s.once('wheel', () => s.onsound?.('clank'));
    }
    if (o.kind === 'enemy') {
      if (t > a.act) s.once('fire', () => { s.onsound?.('missile'); s.burst(12, X - 12, 17, { speed: 50, life: 700, c: 5, size: 3, g: -8, grow: 6, from: 2.6, arc: 1 }); });
      a.fly = part(t, a.act, a.act + 1150);
      if (a.fly > 0 && a.fly < 1) { const [mx, my] = this.path(s, a, a.fly); s.burst(1, mx - s.X0 + s.sx, s.ground + 2 - my, { speed: 6, life: 700, c: 5, size: 3, g: -3, grow: 5 }); }
      if (a.fly === 1) s.once('hit', () => {
        o.hit = now; s.onsound?.('explode');
        s.burst(70, ox + 28, 16, { speed: 150, life: 1500, c: 7, size: 3, g: 130 });
        s.burst(36, ox + 28, 20, { speed: 52, life: 2000, c: 4, size: 3, g: -18, wide: 40, tall: 20, grow: 5 });
      });
    }
  },
  path(s, a, u) { // up, over and down onto the roof
    const x0 = s.X0 + BODY + 12, y0 = s.ground - 22, x1 = s.X(a.thing.m * PX) + 28, y1 = s.ground - 24, top = Math.min(120, s.ground * 0.42);
    return [x0 + (x1 - x0) * smooth(u), y0 + (y1 - y0) * u - top * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.8];
  },
  thing(s, o, x, y, now) {
    s.tint({ bags: BAGS, lorry: LORRY, house: HOUSE, enemy: TANK }[o.kind], () => this.paint(s, o, x, y, now) || s.thing(o, x, y, now));
  },
  paint(s, o, x, y, now) {
    const b = s.box.bind(s), t = o.hit ? now - o.hit : -1;
    if (o.kind === 'bags') { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { b(x - 14 + i * 8 + r * 4, y - 5 - r * 5, 8, 5, 4 - (i + r) % 2); b(x - 13 + i * 8 + r * 4, y - 5 - r * 5, 6, 1, 5); } return true; }
    if (o.kind !== 'lorry') return false;
    const d = o.hit ? 2 : 0, sag = o.hit && t > 900 ? 2 : 0;
    b(x - 6, y - 25, 32, 18, 4 - d); for (let i = 0; i < 4; i++) b(x - 2 + i * 8, y - 25, 1, 18, 2); // canvas back
    b(x - 19, y - 19 + sag, 12, 13, 5 - d); b(x - 18, y - 17 + sag, 6, 5, 1); b(x - 20, y - 7, 46, 3, 3); b(x - 21, y - 10 + sag, 3, 3, o.hit ? 2 : 7);
    const wheel = (wx, wy) => { b(wx - 3, wy - 6, 6, 6, 0); b(wx - 4, wy - 5, 8, 4, 0); b(wx - 1, wy - 4, 2, 2, 6); };
    if (!sag) wheel(x - 13, y); wheel(x + 9, y); wheel(x + 20, y);
    if (sag) wheel(x - 13 - Math.min(30, (t - 900) / 26), y + 2);
    if (o.hit) { s.flames(x - 18, y - 12, 14, 20, now); s.flames(x - 2, y - 14, 24, 26, now); s.smoke(x + 8, y - 30, now, { n: 15, rise: 70, back: -22, size: 15, pace: 1800, c: 4 }); if (t < 380) s.blast(x + 4, y - 14, t, 0.8); }
    return true;
  },
  draw(s, now) {
    const { w, h, ground: G } = s, c = blend(s.pos), biome = (m) => Math.max(0, Math.min(7, Math.floor(m / 1000)));
    s.day(c.top, c.low, G);
    const here = biome(s.pos);
    s.clouds(0.15, here === 7 ? 2 : 4, here === 7 ? '#e0b8a0' : '#ffffff', here === 7 ? '#b98a78' : '#d9e8f2');
    s.ridge(0.12, G - 14, 24 + c.hill, c.far, 2); s.ridge(0.35, G - 2, 12 + c.hill * 0.4, c.near, 9);
    // the ground, one stretch for each biome
    for (let i = biome(s.pos - 700); i <= biome(s.pos + w / PX); i++) {
      const b = BIOMES[i], x0 = i ? s.toX(i * 1000) : 0, x1 = i === 7 ? w : Math.min(w, s.toX((i + 1) * 1000));
      if (x1 <= 0 || x0 >= w) continue;
      const l = Math.max(0, x0);
      s.box(l, G, x1 - l + 1, h - G, b.floor); s.box(l, G, x1 - l + 1, 2, b.edge);
      if (i && x0 > -12) for (let y = G; y < h; y += 3) s.box(x0 - ((y * 7) % 11), y, 12, 3, b.floor); // ragged border
    }
    const r = rng(5);
    for (let i = 0; i < 1100; i++) { const m = r() * 9000 - 700, y = G + 5 + r() * (h - G), x = s.toX(m); if (x > 0 && x < w) s.box(x, y, 3, 1, BIOMES[biome(m)].fleck[i % 2]); }
    const clear = (m) => s.things.some((o) => m > o.m - (o.kind === 'enemy' ? 150 : 75) && m < o.m + (o.kind === 'enemy' ? 170 : 75));
    for (const [m, kind, q] of PLANTS) { const x = s.toX(m); if (x > -50 && x < w + 50 && !clear(m)) prop(s, kind, x, G + 1, q); }
    if (here === 6 && !s.still) { const q = rng(77); for (let i = 0; i < 70; i++) { const v = 14 + q() * 16; s.box((((q() * w - now / 70 - s.sx * 0.5) % w) + w) % w, (q() * h + (now * v) / 1000) % h, 1, 1, '#ffffff'); } }
    for (const o of s.things) { const x = s.toX(o.m); if (x > -120 && x < w + 120) this.thing(s, o, Math.round(x), G + 2, now); }
    this.actor(s, now);
  },
  actor(s, now) {
    const a = s.act_, t = a ? now - a.t0 : 1e9, x = Math.round(s.X0 + BODY), y = s.ground + 2, o = a?.thing;
    if (!a) return figure(s, x, y - 0, { pose: 'stand' });
    if (!a.points && t > REV * 0.6) {
      const k = part(t, REV * 0.6, REV * 0.6 + 380), up = part(t, REV + 3000, REV + 3500);
      const roll = Math.min(30, Math.max(0, t - REV) / 22), hx = x + 16 + roll;
      if (up < 1) { s.box(hx, y - 4, 7, 3, KIT[7]); s.box(hx + 1, y - 5, 5, 1, KIT[7]); }
      if (k < 1) return figure(s, x + k * 8, y - Math.sin(k * Math.PI) * 5, { pose: 'jump', helmet: k < 0.5 });
      return up ? figure(s, x + 8, y, { pose: up < 1 ? 'kneel' : 'stand', helmet: up === 1 }) : figure(s, x + 8, y, { pose: 'flat', helmet: false });
    }
    if (t < REV) return figure(s, x, y, a.points ? { pose: 'kneel' } : { pose: 'walk', ph: now / 110 });
    if (t < a.stop) {
      const d = o?.kind === 'bags' ? s.sx + BODY - o.m * PX : 99, k = Math.abs(d) < 34 ? Math.cos((d / 34) * (Math.PI / 2)) : 0;
      if (k) s.once('jump', () => s.onsound?.('whoosh'));
      return figure(s, x, y - k * 20, { pose: k ? 'jump' : d < 0 && d > -110 ? 'run' : 'walk', ph: now / 95 }); // a run-up for the wall
    }
    if (o?.kind === 'house') {
      const u = part(t, a.act, a.act + 750), hx = s.X(o.m * PX) + 11, hy = s.ground - 12;
      if (u > 0 && u < 1) s.box(x + 8 + (hx - x - 8) * u, y - 26 + (hy - y + 26) * u - 30 * Math.sin(Math.PI * u), 3, 3, '#2c3320');
      return figure(s, x, y, t < a.act + 500 ? { pose: 'throw', arm: smooth(part(t, a.act - 250, a.act + 120)) } : { pose: 'kneel' });
    }
    if (o?.kind === 'lorry') {
      if (a.fly > 0 && a.fly < 1) { const rx = x + 14 + (s.X(o.m * PX) - x - 26) * a.fly; s.box(rx, y - 18, 8, 2, '#ffffff'); s.box(rx - 7, y - 18, 7, 2, '#ff9a2e'); }
      return figure(s, x, y, { pose: 'kneel', tube: 0.2 });
    }
    if (o?.kind === 'enemy') {
      if (a.fly > 0 && a.fly < 1) { const [mx, my] = this.path(s, a, a.fly); s.box(mx - 2, my - 2, 4, 4, '#ffffff'); }
      return figure(s, x, y, { pose: 'kneel', tube: 1.2 });
    }
    return figure(s, x, y, { pose: 'stand' });
  },
};
