/*
 * Canon's own workflows in the desktop: the real prompts, search SQL, schemas and citation
 * checks, over a small library and a scripted judge.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  enqueueReview,
  retryUnreachedReviews,
} from "../../../../cade/src/workflows/reviewDecision";
import { askAnswerSchema } from "../../../../canon/src/workflows/ask/judges/askAnswerer";
import { askQueriesSchema } from "../../../../canon/src/workflows/ask/judges/askQueryFormulator";
import {
  riskAssessmentSchema,
  ruleStructuredOutputSchema,
} from "../../../../canon/src/workflows/ground/schemas";
import { connectCanon } from "../../../src/canonHost";
import { askQuestion, readAskThread } from "../../../src/core/askTurn";
import { cadeAgent, connectCade } from "../../../src/core/cade";
import { FilingStore } from "../../../src/core/filingStore";
import { ThreadMemoryStore } from "../../../src/core/memory";
import { outputFormatSchema } from "../../../src/core/outputFormat";
import { createSqliteKernel, type LibraryPassage } from "../support/sqliteKernel";

const MODEL = { provider: "anthropic" as const, model: "claude-haiku-5-5" };

const IRS: LibraryPassage = {
  blockId: "irs-1040-inst-2025::sec::standard-deduction::b01",
  publisher: "IRS",
  title: "2025 Form 1040 Instructions",
  text: "For 2025, the standard deduction for single filers is $15,750.",
};
const FTB: LibraryPassage = {
  blockId: "ca-540-inst-2025::sec::who-must-file::b01",
  publisher: "FTB",
  title: "2025 Form 540 Booklet",
  text: "Full-year California residents with income above the threshold must file Form 540.",
};

/* The judge's answers by the property that names each schema; the requests it saw. */
function scriptedJudge(answers: Record<string, unknown>) {
  const requests: { system: string; messages: { content: string }[] }[] = [];
  const onJsonRequest = async (request: { url: string; body: string }) => {
    if (request.url.includes("/api/embed")) return { status: 404, body: "no such model" };
    const body = JSON.parse(request.body);
    requests.push(body);
    const properties = body.output_config.format.schema.properties;
    const name = Object.keys(answers).find((key) => key in properties);
    if (!name) throw new Error(`no scripted answer for ${Object.keys(properties).join(", ")}`);
    const text = JSON.stringify(answers[name]);
    const answer = { stop_reason: "end_turn", content: [{ type: "text", text }] };
    return { status: 200, body: JSON.stringify(answer) };
  };
  return { requests, onJsonRequest };
}

const ruling = (result: object) => ({
  queries: { queries: ["California resident must file Form 540"] },
  riskTier: {
    riskTier: "low",
    rationale: "Facts agree.",
    consequenceNotes: "Small.",
    dissentingConsiderations: [],
  },
  result: { result },
});
const ACCURATE = ruling({
  kind: "verdict",
  verdict: "accurate",
  reason: "A full-year resident above the threshold files Form 540.",
  citations: [
    { blockId: FTB.blockId, quote: "must file Form 540" },
    { blockId: "made-up::b01", quote: "never retrieved" },
  ],
  conflicts: [],
});

async function openReturn(answers: Record<string, unknown>) {
  const judge = scriptedJudge(answers);
  const kernel = await createSqliteKernel({
    corpus: [IRS, FTB],
    onJsonRequest: judge.onJsonRequest,
  });
  await connectCade(kernel);
  const store = new FilingStore(kernel);
  const filing = await store.createFiling(2025, "Test return");
  const scope = { userId: filing.ownerId, filingId: filing.id };
  const decide = () =>
    store.recordDecision(filing.id, 2025, {
      decisionKey: "decisions.scope.must_file_540",
      decision: true,
      rationale: "Lived in Oakland all year.",
    });
  const decision = async () => (await store.listDecisions(filing.id))[0];
  return { kernel, store, filing, scope, judge, decide, decision };
}

afterEach(() => vi.restoreAllMocks());

const FIRST_QUESTION = { threadId: "thread-1", turnId: "turn-1", first: true };

describe("Ask The Tax Code", () => {
  const ANSWERS = {
    namedDocuments: { queries: ["standard deduction single 2025"], namedDocuments: [] },
    coverage: {
      coverage: "covered",
      answer: "The standard deduction is $15,750 [1]. It doubles on Mars [9].",
      citations: [
        { passage: 1, quote: "the standard deduction for single filers is $15,750" },
        { passage: 9, quote: "made up" },
      ],
      missingDocuments: [],
      gaps: [],
      statuteQueries: [],
      conflicts: [],
    },
  };

  it("answers from the library, keeps only quotes that trace to it, and saves the turn", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { kernel } = await openReturn(ANSWERS);
    connectCanon(kernel, MODEL);
    const stages: string[] = [];
    const thread = await askQuestion({
      ...FIRST_QUESTION,
      question: "What is the 2025 standard deduction for a single filer?",
      jurisdictions: ["federal"],
      onStage: (words) => stages.push(words),
    });

    const [turn] = (await readAskThread(thread.id))!.turns;
    expect(turn).toMatchObject({ status: "completed", coverage: "covered" });
    expect(turn.citations.map((citation) => citation.blockId)).toEqual([IRS.blockId]);
    expect(turn.jurisdictions).toEqual(["federal"]);
    expect(stages).toHaveLength(3);
  });

  it("marks the turn failed when no judge model is connected", async () => {
    const { kernel } = await openReturn(ANSWERS);
    connectCanon(kernel, null);
    const thread = await askQuestion({
      ...FIRST_QUESTION,
      question: "What is the standard deduction?",
      jurisdictions: ["federal", "CA"],
      onStage: () => {},
    });
    expect(thread.turns[0].status).toBe("failed");
  });
});

