import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { key, distance, findAnswer } from '../js/match.js';

const data = JSON.parse(fs.readFileSync(new URL('../data/game.json', import.meta.url)));
const known = new Set(data.entities.flatMap((e) => [key(e.t), ...e.a]));
const prompt = (id) => data.prompts.find((p) => p.id === id);
const ask = (id, text) => { const r = findAnswer(text, prompt(id).items, data.entities, known); return r && data.entities[r[0]].t; };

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
  for (const p of data.prompts) for (const [e] of p.items) assert.ok(findAnswer(data.entities[e].t, p.items, data.entities, known), `${p.id}: ${data.entities[e].t}`);
});
test('each day has 7 different prompts in the right mix, and 20 days use all 140', () => {
  for (const day of data.schedule) {
    assert.equal(new Set(day).size, 7);
    const n = {}; for (const id of day) n[prompt(id).c] = (n[prompt(id).c] || 0) + 1;
    assert.deepEqual([n.armour, n.aircraft, n.ships, n.equipment], [2, 2, 2, 1]);
  }
  assert.equal(new Set(data.schedule.slice(0, 20).flat()).size, 140);
});
