// One-off: npm run images [-- --only <text in path>] [--force]
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { IMAGE_JOBS, type ImageJob } from '../config/image-prompts';

const MODEL = 'gemini-nano-banana-3';
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const OUT = 'public/images';

const { values } = parseArgs({ options: { only: { type: 'string' }, force: { type: 'boolean' } } });
const key = process.env.GOOGLE_INTERFACE_NANO_BANANA_3_API_KEY;
if (!key) throw new Error('GOOGLE_INTERFACE_NANO_BANANA_3_API_KEY is not set');

async function generate(job: ImageJob): Promise<Buffer> {
  const input: object[] = [{ type: 'text', text: job.prompt }];
  if (job.reference) {
    const data = fs.readFileSync(path.join(OUT, job.reference)).toString('base64');
    input.push({ type: 'image', mime_type: 'image/png', data });
  }
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'x-goog-api-key': key!, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' },
    body: JSON.stringify({
      model: MODEL,
      input,
      response_format: {
        type: 'image',
        mime_type: 'image/png',
        background: job.transparent ? 'transparent' : 'opaque',
        aspect_ratio: job.aspect,
        image_size: '2K',
      },
    }),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 500)}`);

  type Step = { type: string; content?: { type: string; data?: string }[] };
  const body = (await res.json()) as { steps?: Step[] };
  const image = body.steps
    ?.filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? [])
    .find((c) => c.type === 'image');
  if (!image?.data) throw new Error('No image in the response');
  return Buffer.from(image.data, 'base64');
}

for (const job of IMAGE_JOBS) {
  const file = path.join(OUT, job.path);
  if (values.only && !job.path.includes(values.only)) continue;
  if (fs.existsSync(file) && !values.force) continue;
  try {
    const data = await generate(job);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    console.log(`saved ${file} (${Math.round(data.length / 1024)} KB)`);
  } catch (error) {
    process.exitCode = 1;
    console.error(`failed ${job.path}: ${error instanceof Error ? error.message : error}`);
  }
}
