// Step 2 of the data build: raw.json + views.tsv -> data/game.json
// usage: node tools/build.mjs WORKDIR [--report]
import fs from 'node:fs';
import { key } from '../js/match.js';
import PROMPTS, { NICKNAMES, OMIT } from './prompts.mjs';

const dir = process.argv[2], report = process.argv.includes('--report');
const raw = JSON.parse(fs.readFileSync(`${dir}/raw.json`, 'utf8'));
// Wording and hand-picked titles come straight from prompts.mjs, so changing them needs only this step.
const byTitle = new Map(Object.entries(raw.pages).map(([id, x]) => [x.t, id]));
for (const p of raw.prompts) {
  const { q, n, re, add = [] } = PROMPTS.find((x) => x.id === p.id);
  Object.assign(p, { q, n, re, add });
  for (const t of add) { const id = byTitle.get(t); if (!id) console.error('NOT FOUND', p.id, t); else if (!p.pages.includes(id)) p.pages.push(id); }
}
const views = new Map(fs.readFileSync(`${dir}/views.tsv`, 'utf8').trim().split('\n').map((l) => l.split('\t')).map(([t, n]) => [t.replace(/_/g, ' '), +n]));
const START = '2026-12-29', DAYS = 1000;

// Prompts whose answers are types of thing, where a plain-language title is a real answer.
const TYPES = new Set(['equipment-sword', 'equipment-polearm', 'equipment-siege', 'equipment-musket', 'equipment-helmet', 'ships-types']);
const NOT_ANSWERS = /^(Lists? of|Comparison of|History of|Development of|Design of|Operators of|Variants of|Tanks (in|of) |Outline of|Index of|Timeline|Origin of|Proposed |Coat of arms|Flag and|Seal (of|and)|Emblem of|Symbols of|Sinking of|Capture of|Loss of|Last battle|Attacks? on|Glossary|Classification of|Swords? of|Sabre of|Sword and|Sword hunt|Elizabeth Sword)|\b(variants|operators|operational (?:history|service)|procurement|missile tests?$|in Australian service|in service with|comparison|designation systems?|by country|order of battle|accidents and incidents|family of|tanks in |controversy|replacement program|programme?|Regiment|Squadron|Corporation|Company|Museum)\b/i;
const roots = new Set(raw.prompts.flatMap((p) => p.any));
// Articles about people, places, engines, films and so on, judged by Wikipedia's own short description.
const OFF_TOPIC = /\b(politician|engineer|officer|pilot|author|king|saint|novel|films?|(television|TV|book|comic) series|song|album|musical|(video|board) game|company|manufacturer|monument|memorial|village|town|city|crash|accident|incident|shooting|shootout|shootings|massacre|murders?|murderer|killings?|homicide|familicide|terrorist|terror attack|attacks? in|attacks on|civilian attack|battle (of|in|between)|single by|book by|reactor|airport|state park|park in|organi[sz]ation|commission|crisis|dispute|naval operation|naval mission|voyage|cartridge|typology|martial art|swordsmith|circumnavigation|trip by|military unit|headquarters|insignia|award|artist|strategy|tactics?|naval warfare|character|index of articles|specification|ufos?|dogfights|guidance computer|communication system|military offensive technology|sailing rig|(tank|aircraft|vehicle|diesel|petrol|gasoline|V8|V12) engine|(?<!anti-)tank gun|suspension|coat of arms|training manual|preserved)\b/i;

