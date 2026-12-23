/*
 * Mastra-free Canon Pipelines:
 * 1. Ask The Tax Code (multi-turn context -> query formulate -> Rust corpus.db & optional law/*.db
 *    hybrid search -> grounded structured answer -> deterministic citation validation).
 * 2. Ground Decision (decision + facts -> jurisdiction derivation -> Rust corpus.db search ->
 *    structured risk/rule judge -> deterministic citation validation -> verdict + audit log in app.db).
 */

import { z } from "zod";
import type { CorpusLibrary, CorpusSearchHit, DesktopKernel, Jurisdiction } from "../kernel/types";
import type { FilingStore } from "./filingStore";
import { generateStructured, type ModelConfig } from "./llm";

export const askQueriesSchema = z.object({
  queries: z.array(z.string()).min(1).max(4),
});

export const citationSchema = z.object({
  blockId: z.string(),
  quote: z.string(),
  citation: z.string(),
});

export const askAnswerSchema = z.object({
  answer: z.string(),
  coverage: z.enum(["covered", "partial", "not_covered"]),
  citations: z.array(citationSchema).default([]),
  followUpQueries: z.array(z.string()).default([]),
});

export const groundVerdictSchema = z.object({
  verdict: z.enum(["supported", "flagged", "needs_more_facts"]),
  reason: z.string(),
  citations: z.array(citationSchema).default([]),
  followUpQuestion: z.string().nullable().default(null),
});

export type ValidatedCitation = z.infer<typeof citationSchema>;

export interface AskPipelineResult {
  answer: string;
  coverage: "covered" | "partial" | "not_covered";
  citations: ValidatedCitation[];
  droppedCitationCount: number;
  queriesUsed: string[];
  retrievedBlockCount: number;
  searchElapsedMs: number;
  durationMs: number;
}

export interface GroundDecisionResult {
  verdict: "supported" | "flagged" | "needs_more_facts";
  reason: string;
  citations: ValidatedCitation[];
  droppedCitationCount: number;
  jurisdictions: Jurisdiction[];
  reviewRunId: string;
  durationMs: number;
}

/** Derives jurisdictions deterministically from decision key (mirroring Cade's jurisdictions.ts). */
export function jurisdictionsForDecisionKey(decisionKey: string): Jurisdiction[] {
  const lower = decisionKey.toLowerCase();
  if (
    lower.includes(".ca.") ||
    lower.includes("540") ||
    lower.includes("ftb") ||
    lower.includes("california")
  ) {
    return ["CA"];
  }
  if (lower.includes("1040") || lower.includes("federal") || lower.includes("schedule_")) {
    return ["federal"];
  }
  return ["federal", "CA"];
}

/**
 * Deterministic grounding check mirroring canon/src/mastra/workflows/ask/validate.ts:
 * Drops any citation whose blockId was not actually retrieved in this run.
 */
export function validateAskCitations(
  citations: ValidatedCitation[],
  retrievedHits: CorpusSearchHit[],
): { valid: ValidatedCitation[]; dropped: number } {
  const byId = new Map(retrievedHits.map((hit) => [hit.blockId, hit]));
  const valid: ValidatedCitation[] = [];
  let dropped = 0;

  for (const cite of citations) {
    const block = byId.get(cite.blockId);
    if (!block) {
      dropped += 1;
      continue;
    }
    valid.push({
      blockId: block.blockId,
      quote: cite.quote,
      citation: block.citation,
    });
  }
  return { valid, dropped };
}

