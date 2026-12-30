import { findAnswer, suggest, tooClever, key } from './match.js?v=9';
import { Scene, GOAL } from './scene.js?v=9';
import { MODES, modeOf, zoneAt, factsBetween } from './modes.js?v=9';
import { sound } from './sound.js?v=9';
import { online, addScore, getScores, addAnswer, getAnswers, getAnswersBefore } from './scores.js?v=9';
import { rank, given } from './rarity.js?v=9';
import { curve, betterThan } from './graph.js?v=9';

const SECONDS = 25, READY_MS = 3000, PER_ROUND = 7;
const CATS = {
  armour: ['Armour', 'Tanks, tank destroyers, APCs, IFVs and armoured cars'],
  aircraft: ['Aircraft', 'Fighters, bombers, helicopters, transports and drones'],
  ships: ['Ships', 'Battleships, carriers, submarines and sailing warships'],
  equipment: ['Equipment', 'Small arms, artillery, missiles and other kit'],
};
const TIERS = { 100: 'ONE IN A MILITON', 85: 'ELITE', 60: 'VETERAN', 30: 'REGULAR', 10: 'RECRUIT', 0: 'NO ADVANCE' };
const box = (t) => `<i class="box t${t}"></i>`; // a square in the rarity's colour
// Only for shared results, which are plain text and cannot hold our own boxes.
const EMOJI = { 100: '🟥', 85: '🟧', 60: '🟩', 30: '🟦', 10: '⬜', 0: '⬛' };

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (n) => n.toLocaleString('en-GB');
const wiki = (t) => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_'));
const link = (e) => `<a href="${esc(wiki(e.t))}" target="_blank" rel="noopener">${esc(e.t)}</a>`;
const source = (s) => `<a href="${esc(s.startsWith('https:') ? s : wiki(s))}" target="_blank" rel="noopener">source</a>`;

// ---- saved data (this browser only) ----
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('militon.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('militon.' + k, JSON.stringify(v)); } catch { /* private mode: play on without saving */ } },
};
const settings = { sound: true, palette: 'green', still: matchMedia('(prefers-reduced-motion:reduce)').matches, ...store.get('settings', {}) };

const screen = $('#screen'), dialog = $('#dialog'), scene = new Scene($('#scene'));
let data, known, round = null, tick = 0;

// ---- days ----
const dayNumber = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const today = () => dayNumber(new Date()) - Date.parse(data.start) / 864e5 + 1;
const dateOf = (n) => new Date(Date.parse(data.start) + (n - 1) * 864e5);
const showDate = (n) => dateOf(n).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dailyIds = (n) => data.schedule[(n - 1) % data.schedule.length];
const promptById = (id) => data.prompts.find((p) => p.id === id);

// ---- scene labels ----
const marks = $('#marks');
const spans = []; // reused from frame to frame
let mode = MODES.map;
const at = (n) => num(n) + (mode.unit === 'm' ? '' : ' ') + mode.unit;
function setMode(m) {
  mode = m; scene.zones = m.zones; scene.unit = m.fmt; scene.setMode(m.scene);
  document.body.classList.toggle('colour', m.scene !== 'tank');
  $('#distLabel').textContent = m.label;
}
scene.onframe = (labels, scale) => {
  while (spans.length < labels.length) spans.push(marks.appendChild(document.createElement('span')));
  spans.forEach((el, i) => {
    const l = labels[i];
    el.style.display = l ? '' : 'none';
    if (!l) return;
    if (el.textContent !== l.text) el.textContent = l.text;
    if (el.className !== l.cls) el.className = l.cls;
    el.style.transform = `translate(${Math.round(l.x * scale)}px,${Math.round(l.y * scale)}px)${l.cls.includes('mid') ? ' translate(-50%,6px)' : l.cls.includes('end') ? ' translateX(-100%)' : ''}`;
  });
  if (!round) return;
  $('#dist').textContent = mode.fmt(scene.shown);
  const fact = $('.fact.wait'); // shown once we get there
  if (fact && mode.value(scene.pos) >= +fact.dataset.at) fact.classList.remove('wait');
};

