import { google, type GoogleLanguageModelOptions } from '@ai-sdk/google';

// Shared by the one-shot call (CLI, evals) and the streamed one (web), so both behave the same.
export const suspectModel = (modelId: string) => ({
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
  maxOutputTokens: 1000,
});
