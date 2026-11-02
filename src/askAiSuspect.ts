import { google, GoogleLanguageModelOptions } from '@ai-sdk/google';
import { generateText } from 'ai';
import { SuspectView } from './schemas.js';
import { suspectView } from './extractView.js';
import { buildSystemPrompt } from './promptBuild.js';

export async function askAiSuspect(question: string, model: string, susView: string) {

  const { text } = await generateText({
    model: google(model),
    providerOptions: {
      google: {
        thinkingConfig: {
          thinkingLevel: 'low',
          includeThoughts: false
        },
        safetySettings: [
          {
            category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
          },
        ],
      } satisfies GoogleLanguageModelOptions,
    },
    system: susView,
    prompt: question,
  })

  try {
    const jsonText = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)?.[1] ?? text;
    const reply = JSON.parse(jsonText.trim());

    if (typeof reply.reply === 'string') {
      return reply.reply;
    }
  } catch {
    return text;
  }


}