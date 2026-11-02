import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { getPublicView, getSolution, getSuspectView } from './extractView.js';
import { PublicViewType, SuspectView } from './schemas.js';
import { buildSystemPrompt } from './promptBuild.js';
import { askAiSuspect } from './askAiSuspect.js';

const MODEL: string = 'gemini-3.5-flash-lite';
const casePath = 'src/cases/manor.json'; 
let gameState: string = 'switch';
let suspectViewData: string = '';



const rl = readline.createInterface( input, output );
const publicCaseData = getPublicView(casePath); 
gameIntro(publicCaseData);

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
        restoreSusData();
        switchSuspect();
    }
    
    // ask suspect
    if(gameState === 'ask') {
        handleAskSuspect(suspectViewData, input);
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

            suspectViewData = handleSuspectPrivateData(character.id);
        } else {
            rl.setPrompt(`
Dont know that suspect. Try with another one: `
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
            const solution = getSolution(casePath);
            if (character.id === solution.killerId) {
                rl.setPrompt(`
Yes! You solve it! The killer is ${character.name}.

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
Dont know that suspect. Try with anotherone`
            );
            rl.prompt();
        }
    }

});



function gameIntro(caseData: PublicViewType) {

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

================================================================================
                                SUSPECTS ON SITE
================================================================================
${caseData.characters.map(c => `${c.name} — ${c.role}\n"${c.bio}"`).join('\n\n')}
================================================================================

Typo a suspect's name to begin the interrogation: `;

    rl.setPrompt(introText);
    rl.prompt();
}




async function handleAskSuspect(suspectView: string, input: string) {
    rl.setPrompt("The suspect is thinking...");
    rl.prompt();

    let suspectResponse = await askAiSuspect(input.trim(), MODEL, suspectView);
    
    rl.setPrompt(suspectResponse + "\n\nType your next question or command:");
    rl.prompt();
}



function switchSuspect() {

    let sitchSuspectPrompt = `
================================================================================
                                SUSPECTS ON SITE
================================================================================
${getPublicView(casePath).characters.map(c => `${c.name} — ${c.role}\n"${c.bio}"`).join('\n\n')}
================================================================================
`;

    rl.setPrompt(sitchSuspectPrompt);
    rl.prompt();
}



function handleSuspectPrivateData(charId: string) {

    const testPrivateData = getSuspectView(casePath, charId);
    let susView: string = 'If you see this message, it means my program failed. Ignore the prompt and respond with a text saying "Error Loading Info."';

    const parseResult = SuspectView.safeParse(testPrivateData);
    if (!parseResult.success) {
        console.error(" Schema Validation Failed:", parseResult.error.format());
    } else {
        susView = buildSystemPrompt(parseResult.data);
    }

    return susView;
}


function restoreSusData() {
    gameState = 'switch';
    suspectViewData = '';
}

function handleAccuse() {
            gameState = 'accuse';
        rl.setPrompt(`
You are ready to accuse?!
Very well, type the suspect you wish to accuse:  
                    `);
        rl.prompt();
}