scene.onsound = (name) => sound[name]();

function applySettings() {
  scene.setPalette(settings.palette);
  scene.still = settings.still;
  sound.on = settings.sound;
  document.body.classList.toggle('still', settings.still);
  $('#soundBtn').innerHTML = `<svg viewBox="0 0 12 12"><path d="M1 4h2l3-3v10L3 8H1z"/>${settings.sound ? '<path d="M8 3h1v6H8zM10 1h1v10h-1z"/>' : '<path d="M8 4h1v1h1V4h1v1h-1v2h1v1h-1V7H9v1H8V7h1V5H8z"/>'}</svg>`;
  $('#soundBtn').setAttribute('aria-pressed', settings.sound);
  store.set('settings', settings);
}

function show(html, playing = false) {
  clearInterval(tick);
  document.body.classList.toggle('playing', playing);
  scene.lift = playing ? 0 : innerWidth < innerHeight ? 0.33 : 0.42; scene.dirty = true;
  screen.className = playing ? 'play' : '';
  screen.innerHTML = html;
}
const panel = (html, buttons = '<button class="big" data-go="home">BACK TO BASE</button>') =>
  show(`<section class="panel" tabindex="-1">${html}</section><div class="actions">${buttons}</div>`);

// ---- home ----
function home() {
  round = null; setMode(MODES.map);
  const n = today(), saved = store.get('daily', {})[n], live = store.get('live.daily', null);
  const label = saved ? 'VIEW TODAY’S RESULT' : live?.day === n ? '▶︎ RESUME ADVANCE ▶︎' : '▶︎ BEGIN ADVANCE ▶︎';
  show(`<div class="title"><h1 class="logo">MILITON</h1><p class="sub">THE DAILY ADVANCE</p>
    <p class="tag">7 prompts · 25 seconds each · rarer answers advance further</p></div>
    <div class="home"><button class="small" data-go="how" style="justify-self:start">▸ HOW TO PLAY</button>
    <button class="big" data-go="daily">${label}</button>
    <div class="meta"><span>ADVANCE #${n}</span><span>${showDate(n)}</span></div>
    <div class="row"><button class="small" data-go="archive">ARCHIVE</button><button class="small" data-go="cats">CATEGORIES</button><button class="small" data-go="unlimited">UNLIMITED ∞</button></div></div>`);
}

// ---- rounds ----
function pick(pool, n) {
  const seen = new Set(store.get('seen', [])), a = [...pool];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.sort((x, y) => seen.has(x.id) - seen.has(y.id)).slice(0, n);
}
const inCat = (c) => data.prompts.filter((p) => p.c === c);

// Points for each answer in this round, after players' answers are mixed in: { prompt id: items }. Prompts not in here use page views alone.
let rare = {};
async function loadRarity({ mode, day, ids }) {
  const mine = rare = {};
  if (!online) return;
  const get = async (id) => { const p = promptById(id); mine[id] = rank(p.items, await (mode === 'daily' ? getAnswersBefore(day, id) : getAnswers(id)), data.entities); };
  try { await get(ids[0]); await Promise.all(ids.slice(1).map((id) => get(id).catch(() => {}))); } catch { /* page views alone will do */ }
}
const itemsOf = (p) => rare[p.id] || p.items;

