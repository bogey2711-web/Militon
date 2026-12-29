// Small synthesised effects, so there are no audio files to load or license.
let ctx;
function tone(freq, len, { type = 'square', vol = 0.05, to = freq, at = 0 } = {}) {
  if (!sound.on || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
function boom() {
  if (!sound.on || !ctx) return;
  const n = ctx.sampleRate * 0.5, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0.3;
  s.connect(f).connect(g).connect(ctx.destination); s.start();
}
export const sound = {
  on: true,
  unlock() { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* no audio available */ } },
  go() { tone(660, 0.09); },
  tick() { tone(880, 0.05, { vol: 0.035 }); },
  miss() { tone(170, 0.16, { to: 110 }); },
  fire(points) { boom(); const n = { 10: 1, 30: 2, 60: 3, 85: 4, 100: 5 }[points]; for (let i = 0; i < n; i++) tone(392 * 1.26 ** i, 0.13, { at: 0.18 + i * 0.09 }); },
  end() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.2, { at: i * 0.12, type: 'triangle', vol: 0.09 })); },
};
