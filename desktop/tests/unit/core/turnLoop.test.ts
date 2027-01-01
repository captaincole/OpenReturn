/*
 * Cade's turn loop and the single-user store: a skill and a reader tool load on demand, and a
 * W-2 becomes facts and a plan. Canon's tests are in canon.test.ts.
 */

import { describe, expect, it } from "vitest";
import { runAgentTurn } from "../../../src/core/agent";
import { cadeAgent, connectCade } from "../../../src/core/cade";
import { confirmUnchanged } from "../../../src/core/cadeActions";
import { FilingStore } from "../../../src/core/filingStore";
import { ThreadMemoryStore } from "../../../src/core/memory";
import { createSqliteKernel } from "../support/sqliteKernel";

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

describe("Cade's turn loop and the store", () => {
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

  it("sends an uploaded file again on a later turn", async () => {
    const sentFiles: number[] = [];
    let lastBody = "";
    const kernel = await createSqliteKernel({
      onStreamRequest: (request, emit) => {
        lastBody = request.body;
        sentFiles.push(request.body.split('"type":"document"').length - 1);
        for (const chunk of anthropicTextSse("Done.")) emit({ type: "data", chunk });
        emit({ type: "done" });
      },
    });
    await connectCade(kernel);
    const store = new FilingStore(kernel);
    const filing = await store.createFiling(2025, "2025 Return");
    const upload = await store.saveUserDocument({
      filingId: filing.id,
      category: "uploads",
      filename: "w2.pdf",
      mimeType: "application/pdf",
      bytes: new Uint8Array([37, 80, 68, 70]),
    });
    const memory = new ThreadMemoryStore(kernel.db);
    const threadId = `${filing.id}::return`;
    const { instructions, registry } = cadeAgent("return", memory, threadId);
    const say = (userText: string, documentId?: string) =>
      runAgentTurn({
        kernel,
        memory,
        registry,
        model: { provider: "anthropic", model: "claude-haiku-5-5" },
        systemPrompt: instructions,
        threadId,
        conversation: "return",
        ctx: { filingId: filing.id, taxYear: 2025, userId: filing.ownerId },
        userText,
        attachment: documentId ? { documentId, filename: "w2.pdf" } : undefined,
      });

    await say("Here is my W-2.", upload.id);
    await say("What else do you need?");
    expect(sentFiles).toEqual([1, 1]);
    /* Claude takes four cached files in a request: the oldest one becomes a note. */
    for (let count = 0; count < 4; count += 1) await say("One more.", upload.id);
    expect(sentFiles).toEqual([1, 1, 2, 3, 4, 4]);

    /* A photo keeps its own type: Claude refuses a JPEG that is called a PNG. */
    const photo = await store.saveUserDocument({
      filingId: filing.id,
      category: "uploads",
      filename: "w2.jpg",
      mimeType: "image/jpeg",
      bytes: new Uint8Array([255, 216, 255]),
    });
    await say("And a photo.", photo.id);
    expect(lastBody).toContain('"media_type":"image/jpeg"');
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

    /* The key that the engine reads. */
    const status = await confirmUnchanged(filing, "filing_status");
    expect(status.recorded).toEqual(["decisions.scope.filing_status"]);
    const address = await confirmUnchanged(filing, "address");
    expect(address.recorded).toContain("identity.address.city");
    expect(address.skipped.map((entry) => entry.key)).toEqual(["identity.address.street"]);
  });
});
