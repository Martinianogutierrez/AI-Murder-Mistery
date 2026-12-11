// Needs a running server (npm run dev). Makes one real model call.
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';

async function start() {
  const res = await fetch(`${BASE}/api/games`, { method: 'POST' });
  assert.equal(res.status, 201);
  const cookie = res.headers.get('set-cookie')!;
  assert.match(cookie, /httponly/i);
  return { text: await res.text(), cookie: cookie.split(';')[0] };
}

const { text, cookie } = await start();
const { id, characters } = JSON.parse(text);
const call = (path: string, body?: unknown, c = cookie) =>
  fetch(`${BASE}/api/games/${id}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { cookie: c },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const question = { characterId: characters[0].id, message: 'Where were you that night?' };
const SECRET = /killerId|killerName|isKiller|"knows|trajectory|"persona"|factsUsed|explanation/;

assert.doesNotMatch(text, SECRET);

// ownership
const other = await start();
for (const c of ['', other.cookie]) {
  assert.equal((await call('', undefined, c)).status, 404);
  assert.equal((await call('/chat', question, c)).status, 404);
  assert.equal((await call('/accuse', question, c)).status, 404);
}

// validation
assert.equal((await call('/chat', { ...question, message: 'x'.repeat(501) })).status, 400);
assert.equal((await call('/chat', { ...question, message: '  ' })).status, 400);
assert.equal((await call('/chat', { ...question, characterId: 'nope' })).status, 400);
assert.equal((await call('/accuse', { characterId: 'nope' })).status, 400);

// chat, then restore
const chat = await call('/chat', question);
const chatText = await chat.text();
assert.equal(chat.status, 200, chatText);
assert.doesNotMatch(chatText, SECRET);
const events = chatText.trim().split('\n').map((line) => JSON.parse(line));
const done = events.at(-1);
assert.equal(done.done, true, chatText);
assert.ok(done.reply.startsWith(events.filter((e) => e.delta).map((e) => e.delta).join('')));
const before = await (await call('')).text();
assert.doesNotMatch(before, SECRET);
assert.equal(JSON.parse(before).messages.length, 2);
assert.equal(JSON.parse(before).questionsUsed, 1);

// case file seen flag
assert.equal(JSON.parse(before).caseFileSeen, false);
assert.equal((await call('/seen', {}, other.cookie)).status, 404);
assert.equal((await call('/seen', {})).status, 200);
assert.equal((await (await call('')).json()).caseFileSeen, true);

// accuse twice at once: exactly one wins, then everything is locked
const both = await Promise.all([call('/accuse', question), call('/accuse', question)]);
assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
assert.equal((await call('/chat', question)).status, 409);
const after = await (await call('')).json();
assert.ok(['won', 'lost'].includes(after.status));
assert.ok(after.solution.killerName);
assert.equal(after.accusedId, question.characterId);

console.log('API smoke test passed');
