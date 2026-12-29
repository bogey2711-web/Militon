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
  honk() { tone(330, 0.13, { type: 'sawtooth', to: 290, vol: 0.07 }); tone(247, 0.2, { type: 'sawtooth', to: 196, vol: 0.07, at: 0.17 }); },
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
  jet() { noise(1.9, { vol: 0.3, cut: 900, fade: 1 }); noise(1.4, { vol: 0.12, cut: 2600, type: 'bandpass', at: 0.6 }); },
  jetdie() { noise(0.9, { vol: 0.22, cut: 800, fade: 1 }); for (let i = 0; i < 4; i++) { noise(0.12, { vol: 0.25, cut: 500, at: 1 + i * 0.33 }); tone(300 - i * 45, 0.25, { type: 'sawtooth', to: 60, vol: 0.05, at: 1 + i * 0.33 }); } },
  whoosh() { noise(0.7, { vol: 0.16, cut: 1300, type: 'bandpass', fade: 2 }); },
  gun() { for (let i = 0; i < 13; i++) noise(0.05, { vol: 0.28, cut: 1500, at: i * 0.058 }); },
  bang() { noise(0.7, { vol: 0.35, cut: 600 }); tone(110, 0.4, { to: 30, vol: 0.09 }); },
  missile() { noise(0.9, { vol: 0.28, cut: 1900, type: 'bandpass', fade: 1.5 }); },
  engine() { tone(48, 1.1, { type: 'sawtooth', to: 74, vol: 0.09 }); noise(1.4, { vol: 0.12, cut: 380, fade: 1 }); tone(196, 0.7, { type: 'triangle', vol: 0.06, to: 190 }); },
  enginedie() { tone(66, 1.2, { type: 'sawtooth', to: 28, vol: 0.1 }); for (let i = 0; i < 3; i++) noise(0.2, { vol: 0.25, cut: 420, at: 0.9 + i * 0.3 }); noise(1.8, { vol: 0.09, cut: 2000, type: 'highpass', at: 1.2 }); },
  crack() { for (let i = 0; i < 4; i++) noise(0.14, { vol: 0.3, cut: 1700, type: 'bandpass', at: i * 0.07 }); noise(0.9, { vol: 0.15, cut: 900, at: 0.15 }); },
  thump() { tone(130, 0.18, { to: 45, vol: 0.13 }); },
  splash() { noise(0.7, { vol: 0.17, cut: 2300, type: 'bandpass' }); },
  depth() { noise(1.3, { vol: 0.5, cut: 260, fade: 2 }); tone(62, 0.8, { to: 24, vol: 0.14 }); },
  torpedo() { sound.splash(); noise(1.6, { vol: 0.08, cut: 900, type: 'bandpass', fade: 0.6 }); },
  boots() { for (let i = 0; i < 9; i++) noise(0.07, { vol: 0.17, cut: 420, at: 0.95 + i * 0.17 }); },
  trip() { for (let i = 0; i < 3; i++) noise(0.07, { vol: 0.17, cut: 420, at: i * 0.17 }); noise(0.3, { vol: 0.32, cut: 350, at: 0.95 }); tone(900, 0.09, { at: 1.1, vol: 0.04 }); tone(700, 0.09, { at: 1.3, vol: 0.03 }); },
  orders() { tone(520, 0.06, { vol: 0.03 }); tone(780, 0.06, { vol: 0.03, at: 0.09 }); },
  distant() { noise(0.7, { vol: 0.22, cut: 230 }); },
  advance() { [196, 262, 330].forEach((f, i) => tone(f, 0.16, { at: i * 0.12, type: 'triangle', vol: 0.09 })); },
  repel() { tone(220, 0.25, { to: 150, vol: 0.05 }); tone(160, 0.4, { to: 90, vol: 0.05, at: 0.22 }); },
  end() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.2, { at: i * 0.12, type: 'triangle', vol: 0.09 })); },
};
