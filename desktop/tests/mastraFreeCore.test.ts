/*
 * Proof Test 2: Full Mastra-free Cade + Canon + Single-User FilingStore Core.
 * Proves:
 * 1. Lazy ingest tools stay out of the prompt until `load_skill` + `load_tool` activate them.
 * 2. Multi-step streaming Anthropic SSE tool-use loop records facts + working memory plan in app.db.
 * 3. Canon `runAskTaxCode` formulates queries, retrieves blocks, and drops hallucinated citations.
 * 4. Canon `runGroundDecision` audits an AI decision, persists review_runs + steps, and stamps verdict.
 */

import { describe, expect, it } from "vitest";
import { runAgentTurn } from "../src/core/agent";
import { cadeAgent, connectCade } from "../src/core/cade";
import { runAskTaxCode, runGroundDecision } from "../src/core/canon";
import { FilingStore } from "../src/core/filingStore";
import { ThreadMemoryStore } from "../src/core/memory";
import { createSqliteKernel } from "./support/sqliteKernel";

function anthropicToolUseSse(id: string, name: string, input: Record<string, unknown>): string[] {
  return [
    `data: ${JSON.stringify({
      type: "content_block_start",
      index: 0,
      content_block: { type: "tool_use", id, name },
    })}\n\n`,
    `data: ${JSON.stringify({
      type: "content_block_delta",
      index: 0,
      delta: { type: "input_json_delta", partial_json: JSON.stringify(input) },
    })}\n\n`,
    `data: ${JSON.stringify({ type: "content_block_stop", index: 0 })}\n\n`,
  ];
}

function anthropicTextSse(text: string): string[] {
  return [
    `data: ${JSON.stringify({
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text },
    })}\n\n`,
  ];
}

