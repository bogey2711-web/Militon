import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { key, distance, findAnswer, suggest, tooClever } from '../js/match.js';
import { curve, betterThan, heights } from '../js/graph.js';
import { rank, given } from '../js/rarity.js';
import { MODES, zoneAt, factsBetween } from '../js/modes.js';

const data = JSON.parse(fs.readFileSync(new URL('../data/game.json', import.meta.url)));
const known = new Set(data.entities.flatMap((e) => [key(e.t), ...e.a]));
const prompt = (id) => data.prompts.find((p) => p.id === id);
const ask = (id, text) => { const r = findAnswer(text, prompt(id).items, data.entities); return r && data.entities[r[0]].t; };

test('keys ignore case, accents, punctuation and number style', () => {
  assert.equal(key('Pz.Kpfw. IV'), key('pzkpfw 4'));
  assert.equal(key('Mark V'), key('mk 5'));
  assert.equal(key('F-22 Raptor'), key('f22 raptor'));
  assert.equal(key('Škoda'), 'skoda');
});
test('distance counts swapped letters once', () => { assert.equal(distance('tiger', 'tigre', 1), 1); assert.ok(distance('abcdef', 'uvwxyz', 2) > 2); });

// [prompt, typed, expected article title, or null when it must be refused]
const cases = JSON.parse(fs.readFileSync(new URL('./answers.json', import.meta.url)));
for (const [id, typed, want] of cases) test(`${id}: "${typed}" -> ${want}`, () => assert.equal(ask(id, typed), want));

// [prompt, typed, "Did you mean" title, or null when nothing may be offered]
const typos = [['armour-ww2-de', 'panthr', 'Panther tank'], ['armour-ww2-uk', 'churchil', 'Churchill tank'], ['aircraft-ww2-uk-ftr', 'huricane', 'Hawker Hurricane'], ['ships-bb-de', 'scharnhorts', 'German battleship Scharnhorst'], ['equipment-siege', 'trebuche', 'Trebuchet'],
  ['armour-ww2-uk', 'tiger', null], ['armour-ww2-su', 't-72', null], ['armour-mbt', 'leopard 9', null], ['armour-mbt', 'qqqqqqqq', null]];
for (const [id, typed, want] of typos) test(`${id}: "${typed}" offers ${want}`, () => {
  assert.equal(ask(id, typed), null);
  const r = suggest(typed, prompt(id).items, data.entities, known);
  assert.equal(r && data.entities[r[0]].t, want);
});

test('one answer scores 100, or up to three very close ones', () => {
  for (const p of data.prompts) {
    const top = p.items.filter((i) => i[1] === 100).map((i) => data.entities[i[0]].v), least = Math.min(...p.items.map((i) => data.entities[i[0]].v));
    assert.ok(top.length >= 1 && top.length <= 3, p.id);
    assert.ok(top.every((v) => v <= least * 1.1), p.id);
  }
});

test('data is complete and consistent', () => {
  assert.equal(data.prompts.length, 140);
  assert.equal(new Set(data.prompts.map((p) => p.id)).size, 140);
  for (const p of data.prompts) {
    assert.ok(p.items.length >= 8, p.id);
    assert.equal(new Set(p.items.map((i) => i[0])).size, p.items.length, p.id);
    for (const [e, t] of p.items) { assert.ok(data.entities[e], p.id); assert.ok([10, 30, 60, 85, 100].includes(t), p.id); }
    // more-viewed answers never score more than less-viewed ones
    const v = [...p.items].sort((a, b) => data.entities[b[0]].v - data.entities[a[0]].v);
    for (let i = 1; i < v.length; i++) if (data.entities[v[i][0]].v < data.entities[v[i - 1][0]].v) assert.ok(v[i][1] >= v[i - 1][1], p.id);
  }
});
test('every full title is accepted for its own prompt', () => {
  for (const p of data.prompts) for (const [e] of p.items) assert.ok(findAnswer(data.entities[e].t, p.items, data.entities), `${p.id}: ${data.entities[e].t}`);
});
test('each day has 7 different prompts in the right mix, and 20 days use all 140', () => {
  for (const day of data.schedule) {
    assert.equal(new Set(day).size, 7);
    const n = {}; for (const id of day) n[prompt(id).c] = (n[prompt(id).c] || 0) + 1;
    assert.deepEqual([n.armour, n.aircraft, n.ships, n.equipment], [2, 2, 2, 1]);
  }
  assert.equal(new Set(data.schedule.slice(0, 20).flat()).size, 140);
});