/** "1 query", "3 queries". */
function countOf(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export async function runAskTaxCode(args: {
  kernel: DesktopKernel;
  judgeModel: ModelConfig;
  question: string;
  jurisdictions?: Jurisdiction[];
  priorTurns?: Array<{ question: string; answer: string }>;
  includeLaw?: boolean;
  /** Called at the start of each step, with words for the person who waits. */
  onStage?: (stage: string) => void;
  signal?: AbortSignal;
}): Promise<AskPipelineResult> {
  const started = performance.now();
  const { kernel, judgeModel, question, jurisdictions, priorTurns = [], signal } = args;

  const priorContext =
    priorTurns.length > 0
      ? `Prior conversation:\n${priorTurns
          .slice(-4)
          .map((turn, i) => `Q${i + 1}: ${turn.question}\nA${i + 1}: ${turn.answer.slice(0, 500)}`)
          .join("\n\n")}\n\n`
      : "";

  /* 1. Formulate targeted search queries */
  args.onStage?.(`Writing search queries (${judgeModel.model})`);
  const formulated = await generateStructured({
    transport: kernel.llm,
    config: judgeModel,
    system:
      "You are Canon, a tax-code search query formulator. Produce 1-3 concise IRS/FTB noun-phrase search queries.",
    prompt: `${priorContext}Taxpayer question: ${question}`,
    schema: askQueriesSchema,
    signal,
  });

  const queriesUsed = Array.from(new Set([question, ...formulated.queries]));

  /* 2. Retrieve from native Rust corpus.db (and optionally law/*.db) */
  const hitMap = new Map<string, CorpusSearchHit>();
  let searchElapsedMs = 0;

  const collectFrom = async (library: CorpusLibrary, jFilter?: Jurisdiction[]) => {
    for (const query of queriesUsed) {
      try {
        const res = await kernel.corpus.search({
          query,
          library,
          jurisdictions: jFilter,
          limit: 6,
        });
        searchElapsedMs += res.elapsedMs;
        for (const hit of res.hits) {
          const prev = hitMap.get(hit.blockId);
          if (!prev || hit.score > prev.score) hitMap.set(hit.blockId, hit);
        }
      } catch {
        /* Law DB is optional; ignore if absent */
      }
    }
  };

  args.onStage?.(
    `Searching the IRS and FTB texts with ${countOf(queriesUsed.length, "query", "queries")}`,
  );
  await collectFrom("corpus", jurisdictions);

  if (args.includeLaw) {
    const active = jurisdictions ?? ["federal", "CA"];
    args.onStage?.("Searching the statutes");
    if (active.includes("federal")) await collectFrom("law:federal", ["federal"]);
    if (active.includes("CA")) await collectFrom("law:CA", ["CA"]);
  }

  const retrieved = Array.from(hitMap.values())
    .sort((left, right) => right.score - left.score)
    .slice(0, 14);

  /* 3. Answer grounded strictly in retrieved passages */
  const contextText = retrieved
    .map((hit) => `[${hit.blockId}] (${hit.citation})\n${hit.text.slice(0, 1200)}`)
    .join("\n\n---\n\n");

  args.onStage?.(
    `Reading ${countOf(retrieved.length, "passage", "passages")} and writing the answer (${judgeModel.model})`,
  );
  const draft = await generateStructured({
    transport: kernel.llm,
    config: judgeModel,
    system:
      "You are Canon, a tax attorney. Answer ONLY from the provided IRS/FTB/statute excerpts. Cite exact blockId values. If passages disagree, note the newer published authority. The screen shows the answer as Markdown: use a list for separate points and a table to compare amounts or cases.",
    prompt: `${priorContext}Question: ${question}\n\nRetrieved excerpts:\n${contextText || "(none)"}`,
    schema: askAnswerSchema,
    signal,
  });

  /* 4. Deterministic citation validation */
  args.onStage?.(
    `Checking ${countOf(draft.citations.length, "quote", "quotes")} against the texts`,
  );
  const { valid, dropped } = validateAskCitations(draft.citations, retrieved);

  return {
    answer: draft.answer,
    coverage: retrieved.length === 0 ? "not_covered" : draft.coverage,
    citations: valid,
    droppedCitationCount: dropped,
    queriesUsed,
    retrievedBlockCount: retrieved.length,
    searchElapsedMs: Math.round(searchElapsedMs * 10) / 10,
    durationMs: Math.round(performance.now() - started),
  };
}

/**
 * Mastra-free Canon Grounding Review for an AI Decision.
 * Runs gather -> structured rule judge -> deterministic citation check, and writes
 * the verdict + audit steps back to app.db (review_runs, review_run_steps, ai_decisions).
 */
export async function runGroundDecision(args: {
  kernel: DesktopKernel;
  store: FilingStore;
  judgeModel: ModelConfig;
  filingId: string;
  decisionId: string;
  decisionKey: string;
  decisionValue: unknown;
  rationale: string;
  supportingFactsSummary: string;
  signal?: AbortSignal;
}): Promise<GroundDecisionResult> {
  const started = performance.now();
  const jurisdictions = jurisdictionsForDecisionKey(args.decisionKey);
  const steps: Array<{
    iteration: number;
    stepKind: string;
    input: unknown;
    output: unknown;
    durationMs: number;
  }> = [];

  /* Step 1: Query formulation */
  const tFormulate = performance.now();
  const formulated = await generateStructured({
    transport: args.kernel.llm,
    config: args.judgeModel,
    system:
      "You are Canon's tax review query formulator. Given a CPA decision, write 1-3 concise IRS/FTB search queries to verify it.",
    prompt: `Decision key: ${args.decisionKey}\nDecision: ${JSON.stringify(args.decisionValue)}\nRationale: ${args.rationale}\nFacts:\n${args.supportingFactsSummary}`,
    schema: askQueriesSchema,
    signal: args.signal,
  });
  steps.push({
    iteration: 1,
    stepKind: "formulate",
    input: { decisionKey: args.decisionKey, jurisdictions },
    output: formulated,
    durationMs: performance.now() - tFormulate,
  });

  /* Step 2: Native Rust corpus retrieval */
  const tGather = performance.now();
  const hitMap = new Map<string, CorpusSearchHit>();
  for (const query of formulated.queries) {
    const res = await args.kernel.corpus.search({
      query,
      library: "corpus",
      jurisdictions,
      limit: 6,
    });
    for (const hit of res.hits) {
      const prev = hitMap.get(hit.blockId);
      if (!prev || hit.score > prev.score) hitMap.set(hit.blockId, hit);
    }
  }
  const retrieved = Array.from(hitMap.values())
    .sort((left, right) => right.score - left.score)
    .slice(0, 10);
  steps.push({
    iteration: 1,
    stepKind: "gather",
    input: { queries: formulated.queries, jurisdictions },
    output: { retrievedCount: retrieved.length, citations: retrieved.map((hit) => hit.citation) },
    durationMs: performance.now() - tGather,
  });

  /* Step 3: Rule judge */
  const tRule = performance.now();
  const evidence = retrieved
    .map((hit) => `[${hit.blockId}] (${hit.citation})\n${hit.text.slice(0, 1000)}`)
    .join("\n\n---\n\n");

  const judgment = await generateStructured({
    transport: args.kernel.llm,
    config: args.judgeModel,
    system:
      "You are Canon, a tax attorney auditing a CPA's filing decision against IRS/FTB instructions. Return verdict 'supported', 'flagged', or 'needs_more_facts' with exact blockId citations.",
    prompt: `Decision key: ${args.decisionKey}\nDecision: ${JSON.stringify(args.decisionValue)}\nRationale: ${args.rationale}\nFacts:\n${args.supportingFactsSummary}\n\nAuthority excerpts:\n${evidence || "(none)"}`,
    schema: groundVerdictSchema,
    signal: args.signal,
  });

  const { valid, dropped } = validateAskCitations(judgment.citations, retrieved);
  steps.push({
    iteration: 1,
    stepKind: "rule",
    input: { blockCount: retrieved.length },
    output: { verdict: judgment.verdict, reason: judgment.reason, citations: valid, dropped },
    durationMs: performance.now() - tRule,
  });

  const durationMs = Math.round(performance.now() - started);
  const reviewRunId = await args.store.saveReviewRun({
    filingId: args.filingId,
    decisionId: args.decisionId,
    status: "completed",
    finalVerdict: judgment.verdict,
    durationMs,
    steps,
  });

  await args.store.setDecisionVerdict(
    args.decisionId,
    judgment.verdict,
    judgment.reason,
    reviewRunId,
  );

  if (judgment.followUpQuestion && judgment.verdict !== "supported") {
    await args.store.addOpenQuestion(
      args.filingId,
      judgment.followUpQuestion,
      `Flagged by Canon review of ${args.decisionKey}: ${judgment.reason}`,
      args.decisionId,
    );
  }

  return {
    verdict: judgment.verdict,
    reason: judgment.reason,
    citations: valid,
    droppedCitationCount: dropped,
    jurisdictions,
    reviewRunId,
    durationMs,
  };
}