describe("Full Mastra-free Cade + Canon Core (Single-User Desktop)", () => {
  it("runs Cade's W-2 skill and tool through the desktop loop: skill -> load_tool -> ingest -> plan -> reply", async () => {
    const seenToolSets: string[][] = [];
    let turnNumber = 0;
    const emitAll = (emit: (e: { type: "data"; chunk: string }) => void, chunks: string[]) => {
      for (const chunk of chunks) emit({ type: "data", chunk });
    };

    const kernel = await createSqliteKernel({
      onStreamRequest: async (request, emit) => {
        const body = JSON.parse(request.body) as { tools?: Array<{ name: string }> };
        seenToolSets.push((body.tools ?? []).map((tool) => tool.name));
        turnNumber += 1;
        emit({ type: "status", status: 200 });
        if (turnNumber === 1) {
          emitAll(emit, anthropicToolUseSse("tc-1", "skill", { name: "w-2" }));
          emitAll(
            emit,
            anthropicToolUseSse("tc-2", "load_tool", { toolName: "ingest-w2-structured" }),
          );
        } else if (turnNumber === 2) {
          emitAll(
            emit,
            anthropicToolUseSse("tc-3", "ingest-w2-structured", {
              year: 2025,
              employer: { name: "Brightside Logistics, Inc.", ein: "12-3456789" },
              employerSlug: "brightside-logistics",
              box1: 79000,
              box2: 9420,
              box3: 79000,
              box4: 4898,
              box5: 79000,
              box6: 1145.5,
              box15: "CA",
              box16: 79000,
              box17: 3100,
              sourceNote: "2025 W-2 from Brightside Logistics, Inc.",
            }),
          );
          emitAll(
            emit,
            anthropicToolUseSse("tc-4", "updateWorkingMemory", {
              memory: { plan: [{ id: "w2", title: "Record Brightside W-2", status: "done" }] },
            }),
          );
        } else {
          emitAll(
            emit,
            anthropicTextSse("Recorded your Brightside Logistics W-2 ($79,000 in box 1)."),
          );
        }
        emit({ type: "done" });
      },
    });
    await connectCade(kernel);

    const store = new FilingStore(kernel);
    const filing = await store.createFiling(2025, "2025 Return");
    const memory = new ThreadMemoryStore(kernel.db);
    const threadId = `${filing.id}::return`;
    const { instructions, registry } = cadeAgent("return", memory, threadId);

    const streamedDeltas: string[] = [];
    const result = await runAgentTurn({
      kernel,
      memory,
      registry,
      model: { provider: "anthropic", model: "claude-sonnet-5-5" },
      systemPrompt: instructions,
      threadId,
      conversation: "return",
      ctx: { filingId: filing.id, taxYear: 2025, userId: filing.ownerId },
      userText: "Here is my Brightside Logistics W-2.",
      onEvent: (event) => {
        if (event.type === "text-delta") streamedDeltas.push(event.delta);
      },
    });

    expect(seenToolSets[0]).not.toContain("ingest-w2-structured");
    expect(seenToolSets[0]).toContain("skill");
    expect(seenToolSets[0]).toContain("load_tool");
    expect(seenToolSets[1]).toContain("ingest-w2-structured");
    expect(result.steps).toBe(3);
    expect(streamedDeltas.join("")).toContain("$79,000");

    const facts = await store.listFacts(filing.id);
    expect(facts.some((fact) => fact.key === "employer.brightside-logistics")).toBe(true);
    const wm = await memory.getWorkingMemory(threadId);
    expect(wm.plan).toEqual([{ id: "w2", title: "Record Brightside W-2", status: "done" }]);
  });

  it("runs Canon Ask pipeline and drops hallucinated citations", async () => {
    let callIdx = 0;
    const kernel = await createSqliteKernel({
      corpusHits: [
        {
          blockId: "irs-1040-inst::p34::b12",
          docId: "irs-1040-inst-2025",
          documentTitle: "2025 Form 1040 Instructions",
          publisher: "IRS",
          format: "pdf",
          published: "2026-01-15",
          sectionHeading: "Standard Deduction",
          pageNum: 34,
          blockType: "paragraph",
          text: "For 2025, the standard deduction for Single filers is $15,750.",
          snippet: "For 2025, the standard deduction for Single filers is $15,750.",
          score: 0.032,
          ftsRank: 9.4,
          vectorDistance: null,
          citation: "2025 Form 1040 Instructions, § Standard Deduction, p. 34",
        },
      ],
      onJsonRequest: async () => {
        callIdx += 1;
        if (callIdx === 1) {
          return {
            status: 200,
            body: JSON.stringify({
              content: [
                { type: "tool_use", input: { queries: ["2025 single standard deduction"] } },
              ],
            }),
          };
        }
        return {
          status: 200,
          body: JSON.stringify({
            content: [
              {
                type: "tool_use",
                input: {
                  answer: "For 2025, the single standard deduction is $15,750.",
                  coverage: "covered",
                  citations: [
                    {
                      blockId: "irs-1040-inst::p34::b12",
                      quote: "the standard deduction for Single filers is $15,750",
                      citation: "ignored-model-string",
                    },
                    {
                      blockId: "hallucinated::p99::b999",
                      quote: "made up quote",
                      citation: "Fake Doc",
                    },
                  ],
                  followUpQueries: [],
                },
              },
            ],
          }),
        };
      },
    });
    await connectCade(kernel);

    const out = await runAskTaxCode({
      kernel,
      judgeModel: { provider: "anthropic", model: "claude-haiku-4-5" },
      question: "What is the 2025 standard deduction for a single filer?",
      jurisdictions: ["federal"],
    });

    expect(out.coverage).toBe("covered");
    expect(out.citations).toHaveLength(1);
    expect(out.citations[0].blockId).toBe("irs-1040-inst::p34::b12");
    expect(out.droppedCitationCount).toBe(1);
  });

  it("runs Canon Ground Decision review and persists verdict + audit trail in app.db", async () => {
    let callIdx = 0;
    const kernel = await createSqliteKernel({
      corpusHits: [
        {
          blockId: "ftb-540::p6::b2",
          docId: "ftb-540-2025",
          documentTitle: "2025 California Form 540 Booklet",
          publisher: "FTB",
          format: "pdf",
          published: "2026-01-10",
          sectionHeading: "Who Must File",
          pageNum: 6,
          blockType: "paragraph",
          text: "Full-year California residents with gross income over the threshold must file Form 540.",
          snippet: "Full-year California residents must file Form 540.",
          score: 0.03,
          ftsRank: 8.1,
          vectorDistance: null,
          citation: "2025 California Form 540 Booklet, § Who Must File, p. 6",
        },
      ],
      onJsonRequest: async () => {
        callIdx += 1;
        if (callIdx === 1) {
          return {
            status: 200,
            body: JSON.stringify({
              content: [
                {
                  type: "tool_use",
                  input: { queries: ["California Form 540 residency filing requirement"] },
                },
              ],
            }),
          };
        }
        return {
          status: 200,
          body: JSON.stringify({
            content: [
              {
                type: "tool_use",
                input: {
                  verdict: "supported",
                  reason: "Full-year CA resident with $79k wages exceeds Form 540 threshold.",
                  citations: [
                    {
                      blockId: "ftb-540::p6::b2",
                      quote:
                        "Full-year California residents with gross income over the threshold must file Form 540.",
                      citation: "ignored",
                    },
                  ],
                  followUpQuestion: null,
                },
              },
            ],
          }),
        };
      },
    });
    await connectCade(kernel);

    const store = new FilingStore(kernel);
    const filing = await store.createFiling(2025, "2025 Return");
    const decisionId = await store.recordDecision(filing.id, 2025, {
      decisionKey: "decisions.ca.540_must_file",
      decision: true,
      rationale: "Taxpayer lived in Oakland, CA all year with $79,000 wages.",
    });

    const review = await runGroundDecision({
      kernel,
      store,
      judgeModel: { provider: "anthropic", model: "claude-haiku-4-5" },
      filingId: filing.id,
      decisionId,
      decisionKey: "decisions.ca.540_must_file",
      decisionValue: true,
      rationale: "Taxpayer lived in Oakland, CA all year with $79,000 wages.",
      supportingFactsSummary: "identity.address.state = CA\nwages = 79000",
    });

    expect(review.verdict).toBe("supported");
    expect(review.jurisdictions).toEqual(["CA"]);
    expect(review.citations).toHaveLength(1);

    const updatedDecisions = await store.listDecisions(filing.id);
    expect(updatedDecisions[0].verdict).toBe("supported");

    const runs = await store.getReviewRuns(decisionId);
    expect(runs).toHaveLength(1);
    expect(runs[0].steps.map((step) => step.stepKind)).toEqual(["formulate", "gather", "rule"]);
  });

  it("confirms unchanged prior-year carryforward fields without overwriting existing 2025 facts", async () => {
    const kernel = await createSqliteKernel();
    await connectCade(kernel);
    const store = new FilingStore(kernel);
    const filing = await store.createFiling(2025, "2025 Return");

    /* Existing 2025 fact for street should NOT be overwritten unless overwrite: true */
    await store.recordFact(filing.id, 2025, {
      category: "identity",
      key: "identity.address.street",
      value: "999 New Address Blvd",
      sourceNote: "2025 W-2",
    });

    await store.recordFact(filing.id, 2025, {
      category: "prior_year_return",
      key: "prior_year_return.form_1040",
      value: {
        returnYear: 2024,
        filingStatus: "single",
        taxpayer: { firstName: "Alex", lastName: "Morales", occupation: "Engineer" },
        address: { street: "2245 Old Ave", city: "Oakland", state: "CA", zip: "94606" },
      },
      sourceNote: "2024 Form 1040 PDF",
    });

    const res = await store.confirmPriorYearCarryforward({
      filingId: filing.id,
      taxYear: 2025,
      fields: ["filing_status", "address", "taxpayer_occupation"],
    });

    expect(res.recorded).toContain("decisions.filing_status");
    expect(res.recorded).toContain("identity.occupation");
    expect(res.recorded).toContain("identity.address.city");
    expect(res.skipped.some((entry) => entry.key === "identity.address.street")).toBe(true);
  });
});
