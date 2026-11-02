import { stdin } from "process";

/**
 * Reads standard input one line at a time.
 */
export async function* readLines(
  input: NodeJS.ReadableStream = stdin,
): AsyncGenerator<string> {
  let buffer = "";

  for await (const chunk of input) {
    buffer += String(chunk);
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      yield line;
    }
  }

  if (buffer.length > 0) {
    yield buffer;
  }
}
