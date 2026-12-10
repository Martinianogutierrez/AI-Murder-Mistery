import { google, GoogleLanguageModelOptions } from '@ai-sdk/google';
import { generateText, type ModelMessage } from 'ai';

export async function askAiSuspect(question: string, modelId: string, systemPrompt: string, history: ModelMessage[] = []): Promise<SuspectReply> {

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
    messages: [...history, { role: 'user', content: question }],
    maxOutputTokens: 1000,
  })

  return parseSuspectReply(text);
}

export type SuspectReply = { reply: string; factsUsed: string[] };

// Model is asked for {"reply", "factsUsed"} JSON, sometimes wrapped in a code fence.
export function parseSuspectReply(text: string): SuspectReply {
  try {
    const jsonText = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)?.[1] ?? text;
    const parsed = JSON.parse(jsonText.trim());
    if (typeof parsed.reply === 'string') {
      const factsUsed = Array.isArray(parsed.factsUsed) ? parsed.factsUsed.filter((f: unknown) => typeof f === 'string') : [];
      return { reply: parsed.reply, factsUsed };
    }
  } catch {
    // not JSON: fall through and treat the whole text as the reply
  }
  return { reply: text, factsUsed: [] };
}