const bare = (t) => t.replace(/\s*\([^)]*\)/g, '').trim();
const KIND = '(?:super-heavy |heavy |light |medium |cruiser |infantry |main battle |amphibious |guided-missile |guided missile |ballistic missile |protected |armou?red |scout |training |coastal defence |auxiliary |sailing |escort |nuclear |attack |battle)?(?:tank destroyers?|tankettes?|tanks?|armou?red cars?|armou?red personnel carriers?|infantry fighting vehicles?|armou?red (?:fighting )?vehicles?|half-?tracks?|howitzers?|mortars?|(?:anti-tank |assault |machine |submachine )?guns?|(?:assault |sniper |anti-materiel |battle )?rifles?|pistols?|muskets?|helmets?|missiles?|torpedo(?:es)?|battleships?|battlecruisers?|cruisers?|destroyers?|frigates?|corvettes?|submarines?|(?:aircraft )?carriers?|ironclads?|monitors?|ships?(?: of the line)?|minesweepers?|minehunters?|minelayers?|landing (?:ship|craft)[\\w -]*|amphibious [\\w -]+|galleons?|carracks?|(?:multiple )?rocket launchers?|helicopters?|aircraft|bombers?|fighters?|gliders?)';
const GENERIC = new Set(('a an and the of for in to world war first second i ii one two 1 2 ww1 ww2 wwi wwii german british american us uk soviet russian japanese french italian swedish israeli chinese ' +
  'south african north korean korean polish tank tanks tankette heavy light medium super infantry cruiser main battle armoured armored car cars personnel carrier carriers vehicle vehicles fighting apc ifv mbt afv ' +
  'aircraft fighter bomber jet helicopter drone uav plane transport trainer navy naval royal ship ships class battleship battleships destroyer submarine submarines frigate corvette u boat type mark mk model ' +
  'rifle rifles gun guns machine pistol missile missiles torpedo rocket launcher grenade anti self propelled artillery howitzer mortar antitank air surface ballistic cruise stealth military army force new modern panzer pz kpfw sword swords helmet spear').split(' '));
const isGeneric = (t) => t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).every((w) => GENERIC.has(w));
const MAKERS = ['Lockheed Martin', 'Lockheed', 'Boeing', 'McDonnell Douglas', 'McDonnell', 'Douglas', 'General Dynamics', 'General Atomics', 'Northrop Grumman', 'Northrop', 'Grumman', 'North American Aviation', 'North American', 'Republic', 'Curtiss-Wright', 'Curtiss', 'Vought', 'Ling-Temco-Vought', 'Bell Boeing', 'Bell', 'Sikorsky', 'Hughes', 'Kaman', 'Martin', 'Consolidated', 'Convair', 'Fairchild Republic', 'Fairchild', 'Brewster', 'Supermarine', 'Hawker Siddeley', 'Hawker', 'de Havilland', 'De Havilland', 'Gloster', 'Bristol', 'Avro', 'Handley Page', 'Vickers', 'Fairey', 'English Electric', 'Blackburn', 'Boulton Paul', 'Westland', 'Armstrong Whitworth', 'Airspeed', 'Miles', 'Short', 'Sopwith', 'Royal Aircraft Factory', 'Airco', 'British Aerospace', 'BAE Systems', 'BAC', 'Folland', 'Saunders-Roe', 'Messerschmitt', 'Focke-Wulf', 'Heinkel', 'Junkers', 'Dornier', 'Henschel', 'Arado', 'Horten', 'Fokker', 'Albatros', 'Gotha', 'Mikoyan-Gurevich', 'Mikoyan', 'Sukhoi', 'Tupolev', 'Yakovlev', 'Ilyushin', 'Lavochkin', 'Petlyakov', 'Polikarpov', 'Beriev', 'Antonov', 'Kamov', 'Mil', 'Mitsubishi', 'Nakajima', 'Kawasaki', 'Kawanishi', 'Aichi', 'Yokosuka', 'Dassault-Breguet', 'Dassault', 'Breguet', 'Nieuport', 'SPAD', 'Dewoitine', 'Morane-Saulnier', 'Saab', 'Fiat', 'Macchi', 'Savoia-Marchetti', 'Caproni', 'Leonardo', 'AgustaWestland', 'Agusta', 'Eurocopter', 'Airbus Helicopters', 'Airbus', 'Aérospatiale', 'Panavia', 'SEPECAT', 'Embraer', 'HAL', 'Chengdu', 'Shenyang', "Xi'an", 'Harbin', 'Hongdu', 'KAI', 'IAI', 'Israel Aerospace Industries', 'Elbit', 'Baykar', 'TAI', 'Beechcraft', 'Cessna', 'BMW', 'Daimler', 'Rheinmetall', 'Krauss-Maffei', 'Heckler & Koch', 'FN', 'Colt', 'Beretta', 'Walther', 'SIG Sauer', 'SIG', 'Smith & Wesson', 'Steyr', 'Remington', 'Springfield', 'Winchester', 'Mauser', 'CZ', 'Raytheon', 'MBDA', 'Aero', 'Avia', 'PZL', 'Kaman', 'Hiller', 'Piasecki', 'Ryan', 'Waco', 'Hughes', 'MD Helicopters'];
MAKERS.sort((a, b) => b.length - a.length);

