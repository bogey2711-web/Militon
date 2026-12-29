import { PX, REV, part, smooth } from './draw.js?v=3';
// What the soldier does for each score:
//   0 trips and loses the helmet            10 runs forward
//  30 vaults a sandbag wall                 60 throws a grenade into a brick house
//  85 rocket into a lorry: fire, wheel off  100 guided missile: blows a tank up from above
const BODY = -10;
/** One soldier, facing right, feet at y. */
function figure(s, x, y, { pose = 'stand', ph = 0, helmet = true, tube = 0, arm = 0 } = {}) {
  const L = (a, b, c, d, col, w = 2) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)))); for (let i = 0; i <= n; i++) s.box(x + a + ((c - a) * i) / n, y + b + ((d - b) * i) / n, w, w, col); };
  if (pose === 'flat') {
    L(-14, -3, -3, -3, 5, 3); L(-3, -4, 6, -4, 6, 4); s.box(x + 8, y - 5, 4, 4, 6); if (helmet) s.box(x + 7, y - 6, 6, 3, 7); L(6, -2, 14, -1, 5); L(12, -1, 22, -1, 7, 1);
    return;
  }
  const kneel = pose === 'kneel', jump = pose === 'jump', hy = kneel ? -8 : -12, sy = hy - 10, lean = pose === 'run' ? 3 : 1;
  const leg = (p, c) => { const f = Math.sin(p) * 8, l = Math.max(0, Math.cos(p)) * 5; L(0, hy, f * 0.5 + 2, hy / 2 - l * 0.4, c); L(f * 0.5 + 2, hy / 2 - l * 0.4, f, -2 - l, c); s.box(x + f, y - 2 - l, 4, 2, c); };
  if (kneel) { L(0, hy, 6, -7, 5); L(6, -7, 6, -2, 5); L(0, hy, -3, -2, 4); L(-3, -2, -8, -2, 4); }
  else if (jump) { L(0, hy, 7, hy + 1, 5); L(7, hy + 1, 9, hy + 6, 5); L(0, hy, -5, hy + 3, 4); L(-5, hy + 3, -10, hy + 1, 4); }
  else if (pose === 'run') { leg(ph + Math.PI, 4); leg(ph, 5); }
  else { L(0, hy, -3, -2, 4); L(0, hy, 3, -2, 5); s.box(x + 3, y - 2, 4, 2, 5); }
  s.box(x + lean - 7, y + sy + 1, 4, 7, 4); // pack
  L(0, hy, lean, sy + 1, 6, 4);
  s.box(x + lean + 1, y + sy - 5, 4, 5, 6); if (helmet) { s.box(x + lean - 1, y + sy - 7, 7, 3, 7); s.box(x + lean + 5, y + sy - 5, 2, 1, 7); }
  if (tube) { L(-10, sy + 1 - tube * -3, 15, sy + 1 - tube * 5, 7, tube > 1 ? 3 : 2); L(lean + 2, sy + 3, 7, sy + 3, 5); }
  else if (pose === 'throw') { const q = -2.4 + arm * 2.6; L(lean + 1, sy + 3, lean + 1 + Math.cos(q) * 9, sy + 3 + Math.sin(q) * 9, 6); L(lean, sy + 5, 6, sy + 8, 5); }
  else { L(lean + 1, sy + 3, 7, sy + 7, 5); L(1, sy + 7, 16, sy + 4, 7, 1); L(2, sy + 7, 6, sy + 6, 7); }
}

