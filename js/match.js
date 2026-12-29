// Answer matching. Shared by the game and by tools/build.mjs, so both agree on what counts as equal.
const ROMAN = { ii: 2, iii: 3, iv: 4, vi: 6, vii: 7, viii: 8, ix: 9, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16 };
const SINGLE = { i: 1, v: 5, x: 10 };
const BEFORE_SINGLE = new Set(['mk', 'panzer', 'tiger', 'pzkpfw', 'kpfw', 'type', 'kv', 'class']);

/** Reduce text to a comparison key: "Pz.Kpfw. IV" -> "pzkpfw4", "F-22 Raptor" -> "f22raptor". */
export function key(text) {
  const words = text.toLowerCase()
    .replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/æ/g, 'ae').replace(/đ/g, 'd')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/['’‘ʻ`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
  if (words[0] === 'the' && words.length > 1) words.shift();
  return words.map((w, i) => {
    if (w === 'mark') return 'mk';
    if (i > 0 && ROMAN[w]) return String(ROMAN[w]);
    if (i > 0 && SINGLE[w] && BEFORE_SINGLE.has(words[i - 1] === 'mark' ? 'mk' : words[i - 1])) return String(SINGLE[w]);
    return w;
  }).join('');
}

/** Edit distance (with swapped neighbours counting as one), giving up above max. */
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, before[j - 2] + 1);
      row.push(v);
      low = Math.min(low, v);
    }
    if (low > max) return max + 1;
    before = prev; prev = row;
  }
  return prev[b.length];
}

const digits = (k) => (k.match(/\d+/g) || []).join(',');
const letters = (k) => k.replace(/\d+/g, '');

/**
 * Find the accepted answer that was typed, or null. Spelling must be right (see suggest).
 * items: [entityId, tier][]; entities: {t, v, a}[]. When a short name fits several
 * answers, the most-viewed (so lowest-scoring) one is used.
 */
export function findAnswer(input, items, entities) {
  const k = key(input);
  if (k.length < 2) return null;
  let best = null;
  const better = (it) => !best || entities[it[0]].v > entities[best[0]].v;
  for (const it of items) if (key(entities[it[0]].t) === k) return it;
  for (const it of items) if (entities[it[0]].a.includes(k) && better(it)) best = it;
  return best;
}

/**
 * The accepted answer to offer as "Did you mean", or null if nothing is close enough.
 * known: Set of every key in the game, so a real but wrong answer never gets a suggestion.
 */
export function suggest(input, items, entities, known) {
  const k = key(input);
  let best = null;
  const better = (it) => !best || entities[it[0]].v > entities[best[0]].v;
  if (known.has(k)) return null;
  const len = letters(k).length;
  if (len < 5) return null;
  const max = len >= 9 ? 2 : 1;
  const d = digits(k);
  let bestDist = max + 1;
  for (const it of items) {
    for (const alias of [key(entities[it[0]].t), ...entities[it[0]].a]) {
      if (digits(alias) !== d || letters(alias).length < 5) continue;
      const dist = distance(k, alias, max);
      if (dist < bestDist || (dist === bestDist && dist <= max && better(it))) { bestDist = dist; best = it; }
    }
  }
  return best;
}
