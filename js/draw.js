// Shared by every scene.
export const PX = 0.6;      // canvas pixels for each unit of distance
export const REV = 1000;    // every action starts with this long a wind-up, in milliseconds
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** How far through a..b the time t is, from 0 to 1. */
export const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const smooth = (u) => u * u * (3 - 2 * u);
const memo = new Map();
/** A colour u of the way from a to b, both like #rrggbb. */
export function mix(a, b, u) {
  const k = a + b + (u = Math.round(clamp(u, 0, 1) * 48));
  if (!memo.has(k)) memo.set(k, '#' + [1, 3, 5].map((i) => { const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16); return Math.round(p + ((q - p) * u) / 48).toString(16).padStart(2, '0'); }).join(''));
  return memo.get(k);
}
// Colours for the scenes that are not seen through the thermal sight, dark to light like the heat levels.
export const SMOKE = ['#1b1b1d', '#2a2a2d', '#3c3c40', '#55555a', '#77777c', '#9b9b9f', '#c8c8cb', '#ffffff'];
export const SPARK = ['#2a1a10', '#3b2a1c', '#5a4330', '#7a5a3c', '#8f7a60', '#b08a5c', '#ff9a2e', '#ffe07a'];
export const FIRE = ['#3a1008', '#5e1a0a', '#8f2a0c', '#c43f10', '#e8611a', '#ff8a24', '#ffc247', '#fff3b8'];
