import { parsePartialJson, streamText, type ModelMessage } from 'ai';
import { parseSuspectReply, type SuspectReply } from './askAiSuspect';
import { suspectModel } from './suspectModel';

// The reply text visible so far in unfinished model output, or '' when it is not (yet) our JSON.
export async function partialReply(raw: string): Promise<string> {
  const json = raw.trimStart().replace(/^```(?:json)?\s*/i, '');
  if (!json.startsWith('{')) return '';
  const { value } = await parsePartialJson(json);
  const reply = (value as { reply?: unknown } | undefined)?.reply;
  return typeof reply === 'string' ? reply : '';
}

// Same call as askAiSuspect, but hands out the reply (never factsUsed) as it arrives.
export async function streamAiSuspect(
  question: string,
  modelId: string,
  systemPrompt: string,
  history: ModelMessage[],
  onDelta: (delta: string) => void,
): Promise<SuspectReply> {
  let failure: unknown;
  const { textStream } = streamText({
    ...suspectModel(modelId),
    system: systemPrompt,
    messages: [...history, { role: 'user', content: question }],
    // streamText does not throw on its own: it ends the stream early instead.
    onError: ({ error }) => { failure = error; },
  });

  let raw = '';
  let sent = '';
  for await (const chunk of textStream) {
    raw += chunk;
    const reply = await partialReply(raw);
    if (reply.length > sent.length && reply.startsWith(sent)) {
      onDelta(reply.slice(sent.length));
      sent = reply;
    }
  }
  if (failure) throw failure;
  return parseSuspectReply(raw);
}