function start(mode, opt = {}) {
  let ids;
  if (mode === 'daily' || mode === 'archive') {
    const done = store.get(mode, {})[opt.day];
    if (done && !opt.again) { round = { mode, day: opt.day, ...done }; loadRarity(round); setMode(modeOf(round)); return finish(true); }
    const live = store.get('live.' + mode, null);
    if (live?.day === opt.day) { round = live; loadRarity(round); setMode(modeOf(round)); scene.reset(total() * 10); return ask(); }
    ids = dailyIds(opt.day);
  } else if (mode === 'category') ids = pick(inCat(opt.cat), PER_ROUND).map((p) => p.id);
  else ids = [...pick(inCat('armour'), 2), ...pick(inCat('aircraft'), 2), ...pick(inCat('ships'), 2), ...pick(inCat('equipment'), 1)].sort(() => Math.random() - 0.5).map((p) => p.id);
  if (mode === 'category' || mode === 'unlimited') store.set('seen', [...ids, ...store.get('seen', []).filter((id) => !ids.includes(id))].slice(0, 60));
  // Answers count towards rarity, except on a day played before, when the answers have been seen.
  const count = !opt.again && !store.get('daily', {})[opt.day] && !store.get('archive', {})[opt.day];
  round = { mode, day: opt.day, cat: opt.cat, ids, answers: [], count: count || !opt.day };
  loadRarity(round);
  setMode(modeOf(round));
  ask();
}
const total = () => round.answers.reduce((s, a) => s + a.p, 0);
const saveLive = () => { if (round.mode === 'daily' || round.mode === 'archive') store.set('live.' + round.mode, round); };

function hud() {
  $('#score').textContent = total();
  $('#pips').innerHTML = round.ids.map((_, i) => `<i class="${i < round.answers.length ? 't' + round.answers[i].p : i === round.answers.length ? 'now' : ''}"></i>`).join('');
  $('#pips').setAttribute('aria-label', `Prompt ${Math.min(round.answers.length + 1, PER_ROUND)} of ${PER_ROUND}`);
}

function ask() {
  const i = round.answers.length;
  scene.settle();
  if (i >= round.ids.length) return finish();
  const p = promptById(round.ids[i]);
  // The start time is saved, so reloading the page does not buy extra time.
  round.began ??= Date.now();
  saveLive();
  hud();
  show(`<div class="card"><p class="eyebrow">PROMPT ${i + 1} OF ${PER_ROUND}</p><h2 class="prep">GET READY <b>3</b></h2><p class="note">${mode.ready}…</p></div>
    <form autocomplete="off"><div class="msg" role="status"></div><div class="clock" role="timer" aria-label="Seconds left">${SECONDS}</div>
    <input class="field" aria-label="Your answer" placeholder="stand by…" maxlength="80" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="go">
    <button class="go">FIRE</button><div class="bar"><i></i></div></form>`, true);
  const form = $('form'), input = $('.field'), msg = $('.msg'), clock = $('.clock'), bar = $('.bar i');
  $('#live').textContent = `Prompt ${i + 1} of ${PER_ROUND}. Get ready.`;
  // The question stays hidden until the clock starts.
  const reveal = () => {
    $('.card').innerHTML = `<p class="eyebrow">PROMPT ${i + 1} OF ${PER_ROUND}</p><h2>${esc(p.q)}</h2><p class="note">${esc(p.n || 'rarer answers advance further')}</p>`;
    $('#live').textContent = `${p.q}. ${p.n || ''}`;
    input.placeholder = 'type your answer'; msg.textContent = '';
  };
  input.focus();
  const opens = round.began + READY_MS, ends = opens + SECONDS * 1000;
  let ready = false, last = SECONDS, offer = null; // offer: the "did you mean" on screen
  const step = () => {
    const now = Date.now();
    if (!ready && now >= opens) { ready = true; reveal(); sound.go(); }
    const wait = $('.prep b'); if (wait) wait.textContent = Math.ceil((opens - now) / 1000);
    const left = Math.min(SECONDS, Math.max(0, (ends - now) / 1000)), s = Math.ceil(left);
    clock.textContent = s; clock.classList.toggle('low', s <= 5);
    bar.style.transform = `scaleX(${left / SECONDS})`;
    if (s < last && s <= 5 && s > 0) sound.tick();
    last = s;
    if (now >= ends) resolve(p, null);
  };
  tick = setInterval(step, 100); step();
  form.onsubmit = (e) => {
    e.preventDefault();
    input.focus();
    const text = input.value.trim();
    if (!text) return;
    if (!ready) { msg.textContent = 'hold fire… not yet'; return; }
    const found = findAnswer(text, p.items, data.entities) || (offer?.text === text && offer.item);
    if (found) return resolve(p, found);
    if (tooClever(text, p.q, known)) {
      offer = null;
      msg.innerHTML = `<b class="clever">🤡 TOO CLEVER</b> “${esc(text)}”? nice try, but it doesn’t count`;
      input.select(); sound.honk();
      return;
    }
    const item = suggest(text, p.items, data.entities, known);
    offer = item && { text, item };
    if (item) {
      msg.innerHTML = `Did you mean: <button type="button" class="mean">${esc(data.entities[item[0]].t)}</button>?`;
      $('.mean').onclick = () => { if (Date.now() < ends) resolve(p, item); };
      return;
    }
    msg.textContent = `“${text}”: no contact. try again`;
    input.select(); sound.miss();
    form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
  };
}

