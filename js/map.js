import { REV, rng, clamp, part, smooth, mix } from './draw.js?v=8';
// The tactical map: an invented continent with contour lines, taken bit by bit from a tiny start.
// What the front does for each score:
//   0 the attack is thrown back       10 the front line creeps out     30 one thrust
//  60 a pincer from two sides         85 shelling, then three thrusts  100 paratroops, shelling and thrusts all round
const N = 256, START = 316, STEP = 1000; // start area and area for each point, in km²
export const areaAt = (pos) => START + (pos / 10) * STEP;
const px32 = (q) => 0xff000000 | (parseInt(q.slice(5, 7), 16) << 16) | (parseInt(q.slice(3, 5), 16) << 8) | parseInt(q.slice(1, 3), 16);
// Printed-map colours: low ground green, then tan, then brown. Ground we hold is washed with blue.
const TINT = ['#7f9f5c', '#96aa63', '#b0b06c', '#c2ab6d', '#b8935c', '#a17a50', '#8f6b4c'], BLUE = '#2f62d8';
const INK = { sea: '#24597f', grid: '#2b638b', deep: '#3f789f', coast: '#eadfb8', edge: '#4a3a2c', front: '#ffffff', land: TINT.map(px32), line: TINT.map((c) => px32(mix(c, '#5b4028', 0.4))), thick: TINT.map((c) => px32(mix(c, '#4a321e', 0.75))), ours: TINT.map((c) => px32(mix(c, BLUE, 0.62))), hatch: TINT.map((c) => px32(mix(c, BLUE, 0.8))), ourLine: TINT.map((c) => px32(mix(c, '#183a94', 0.78))) };
for (const k of ['sea', 'grid', 'deep', 'coast', 'edge', 'front']) INK[k] = px32(INK[k]);
const NAMES = ['KORVALE', 'TAVORIA', 'NORDHAL', 'BRENNICK', 'ISKARA', 'DRESK', 'SELMARCH', 'VARNIA', 'ORLOSK'];