export const soldier = {
  drift: 0,
  plan(s, a) {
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
    const b = s.box.bind(s), t = o.hit ? now - o.hit : -1;
    if (o.kind === 'bags') { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { b(x - 14 + i * 8 + r * 4, y - 5 - r * 5, 8, 5, 4 - (i + r) % 2); b(x - 13 + i * 8 + r * 4, y - 5 - r * 5, 6, 1, 5); } return true; }
    if (o.kind !== 'lorry') return false;
    const d = o.hit ? 2 : 0, sag = o.hit && t > 900 ? 2 : 0;
    b(x - 6, y - 25, 32, 18, 4 - d); for (let i = 0; i < 4; i++) b(x - 2 + i * 8, y - 25, 1, 18, 2); // canvas back
    b(x - 19, y - 19 + sag, 12, 13, 5 - d); b(x - 18, y - 17 + sag, 6, 5, 1); b(x - 20, y - 7, 46, 3, 3); b(x - 21, y - 10 + sag, 3, 3, o.hit ? 2 : 7);
    const wheel = (wx, wy) => { b(wx - 3, wy - 6, 6, 6, 6 - d); b(wx - 4, wy - 5, 8, 4, 6 - d); b(wx - 1, wy - 4, 2, 2, 1); };
    if (!sag) wheel(x - 13, y); wheel(x + 9, y); wheel(x + 20, y);
    if (sag) wheel(x - 13 - Math.min(30, (t - 900) / 26), y + 2);
    if (o.hit) { s.flames(x - 18, y - 12, 14, 20, now); s.flames(x - 2, y - 14, 24, 26, now); s.smoke(x + 8, y - 30, now, { n: 15, rise: 70, back: -22, size: 15, pace: 1800, c: 4 }); if (t < 380) s.blast(x + 4, y - 14, t, 0.8); }
    return true;
  },
  actor(s, now) {
    const a = s.act_, t = a ? now - a.t0 : 1e9, x = Math.round(s.X0 + BODY), y = s.ground + 2, o = a?.thing;
    if (!a) return figure(s, x, y - 0, { pose: 'stand' });
    if (!a.points && t > REV * 0.6) {
      const k = part(t, REV * 0.6, REV * 0.6 + 380), up = part(t, REV + 3000, REV + 3500);
      const roll = Math.min(30, Math.max(0, t - REV) / 22), hx = x + 16 + roll;
      if (up < 1) { s.box(hx, y - 4, 7, 3, 7); s.box(hx + 1, y - 5, 5, 1, 7); }
      if (k < 1) return figure(s, x + k * 8, y - Math.sin(k * Math.PI) * 5, { pose: 'jump', helmet: k < 0.5 });
      return up ? figure(s, x + 8, y, { pose: up < 1 ? 'kneel' : 'stand', helmet: up === 1 }) : figure(s, x + 8, y, { pose: 'flat', helmet: false });
    }
    if (t < REV) return figure(s, x, y, a.points ? { pose: 'kneel' } : { pose: 'run', ph: now / 90 });
    if (t < a.stop) {
      const d = o?.kind === 'bags' ? s.sx + BODY - o.m * PX : 99, k = Math.abs(d) < 34 ? Math.cos((d / 34) * (Math.PI / 2)) : 0;
      if (k) s.once('jump', () => s.onsound?.('whoosh'));
      return figure(s, x, y - k * 20, { pose: k ? 'jump' : 'run', ph: now / 85 });
    }
    if (o?.kind === 'house') {
      const u = part(t, a.act, a.act + 750), hx = s.X(o.m * PX) + 11, hy = s.ground - 12;
      if (u > 0 && u < 1) s.box(x + 8 + (hx - x - 8) * u, y - 26 + (hy - y + 26) * u - 30 * Math.sin(Math.PI * u), 3, 3, 7);
      return figure(s, x, y, t < a.act + 500 ? { pose: 'throw', arm: smooth(part(t, a.act - 250, a.act + 120)) } : { pose: 'kneel' });
    }
    if (o?.kind === 'lorry') {
      if (a.fly > 0 && a.fly < 1) { const rx = x + 14 + (s.X(o.m * PX) - x - 26) * a.fly; s.box(rx, y - 18, 8, 2, 7); s.box(rx - 7, y - 18, 7, 2, 6); }
      return figure(s, x, y, { pose: 'kneel', tube: 0.2 });
    }
    if (o?.kind === 'enemy') {
      if (a.fly > 0 && a.fly < 1) { const [mx, my] = this.path(s, a, a.fly); s.box(mx - 2, my - 2, 4, 4, 7); }
      return figure(s, x, y, { pose: 'kneel', tube: 1.2 });
    }
    return figure(s, x, y, { pose: 'stand' });
  },
};