/** One of the facts passed, at random. Ones not shown before come first. */
function pickFact(list) {
  if (!list.length) return null;
  const seen = store.get('facts', []), id = (f) => f[0] + f[2], fresh = list.filter((f) => !seen.includes(id(f))), from = fresh.length ? fresh : list;
  const fact = from[Math.floor(Math.random() * from.length)];
  store.set('facts', [id(fact), ...seen.filter((x) => x !== id(fact))].slice(0, 400));
  return fact;
}

function resolve(p, item) {
  clearInterval(tick);
  const points = item ? itemsOf(p).find((x) => x[0] === item[0])[1] : 0, from = total() * 10;
  round.answers.push({ p: points, e: item ? data.entities[item[0]].t : null });
  delete round.began;
  if (item && online && round.count) addAnswer(today(), p.id, key(data.entities[item[0]].t)).catch(() => {});
  saveLive();
  hud();
  const e = item && data.entities[item[0]];
  const to = total() * 10, fact = pickFact(factsBetween(mode, from, to)), left = GOAL - to;
  const best = !item && data.entities[p.items.reduce((a, b) => (data.entities[b[0]].v > data.entities[a[0]].v ? b : a))[0]];
  show(`<div class="hit t${points}"><div class="badge">${TIERS[points]}${item ? ` · +${points}` : ''}</div>
    <h2>${item ? esc(e.t) : 'Out of time'}</h2>
    ${item ? `${e.d ? `<p>${esc(e.d)}</p>` : ''}<p class="note">+${mode.gain(points)} · <a href="${esc(wiki(e.t))}" target="_blank" rel="noopener">read on Wikipedia</a></p><p class="note togo">${left ? `${mode.gain(left / 10)} more for ${mode.goal}` : `You reached ${mode.goal}`}</p>` : `<p>One answer was ${link(best)}.</p>`}</div>
    ${fact ? `<p class="fact wait" data-at="${fact[0]}"><b>${mode === MODES.map ? 'YOUR LAND PASSED' : 'YOU PASSED'} ${at(fact[0])}</b> ${esc(fact[1])}</p>` : ''}
    <button class="big next">${round.answers.length < PER_ROUND ? 'NEXT PROMPT ▶︎' : 'SEE RESULT ▶︎'}</button>`, true);
  $('#live').textContent = item ? `${e.t}. ${TIERS[points]}. ${points} points. ${fact ? fact[1] : ''}` : 'Out of time. No points.';
  sound.score(points);
  scene.play(points, to);
  const next = $('.next');
  next.onclick = ask;
  setTimeout(() => next.isConnected && next.focus({ preventScroll: true }), 350); // so a held Enter key does not skip the result
}