function noise(seed) {
  const r = rng(seed), g = Float32Array.from({ length: 4096 }, r);
  const at = (x, y) => g[((x & 63) + (y & 63) * 64)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
}
let W; // the world, made once
function world() {
  if (W) return W;
  const n1 = noise(11), n2 = noise(47), n3 = noise(90), H = new Float32Array(N * N), cost = new Float32Array(N * N).fill(Infinity), land = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const f = n1(x / 38, y / 38) * 0.55 + n1(x / 17 + 9, y / 17) * 0.27 + n1(x / 8, y / 8 + 5) * 0.13 + n1(x / 4, y / 4) * 0.05;
    const d = Math.hypot((x - N / 2) / (N * 0.47), (y - N / 2) / (N * 0.47));
    H[y * N + x] = f + 0.24 - d * d * 0.62 - (d > 0.92 ? 1 : 0);
  }
  const SEA = 0.36, home = [118, 146];
  // The order in which ground falls: cheapest way out from the capital, slower uphill and over rough country.
  const heap = [], push = (k, c) => { let i = heap.push([c, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const q of [2 * i + 1, 2 * i + 2]) if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const k0 = home[1] * N + home[0]; cost[k0] = 0; push(k0, 0);
  while (heap.length) {
    const [c, k] = pop(); if (c > cost[k]) continue; land.push(k);
    const x = k % N, y = (k / N) | 0, rough = 0.5 + 3.2 * n2(x / 13, y / 13) ** 2 + 1.3 * n3(x / 5, y / 5) ** 2;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (i || j) {
      const q = k + j * N + i; if (H[q] < SEA) continue;
      const v = c + Math.hypot(i, j) * (rough + Math.max(0, H[q] - H[k]) * 18); if (v < cost[q]) { cost[q] = v; push(q, v); }
    }
  }
  const sorted = land.map((k) => cost[k]).sort((a, b) => a - b), max = sorted.at(-1);
  // Give the sea a cost too, just past its shore, so borders stay smooth at the coast.
  for (let pass = 0; pass < 2; pass++) { const c2 = cost.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const k = y * N + x; if (c2[k] === Infinity) { let s = 0, m = 0; for (const q of [k - 1, k + 1, k - N, k + N, k - N - 1, k - N + 1, k + N - 1, k + N + 1]) if (c2[q] < Infinity) { s += c2[q]; m++; } if (m) cost[k] = s / m; } } }
  for (let k = 0; k < N * N; k++) if (cost[k] === Infinity) { cost[k] = max * 1.2; H[k] = Math.min(H[k], SEA - 0.02); }
  // Other countries: nearest of some scattered capitals, with wavy borders.
  const r = rng(23), seeds = [];
  for (let tries = 0; seeds.length < NAMES.length && tries < 4000; tries++) { const k = land[Math.floor(r() * land.length)], x = k % N, y = (k / N) | 0; if (Math.hypot(x - home[0], y - home[1]) > 24 && seeds.every((q) => Math.hypot(q[0] - x, q[1] - y) > 42)) seeds.push([x, y]); }
  const own = new Uint8Array(N * N), sums = seeds.map(() => [0, 0, 0]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const wx = x + (n2(x / 9, y / 9) - 0.5) * 16, wy = y + (n3(x / 9, y / 9) - 0.5) * 16; let best = 1e9, b = 0;
    seeds.forEach(([a, c], i) => { const d = Math.hypot(wx - a, wy - c); if (d < best) { best = d; b = i; } });
    own[y * N + x] = b; if (H[y * N + x] >= SEA) { sums[b][0] += x; sums[b][1] += y; sums[b][2]++; }
  }
  const last = land.at(-1);
  return (W = { H, cost, land, sorted, SEA, home, own, names: sums.map((q, i) => [q[0] / q[2], q[1] / q[2], NAMES[i], q[2]]), hq: [last % N, (last / N) | 0] });
}
const FULL = areaAt(7000);

export const map = {
  drift: 0, palette: ['#14202b', '#1d2f3f', '#2b4358', '#486880', '#7f9db2', '#b9ccd8', '#ff4b3a', '#ffffff'],
  // How far out the front has reached when it holds this much of the continent.
  reach(pos) { const w = world(), n = (areaAt(pos) / FULL) * w.sorted.length; return pos >= 7000 ? w.sorted.at(-1) * 1.1 : w.sorted[clamp(Math.floor(n), 3, w.sorted.length - 1)]; },
  // Fit the view to the ground held.
  frame(pos) {
    const memo = (this.memo ||= {}); if (memo[pos]) return memo[pos];
    const w = world(), c = this.reach(pos); let x0 = N, x1 = 0, y0 = N, y1 = 0;
    for (const k of w.land) { if (w.cost[k] > c) break; const x = k % N, y = (k / N) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (memo[pos] = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.max(5.5, (Math.max(x1 - x0, y1 - y0) / 2) * 1.12 + 1.5) });
  },
  plan(s, a) {
    const w = world(), p = a.points, c0 = this.reach(a.from), c1 = this.reach(a.to), f = this.frame(a.from), g = this.frame(a.to);
    a.drive = p ? 1900 : 1500; a.stop = REV + a.drive; a.end = p >= 85 ? 5200 : p ? 3900 : 3800;
    // Targets: points near the new front, spread around the compass.
    const n = { 0: 1, 10: 0, 30: 1, 60: 2, 85: 3, 100: 6 }[p], goal = p ? c1 : c0 * 1.25 + 3, r = rng(a.to + 7);
    const ring = w.land.filter((k) => Math.abs(w.cost[k] - goal * 0.95) < goal * 0.05 + 0.6), from = [f.x, f.y];
    a.arrows = [];
    const base = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const want = p === 60 ? base + (i ? 0.75 : -0.75) : base + (i * 6.28) / n;
      let best = null, bd = 9;
      for (const k of ring) { const an = Math.atan2(((k / N) | 0) - f.y, (k % N) - f.x), d = Math.abs(Math.atan2(Math.sin(an - want), Math.cos(an - want))); if (d < bd) { bd = d; best = k; } }
      if (best !== null) a.arrows.push({ a: from, b: [best % N, (best / N) | 0], bend: p === 60 ? (i ? 0.45 : -0.45) : (r() - 0.5) * 0.5 });
    }
    const fresh = w.land.filter((k) => w.cost[k] > c0 && w.cost[k] <= c1), pick = () => { const k = fresh[Math.floor(r() * fresh.length)] ?? w.land[0]; return [k % N, (k / N) | 0]; };
    a.shells = p >= 85 ? Array.from({ length: p === 100 ? 22 : 12 }, (_, i) => ({ at: pick(), t: 250 + i * (p === 100 ? 85 : 95) })) : [];
    a.drops = p === 100 ? Array.from({ length: 9 }, (_, i) => ({ at: pick(), t: 500 + i * 130 })) : [];
    a.view = [f, g];
    if (!s.still) s.onsound?.(p ? 'orders' : 'orders');
  },
  step(s, a, t) {
    a.shells.forEach((q, i) => { if (t > q.t && i % 3 === 0) s.once('sh' + i, () => s.onsound?.('distant')); });
    if (t > REV) s.once('go', () => s.onsound?.(a.points ? 'advance' : 'distant'));
    if (!a.points && t > a.stop) s.once('no', () => s.onsound?.('repel'));
  },
  settle() {},
  draw(s, now) {
    const wd = world(), { w, h, ground: G } = s, a = s.act_, t = a ? now - a.t0 : 1e9;
    const home = s.lift; // the menus show the whole continent
    let v = home ? { x: N / 2, y: N / 2, r: N * 0.44 } : this.frame(Math.round(s.pos)), c = this.reach(s.pos), pos = s.pos;
    if (a) {
      const k = smooth(part(t, REV * 0.5, a.stop)); v = {}; for (const q of ['x', 'y']) v[q] = a.view[0][q] + (a.view[1][q] - a.view[0][q]) * k;
      v.r = a.view[0].r * (a.view[1].r / a.view[0].r) ** k;
      if (!a.points) c *= 1 + 0.12 * Math.sin(Math.PI * part(t, REV, a.stop + 700));
      else { const e = smooth(part(t, REV, a.stop)); c = this.reach(a.from) * (1 - e) + this.reach(a.to) * e; }
      if (a.points === 60) v.r *= 1.02;
    }
    // The free part of the screen lies between the card and the answer box.
    const low = h < 230, wide = w > h, cy = home ? h * (wide ? 0.55 : 0.52) : low ? G : G * 0.77, room = home ? (wide ? h * 0.19 : Math.min(w, h * 0.62) * 0.5) : low ? G * 0.27 : Math.min(w * 0.47, G * 0.25);
    const sc = v.r / room, cx = w / 2; // map cells for each canvas pixel
    const key = [w, h, G, v.x, v.y, sc, c].join();
    if (key !== this.key) {
      this.key = key;
      if (!this.img || this.img.width !== w || this.img.height !== h) { this.img = s.g.createImageData(w, h); this.px = new Uint32Array(this.img.data.buffer); this.lv = new Int8Array(w * h); }
      const { px, lv } = this, { H, cost, own, SEA } = wd, bands = sc < 0.12 ? 90 : sc < 0.4 ? 48 : 24;
      const pre = new Float32Array(w * 2), ix = new Int16Array(w);
      for (let x = 0; x < w; x++) { const u = clamp(v.x + (x - cx) * sc, 0, N - 1.01); ix[x] = u | 0; pre[x] = u - ix[x]; }
      let upC = new Float32Array(w), upO = new Int16Array(w).fill(-1), grid = N / 8;
      for (let y = 0; y < h; y++) {
        const mv = v.y + (y - cy) * sc, vv = clamp(mv, 0, N - 1.01), j = vv | 0, fy = vv - j, r0 = j * N; let left = 0, leftO = -1, leftC = 0;
        const gy = Math.floor(mv / grid) !== Math.floor((mv - sc) / grid);
        for (let x = 0; x < w; x++) {
          const i = r0 + ix[x], fx = pre[x], o = y * w + x, A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, D = fx * fy;
          const mu = v.x + (x - cx) * sc, off = mu < 0 || mv < 0 || mu > N - 2 || mv > N - 2;
          const e = off ? 0 : H[i] * A + H[i + 1] * B + H[i + N] * C + H[i + N + 1] * D, sea = e < SEA, g = gy || Math.floor(mu / grid) !== Math.floor((mu - sc) / grid);
          const l = (lv[o] = sea ? (e > SEA - 0.05 ? -1 : -2) : Math.floor((e - SEA) * bands)), up = y ? lv[o - w] : l, lf = x ? left : l; left = l;
          if (sea) px[o] = up >= 0 || lf >= 0 ? INK.coast : l !== up || l !== lf ? INK.deep : g ? INK.grid : INK.sea;
          else {
            const z = Math.min(6, ((e - SEA) * 14) | 0); let col;
            const q = cost[i] * A + cost[i + 1] * B + cost[i + N] * C + cost[i + N + 1] * D, mine = q <= c, who = mine ? 99 : own[r0 + ix[x] + (fx > 0.5 ? 1 : 0) + (fy > 0.5 ? N : 0)];
            const contour = l !== up || l !== lf, big = contour && Math.max(l, up, lf) % 4 === 0;
            col = (mine ? (contour ? INK.ourLine : (x + y) % 5 === 0 ? INK.hatch : INK.ours) : big ? INK.thick : contour ? INK.line : INK.land)[z];
            if (up < 0 || lf < 0) col = INK.coast;
            else if (who !== upO[x] || (leftO !== -1 && who !== leftO)) { if (upO[x] === 99 || leftO === 99 || mine) col = INK.front; else if ((x + y) % 4 < 2) col = INK.edge; }
            upO[x] = leftO = who; px[o] = col; continue;
          }
          upO[x] = leftO = -1;
        }
      }
    }
    s.g.putImageData(this.img, 0, 0);
    const X = (q) => cx + (q[0] - v.x) / sc, Y = (q) => cy + (q[1] - v.y) / sc, b = s.box.bind(s);
    // capital and enemy HQ
    const star = (q, col) => { const x = Math.round(X(q)), y = Math.round(Y(q)); b(x - 3, y - 3, 7, 7, 0); b(x - 2, y - 2, 5, 5, col); b(x - 1, y - 1, 3, 3, 0); b(x, y, 1, 1, col); };
    star(wd.home, 7); star(wd.hq, 6);
    if (Math.floor(now / 500) % 2 && !s.still) { const x = Math.round(X(wd.hq)), y = Math.round(Y(wd.hq)); b(x - 5, y - 5, 11, 1, 6); b(x - 5, y + 5, 11, 1, 6); b(x - 5, y - 5, 1, 11, 6); b(x + 5, y - 5, 1, 11, 6); }
    if (a) {
      const u = smooth(part(t, 200, a.points ? a.stop : REV + 500)), back = a.points ? 0 : part(t, a.stop, a.stop + 900);
      for (const q of a.arrows) this.arrow(s, [X(q.a), Y(q.a)], [X(q.b), Y(q.b)], q.bend, u * (1 - back), t > a.end - 700 && a.points);
      if (!a.points && t > REV + 500) { const q = a.arrows[0]; if (q && back < 1) { const x = Math.round(X(q.b)), y = Math.round(Y(q.b)); for (let i = -6; i < 7; i++) { b(x + i, y + i, 2, 2, 7); b(x + i, y - i, 2, 2, 7); } } }
      for (const q of a.shells) { const d = t - q.t; if (d > 0 && d < 520) this.ring(s, X(q.at), Y(q.at), 2 + d / 38, d < 160 ? '#ffe07a' : 6, d < 130); }
      for (const q of a.drops) { const d = t - q.t, x = Math.round(X(q.at)), y = Math.round(Y(q.at) - 26 * Math.max(0, 1 - d / 1300)); if (d > 0 && t < a.end - 500) { s.poly(x - 5, y - 9, [[1, 2], [3, 0], [8, 0], [10, 2], [11, 5], [0, 5]], 7); b(x - 4, y - 4, 1, 3, 6); b(x + 4, y - 4, 1, 3, 6); b(x - 1, y - 2, 3, 4, 7); } }
    }
    // names
    const lab = (q, text, cls) => { const x = X(q), y = Y(q); if (x > 8 && x < w - 8 && y > 0 && y < G + 20) s.labels.push({ x, y, text, cls }); };
    lab([wd.home[0], wd.home[1]], 'MILITON', 'zone mid');
    if (areaAt(pos) < FULL * 0.97) lab(wd.hq, 'ENEMY HQ', 'zone mid foe');
    for (const [x, y, name] of wd.names) { const k = Math.round(y) * N + Math.round(x); if (wd.cost[k] > c && Math.hypot(x - wd.hq[0], y - wd.hq[1]) / sc > 34 && Math.hypot(x - wd.home[0], y - wd.home[1]) / sc > 30) lab([x, y], name, 'mid'); }
  },
  ring(s, x, y, r, c, full) { const n = Math.max(8, Math.round(r * 5)); if (full) s.puff(x, y, r * 1.6, '#ffb03a'); for (let i = 0; i < n; i++) s.box(x + Math.cos((i / n) * 6.283) * r, y + Math.sin((i / n) * 6.283) * r, 1, 1, c); },
  arrow(s, A, B, bend, u, fade) {
    if (u <= 0.02 || fade) return;
    const mx = (A[0] + B[0]) / 2 - (B[1] - A[1]) * bend, my = (A[1] + B[1]) / 2 + (B[0] - A[0]) * bend, at = (k) => [(1 - k) ** 2 * A[0] + 2 * k * (1 - k) * mx + k * k * B[0], (1 - k) ** 2 * A[1] + 2 * k * (1 - k) * my + k * k * B[1]];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]), wide = clamp(len / 14, 2, 5), n = Math.ceil(len * 1.3);
    const tip = at(u), pre = at(Math.max(0, u - 0.08)), an = Math.atan2(tip[1] - pre[1], tip[0] - pre[0]);
    for (const [grow, col] of [[2, '#ffffff'], [0, '#1c49c4']]) {
      for (let i = Math.floor(n * 0.12); i <= n * u; i++) { const [x, y] = at(i / n); s.puff(x, y, wide * (0.7 + (0.5 * i) / n) + grow, col); }
      const z = wide * 2 + 2 + grow, pts = [[z, 0], [-z * 0.6, -z], [-z * 0.6, z]].map(([p, q]) => [Math.round(p * Math.cos(an) - q * Math.sin(an)), Math.round(p * Math.sin(an) + q * Math.cos(an))]);
      s.poly(tip[0], tip[1], pts, col);
    }
  },
};
