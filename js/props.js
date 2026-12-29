// Things standing on the ground in the coloured scenes. x is the middle, y the ground, q a random number from 0 to 1.
const P = {
  farm: ['#2a1c14', '#4a2f1f', '#c9a878', '#a8442f', '#7d5a3a', '#8a6248', '#ffe9a0', '#ffffff'],
  hangar: ['#20262b', '#39434b', '#8b979f', '#6c7780', '#a0abb3', '#c0c9cf', '#ffe08a', '#ffffff'],
  bunker: ['#15161a', '#2b2d33', '#55585f', '#777a80', '#8f9298', '#a8abb0', '#ffb347', '#ff7a45'],
  flag: ['#000000', '#000000', '#000000', '#000000', '#000000', '#c9c9c9', '#d8392b', '#ffffff'],
  bale: ['#000000', '#000000', '#000000', '#b08a35', '#dcb659', '#e6c979', '#ffffff', '#ffffff'],
  crate: ['#000000', '#000000', '#5a4028', '#8a6a3f', '#a8834f', '#b5925e', '#c9a873', '#ffffff'],
};
P.trap = P.wire = P.crater = P.bunker;
const crown = (s, x, y, w, h, a, b) => { s.poly(x - w / 2, y - h, [[w * 0.2, 0], [w * 0.75, 0], [w, h * 0.35], [w * 0.88, h * 0.85], [w * 0.6, h], [w * 0.15, h], [0, h * 0.5]].map((p) => p.map(Math.round)), a); s.box(x - w * 0.28, y - h * 0.85, w * 0.36, h * 0.2, b); s.box(x + w * 0.05, y - h * 0.5, w * 0.25, h * 0.14, b); };
const firs = (s, x, y, h, a, b) => { s.box(x - 1, y - 5, 3, 5, '#5b4029'); for (let i = 0; i < 3; i++) { const w = 20 - i * 5, t = Math.round(y - 4 - (i * h) / 4); s.poly(x - w / 2, t - Math.round(h / 2.2), [[w / 2, 0], [w, Math.round(h / 2.2)], [0, Math.round(h / 2.2)]], a); if (b) s.poly(x - w / 2, t - Math.round(h / 2.2), [[w / 2, 0], [w * 0.78, Math.round(h / 4)], [w * 0.22, Math.round(h / 4)]], b); } };
const D = {
  oak(s, x, y, q) { s.box(x - 2, y - 14, 4, 14, '#6b4a2c'); crown(s, x, y - 10, 24 + q * 8, 22 + q * 8, '#3f8a3a', '#62ac4c'); },
  bush(s, x, y, q) { crown(s, x, y + 1, 14 + q * 6, 9, '#4b9a40', '#74bd58'); },
  flowers(s, x, y, q) { for (let i = 0; i < 6; i++) { const X = x - 12 + i * 5; s.box(X, y - 4 - (i % 3), 1, 4 + (i % 3), '#3f8a3a'); s.box(X - 1, y - 6 - (i % 3), 3, 2, q < 0.35 ? '#ffd94a' : q < 0.7 ? '#e85a4f' : '#ffffff'); } },
  fence(s, x, y) { for (let i = 0; i < 4; i++) s.box(x - 18 + i * 12, y - 10, 2, 10, '#8a6a45'); s.box(x - 20, y - 9, 42, 1, '#a07d54'); s.box(x - 20, y - 5, 42, 1, '#a07d54'); },
  autumn(s, x, y, q) { const [a, b] = q < 0.35 ? ['#c4511f', '#e8812f'] : q < 0.7 ? ['#d98a1f', '#f2b53c'] : ['#a83a24', '#cf5b34']; s.box(x - 2, y - 24, 4, 24, '#54382a'); crown(s, x, y - 14, 22 + q * 8, 28 + q * 12, a, b); },
  stump(s, x, y) { s.box(x - 5, y - 7, 10, 7, '#5f4230'); s.box(x - 5, y - 8, 10, 2, '#c49a66'); s.box(x + 8, y - 3, 3, 3, '#c43a2a'); s.box(x + 9, y - 1, 1, 1, '#ffffff'); },
  cactus(s, x, y, q) { const h = 20 + q * 14; s.box(x - 2, y - h, 5, h, '#3f8f4d'); s.box(x - 9, y - h * 0.65, 3, h * 0.3, '#3f8f4d'); s.box(x - 9, y - h * 0.4, 8, 3, '#3f8f4d'); s.box(x + 7, y - h * 0.8, 3, h * 0.35, '#3f8f4d'); s.box(x + 2, y - h * 0.5, 7, 3, '#3f8f4d'); s.box(x - 1, y - h + 1, 1, h - 2, '#6bbd6c'); },
  mesa(s, x, y, q) { const w = 34 + q * 16, h = 16 + q * 14; s.poly(x - w / 2, y - h, [[5, 0], [w - 7, 0], [w, h], [0, h]].map((p) => p.map(Math.round)), '#b5683a'); s.box(x - w / 2 + 5, y - h, w - 12, 2, '#d98f55'); s.box(x - w / 2 + 3, y - h * 0.5, w - 6, 2, '#97522d'); },
  bones(s, x, y) { for (let i = 0; i < 4; i++) { s.box(x - 9 + i * 5, y - 7, 1, 7, '#f4ead2'); s.box(x - 9 + i * 5, y - 8, 3, 1, '#f4ead2'); } s.box(x + 11, y - 5, 6, 5, '#f4ead2'); s.box(x + 14, y - 4, 1, 1, '#3a2a1a'); },
  palm(s, x, y, q) { const h = Math.round(26 + q * 16); for (let i = 0; i < h; i += 2) s.box(x + Math.sin((i / h) * 1.4) * 7, y - i - 2, 3, 2, i % 4 ? '#7a5636' : '#916a45'); const tx = x + 8, ty = y - h; for (const [a, b] of [[-15, 5], [-12, -4], [-3, -9], [9, -6], [14, 4]]) for (let i = 0; i <= 8; i++) s.box(tx + (a * i) / 8, ty + (b * i) / 8 + (i * i) / 14 - 2, 3, 3, i % 3 ? '#1f7a3a' : '#3aa552'); },
  jungle(s, x, y, q) { const h = 34 + q * 22; s.box(x - 3, y - h, 6, h, '#4d3b26'); s.box(x - 6, y - 4, 12, 4, '#4d3b26'); crown(s, x, y - h + 12, 40, 24, '#14643a', '#2a8a4c'); for (const d of [-13, -5, 9, 15]) s.box(x + d, y - h + 10, 1, 9 + ((d * 7) & 11), '#2f9150'); },
  fern(s, x, y) { for (const [a, b] of [[-9, -5], [-5, -9], [0, -11], [5, -9], [9, -5]]) for (let i = 0; i <= 5; i++) s.box(x + (a * i) / 5, y + (b * i) / 5 - 1, 2, 2, i % 2 ? '#2a9a4c' : '#187a3a'); },
  dead(s, x, y, q) { const h = 26 + q * 14, c = '#4b4438'; s.box(x - 2, y - h, 4, h, c); s.box(x - 11, y - h * 0.7, 10, 2, c); s.box(x - 12, y - h * 0.95, 2, h * 0.27, c); s.box(x + 2, y - h * 0.5, 9, 2, c); s.box(x + 10, y - h * 0.72, 2, h * 0.24, c); s.box(x - 8, y - h * 0.68, 1, 8, '#7f8f55'); s.box(x + 6, y - h * 0.48, 1, 7, '#7f8f55'); },
  reeds(s, x, y) { for (let i = 0; i < 7; i++) { const h = 9 + ((i * 7) % 8); s.box(x - 9 + i * 3, y - h, 1, h, '#8a9a4a'); if (i % 2) s.box(x - 9 + i * 3, y - h - 3, 2, 4, '#6b4427'); } },
  pool(s, x, y, q) { const w = 44 + q * 26; s.box(x - w / 2, y + 1, w, 5, '#3f6f63'); s.box(x - w / 2 + 6, y + 2, w * 0.3, 1, '#8fc0ae'); s.box(x + 4, y + 3, 7, 2, '#7fae4a'); },
  rock(s, x, y, q) { const k = 0.8 + q * 0.7, f = (p) => p.map(([a, b]) => [Math.round(a * k), Math.round(b * k)]); s.poly(x - 14 * k, y - 18 * k, f([[6, 4], [14, 0], [24, 7], [29, 18], [0, 18]]), '#7f8791'); s.poly(x - 14 * k, y - 18 * k, f([[6, 4], [14, 0], [18, 7], [9, 11]]), '#a9b1ba'); },
  fir(s, x, y, q) { firs(s, x, y, 26 + q * 16, '#24624a', '#357f5c'); },
  snowfir(s, x, y, q) { firs(s, x, y, 26 + q * 18, '#2f6a5a', '#f4faff'); },
  drift(s, x, y, q) { const w = 30 + q * 20; s.poly(x - w / 2, y - 8, [[w * 0.3, 0], [w * 0.55, 0], [w, 9], [0, 9]].map((p) => p.map(Math.round)), '#ffffff'); s.box(x, y - 3, w * 0.3, 2, '#cfe2f0'); },
};
export function prop(s, kind, x, y, q) { x = Math.round(x); if (D[kind]) D[kind](s, x, y, q); else s.tint(P[kind], () => s.prop({ kind, s: q }, x, y)); }
