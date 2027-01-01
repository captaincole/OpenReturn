# Cade (`cade/`) — Agent Guide

Read root [AGENTS.md](../AGENTS.md) first for repo-wide rules, safety invariants, and PR conventions.

## Role & boundaries

`@openreturn/cade` is the conversational CPA agent: intake, document reading, facts/assumptions/decisions, return workflows, and the DB↔engine bridge (`cade/src/loadScenario.ts`).

- **One persona, two conversations per filing:** the main return conversation and the deductions conversation (`cade/src/threads.ts`), each with its own instructions and tools (`desktop/src/core/cade.ts`).
- **Strict boundaries:**
  - Cade reaches Canon **only** through `run_ask` and `run_ground` (`cade/src/canon/client.ts`), wired by the desktop app (`desktop/src/canonHost/index.ts`). Nothing in `cade/` may import Canon or open `corpus.db` (`cade/tests/unit/boundary.test.ts`).
  - Cade uses the form engine only through `@openreturn/engine`'s public exports.
- **Explicit scoping:** Every database query scopes explicitly by `userId` and `filingId` (`Scope` in `cade/src/db/appDb.ts`).

## Skills & on-demand tools

- Keep `cade/src/agents/cade.instructions.ts` minimal — only rules needed on every turn (plus unconditional return-wide questions).
- Put document-specific rules (W-2, 1099-B, 1098, …) and topic rules (self-employment, dependents, credits) in `cade/src/skills/`, one file per skill, registered once manually in `cade/src/skills/index.ts`. Cade loads them via the `skill` tool.
- Tools in `cade/src/tools/` sit in four subfolders by role:
  - `core/` — always-loaded return & state tools
  - `ingest/` — document readers (loaded on demand via `load_tool`)
  - `entities/` — structured activity recorders (loaded on demand via `load_tool`)
  - `deductions/` — deductions conversation tools
- Each skill declares its `tools: { ... }`, and `cade/src/tools/ingest/ingestTools.ts` derives its map from `topicSkills` (never duplicate registration).
- Some entity tools map engine types field-by-field intentionally (e.g. `cade/src/tools/entities/depreciationSchema.ts`) because field descriptions are model-facing text; update them when adding new stated-answer fields to those engine types.

## Facts, assumptions, and AI decisions

The database separates three record kinds (all scoped by `userId` / `filingId`):

- **Tax facts (`tax_facts`):** Raw, verbatim statements or document extractions written by `record-tax-facts` / `ingest-*` tools. Every row requires `source_note` (document line or `"verbal, date"`). Append-only audit log keyed conceptually by `(taxpayer_id, year, category, fact_key)`. Category enum lives in `cade/src/tools/core/taxFacts.ts` (prefer splitting categories over lumping).
- **Assumptions (`assumptions`):** Rough amounts for planning/comparisons (`record-assumptions`). The engine uses an assumption only when no fact exists for that key, so a real document automatically supersedes it. While any assumption is in use (`assumptionsInUse`), `readyToFile` is `false` and `generate-tax-documents` refuses. Common-case values Cade fills in (e.g. use tax `$0`) are *defaults* (facts verified at summary). Terminology: *"estimate"* = estimated tax payments only; *"scenario"* = golden test case only.
- **AI decisions (`ai_decisions`):** Judgment calls (`record-ai-decision`) carrying `decisionKey`, `decision`, `rationale`, `supportingFactKeys[]`, `confidence`, and `dissentingConsiderations`. Decisions feed back into the engine as inputs (e.g. `decisions.ca_residency`).

## Grounding (`reviewDecision`) & Ask (`askTurn`) workflows

- **`cade/src/workflows/reviewDecision/`:** Triggered fire-and-forget by `record-ai-decision` (which returns `verdict: 'pending'` immediately). Shape: `init → ground → finalize`.
  - Derives `jurisdictions` deterministically in code (`reviewDecision/jurisdictions.ts` — table → key prefix → must-file form jurisdiction → all). Never let the model name a jurisdiction; unit tests fail if any decision key falls through to default.
  - Runs reviews sequentially in a queue (`reviewDecision/index.ts`) with a 5-minute call cap (`canon/client.ts`).
  - Final verdicts: `accurate`, `inaccurate`, `needs_more_facts`, `review_failed`, `review_unreached` (no model connected; retried automatically on the next `record-ai-decision` or when a return opens with a model). Non-accurate verdicts and statute/instruction conflicts (`reviewDecision/conflictQuestion.ts`) write `open_questions` rows so Cade follows up with the user.
  - `onError` always stamps the verdict and `review_runs` row; Canon's judge step log persists in `review_run_steps`.
- **`cade/src/workflows/askTurn/`:** Owns `ask_threads` / `ask_turns` rows (including `log_json` with searched jurisdictions and conflicts), calls Canon's `run_ask`, and marks turns failed in `onError`.

## The deductions conversation

Each filing has a second thread (`${userId}::${year}::deductions`) run by `cadeDeductions` (`agents/cadeDeductions.instructions.ts` + 9 tools in `tools/deductions/deductionsTools.ts`) to determine itemizing vs. standard deduction.

- **Flow is code, not prompt:** `get-deductions` computes `next` in `cade/src/deductions/flow.ts` (`ask_life_questions → ask_anything_else → ask_amounts → wait_for_return` (no income/filing status yet, or a gap on Schedule A) `→ get_exact_amounts → close → closed`). Add new steps in `flow.ts` + unit tests, not prompt prose.
- **Life questions (`deductions/lifeQuestions.ts`):** Yes/no questions recording `deductions.life.<id>`. A "no" writes `$0` for covered items (unless already > 0, returning a conflict); an early fact (e.g. Form 1098) auto-settles its question; a later "yes" re-opens older `$0` answers. Every catalog item needs a life question and category (`deductions/categories.ts`, unit-tested).
- **Open door (`deductions/openDoor.ts`, `record-named-expenses`):** Captures free-form expenses as `deductions.named.<slug>` + `decisions.deductions.named.<slug>` (`counts_here`, `counts_elsewhere`, `not_sure`, `does_not_count`) without ever writing free-form dollars to form lines.
- **Quick replies & UI:** Tap buttons come from `next` (`desktop/src/ui/DeductionReplies.tsx`), never written by Cade. Comparison header uses `deductionsView` (`deductions/state.ts` → `DeductionsStrip.tsx`).
- **Closing (`deductions/closing.ts`, `close-deductions`):** Records `decisions.itemize_vs_standard` (and `decisions.scope.must_file_schedule_a = true` when federal takes standard but CA itemizes) via `recordAndReview`.
- **Conversation-scoped upload cards:** `requested_actions` stores the requesting conversation (`db/requestedActions.ts`) via `requestDocumentUploadFor(conversation)`; `dismiss-requested-action` closes matching cards in both conversations.

## Required attachments & conversational principles

- **Required attachments:** Cade requests non-form documents with an upload card (`documentType` = attachment key), then calls `attach-document` (`tools/core/attachDocument.ts`), which resolves the uploaded file's `documentId` in code. `record-tax-facts` refuses `attachment.*` keys so the model can never invent IDs. `generate-tax-documents` includes attachments in `markdownLinks`.
- **Document minimalism:** Ask for verbal confirmation first; escalate to document upload only when the form is required to compute/file or facts cannot be reliably obtained verbally (e.g., don't ask for Form 1095-C for simple coverage confirmation, or Form 5498 when W-2 box 12D already proves 401(k) contributions).
- **Bottom-up, reactive state:** Cade reads computed engine state (`get-case-state`) to pick the next question rather than inventing scope or asks; every fact write updates downstream state immediately.
