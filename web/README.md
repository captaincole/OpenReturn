# web — the old web app (retired)

[← Back to the README](../README.md)

> **The web app is retired.** OpenReturn is a [desktop app](../desktop/README.md): use that. This folder gets no new features and will be removed. The rest of this page is for the work that removes it.

It is a Next.js 16 app (App Router) on port 3000, and it needs Cade (port 4111) and Canon (port 4112) next to it.

<p align="center">
  <img src="../static/screenshots/home.png" alt="The home page of the old web app: a greeting, the tax code search box, the 2025 return card and the 2026 estimated taxes card" width="880">
</p>

## Run

You need Node.js 24 or later. From the repo root:

```bash
npm install && npm --prefix web install
npm run dev:all            # writes the .env.development files; stop it with Ctrl-C
npm run corpus -- fetch    # the IRS and FTB library, about 500 MB
```

Set a model in both `cade/.env.development` and `canon/.env.development`. For Anthropic:

```bash
ANTHROPIC_API_KEY=sk-ant-...
```

For Ollama, after `ollama pull gemma4:31b`:

```bash
# cade/.env.development
CADE_MODEL=ollama/gemma4:31b
CADE_MODEL_URL=http://localhost:11434/v1

# canon/.env.development
JUDGE_MODEL=ollama/gemma4:31b
JUDGE_MODEL_URL=http://localhost:11434/v1
```

Then run `npm run dev:all` again and open http://localhost:3000. The first visit goes to `/setup`, where you create the local user.

| Command | What it does |
| --- | --- |
| `npm run dev:all` | Canon, Cade and the web app, for development |
| `npm run build:all`, then `npm run start:all` | The built servers, for an instance that other people reach |
| `npm run dev:web` | The web app only |
| `npm run doctor` | Checks your machine, configuration and model servers |
| `npm run reset` | Deletes the web app's data and keeps the library |
| `npm run test:unit` | The unit tests of the engine, Canon, Cade and the web app (`lib/*.test.ts`) |
| `npm run e2e`, `npm run e2e:madison` | The Playwright tests through the browser (see [e2e/README.md](e2e/README.md)) |

The env file is `.env.development` (see `.env.example`). `APP_DB_PATH` and `DOCUMENTS_PATH` must point at the same files as Cade's. For an instance behind Cloudflare Access, see `AUTH_MODE` there. The web app's data (`cade/.data/`) and the desktop app's data (`desktop/.data/`) are separate.

## Pages

| Route | What it shows |
| --- | --- |
| `/setup`, `/login` | First-run local user, then a password sign-in |
| `/notice` | First-visit notice on an instance behind Cloudflare Access (`AUTH_MODE=cloudflare-access`, see `.env.example`) |
| `/` | Home: tax returns, estimates, the tax code search box |
| `/r/[returnId]` | A return: chat with Cade, activity, forms, documents |
| `/r/[returnId]/deductions` | The return's deductions conversation: answers to tap, the documents Cade asks for there, and the itemize-or-standard summary |
| `/ask/[threadId]` | Ask Canon: cited answers and follow-up questions |
| `/library` | The reference documents the answers can cite |
| `/library/[docId]` | One HTML reference document (an FTB web page), opened at a cited section |

<p align="center">
  <img src="../static/screenshots/library.png" alt="The Reference Library: the federal IRS documents, each with its tax year, publication date, page and passage counts, and Open PDF and Source links" width="880">
</p>

## How it talks to Cade and Canon

- **The browser never calls Cade.** Calls to Cade go through `/api/agent/[...path]`, which checks the session cookie and forwards to `AGENT_INTERNAL_URL` (default `http://127.0.0.1:4111`).
- **The reference library comes from Canon.** `/api/canon/[...path]` (read-only, same cookie check) forwards to `CANON_INTERNAL_URL` (default `http://127.0.0.1:4112`).
- **Each proxy forwards only the routes on its list** (`lib/proxyRoutes.ts`) and answers 404 for any other route: Cade and Canon also serve Mastra's own routes. A new browser call needs a line there and in `lib/proxyRoutes.test.ts`.
- **Everything else reads `app.db` directly:** Server Components through `lib/serverDb.ts`, browser code through the other `/api/*` route handlers.
- **With `REDACT_IDS=1` on Cade, the conversation holds tokens** (`[SSN-1]`), and `lib/tokens.ts` puts the value in when the page draws the text. The values come from `/api/tokens`: an ID number with its last four characters only. A document in the history shows as its file name (`lib/documents.ts`).
- **Auth** is a `users` table and, by default, one user with one password (`lib/localAuth.ts`, `lib/userStore.ts`). `proxy.ts` checks only that the cookie exists; layouts and route handlers verify it with `getUserSession()`. The agent proxy names the session's user to Cade in the `x-openreturn-user-id` header.

## Inside

```
web/
├── app/          the pages above, and the /api/* route handlers
├── components/   AppShell, ChatPane, DeductionReplies, ActivityCard, PlanCard, TopBar, Markdown
├── lib/          localAuth, sessionToken, userStore, serverDb, api, ask, activity, chatMessages, chatSession, deductions, documents, mastraClient, proxyRoutes, tokens, uploads
├── e2e/          Playwright: drives web + Cade + Canon + a real model (e2e/README.md)
└── proxy.ts      the optimistic session-cookie gate
```

See the root `AGENTS.md` for the whole architecture.