// [prompt, typed, whether it is a joke or edge answer]
const jokes = [['armour-mbt', 'fish tank', true], ['armour-mbt', 'a battle tank', true], ['armour-mbt', 'Tanks', true], ['aircraft-ww2-uk-ftr', 'X-Wing', true], ['ships-bb-de', 'rubber duck', true], ['equipment-sword', 'light saber', true],
  ['armour-mbt', 'tiger', false], ['armour-mbt', 'qqqqqqqq', false], ['ships-bb-de', 'yamato', false], ['armour-mbt', '   ', false]];
for (const [id, typed, want] of jokes) test(`${id}: "${typed}" ${want ? 'is' : 'is not'} too clever`, () => { assert.equal(ask(id, typed), null); assert.equal(tooClever(typed, prompt(id).q, known), want); });

test('facts are in order, within reach, short enough for a phone, and have a source', () => {
  for (const [name, m] of Object.entries(MODES)) {
    const at = m.facts.map((f) => f[0]);
    assert.deepEqual(at, [...at].sort((a, b) => a - b), name);
    assert.ok(at[0] <= m.value(100) && at.at(-1) <= m.value(7000), name);
    for (const f of m.facts) { assert.ok(f[1].length <= 135, `${f[1].length}: ${f[1]}`); assert.ok(f[2], f[1]); }
    assert.equal(factsBetween(m, 0, 7000).length, m.facts.length);
    assert.equal(factsBetween(m, 0, 0).length, 0);
    assert.equal(factsBetween(m, 0, 3000).length + factsBetween(m, 3000, 7000).length, m.facts.length);
    assert.equal(zoneAt(m, 7000), m.zones.at(-1)[1]);
  }
  assert.equal(MODES.map.fmt(0), '316 km²');
  assert.equal(MODES.map.fmt(7000), '700,316 km²');
});

test('the score curve counts and marks correctly', () => {
  const c = { 100: 3, 200: 1, 400: 1 }; // 200 is ours
  assert.equal(betterThan(c, 200, 200), 75);
  assert.equal(betterThan(c, 100, 100), 0);
  assert.equal(betterThan({ 200: 1 }, 200, 200), null);
  assert.equal(Math.max(...heights(c)), 1);
  for (const s of [0, 385, 700]) { const svg = curve(c, s, ''); assert.ok(svg.includes('YOU')); assert.ok(!/NaN|undefined/.test(svg)); }
  assert.ok(!curve({}, 50, '').includes('NaN'));
});
test('players change rarity gradually', () => {
  const e = 'abcdefghijklmnopqrst'.split('').map((t) => ({ t })), items = e.map((_, i) => [i, i < 3 ? 10 : i < 8 ? 30 : i < 14 ? 60 : i < 19 ? 85 : 100]);
  const points = (r, i) => r.find((x) => x[0] === i)[1];
  assert.deepEqual(rank(items, {}, e), items);
  assert.equal(points(rank(items, { t: 1 }, e), 19), 100); // one player cannot move an answer far
  const many = rank(items, { t: 300, a: 1, b: 150 }, e);
  assert.equal(points(many, 19), 10); // everyone knows it after all
  assert.deepEqual(many.map((x) => x[1]), items.map((x) => x[1])); // as many answers at each rarity as before
  assert.equal(new Set(many.map((x) => x[0])).size, 20);
  assert.deepEqual(given(items, { t: 3, b: 5, zz: 9 }, e), [[1, 5], [19, 3]]);
});