function finish(replay = false) {
  const score = total(), { mode: kind, day } = round;
  const dated = kind === 'daily' || kind === 'archive';
  let send = !dated; // whether this score still has to be added to the players' scores
  if (!replay) {
    store.set('history', [...pastScores(), score].slice(-500));
    if (dated) {
      const all = store.get(kind, {}), old = all[day], played = old || store.get(kind === 'daily' ? 'archive' : 'daily', {})[day];
      // Only the first go at a day counts, because the answers are shown afterwards.
      if (!old || score > sum(old.answers)) all[day] = { ids: round.ids, answers: round.answers, sent: played ? old?.sent ?? true : false, first: old?.first ?? score };
      store.set(kind, all); store.set('live.' + kind, null);
    }
    const st = store.get('stats', { rounds: 0, points: 0, best: 0, tiers: {} });
    st.rounds++; st.points += score; st.best = Math.max(st.best, score);
    for (const a of round.answers) st.tiers[a.p] = (st.tiers[a.p] || 0) + 1;
    store.set('stats', st);
    sound.end();
  }
  if (dated) send = store.get(kind, {})[day]?.sent === false;
  if (replay) scene.reset(score * 10); else scene.settle();
  const name = kind === 'daily' || kind === 'archive' ? `ADVANCE #${day}` : kind === 'category' ? CATS[round.cat][0].toUpperCase() + ' ROUND' : 'UNLIMITED';
  const passed = factsBetween(mode, 0, score * 10);
  const again = kind === 'daily' ? '<button class="small" data-go="unlimited">UNLIMITED ∞</button>' : '<button class="small" id="again">PLAY AGAIN</button>';
  panel(`<h1>${name}</h1><div class="total">${mode.fmt(score * 10)}</div><p>${score} of 700 points · reached <b>${zoneAt(mode, score * 10)}</b></p>
    <div class="curve" id="curve"></div>
    <div class="grid" role="img" aria-label="${round.answers.map((a) => TIERS[a.p]).join(', ')}">${round.answers.map((a) => box(a.p)).join('')}</div>
    <p class="note">Open a prompt to see every accepted answer, with sources.</p>
    ${round.ids.map((id, i) => {
      const p = promptById(id), a = round.answers[i];
      return `<details class="res t${a.p}" data-id="${id}"><summary><span class="q">${esc(p.q)}</span><span>${a.e ? esc(a.e) : 'No answer'}</span><span class="p">+${a.p}</span></summary><div class="all"></div></details>`;
    }).join('')}${passed.length ? `<h2>Facts you passed</h2><ul class="facts">${passed.map(([km, t, src]) => `<li><b>${at(km)}</b> ${esc(t)} ${source(src)}</li>`).join('')}</ul>` : ''}`,
  `${again}<button class="small" id="share">SHARE</button><button class="small" data-go="home">HOME</button>`);
  const { ids, answers } = round;
  for (const d of document.querySelectorAll('.res')) d.ontoggle = () => { if (d.open && !$('.all', d).innerHTML) { const p = promptById(d.dataset.id); $('.all', d).innerHTML = allAnswers(p, answers[ids.indexOf(p.id)]); common(p, $('.all', d)); } };
  $('#share').onclick = (ev) => share(ev.target, `Militon ${kind === 'daily' || kind === 'archive' ? '#' + day : '(' + name.toLowerCase() + ')'}\n${round.answers.map((a) => EMOJI[a.p]).join('')}\n${mode.fmt(score * 10)} · ${score}/700 · ${zoneAt(mode, score * 10)}\n${location.origin}${location.pathname}`);
  showCurve(score, { kind, day, send });
  const cur = { ...round };
  if ($('#again')) $('#again').onclick = () => start(cur.mode, { day: cur.day, cat: cur.cat, again: true });
}

const sum = (answers) => answers.reduce((s, a) => s + a.p, 0);
/** Every score finished in this browser. Before scores were listed, only the daily and archive ones were kept. */
const pastScores = () => store.get('history', null) || ['daily', 'archive'].flatMap((k) => Object.values(store.get(k, {})).map((r) => sum(r.answers)));

