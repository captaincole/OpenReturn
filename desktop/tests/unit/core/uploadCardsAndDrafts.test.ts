/*
 * Upload cards and filled PDFs over a real SQLite database: an upload closes its own card,
 * and a PDF is out of date after an answer is written or deleted.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { setDecisionVerdict } from "../../../../cade/src/db/aiDecisions";
import { cadeAgent, connectCade } from "../../../src/core/cade";
import { exportName, linkedDocumentId } from "../../../src/core/documentExport";
import { draftNote, inputsChangedAt } from "../../../src/core/draftStatus";
import { FilingStore, type FilingRecord } from "../../../src/core/filingStore";
import { ThreadMemoryStore } from "../../../src/core/memory";
import type { SerializedFormSummary } from "../../../src/engine/engine.worker";
import { createSqliteKernel } from "../support/sqliteKernel";

let store: FilingStore;
let filing: FilingRecord;
let callTool: (name: string, input: unknown) => Promise<unknown>;

/* The dates have milliseconds: a pause keeps two writes apart. */
const pause = () => new Promise((resolve) => setTimeout(resolve, 5));

beforeEach(async () => {
  const kernel = await createSqliteKernel();
  await connectCade(kernel);
  store = new FilingStore(kernel);
  filing = await store.createFiling(2025, "Test return");
  const { registry } = cadeAgent("return", new ThreadMemoryStore(kernel.db), "thread");
  callTool = (name, input) => {
    const tool = registry.getTool(name)!;
    const ctx = { userId: filing.ownerId, filingId: filing.id, taxYear: 2025 };
    return tool.execute(tool.inputSchema.parse(input), ctx);
  };
});

const upload = () =>
  store.saveUserDocument({
    filingId: filing.id,
    category: "uploads",
    filename: "w2.pdf",
    mimeType: "application/pdf",
    bytes: new Uint8Array([1]),
  });

const fillForm = () =>
  store.saveUserDocument({
    filingId: filing.id,
    category: "drafts",
    filename: "2025-form-1040.pdf",
    mimeType: "application/pdf",
    bytes: new Uint8Array([1]),
    draftOf: { formId: "1040", taxYear: 2025 },
  });

const recordWages = () =>
  store.recordFact(filing.id, 2025, {
    category: "wages",
    key: "wages.test",
    value: 1,
    sourceNote: "verbal, test",
  });

describe("a link to a form that Cade made", () => {
  it("names the document, and the saved file gets its extension", () => {
    expect(linkedDocumentId("/documents/abc")).toBe("abc");
    expect(linkedDocumentId("https://www.irs.gov")).toBeNull();
    expect(exportName("Form 1040 — 2025", "f1/drafts/1040-2025-01.pdf")).toBe(
      "Form 1040 — 2025.pdf",
    );
    expect(exportName("w2.PDF", "f1/uploads/w2-01.pdf")).toBe("w2.PDF");
  });
});

describe("upload cards", () => {
  it("closes only the card the document came through", async () => {
    const ask = (title: string) =>
      callTool("request-document-upload", {
        year: 2025,
        documentType: "W-2",
        title,
        detail: "Your W-2",
      });
    await ask("W-2 from Acme");
    await ask("W-2 from Globex");
    const cards = await store.listRequestedActions(filing.id);
    expect(cards).toHaveLength(2);

    const acme = cards.find((card) => card.title === "W-2 from Acme")!;
    await store.markActionProcessing(acme.id, (await upload()).id);
    await callTool("dismiss-requested-action", { documentType: "W-2" });

    const after = await store.listRequestedActions(filing.id);
    const statuses = Object.fromEntries(after.map((card) => [card.title, card.status]));
    expect(statuses).toEqual({ "W-2 from Acme": "resolved", "W-2 from Globex": "open" });
  });
});

describe("a filled PDF", () => {
  const note = async (forms: SerializedFormSummary[] = []) => {
    const [draft] = await store.listDocuments(filing.id);
    return draftNote(draft, forms, await inputsChangedAt(filing.id));
  };

  it("is current until an answer is written after it", async () => {
    await recordWages();
    await pause();
    await fillForm();
    expect(await note()).toBeNull();
    await pause();
    await recordWages();
    expect(await note()).toContain("Your answers changed");
  });

  it("stays current when a review writes its verdict", async () => {
    const decisionId = await store.recordDecision(filing.id, 2025, {
      decisionKey: "decisions.scope.filing_status",
      decision: "single",
      rationale: "Stated.",
      supportingFactKeys: [],
      confidence: "high",
      sourceNote: "verbal, test",
    });
    await pause();
    await fillForm();
    await pause();
    const scope = { userId: filing.ownerId, filingId: filing.id };
    await setDecisionVerdict(scope, decisionId, "accurate", "It follows the text.", []);
    expect(await note()).toBeNull();
  });

  it("is out of date after a fact is deleted, which leaves no newer row", async () => {
    const factId = await recordWages();
    await pause();
    await fillForm();
    await pause();
    await store.deleteFact(factId);
    expect(await note()).toContain("Your answers changed");
  });

  it("says when its form left the return", async () => {
    await fillForm();
    const gone = { shortId: "1040", notFiling: true } as SerializedFormSummary;
    expect(await note([gone])).toContain("no longer on your return");
  });

  it("leaves no deletion record behind when the return is deleted", async () => {
    await recordWages();
    await store.deleteFiling(filing.id);
    expect(await inputsChangedAt(filing.id)).toBeNull();
  });
});
