import * as fs from 'fs';
import { CaseFileSchema, CaseTextSchema } from './schemas';

function verifyCase(filePath: string) {
  const rawData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  
  // 1. Validate Zod Schema
  const parseResult = CaseFileSchema.safeParse(rawData);
  if (!parseResult.success) {
    console.error(" Schema Validation Failed:", parseResult.error.format());
    process.exitCode = 1;
    return;
  }
  
  const caseData = parseResult.data;
  console.log(`\nChecking Case: "${caseData.title}"...`);

  const factIds = new Set(caseData.facts.map((f) => f.id));
  const charIds = new Set(caseData.characters.map((c) => c.id));
  const errors: string[] = [];

  // 2. Fact Integrity: Check if suspects reference non-existent facts
  caseData.characters.forEach((character) => {
    character.knows.forEach((factId) => {
      if (!factIds.has(factId)) {
        errors.push(`Character ${character.name} references non-existent fact ID: ${factId}`);
      }
    });

    // 3. Trajectory Integrity: every character needs a non-empty day path
    if (!character.trajectory.trim()) {
      errors.push(`Character ${character.name} has empty trajectory`);
    }
  });

  // 4. Killer Check
  const killers = caseData.characters.filter((c) => c.isKiller);
  if (killers.length !== 1) {
    errors.push(`Expected exactly 1 killer, found ${killers.length}`);
  } else if (killers[0].id !== caseData.solution.killerId) {
    errors.push(`Killer mismatch: character flag is ${killers[0].id}, solution says ${caseData.solution.killerId}`);
  }

  // 5. Solution killerId must point at a real character
  if (!charIds.has(caseData.solution.killerId)) {
    errors.push(`Solution killerId references non-existent character: ${caseData.solution.killerId}`);
  }

  // 6. Every clue must be obtainable from at least one character
  const known = new Set(caseData.characters.flatMap((c) => c.knows));
  caseData.facts.filter((f) => f.isClue && !known.has(f.id)).forEach((f) => {
    console.warn(`  Warning: clue ${f.id} is known by nobody`);
  });

  // 7. The Spanish text, when the case has one, must cover every clue and character
  const esPath = filePath.replace('src/cases/', 'src/cases/es/');
  if (fs.existsSync(esPath)) {
    const es = CaseTextSchema.parse(JSON.parse(fs.readFileSync(esPath, 'utf-8')));
    caseData.facts.filter((f) => f.isClue && !es.facts[f.id]).forEach((f) => errors.push(`Clue ${f.id} has no Spanish text`));
    caseData.characters.filter((c) => !es.characters[c.id]).forEach((c) => errors.push(`Character ${c.id} has no Spanish text`));
    if (es.evidence.length !== caseData.evidence.length) errors.push('Spanish evidence count differs');
  }

  // Final Verdict
  if (errors.length > 0) {
    process.exitCode = 1;
    console.error("Logical Errors Found:");
    errors.forEach((err) => console.error(`  - ${err}`));
  } else {
    console.log("Case file is valid, consistent, and logically sound!");
  }
}

for (const file of fs.readdirSync('src/cases')) {
  if (file.endsWith('.json')) verifyCase(`src/cases/${file}`);
}
