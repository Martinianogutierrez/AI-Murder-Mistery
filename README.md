# AI Murder Mystery

A detective game for the browser where every suspect is played by an AI. There are no scripted dialogue trees: you ask questions in your own words, and each suspect answers with their own memories, secrets and reasons to lie.

![The title screen artwork](public/images/scenes/title.png)

## The case: *The Last Sitting*

London, 1938. Sixteen years ago the painter Ambrose Carrow was poisoned at his house on the Devon coast. His wife Catherine was convicted and died in prison. Now their daughter has received a letter her mother left behind: *"I am innocent."*

Five people were there that day, and all five will talk to you.

## How to play

1. **Start a new game and read the case file.** It covers the victim, the evidence and the suspects. You can reopen it from the room at any time.
2. **Question the suspects.** Click someone in the room and type anything you like. Press `Esc` to step back.
3. **Check your notebook.** Clues are written down for you when a suspect reveals them.
4. **Make your accusation.** Click **Accuse**, choose a suspect and learn the truth.

You have **30 questions** shared across all five suspects, and **one accusation**. Compare what people say: some remember wrongly, and someone is hiding something.

Progress is saved, so you can close the tab and choose **Continue** later in the same browser.

## For developers

Built with Next.js, React, TypeScript, SQLite (through Drizzle ORM) and Google Gemini (through the AI SDK).

### Requirements

- Node.js 20.9 or newer
- A Gemini API key, which you can create in [Google AI Studio](https://aistudio.google.com/apikey)

### Getting started

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/Martinianogutierrez/AI-Murder-Mistery.git
   cd AI-Murder-Mistery
   npm install
   ```

2. Create a `.env` file in the project root with your API key:

   ```bash
   GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
   ```

3. Create the local database (`game.db`):

   ```bash
   npm run db:push
   ```

4. Start the game:

   ```bash
   npm run dev
   ```

5. Open <http://localhost:3000>.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Serve the production build |
| `npm run game` | Play a simpler version in the terminal |
| `npm run db:push` | Create the database or apply schema changes |
| `npm run check` | Check types |
| `npm run verify` | Validate the case files in `src/cases/` |
| `npm run test:stream` | Test the parsing of streamed replies |
| `npm run test:api` | Test the API. Needs a running server and makes a real model call |
| `npm run evals` | Measure whether suspects stay in character and keep their secrets. Makes many model calls |
| `npm run evals:selftest` | Test the eval checks without calling a model |
| `npm run images` | Generate missing artwork. Needs `GOOGLE_INTERFACE_NANO_BANANA_3_API_KEY` in `.env` |

### Project structure

| Path | Contents |
| --- | --- |
| `app/` | Pages and API routes |
| `components/` | Game screens and interface |
| `src/` | Game logic, suspect prompts and case files |
| `db/` | Database schema and connection |
| `config/` | Scene layout and image prompts |
| `evals/` | Tests of suspect behaviour |
| `tests/` | API and streaming tests |

The active case, the model and the question limit are set in [`app/api/games/game.ts`](app/api/games/game.ts). The case format is described in [`src/schemas.ts`](src/schemas.ts), and design choices are recorded in [`DECISIONS.md`](DECISIONS.md).

> **Spoiler warning:** the files in `src/cases/` contain the solution, and `DECISIONS.md` hints at it.
