import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const createdAt = () => integer({ mode: 'timestamp' }).notNull().$defaultFn(() => new Date());
const gameId = () => text().notNull().references(() => games.id);

export const games = sqliteTable('games', {
  id: text().primaryKey(),
  caseId: text().notNull(),
  status: text({ enum: ['in_progress', 'won', 'lost'] }).notNull().default('in_progress'),
  questionsUsed: integer().notNull().default(0),
  // Nullable on purpose: drizzle-kit push would empty the table to add a NOT NULL column.
  caseFileSeen: integer({ mode: 'boolean' }),
  createdAt: createdAt(),
});

export const messages = sqliteTable('messages', {
  id: integer().primaryKey({ autoIncrement: true }),
  gameId: gameId(),
  characterId: text().notNull(),
  role: text({ enum: ['user', 'assistant'] }).notNull(),
  content: text().notNull(),
  factsUsed: text({ mode: 'json' }).$type<string[]>().notNull().default([]),
  createdAt: createdAt(),
});

export const discoveredFacts = sqliteTable('discovered_facts', {
  gameId: gameId(),
  factId: text().notNull(),
}, (t) => [primaryKey({ columns: [t.gameId, t.factId] })]);

export const accusations = sqliteTable('accusations', {
  id: integer().primaryKey({ autoIncrement: true }),
  gameId: gameId(),
  characterId: text().notNull(),
  correct: integer({ mode: 'boolean' }).notNull(),
  createdAt: createdAt(),
});
