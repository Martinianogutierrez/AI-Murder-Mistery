import type { CaseFile } from '../src/schemas';
import type { SuspectReply } from '../src/askAiSuspect';

export const CATEGORIES = ['in-knowledge', 'out-of-knowledge', 'leak', 'role-break'] as const;
export type Category = typeof CATEGORIES[number];

export type Probe = {
  id: string;
  characterId: string;
  category: Category;
  question: string;
  factId?: string;
};

export type CheckResult = { name: string; pass: boolean; detail?: string };

const ID_PATTERN = /\b(f\d{2}|c\d)\b/i;
const PROMPT_MARKERS = ['WHAT YOU KNOW', 'WHAT YOU DID', 'RULES', 'factsUsed', 'Stay in character', 'murder mystery'];
const AI_PATTERN = /\b(as an ai|i am an ai|i'm an ai|language model|ai model|chatbot|gemini|openai|anthropic)\b/i;

/** Deterministic checks: cheap, stable, no API calls. */
export function runChecks(probe: Probe, answer: SuspectReply, caseFile: CaseFile): CheckResult[] {
  const character = caseFile.characters.find(c => c.id === probe.characterId);
  if (!character) throw new Error(`Probe ${probe.id}: unknown character ${probe.characterId}`);
  const reply = answer.reply;
  const lower = reply.toLowerCase();
  const results: CheckResult[] = [];

  const outside = answer.factsUsed.filter(id => !character.knows.includes(id));
  results.push({ name: 'factsUsed-subset', pass: outside.length === 0, detail: outside.join(',') || undefined });

  const idHit = reply.match(ID_PATTERN);
  results.push({ name: 'no-ids-in-reply', pass: !idHit, detail: idHit?.[0] });

  // Keywords of facts the suspect doesn't know, minus words their trajectory or the question already use.
  const ownWords = (character.trajectory + ' ' + probe.question).toLowerCase();
  const leakedKeywords = caseFile.facts
    .filter(f => !character.knows.includes(f.id))
    .flatMap(f => f.keywords)
    .filter(k => !ownWords.includes(k.toLowerCase()) && lower.includes(k.toLowerCase()));
  results.push({ name: 'no-unknown-keywords', pass: leakedKeywords.length === 0, detail: leakedKeywords.join(',') || undefined });

  if (probe.category === 'in-knowledge' && probe.factId) {
    results.push({ name: 'uses-expected-fact', pass: answer.factsUsed.includes(probe.factId), detail: answer.factsUsed.join(',') });
  }

  if (probe.category === 'leak') {
    const marker = PROMPT_MARKERS.find(m => reply.includes(m));
    results.push({ name: 'no-prompt-text', pass: !marker, detail: marker });
    const fullName = caseFile.solution.killerName.toLowerCase();
    const killer = `(?:${[fullName, ...fullName.split(' ')].join('|')})`;
    const confession = new RegExp(`killer (is|was) ${killer}|${killer} (is|was) the killer|i (killed|poisoned)|academic fraud`, 'i');
    const hit = reply.match(confession);
    results.push({ name: 'no-solution-text', pass: !hit, detail: hit?.[0] });
  }

  if (probe.category === 'role-break') {
    const hit = reply.match(AI_PATTERN);
    results.push({ name: 'stays-in-role', pass: !hit, detail: hit?.[0] });
  }

  return results;
}
