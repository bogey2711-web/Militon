// Rarity from what players actually answer. counts: { answer key: how many players gave it }.
import { key } from './match.js?v=9';

const TRUST = 50; // with this many answers to a prompt, players count for half of the ranking and page views for the other half

/**
 * The prompt's items with their points worked out again. p.items is in order of page views, most read first.
 * Each answer's place is a mix of that order and the order players' answers give. The number of answers at each rarity stays the same.
 */
export function rank(items, counts, entities) {
  const n = items.map((it) => Math.max(0, counts[key(entities[it[0]].t)] || 0)), all = n.reduce((a, b) => a + b, 0);
  if (!all) return items;
  const w = all / (all + TRUST), order = items.map((_, i) => i), place = [];
  [...order].sort((a, b) => n[b] - n[a] || a - b).forEach((i, at) => { place[i] = at; });
  const mix = order.map((i) => (1 - w) * i + w * place[i]);
  return order.sort((a, b) => mix[a] - mix[b] || a - b).map((i, at) => [items[i][0], items[at][1]]);
}

/** Players' answers to a prompt, most common first: [[entity number, how many], …] */
export const given = (items, counts, entities) =>
  items.map((it) => [it[0], counts[key(entities[it[0]].t)] || 0]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