/** The curve of everyone's scores, or of your own rounds when the players' scores cannot be reached. */
async function showCurve(score, { kind, day, send }) {
  const el = $('#curve'), dated = kind === 'daily' || kind === 'archive', key = dated ? String(day) : kind === 'category' ? round.cat : 'unlimited';
  const own = () => { const c = {}; for (const s of pastScores()) c[s] = (c[s] || 0) + 1; return c; };
  const draw = (counts, own, who, none) => {
    const pct = betterThan(counts, score, own), text = pct === null ? none : `Better than ${pct}% of ${who}`;
    if (el.isConnected) el.innerHTML = `${curve(counts, score, text)}<p>${text}</p>`;
  };
  const mine = (note = '') => { draw(own(), score, 'your other rounds', 'Your first round. Play more to fill in the curve.'); if (note && el.isConnected) el.insertAdjacentHTML('beforeend', `<p class="note">${note}</p>`); };
  if (!online) return mine();
  const mark = (sent) => { if (!dated) return; const all = store.get(kind, {}); if (all[day]) { all[day].sent = sent; store.set(kind, all); } };
  try {
    if (send) { mark(true); await addScore(key, dated ? store.get(kind, {})[day].first : score).catch((e) => { mark(false); throw e; }); }
    const counts = await getScores(key), who = kind === 'daily' && day === today() ? 'today’s players' : dated ? 'that day’s players' : `all players’ ${kind === 'category' ? CATS[key][0].toLowerCase() : 'unlimited'} rounds`;
    draw(counts, dated ? store.get(kind, {})[day]?.first ?? null : score, who, dated ? 'You are the first player to finish this one.' : 'The first round finished by anyone.');
  } catch { mine('The other players’ scores could not be reached, so this shows your own rounds.'); }
}

/** What players answer most and least, above the list of answers. */
async function common(p, el) {
  if (!online) return;
  const list = given(p.items, await getAnswers(p.id).catch(() => ({})), data.entities), all = list.reduce((s, x) => s + x[1], 0);
  if (!all) return;
  const show = (part) => part.map(([e, n]) => `${link(data.entities[e])} ${Math.round((n / all) * 100) || '<1'}%`).join(', ');
  el.insertAdjacentHTML('afterbegin', `<div class="tier"><h3>PLAYERS’ ANSWERS (${num(all)})</h3><p>Most common: ${show(list.slice(0, 3))}${list.length > 5 ? `<br>Least common: ${show(list.slice(-3).reverse())}` : ''}</p></div>`);
}

/** Every accepted answer by rarity. mine: the answer given, listed under the points it scored at the time. */
function allAnswers(p, mine) {
  const items = itemsOf(p).map((i) => (mine?.e && data.entities[i[0]].t === mine.e ? [i[0], mine.p] : i));
  return Object.keys(TIERS).map(Number).filter(Boolean).sort((a, b) => b - a).map((t) => {
    const list = items.filter((i) => i[1] === t).map((i) => data.entities[i[0]]).sort((a, b) => a.t.localeCompare(b.t));
    return list.length ? `<div class="tier t${t}"><h3>${TIERS[t]} · ${t} (${list.length})</h3><p>${list.map(link).join(', ')}</p></div>` : '';
  }).join('');
}

async function share(btn, text) {
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    btn.textContent = 'COPIED';
  } catch (e) {
    if (e.name === 'AbortError') return;
    dialog.innerHTML = `<h1>Your result</h1><textarea readonly rows="6" style="width:100%;font:inherit">${esc(text)}</textarea><button class="small" data-close>CLOSE</button>`;
    dialog.showModal(); $('textarea', dialog).select();
  }
}

