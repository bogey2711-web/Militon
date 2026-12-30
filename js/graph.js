// The curve of scores shown at the end of a round, with a marker for this one.
const MAX = 700, W = 320, BASE = 92, COLS = 80;

/** The percentage of other rounds that scored less, or null when there are none. own: the score this player added to the counts, left out here. */
export function betterThan(counts, score, own) {
  let all = 0, less = 0;
  for (const [s, c] of Object.entries(counts)) { const n = c - (+s === own ? 1 : 0); all += n; if (+s < score) less += n; }
  return all > 0 ? Math.floor((less / all) * 100) : null;
}
/** Heights from 0 to 1 across the graph: each score is spread out a little, so a few rounds still make a curve. */
export function heights(counts) {
  const h = Array.from({ length: COLS }, (_, i) => {
    const at = ((i + 0.5) / COLS) * MAX; let v = 0;
    for (const [s, n] of Object.entries(counts)) v += n * Math.exp(-(((at - s) / 32) ** 2) / 2);
    return v;
  }), top = Math.max(...h);
  return top > 0 ? h.map((v) => v / top) : h;
}
export function curve(counts, score, label) {
  const x = (s) => (s / MAX) * W, me = x(score), w = W / COLS, h = heights(Object.keys(counts).length ? counts : { [score]: 1 });
  const cols = h.map((v, i) => { const t = Math.round((v * 72) / 2) * 2, on = i * w < me; return `<rect x="${i * w}" y="${BASE - t}" width="${w}" height="${t}" fill="#8dff9b" opacity="${on ? 0.42 : 0.14}"/><rect x="${i * w}" y="${BASE - t - 2}" width="${w}" height="2" fill="#8dff9b" opacity="${on ? 1 : 0.45}"/>`; }).join('');
  const y = BASE - Math.round((h[Math.min(COLS - 1, Math.floor(me / w))] * 72) / 2) * 2, nx = Math.min(W - 12, Math.max(12, me));
  const marks = [0, 100, 200, 300, 400, 500, 600, 700].map((s) => `<rect x="${Math.min(W - 1, x(s))}" y="${BASE}" width="1" height="4" fill="#9cc4a6"/>${Math.abs(x(s) - nx) < 26 ? '' : `<text x="${x(s)}" y="${BASE + 16}" text-anchor="${s === 0 ? 'start' : s === MAX ? 'end' : 'middle'}">${s}</text>`}`).join('');
  return `<svg viewBox="0 0 ${W} 112" role="img" aria-label="Graph of scores. You scored ${score}. ${label}" shape-rendering="crispEdges">${cols}<rect x="0" y="${BASE}" width="${W}" height="1" fill="#1f4a33"/>${marks}
    <rect x="${me - 1}" y="${y - 10}" width="2" height="${BASE - y + 14}" fill="#ff7a45"/><rect x="${me - 4}" y="${y - 14}" width="8" height="8" fill="#ff7a45"/><text class="you" x="${nx}" y="${BASE + 16}" text-anchor="middle">YOU</text></svg>`;
}