function names(title) {
  const out = new Set(), add = (t) => { t = t.trim(); if (t) out.add(t); };
  const t = bare(title);
  add(t);
  const todo = [t];
  const m = t.match(/^(?:HMS|USS|SMS|HMAS|HMCS|HMNZS|RMS|CSS|HNLMS|INS|SS|USNS|USCGC|HSwMS|HDMS|HNoMS|ARA|NMS|KMS|TCG|HTMS|ROKS|PNS|ORP|BAP|HS|ENS|KRI|JS|USAHS|USAT|HMHS|PNS|SAS|HMT|MV|MS|NRP|SPS) (.+)$/)
    || t.match(new RegExp(`^[A-Z][\\w-]+(?: Navy)? ${KIND} (?=[A-Z0-9])(.+)$`));
  if (m) { add(m[1]); todo.push(m[1]); }
  const c = t.match(/^(.+?)[- ]class\b/);
  if (c) { add(c[1]); add(`${c[1]} class`); }
  for (const x of [...todo]) {
    const s = x.replace(new RegExp(`\\s+${KIND}$`, 'i'), '');
    if (s !== x) { add(s); todo.push(s); }
  }
  for (const x of [...todo]) { const mk = MAKERS.find((k) => x.startsWith(k + ' ')); if (mk) { const r = x.slice(mk.length + 1); add(r); todo.push(r); } }
  for (const x of todo) {
    const n = x.match(/^(.*?\S*\d\S*) ((?:[A-Z][a-zé]{3,})(?: (?:[A-Z][a-z]+|II|III|IV))*)$/);
    if (n) { add(n[1]); add(n[2]); }
  }
  return out;
}

const SHOWN = { 'British heavy tanks of the First World War': 'Mark I tank' };
const typeIds = new Set(raw.prompts.filter((p) => TYPES.has(p.id)).flatMap((p) => p.pages));
const entities = [], index = new Map();
function entity(id) {
  if (index.has(id)) return index.get(id);
  const p = raw.pages[id], keys = new Set();
  for (const n of names(p.t)) if (!isGeneric(n) || typeIds.has(id)) keys.add(key(n));
  for (const [r0, frag] of p.r) {
    const r = r0.replace(/_/g, ' ');
    if (isGeneric(bare(r)) || /^(Lists? of|Category|History of)/.test(r)) continue;
    // A redirect into one section may be about something else: keep it only if it shares a word with the title.
    if (frag) { const w = new Set(bare(p.t).toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 1 && !GENERIC.has(x))); if (!r.toLowerCase().split(/[^a-z0-9]+/).some((x) => w.has(x))) continue; }
    for (const n of names(r)) if (!isGeneric(n)) keys.add(key(n));
  }
  for (const n of NICKNAMES[p.t] || []) keys.add(key(n));
  keys.delete(key(SHOWN[p.t] || p.t));
  const v = [p.t, ...p.r.map(([r]) => r.replace(/_/g, ' '))].reduce((s, t) => s + (views.get(t) || 0), 0);
  const e = { t: SHOWN[p.t] || p.t, d: p.d && p.d.toLowerCase() !== 'none' ? p.d : '', v, a: [...keys].filter((k) => k.length > 1 && (!/^\d+$/.test(k) || k === '88')) };
  index.set(id, entities.push(e) - 1);
  return index.get(id);
}

