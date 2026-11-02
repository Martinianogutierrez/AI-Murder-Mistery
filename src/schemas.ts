import { z } from 'zod';

export const Fact = z.object({
  id: z.string(),
  text: z.string(),
  date: z.iso.date(),
  time: z.iso.time(),
  isClue: z.boolean().default(false),
});

export const Character = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  publicBio: z.string(),
  persona: z.string(),
  knows: z.array(z.string()),
  trajectory: z.string().min(1),
  isKiller: z.boolean(),
});

export const CaseFile = z.object({
  id: z.string(),
  title: z.string(),
  context: z.string().max(1000),
  setting: z.string(),
  victim: z.object({ name: z.string(), description: z.string() }),
  timeOfDeath: z.iso.time(),
  dateOfDeath: z.iso.date(),
  method: z.string(),
  facts: z.array(Fact),
  characters: z.array(Character),
  solution: z.object({
    killerId: z.string(),
    motive: z.string(),
    explanation: z.string(),
  }),
});

export const PublicView = z.object({
  title: z.string(),
  context: z.string().max(1000),
  setting: z.string(),
  victim: z.object({ name: z.string(), description: z.string() }),
  timeOfDeath: z.iso.time(),
  dateOfDeath: z.iso.date(),
  method: z.string(),
  characters: z.array(z.object({ name: z.string(), role: z.string(), bio: z.string(), id: z.string() })),
});

export const SuspectView = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  publicBio: z.string(),
  persona: z.string(),
  knows: z.array(z.string()),
  knowsText: z.array(z.string()),
  trajectory: z.string().min(1),
  isKiller: z.boolean(),
});

export const Solution = z.object({
  killerId: z.string(),
  killerName: z.string(),
  motive: z.string(),
  explanation: z.string(),
})

export type CaseFileType = z.infer<typeof CaseFile>;
export type PublicViewType = z.infer<typeof PublicView>;
export type SuspectViewType = z.infer<typeof SuspectView>;
export type SolutionType = z.infer<typeof Solution>;
