import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { getPublicView, getSolution, getSuspectView } from './caseViews';
import { PublicView, SuspectViewSchema } from './schemas';
import { buildSystemPrompt } from './buildSystemPrompt';
import { askAiSuspect } from './askAiSuspect';

const MODEL_ID: string = 'gemini-3.5-flash-lite';
const CASE_PATH = 'src/cases/last-sitting.json'; 
type GameState = 'switch' | 'ask' | 'accuse';
let gameState: GameState = 'switch';
let suspectSystemPrompt: string = '';



const rl = readline.createInterface( input, output );
const publicCaseData = getPublicView(CASE_PATH); 
showIntro(publicCaseData);

rl.on('line', (input: string) => {

    input = input.trim();

    // exit 
    if(input === '/quit') {
        rl.close();
    }

    // change to accuse
    if(input === '/accuse') {
        handleAccuse();
    }

    // change to switch
    if(input === '/switch') {
        resetSuspect();
        showSuspectList();
    }
    
    // ask suspect
    if(gameState === 'ask') {
        handleAskSuspect(suspectSystemPrompt, input);
    }

    // choose suspect 
    if(gameState === 'switch') {
        let character = publicCaseData.characters.find(
            character => character.name.toLocaleLowerCase().trim() === input.toLocaleLowerCase()
        );
        if (character) {
            gameState = 'ask';

            rl.setPrompt(`
You are now interrogating ${character.name}. 
Type /switch to change suspects or /accuse to submit your final verdict.
Type your question: `);
            rl.prompt();

            suspectSystemPrompt = loadSuspectPrompt(character.id);
        } else {
            rl.setPrompt(`
Don't know that suspect. Try with another one: `
            );
            rl.prompt();
        }
    }

        // accuse suspect
    if(gameState === 'accuse') {
        let character = publicCaseData.characters.find(
            character => character.name.toLocaleLowerCase().trim() === input.toLocaleLowerCase()
        );
        if (character) {
            const solution = getSolution(CASE_PATH);
            if (character.id === solution.killerId) {
                rl.setPrompt(`
Yes! You solved it! The killer is ${character.name}.

Explanation: ${solution.explanation}
Motive: ${solution.motive}`
                );
                rl.prompt();
            } else {
                rl.setPrompt(`
No, ${character.name} is not the killer.
The killer is ${solution.killerName}.

Explanation: ${solution.explanation}
Motive: ${solution.motive}
                `);
                rl.prompt();
            }
        } else {
            rl.setPrompt(`
Don't know that suspect. Try with another one`
            );
            rl.prompt();
        }
    }

});



function showIntro(caseData: PublicView) {

    let introText = `
Welcome, Detective. A murder has been committed, and the suspects are waiting.

                        --- HOW TO PLAY ---
1. Review the Case Briefing and Suspect List below to get your bearings.
2. Enter a suspect's name to start questioning them in real-time.
3. Cross-reference their responses, trajectories, and known facts to spot 
contradictions and uncover the truth.
4. Available commands during interrogation:
- /switch  : Return to the suspect selection menu.
- /accuse  : Submit your final verdict when you're ready to name the killer.
- /quit    : Terminate the interrogation session and exit.

================================================================================
                                CASE BRIEFING
================================================================================
Title        : ${caseData.title}
Victim       : ${caseData.victim.name} (${caseData.victim.description})
Date & Time  : ${caseData.dateOfDeath} at ${caseData.timeOfDeath}
Location     : ${caseData.setting}
Cause        : ${caseData.method}

${caseData.context}

${caseData.evidence.map(e => `- ${e}`).join('\n')}

================================================================================
                                SUSPECTS ON SITE
================================================================================
${caseData.characters.map(c => `${c.name} — ${c.role}\n"${c.bio}"`).join('\n\n')}
================================================================================

Type a suspect's name to begin the interrogation: `;

    rl.setPrompt(introText);
    rl.prompt();
}




async function handleAskSuspect(systemPrompt: string, input: string) {
    rl.setPrompt("The suspect is thinking...");
    rl.prompt();

    let { reply: suspectResponse } = await askAiSuspect(input.trim(), MODEL_ID, systemPrompt);
    
    rl.setPrompt(suspectResponse + "\n\nType your next question or command:");
    rl.prompt();
}



function showSuspectList() {

    let suspectListText = `
================================================================================
                                SUSPECTS ON SITE
================================================================================
${getPublicView(CASE_PATH).characters.map(c => `${c.name} — ${c.role}\n"${c.bio}"`).join('\n\n')}
================================================================================
`;

    rl.setPrompt(suspectListText);
    rl.prompt();
}



function loadSuspectPrompt(characterId: string) {

    const suspectData = getSuspectView(CASE_PATH, characterId);
    let systemPrompt: string = 'If you see this message, it means my program failed. Ignore the prompt and respond with a text saying "Error Loading Info."';

    const parseResult = SuspectViewSchema.safeParse(suspectData);
    if (!parseResult.success) {
        console.error(" Schema Validation Failed:", parseResult.error.format());
    } else {
        systemPrompt = buildSystemPrompt(parseResult.data);
    }

    return systemPrompt;
}


function resetSuspect() {
    gameState = 'switch';
    suspectSystemPrompt = '';
}

function handleAccuse() {
            gameState = 'accuse';
        rl.setPrompt(`
You are ready to accuse?!
Very well, type the suspect you wish to accuse:  
                    `);
        rl.prompt();
}

