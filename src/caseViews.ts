import * as fs from 'fs';
import { CaseFile, CaseFileSchema, CaseTextSchema, PublicView, Solution, SuspectView } from './schemas'

// The case with every player-facing text in Spanish. Never feed it to the AI: prompts stay in English.
export function loadSpanishCase(filePath: string): CaseFile {
    const caseData = CaseFileSchema.parse(JSON.parse(fs.readFileSync(filePath, 'utf-8')));
    const es = CaseTextSchema.parse(JSON.parse(fs.readFileSync(filePath.replace('src/cases/', 'src/cases/es/'), 'utf-8')));
    return {
        ...caseData,
        ...es,
        facts: caseData.facts.map(f => ({ ...f, text: es.facts[f.id] ?? f.text })),
        characters: caseData.characters.map(c => ({ ...c, ...es.characters[c.id] })),
        solution: { ...caseData.solution, ...es.solution },
    };
}

export function getPublicView(filePath: string): PublicView  {
    const caseData = loadSpanishCase(filePath);

    const publicData = {
        title: caseData.title,
        context: caseData.context,
        setting: caseData.setting,
        victim: caseData.victim,
        timeOfDeath: caseData.timeOfDeath,
        dateOfDeath: caseData.dateOfDeath,
        method: caseData.method,
        evidence: caseData.evidence,
        characters: caseData.characters.map(c => ({name: c.name, role: c.role, bio: c.publicBio, id: c.id})),
    }

    return publicData;
}

export function getSuspectView(filePath: string, characterId: string) {
    const rawData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    
    // Check zod schema validation
    const parseResult = CaseFileSchema.safeParse(rawData);
    if (!parseResult.success) {
        console.error(" Schema Validation Failed:", parseResult.error.format());
        return ;
    }

    // Extract character data by id
    const caseData = parseResult.data;
    const character = caseData.characters.find(c => c.id === characterId);
    if (!character) {
        console.error(`Character with ID ${characterId} not found.`);
        return;
    }

    const suspectData = {
        id: character.id,
        name: character.name,
        role: character.role,
        publicBio: character.publicBio,
        persona: character.persona,
        knows: character.knows,
        knowsText: character.knows
            .map(factId => caseData.facts.find(fact => fact.id === factId))
            .filter((fact): fact is NonNullable<typeof fact> => fact !== undefined)
            .map(fact => `In ${fact.date} at ${fact.time} ${fact.text}`),
        trajectory: character.trajectory,
        isKiller: character.isKiller,
    };
    
    return suspectData;
}

export function getSolution(filePath: string): Solution {
    const caseData = loadSpanishCase(filePath);

    const solution = {
        killerId: caseData.solution.killerId,
        killerName: caseData.solution.killerName,
        motive: caseData.solution.motive,
        explanation: caseData.solution.explanation,
    }

    return solution;

}

