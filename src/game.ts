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
Estás interrogando a ${character.name}.
Escribe /switch para cambiar de sospechoso o /accuse para dar tu veredicto.
Escribe tu pregunta: `);
            rl.prompt();

            suspectSystemPrompt = loadSuspectPrompt(character.id);
        } else {
            rl.setPrompt(`
No conozco a ese sospechoso. Prueba con otro: `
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
¡Sí! ¡Lo resolviste! La culpa es de ${character.name}.

Explicación: ${solution.explanation}
Móvil: ${solution.motive}`
                );
                rl.prompt();
            } else {
                rl.setPrompt(`
No, la culpa no es de ${character.name}.
Es de ${solution.killerName}.

Explicación: ${solution.explanation}
Móvil: ${solution.motive}
                `);
                rl.prompt();
            }
        } else {
            rl.setPrompt(`
No conozco a ese sospechoso. Prueba con otro`
            );
            rl.prompt();
        }
    }

});



function showIntro(caseData: PublicView) {

    let introText = `
Te damos la bienvenida, detective. Se ha cometido un asesinato y los sospechosos esperan.

                        --- CÓMO JUGAR ---
1. Lee el resumen del caso y la lista de sospechosos para orientarte.
2. Escribe el nombre de un sospechoso para empezar a interrogarlo.
3. Contrasta sus respuestas y los hechos conocidos para detectar
contradicciones y descubrir la verdad.
4. Comandos disponibles durante el interrogatorio:
- /switch  : Volver a la selección de sospechosos.
- /accuse  : Dar tu veredicto cuando quieras nombrar al asesino.
- /quit    : Terminar el interrogatorio y salir.

================================================================================
                                RESUMEN DEL CASO
================================================================================
Título       : ${caseData.title}
Víctima      : ${caseData.victim.name} (${caseData.victim.description})
Fecha y hora : ${caseData.dateOfDeath} a las ${caseData.timeOfDeath}
Lugar        : ${caseData.setting}
Causa        : ${caseData.method}

${caseData.context}

${caseData.evidence.map(e => `- ${e}`).join('\n')}

================================================================================
                                SOSPECHOSOS
================================================================================
${caseData.characters.map(c => `${c.name} — ${c.role}\n"${c.bio}"`).join('\n\n')}
================================================================================

Escribe el nombre de un sospechoso para empezar el interrogatorio: `;

    rl.setPrompt(introText);
    rl.prompt();
}




async function handleAskSuspect(systemPrompt: string, input: string) {
    rl.setPrompt("El sospechoso está pensando...");
    rl.prompt();

    let { reply: suspectResponse } = await askAiSuspect(input.trim(), MODEL_ID, systemPrompt);
    
    rl.setPrompt(suspectResponse + "\n\nEscribe tu próxima pregunta o un comando:");
    rl.prompt();
}



function showSuspectList() {

    let suspectListText = `
================================================================================
                                SOSPECHOSOS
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
¿Quieres hacer tu acusación?
Muy bien, escribe el nombre del sospechoso:  
                    `);
        rl.prompt();
}