const dropAll = new Set(fs.readFileSync(new URL('./drop.txt', import.meta.url), 'utf8').trim().split('\n')); // titles that are not an answer to anything
const problems = [];
const prompts = raw.prompts.map((p) => {
  const re = p.re && new RegExp(p.re);
  const byHand = new Set(p.add || []);
  let ids = p.pages.filter((id) => {
    const t = raw.pages[id].t;
    if (OMIT[p.id]?.test(`${t} | ${raw.pages[id].d}`)) return false;
    if (byHand.has(t)) return true;
    if (dropAll.has(t) || NOT_ANSWERS.test(t) || (re && !re.test(t)) || roots.has(t) || roots.has(t + 's') || OFF_TOPIC.test(raw.pages[id].d)) return false;
    if (/^(Overview of|Ship |Type of|Topics)/.test(raw.pages[id].d) && !TYPES.has(p.id)) return !/^(Overview|Topics)/.test(raw.pages[id].d);
    const words = bare(t).split(' ');
    return TYPES.has(p.id) || words.length < 2 || isGeneric(t) === false && words.slice(1).some((w) => /[A-Z0-9]/.test(w)) || /[A-Z]{2}|\d|-class/.test(words[0]) || !isGeneric(words.slice(1).join(' ')) || !isGeneric(words[0]);
  }).filter((id) => !isGeneric(bare(raw.pages[id].t)) || TYPES.has(p.id) || byHand.has(raw.pages[id].t) || /^(Panzer|IS-|Mark) ?[IVX\d]+$/.test(raw.pages[id].t));
  const items = ids.map(entity).sort((a, b) => entities[b].v - entities[a].v);
  const n = items.length;
  if (n < 8) problems.push(`${p.id}: only ${n} answers`);
  // One answer is worth 100: the least viewed. Up to two more join it if their views are within 10% of it.
  const least = entities[items[n - 1]].v;
  const tier = (i) => { const q = (i + 0.5) / n; return i >= n - 3 && entities[items[i]].v <= least * 1.1 ? 100 : q < 0.15 ? 10 : q < 0.4 ? 30 : q < 0.7 ? 60 : 85; };
  return { id: p.id, c: p.c, q: p.q, n: p.n, items: items.map((e, i) => [e, tier(i)]) };
});

// Fixed daily running order: 2 armour, 2 aircraft, 2 ships, 1 equipment, with every prompt used once per 20 days.
let seed = 20261229;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const queue = { armour: [], aircraft: [], ships: [], equipment: [] };
const take = (c) => { if (!queue[c].length) queue[c] = shuffle(prompts.filter((p) => p.c === c).map((p) => p.id)); return queue[c].pop(); };
let schedule = [];
try { schedule = JSON.parse(fs.readFileSync('data/game.json', 'utf8')).schedule.filter((d) => d.every((id) => prompts.some((p) => p.id === id))); } catch { /* first build */ }
if (schedule.length < DAYS) { schedule = []; while (schedule.length < DAYS) schedule.push(shuffle(['armour', 'armour', 'aircraft', 'aircraft', 'ships', 'ships', 'equipment'].map(take))); }

fs.writeFileSync('data/game.json', JSON.stringify({ start: START, source: { dump: 'December 2026', views: 'November 2026' }, entities, prompts, schedule }));
if (report) for (const p of prompts) console.log(`\n${p.id} [${p.items.length}] ${p.q}\n  ` + p.items.map(([e, t]) => `${entities[e].t}`).join(' | '));
console.error(`${prompts.length} prompts, ${entities.length} articles, ${fs.statSync('data/game.json').size} bytes`);
for (const x of problems) console.error('PROBLEM', x);
