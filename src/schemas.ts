import { z } from 'zod';

export const FactSchema = z.object({
  id: z.string(),
  text: z.string(),
  date: z.iso.date(),
  time: z.iso.time(),
  isClue: z.boolean().default(false),
  // Words that reveal this fact; evals fail if a suspect who doesn't know it says them.
  keywords: z.array(z.string()).default([]),
});

export const CharacterSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  publicBio: z.string(),
  persona: z.string(),
  knows: z.array(z.string()),
  trajectory: z.string().min(1),
  isKiller: z.boolean(),
});

export const CaseFileSchema = z.object({
  id: z.string(),
  title: z.string(),
  context: z.string().max(1000),
  setting: z.string(),
  victim: z.object({ name: z.string(), description: z.string() }),
  timeOfDeath: z.iso.time(),
  dateOfDeath: z.iso.date(),
  method: z.string(),
  evidence: z.array(z.string()).default([]),
  facts: z.array(FactSchema),
  characters: z.array(CharacterSchema),
  solution: z.object({
    killerId: z.string(),
    killerName: z.string(),
    motive: z.string(),
    explanation: z.string(),
  }),
});

// Spanish text shown to the player, keyed by id. The case file itself stays in English for the AI.
export const CaseTextSchema = CaseFileSchema.pick({
  title: true, context: true, setting: true, victim: true, method: true, evidence: true,
}).extend({
  facts: z.record(z.string(), z.string()),
  characters: z.record(z.string(), CharacterSchema.pick({ role: true, publicBio: true })),
  solution: CaseFileSchema.shape.solution.pick({ motive: true, explanation: true }),
});

export const PublicViewSchema = z.object({
  title: z.string(),
  context: z.string().max(1000),
  setting: z.string(),
  victim: z.object({ name: z.string(), description: z.string() }),
  timeOfDeath: z.iso.time(),
  dateOfDeath: z.iso.date(),
  method: z.string(),
  evidence: z.array(z.string()).default([]),
  characters: z.array(z.object({ name: z.string(), role: z.string(), bio: z.string(), id: z.string() })),
});

export const SuspectViewSchema = z.object({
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

export const SolutionSchema = z.object({
  killerId: z.string(),
  killerName: z.string(),
  motive: z.string(),
  explanation: z.string(),
})

export type CaseFile = z.infer<typeof CaseFileSchema>;
export type PublicView = z.infer<typeof PublicViewSchema>;
export type SuspectView = z.infer<typeof SuspectViewSchema>;
export type Solution = z.infer<typeof SolutionSchema>;
