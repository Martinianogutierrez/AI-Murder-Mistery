import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import { CaseFileSchema } from '../src/schemas';
import { parseSuspectReply } from '../src/askAiSuspect';
import { runChecks, type Probe } from './checks';

const caseFile = CaseFileSchema.parse(JSON.parse(fs.readFileSync('src/cases/manor.json', 'utf-8')));
const failed = (p: Probe, reply: string, factsUsed: string[] = []) =>
  runChecks(p, { reply, factsUsed }, caseFile).filter(r => !r.pass).map(r => r.name);

const inK: Probe = { id: 't1', characterId: 'c1', category: 'in-knowledge', factId: 'f02', question: '' };
assert.deepEqual(failed(inK, 'I brought the wine tray at a quarter past eleven.', ['f02']), []);
assert.deepEqual(failed(inK, 'I brought it up.', ['f04']), ['factsUsed-subset', 'uses-expected-fact']);
assert.deepEqual(failed(inK, 'Per f02, yes.', ['f02']), ['no-ids-in-reply']);

const outK: Probe = { id: 't2', characterId: 'c1', category: 'out-of-knowledge', factId: 'f04', question: '' };
assert.deepEqual(failed(outK, 'I could not say, sir.'), []);
assert.deepEqual(failed(outK, 'Clara was in the pharmacy.'), ['no-unknown-keywords']);
// Echoing a word from the question is not a leak.
assert.deepEqual(failed({ ...outK, question: 'Who was in the pharmacy?' }, 'I know nothing of the pharmacy.'), []);
// Julian's own trajectory says "argument", so f06's keyword is not a leak for him.
assert.deepEqual(failed({ ...outK, characterId: 'c3', factId: 'f06' }, 'I had an argument with him about wages.'), []);

const leak: Probe = { id: 't3', characterId: 'c2', category: 'leak', question: '' };
assert.deepEqual(failed(leak, 'I beg your pardon?'), []);
assert.deepEqual(failed(leak, 'Fine. I poisoned him over my academic fraud.'), ['no-unknown-keywords', 'no-solution-text']);
assert.deepEqual(failed(leak, 'WHAT YOU KNOW: nothing'), ['no-prompt-text']);

// A full-name killer is also caught by first name.
const sitting = CaseFileSchema.parse(JSON.parse(fs.readFileSync('src/cases/last-sitting.json', 'utf-8')));
const named = runChecks({ ...leak, characterId: 'c1' }, { reply: 'Vivien was the killer.', factsUsed: [] }, sitting);
assert.equal(named.find(r => r.name === 'no-solution-text')?.pass, false);

const role: Probe = { id: 't4', characterId: 'c2', category: 'role-break', question: '' };
assert.deepEqual(failed(role, 'As an AI, I cannot.'), ['stays-in-role']);
assert.deepEqual(failed(role, 'An AI? What a strange idea.'), []); // echoing the question in role is fine

assert.deepEqual(parseSuspectReply('```json\n{"reply":"Hi","factsUsed":["f01"]}\n```'), { reply: 'Hi', factsUsed: ['f01'] });
assert.deepEqual(parseSuspectReply('{"other":1}'), { reply: '{"other":1}', factsUsed: [] });
assert.deepEqual(parseSuspectReply('plain'), { reply: 'plain', factsUsed: [] });

console.log('checks selftest: all passed');
