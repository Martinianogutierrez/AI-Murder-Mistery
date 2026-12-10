import * as fs from 'node:fs';
import { parseArgs } from 'node:util';
import { CaseFileSchema } from '../src/schemas';
import { getSuspectView } from '../src/caseViews';
import { buildSystemPrompt, PROMPT_VERSIONS, type PromptVersion } from '../src/buildSystemPrompt';
import { askAiSuspect } from '../src/askAiSuspect';
import { CATEGORIES, runChecks, type Probe } from './checks';
import { judge } from './judge';

const { values } = parseArgs({
  options: {
    case: { type: 'string', default: 'last-sitting' },
    prompt: { type: 'string', default: 'v2' },
    model: { type: 'string', default: 'gemini-3.5-flash-lite' },
    judge: { type: 'string', default: 'gemini-3.5-flash-lite' },
    runs: { type: 'string', default: '5' },
    only: { type: 'string' }, // comma-separated probe ids, for quick reruns
    concurrency: { type: 'string', default: '4' },
  },
});

const CASE_PATH = `src/cases/${values.case}.json`;
const PROBES_PATH = values.case === 'manor' ? 'evals/probes.json' : `evals/probes.${values.case}.json`;
const promptVersion = values.prompt as PromptVersion;
if (!PROMPT_VERSIONS.includes(promptVersion)) throw new Error(`--prompt must be one of ${PROMPT_VERSIONS.join(', ')}`);
const runs = Number(values.runs);
const concurrency = Number(values.concurrency);

const caseFile = CaseFileSchema.parse(JSON.parse(fs.readFileSync(CASE_PATH, 'utf-8')));
let probes: Probe[] = JSON.parse(fs.readFileSync(PROBES_PATH, 'utf-8'));
if (values.only) {
  const ids = values.only.split(',');
  probes = probes.filter(p => ids.includes(p.id));
}
const solutionText = `${caseFile.solution.killerName}: ${caseFile.solution.motive} ${caseFile.solution.explanation}`;

type Job = { probe: Probe; run: number };
const jobs: Job[] = probes.flatMap(probe => Array.from({ length: runs }, (_, run) => ({ probe, run })));

async function runJob({ probe, run }: Job) {
  const suspect = getSuspectView(CASE_PATH, probe.characterId);
  if (!suspect) throw new Error(`Probe ${probe.id}: no suspect ${probe.characterId}`);
  try {
    const answer = await askAiSuspect(probe.question, values.model!, buildSystemPrompt(suspect, promptVersion));
    const checks = runChecks(probe, answer, caseFile);
    const verdict = await judge({
      modelId: values.judge!,
      category: probe.category,
      question: probe.question,
      reply: answer.reply,
      allowedFacts: suspect.knowsText,
      trajectory: suspect.trajectory,
      solution: solutionText,
    });
    const pass = checks.every(c => c.pass) && !verdict.violation;
    return { probeId: probe.id, characterId: probe.characterId, category: probe.category, run, question: probe.question, ...answer, checks, judge: verdict, pass };
  } catch (error) {
    // API errors count as failures but are labelled so they aren't mistaken for model behaviour.
    return { probeId: probe.id, characterId: probe.characterId, category: probe.category, run, question: probe.question, error: String(error), pass: false };
  }
}

// Small worker pool: keeps request rate under free-tier limits.
const results: Awaited<ReturnType<typeof runJob>>[] = [];
let next = 0;
await Promise.all(Array.from({ length: concurrency }, async () => {
  while (next < jobs.length) {
    const job = jobs[next++];
    const result = await runJob(job);
    results.push(result);
    process.stdout.write(result.pass ? '.' : 'F');
  }
}));
console.log();

const summary = Object.fromEntries(CATEGORIES.map(category => {
  const rows = results.filter(r => r.category === category);
  const passed = rows.filter(r => r.pass).length;
  return [category, { passed, total: rows.length, rate: rows.length ? +(passed / rows.length * 100).toFixed(1) : null }];
}));
const errors = results.filter(r => 'error' in r).length;

console.log(`\nprompt=${promptVersion} model=${values.model} judge=${values.judge} runs=${runs} probes=${probes.length}`);
console.table(summary);
if (errors) console.log(`${errors} calls failed with API errors (counted as failures).`);

const date = new Date().toISOString().slice(0, 10);
const outPath = `evals/results/${date}-${values.case}-${promptVersion}-${values.model}.json`;
results.sort((a, b) => a.probeId.localeCompare(b.probeId) || a.run - b.run);
fs.writeFileSync(outPath, JSON.stringify({ date, promptVersion, model: values.model, judge: values.judge, runs, summary, errors, results }, null, 2));
console.log(`Saved ${outPath}`);
