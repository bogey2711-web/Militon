// Everyone's scores, kept in a Firebase Realtime Database. Only a count for each score is stored, nothing about players.
// Paste the database address between the quotes, for example 'https://militon-default-rtdb.firebaseio.com'.
// It is safe to publish: the rules in firebase-rules.json only let a count go up by one.
const DATABASE = '';

export const online = !!DATABASE;
const call = async (path, options) => {
  const r = await fetch(`${DATABASE.replace(/\/$/, '')}/scores/${path}.json`, { ...options, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error('scores ' + r.status);
  return r.json();
};
/** Add one finished round. key: a day number, a category or 'unlimited'. */
export const addScore = (key, points) => call(`${key}/${points}`, { method: 'PUT', body: '{".sv":{"increment":1}}' });
/** How many rounds ended on each score: { 385: 2, … } */
export const getScores = async (key) => {
  const got = (await call(key)) || {}; // small whole-number keys can arrive as a list with gaps
  return Object.fromEntries(Object.entries(got).filter(([k, n]) => k >= 0 && k <= 700 && n > 0));
};