describe("the grounding review", () => {
  it("reviews a decision in the background when Cade records it", async () => {
    const { kernel, filing, decision, judge } = await openReturn(ACCURATE);
    connectCanon(kernel, MODEL);
    const { registry } = cadeAgent("return", new ThreadMemoryStore(kernel.db), "thread");
    const tool = registry.getTool("record-ai-decision")!;
    const input = tool.inputSchema.parse({
      year: 2025,
      decisionKey: "decisions.scope.must_file_540",
      decision: true,
      rationale: "Lived in Oakland all year.",
      supportingFactKeys: [],
      confidence: "high",
      sourceNote: "test",
    });
    const ctx = { userId: filing.ownerId, filingId: filing.id, taxYear: 2025 };
    expect(await tool.execute(input, ctx)).toMatchObject({ verdict: "pending" });

    await vi.waitFor(async () => expect((await decision()).verdict).toBe("accurate"));
    expect((await decision()).authorityCitations).toEqual([
      { blockId: FTB.blockId, quote: "must file Form 540" },
    ]);
    /* The key names Form 540, so the judges saw California's passage and not the IRS one. */
    const prompts = judge.requests.map((request) => request.messages[0].content).join("\n");
    expect(prompts).toContain(FTB.blockId);
    expect(prompts).not.toContain(IRS.blockId);
  });

  it("waits while Canon has no judge model, and runs once it has one", async () => {
    const { kernel, scope, decide, decision } = await openReturn(ACCURATE);
    connectCanon(kernel, null);
    await enqueueReview(scope, await decide());
    expect((await decision()).verdict).toBe("review_unreached");

    connectCanon(kernel, MODEL);
    await retryUnreachedReviews(scope);
    expect((await decision()).verdict).toBe("accurate");
  });

  it("stops the judge's model call at the time limit, and starts no other", async () => {
    const { kernel, scope, decide, decision } = await openReturn(ACCURATE);
    const signals: (AbortSignal | undefined)[] = [];
    kernel.llm.jsonRequest = (request, signal) => {
      if (request.url.includes("/api/embed")) return Promise.reject(new Error("no such model"));
      signals.push(signal);
      return new Promise((_, reject) =>
        signal?.addEventListener("abort", () => reject(signal.reason)),
      );
    };
    connectCanon(kernel, MODEL);
    const id = await decide();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const review = enqueueReview(scope, id);
      await vi.waitFor(() => expect(signals).toHaveLength(1));
      await vi.advanceTimersByTimeAsync(300_000);
      await review;
    } finally {
      vi.useRealTimers();
    }
    expect(signals.map((signal) => signal?.aborted)).toEqual([true]);
    expect((await decision()).verdict).toBe("review_unreached");
  });

  it("stops when the return is deleted, and starts no other model call", async () => {
    const { kernel, store, filing, scope, decide } = await openReturn(ACCURATE);
    let asked = 0;
    kernel.llm.jsonRequest = (request, signal) => {
      if (request.url.includes("/api/embed")) return Promise.reject(new Error("no such model"));
      asked += 1;
      return new Promise((_, reject) =>
        signal?.addEventListener("abort", () => reject(signal.reason)),
      );
    };
    vi.spyOn(console, "warn").mockImplementation(() => {});
    connectCanon(kernel, MODEL);
    const review = enqueueReview(scope, await decide());
    await vi.waitFor(() => expect(asked).toBe(1));
    await store.deleteFiling(filing.id);
    await review;
    expect(asked).toBe(1);
    expect(await kernel.db.query("SELECT * FROM ai_decisions")).toEqual([]);
  });

  it("goes on without the statute when the law file is missing", async () => {
    const answers = ruling({
      kind: "consult_statute",
      reason: "They conflict.",
      statuteQueries: ["residency"],
    });
    const { kernel, store, scope, decide, decision } = await openReturn(answers);
    connectCanon(kernel, MODEL);
    const id = await decide();
    await enqueueReview(scope, id);
    expect((await decision()).verdict).toBe("needs_more_facts");
    const [run] = await store.getReviewRuns(id);
    const statute = run.steps.find((step) => step.stepKind === "statute");
    expect(statute?.output).toMatchObject({ skipped: "not_installed" });
  });

  it("puts a review that the app's closing cut off back in line", async () => {
    const { kernel, store, filing, decision } = await openReturn(ACCURATE);
    /* The row as Cade's recordAndReview leaves it until the review ends. */
    await store.recordDecision(filing.id, 2025, {
      decisionKey: "decisions.scope.must_file_540",
      decision: true,
      rationale: "Lived in Oakland all year.",
      verdict: "pending",
    });
    await connectCade(kernel);
    expect((await decision()).verdict).toBe("review_unreached");
  });
});

describe("the output format sent to Claude", () => {
  const schemas = {
    askQueriesSchema,
    askAnswerSchema,
    riskAssessmentSchema,
    ruleStructuredOutputSchema,
  };

  it.each(Object.entries(schemas))("%s uses only what the API takes", (_name, schema) => {
    const objects: Record<string, unknown>[] = [];
    const visit = (node: unknown): void => {
      if (typeof node !== "object" || node === null) return;
      if (!Array.isArray(node)) objects.push(node as Record<string, unknown>);
      Object.values(node).forEach(visit);
    };
    visit(outputFormatSchema(schema));
    for (const node of objects) {
      expect(Object.keys(node)).not.toContain("oneOf");
      expect(Object.keys(node)).not.toContain("maxItems");
      expect(Object.keys(node)).not.toContain("maximum");
      if (node.type === "object") expect(node.additionalProperties).toBe(false);
    }
  });
});
