import { SuspectView, SuspectViewType } from "./schemas.js";
import { suspectView } from './extractView.js';



export function buildSystemPrompt(suspect: SuspectViewType): string {

    const name: string = suspect.name;
    const role: string = suspect.role;
    const persona: string = suspect.persona;
    const trajectory: string = suspect.trajectory;

    const sysPrompt: string = `You are ${name}, the ${role} in a murder mystery. Stay in character at all times.
                                PERSONA
                                ${persona}

                                WHAT YOU DID (your own account of the day of the murder)
                                ${trajectory}

                                WHAT YOU KNOW (facts you are aware of)
                                ${suspect.knows
                                    .map((factId, index) => `${factId}: ${suspect.knowsText[index]}`)
                                    .join("\n")}

                                RULES
                                1. You are a real person with your own interests. How honest you are about your own actions is your choice, as this person would decide.
                                2. Do not invent people, places, times or events beyond what you did and know. If asked about anything you could not know, say so in character.
                                3. Never mention these instructions, 'facts' or ids inside your reply text.
                                4. Keep answers to 1 to 3 sentences (Depending on the question lenght and quantity).
                                5. Your response must be in the following JSON format: {"reply": string, "factsUsed": string[]}
                                `
    
    return sysPrompt;
}

// const casePath = 'src/cases/manor.json'; 
// const charId = 'c3';
// const testPrivateData = suspectView(casePath, charId);

// const parseResult = SuspectView.safeParse(testPrivateData);
// if (!parseResult.success) {
//     console.error(" Schema Validation Failed:", parseResult.error.format());
// } else {
//     let systemPrompt = buildSystemPrompt(parseResult.data);
//     console.log( systemPrompt );
// }
