// Everyone's scores and answers, kept in a Firebase Realtime Database. Only counts are stored, nothing about players.
// The address of the database. To use another one, see the README.
// It is safe to publish: the rules in firebase-rules.json only let a count go up by one.
const DATABASE = 'https://militon-a4d8e-default-rtdb.europe-west1.firebasedatabase.app';

const ONE = { '.sv': { increment: 1 } };
export const online = !!DATABASE;
const call = async (path, options) => {
  const r = await fetch(`${DATABASE.replace(/\/$/, '')}/${path}.json`, { ...options, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error('scores ' + r.status);
  return r.json();
};
/** Add one finished round. key: a day number, a category or 'unlimited'. */
export const addScore = (key, points) => call(`scores/${key}/${points}`, { method: 'PUT', body: JSON.stringify(ONE) });
/** How many rounds ended on each score: { 385: 2, … } */
export const getScores = async (key) => {
  const got = (await call('scores/' + key)) || {}; // small whole-number keys can arrive as a list with gaps
  return Object.fromEntries(Object.entries(got).filter(([k, n]) => k >= 0 && k <= 700 && n > 0));
};

/** Count one accepted answer, both in the running total and under its day. */
export const addAnswer = (day, prompt, answer) =>
  call('', { method: 'PATCH', keepalive: true, body: JSON.stringify({ [`answers/${prompt}/${answer}`]: ONE, [`days/${day}/${prompt}/${answer}`]: ONE }) });
/** How often players gave each answer: { answer: how many } */
export const getAnswers = async (prompt) => (await call(`answers/${prompt}`)) || {};
/** The same, as it stood when the day began, so that everyone's daily advance has the same rarities. The next day has already started for some players. */
export const getAnswersBefore = async (day, prompt) => {
  const [all, ...later] = await Promise.all([getAnswers(prompt), ...[day, day + 1].map((d) => call(`days/${d}/${prompt}`))]);
  const out = { ...all };
  for (const l of later) for (const k in l) out[k] = Math.max(0, (out[k] || 0) - l[k]);
  return out;
};
