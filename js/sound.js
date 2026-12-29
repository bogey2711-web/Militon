// Small synthesised effects, so there are no audio files to load or license.
let ctx;
function tone(freq, len, { type = 'square', vol = 0.05, to = freq, at = 0 } = {}) {
  if (!sound.on || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
function noise(len, { vol = 0.3, cut = 700, type = 'lowpass', at = 0, fade = 3 } = {}) {
  if (!sound.on || !ctx) return;
  const n = Math.floor(ctx.sampleRate * len), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** fade;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = type; f.frequency.value = cut; g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx.destination); s.start(ctx.currentTime + at);
}
export const sound = {
  on: true,
  unlock() { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* no audio available */ } },
  go() { tone(660, 0.09); },
  tick() { tone(880, 0.05, { vol: 0.035 }); },
  miss() { tone(170, 0.16, { to: 110 }); },
  score(points) { const n = { 0: 0, 10: 1, 30: 2, 60: 3, 85: 4, 100: 5 }[points]; for (let i = 0; i < n; i++) tone(392 * 1.26 ** i, 0.13, { at: i * 0.09 }); },
  rev() { tone(42, 0.5, { type: 'sawtooth', to: 115, vol: 0.09 }); tone(60, 0.5, { type: 'sawtooth', to: 135, vol: 0.09, at: 0.5 }); noise(1, { vol: 0.12, cut: 260, fade: 1 }); },
  revdie() { sound.rev(); for (let i = 0; i < 5; i++) tone(80 - i * 11, 0.13, { type: 'sawtooth', to: 30, vol: 0.09, at: 1 + i * 0.2 }); noise(1.6, { vol: 0.1, cut: 1800, type: 'highpass', at: 1.1 }); },
  crunch() { noise(0.5, { vol: 0.22, cut: 1500, type: 'bandpass' }); tone(240, 0.35, { to: 50 }); },
  bricks() { noise(0.9, { vol: 0.32, cut: 900 }); for (let i = 0; i < 6; i++) noise(0.12, { vol: 0.16, cut: 500, at: 0.15 + i * 0.13 }); },
  shot() { noise(0.6, { vol: 0.42, cut: 650 }); tone(120, 0.3, { to: 35, vol: 0.12 }); },
  hit() { noise(0.35, { vol: 0.22, cut: 2200, type: 'bandpass' }); tone(620, 0.25, { to: 180, vol: 0.05 }); },
  clank() { tone(300, 0.12, { to: 210 }); tone(230, 0.2, { to: 140, at: 0.13 }); },
  explode() { noise(1.8, { vol: 0.6, cut: 420, fade: 2 }); noise(0.5, { vol: 0.25, cut: 1600 }); tone(90, 0.9, { to: 25, vol: 0.14 }); },
  end() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.2, { at: i * 0.12, type: 'triangle', vol: 0.09 })); },
};
