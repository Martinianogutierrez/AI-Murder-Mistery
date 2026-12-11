import assert from 'node:assert/strict';
import { partialReply } from '../src/streamAiSuspect';

assert.equal(await partialReply(''), '');
assert.equal(await partialReply('{"rep'), '');
assert.equal(await partialReply('{"reply": "Good eve'), 'Good eve');
assert.equal(await partialReply('```json\n{"reply": "Good eve'), 'Good eve');
assert.equal(await partialReply('``'), '');
assert.equal(await partialReply('Plain text, no JSON'), '');
assert.equal(await partialReply('{"reply": "Done.", "factsUsed": ["f04"'), 'Done.');
assert.equal(await partialReply('{"factsUsed": ["f04"], "reply": "Do'), 'Do');

// Every prefix must only ever grow the visible reply, including halfway through escapes.
const text = 'He said “foul”.\n\\ "Quite."';
const full = JSON.stringify({ reply: text, factsUsed: ['f22'] }).replace('“', '\\u201c');
let last = '';
for (let i = 1; i <= full.length; i++) {
  const now = await partialReply(full.slice(0, i));
  assert.ok(now.startsWith(last) || now === '', `shrank at ${i}: ${JSON.stringify([last, now])}`);
  assert.doesNotMatch(now, /f22|factsUsed/);
  if (now) last = now;
}
assert.equal(last, text);
console.log('partialReply selftest passed');
