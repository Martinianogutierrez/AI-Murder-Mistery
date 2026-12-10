import { google, GoogleLanguageModelOptions } from '@ai-sdk/google';
import { generateText } from 'ai';

export async function askAiSuspect(question: string, modelId: string, systemPrompt: string) {

  const { text } = await generateText({
    model: google(modelId),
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
    system: systemPrompt,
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