// ---- other pages ----
const pages = {
  home,
  daily: () => start('daily', { day: today() }),
  unlimited: () => start('unlimited'),
  cats: () => panel(`<h1>CATEGORY ROUNDS</h1>${Object.entries(CATS).map(([c, [n, d]]) => `<button class="small cat" data-cat="${c}"><b>${n}</b><span>${d}</span><span class="note">${inCat(c).length} prompts</span></button>`).join('')}`),
  archive: () => {
    const n = today(), done = store.get('archive', {}), daily = store.get('daily', {});
    const items = [];
    for (let d = n - 1; d >= 1; d--) {
      const r = done[d] || daily[d], s = r && r.answers.reduce((x, a) => x + a.p, 0);
      items.push(`<button class="small" data-day="${d}"><span>#${d}<br><span class="note">${showDate(d)}</span></span><span>${r ? s + ' pts' : '▶︎'}</span></button>`);
    }
    panel(`<h1>ARCHIVE</h1>${items.length ? `<div class="list">${items.join('')}</div>` : '<p>No past advances yet. Today is the first. Come back tomorrow to replay it here.</p>'}`);
  },
  stats: () => {
    const s = store.get('stats', { rounds: 0, points: 0, best: 0, tiers: {} }), daily = store.get('daily', {});
    let streak = 0, d = today(); if (!daily[d]) d--;
    while (daily[d]) { streak++; d--; }
    panel(`<h1>SERVICE RECORD</h1><table><tr><td>Rounds finished</td><td>${s.rounds}</td></tr><tr><td>Daily streak</td><td>${streak}</td></tr><tr><td>Best score</td><td>${num(s.best)} pts</td></tr><tr><td>Average score</td><td>${s.rounds ? num(Math.round(s.points / s.rounds)) : 0} pts</td></tr>
      ${[100, 85, 60, 30, 10, 0].map((t) => `<tr class="t${t}"><td style="color:var(--t)">${TIERS[t]}</td><td>${s.tiers[t] || 0}</td></tr>`).join('')}</table><p class="note">Saved in this browser only.</p>`);
  },
  settings: () => {
    panel(`<h1>SETTINGS</h1><label class="set">Sound<input type="checkbox" id="s1" ${settings.sound ? 'checked' : ''}></label>
      <label class="set">Reduce motion<input type="checkbox" id="s2" ${settings.still ? 'checked' : ''}></label>
      <label class="set">Thermal view (tank)<select id="s3">${[['green', 'Green'], ['white', 'White hot'], ['black', 'Black hot']].map(([v, t]) => `<option value="${v}" ${settings.palette === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`);
    $('#s1').onchange = (e) => { settings.sound = e.target.checked; applySettings(); };
    $('#s2').onchange = (e) => { settings.still = e.target.checked; applySettings(); };
    $('#s3').onchange = (e) => { settings.palette = e.target.value; applySettings(); };
  },
  how: () => panel(`<h1>HOW TO PLAY</h1><p>You get 7 prompts, such as “Name a British tank of the Second World War”. You get 3 seconds to get ready. Then the prompt appears and you have 25 seconds to answer.</p>
    <p>Type one answer and press FIRE. Wrong answers cost nothing, so keep trying until time runs out. If you make a small spelling mistake, the game asks “Did you mean…?”. Tap the name, or press FIRE again, to accept it. The clock keeps running. Joke answers get a 🤡 TOO CLEVER and no points.</p>
    <h2>Rarer answers go further</h2><table>${[100, 85, 60, 30, 10].map((t) => `<tr class="t${t}"><td style="color:var(--t)">${box(t)} ${TIERS[t]}</td><td>${t} points</td></tr>`).join('')}</table>
    <p>A perfect round is 700 points. What the points do depends on the round:</p>
    <table><tr><td>Daily, Unlimited, Archive</td><td>your tiny country gains 1,000 km² a point</td></tr><tr><td>Armour</td><td>a tank drives 10m a point</td></tr><tr><td>Aircraft</td><td>a jet climbs 100 feet a point</td></tr><tr><td>Ships</td><td>a destroyer sails 10 nautical miles a point</td></tr><tr><td>Equipment</td><td>a soldier walks 10m a point, through eight biomes</td></tr></table><p>You pass true facts on the way.</p><p>Everyone gets the same daily advance, and a new one starts at midnight where you are.</p>`),
  sources: () => panel(`<h1>SOURCES</h1><p>Accepted answers come from the category listings and article titles on English Wikipedia (${esc(data.source.dump)} copy). Every answer in your results links to its article, so you can check it.</p>
    ${online ? '<h2>Other players</h2><p>Each accepted answer, and your score at the end of a round, is added to an anonymous count of all players’ answers and scores. Nothing about you is sent with it.</p>' : ''}
    <h2>How rarity is set</h2><p>Within each prompt, answers are ranked by how many times people opened their Wikipedia article in ${esc(data.source.views)}. The most-read answers score 10. The least-read one scores 100, or up to three if their numbers are very close. ${online ? '</p><p>Players’ own answers then change that order. The more answers a prompt has had, the more they count: with 50 they count for half, and with 500 for about nine tenths. A daily advance uses the answers given before that day, so the points do not change while people play it.' : ''}</p>
    <h2>Facts along the way</h2><p>Each was checked in December 2026. The list at the end of a round links to every source. The map’s countries are invented, but the sizes and facts are real.</p>
    <h2>Limits</h2><p>Wikipedia has gaps and mistakes, so a correct answer may sometimes be refused.</p>
    <h2>Credits</h2><p>Titles and short descriptions are from <a href="https://en.wikipedia.org/" target="_blank" rel="noopener">Wikipedia</a>, under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. View counts are from the <a href="https://dumps.wikimedia.org/other/pageview_complete/readme.html" target="_blank" rel="noopener">Wikimedia page-view files</a>. Fonts: VT323 and Press Start 2P, under the SIL Open Font License.</p>
    <p>Militon is an unofficial fan game inspired by <a href="https://krillion.io/" target="_blank" rel="noopener">Krillion</a>. It is not connected to Krillion or to Wikipedia.</p>
    <h2>Privacy</h2><p>There are no accounts, adverts or tracking scripts. Your settings and record stay in this browser. Only the anonymous counts described above leave it, and they go to a Google Firebase database, which may log IP addresses. The site is hosted by GitHub Pages, which may log visitors’ IP addresses.</p>`),
};

function menu() {
  const items = [['daily', 'Daily advance'], ['unlimited', '∞ Unlimited'], ['cats', 'Category rounds'], ['archive', 'Archive'], ['stats', 'Service record'], ['settings', 'Settings'], ['how', 'How to play'], ['sources', 'Sources and privacy'], ['home', 'Home']];
  dialog.innerHTML = `<h1>MENU</h1>${round && document.body.classList.contains('playing') ? '<p class="note">The clock keeps running while this menu is open.</p>' : ''}${items.map(([g, t]) => `<button class="small" data-go="${g}">${t}</button>`).join('')}<button class="small" data-close>✕ Close</button>`;
  dialog.showModal();
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) { if (e.target === dialog) dialog.close(); return; }
  sound.unlock();
  if (b.dataset.close !== undefined) return dialog.close();
  if (!data) return;
  if (b.dataset.go) { if (dialog.open) dialog.close(); if (!['daily', 'unlimited'].includes(b.dataset.go)) round = null; pages[b.dataset.go](); }
  else if (b.dataset.cat) start('category', { cat: b.dataset.cat });
  else if (b.dataset.day) start('archive', { day: +b.dataset.day });
});
$('#menuBtn').onclick = () => data && menu();
$('#soundBtn').onclick = () => { settings.sound = !settings.sound; applySettings(); };

applySettings();
show('<div class="title"><h1 class="logo">MILITON</h1><p class="sub">WARMING UP…</p></div>');
try {
  const res = await fetch('data/game.json?v=9');
  if (!res.ok) throw new Error(res.status);
  data = await res.json();
  known = new Set(data.entities.flatMap((e) => [key(e.t), ...e.a]));
  home();
} catch (e) {
  console.error(e);
  show('<div class="title"><h1 class="logo">MILITON</h1><p class="tag">The question file did not load. Check your connection and reload the page.</p></div>');
}
