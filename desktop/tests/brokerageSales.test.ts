/*
 * The sales of a Form 1099-B in the desktop: Cade's ingest-1099-b stores the
 * sales of a call and their boxes in one transaction, one call at a time, and
 * here that runs on the desktop's own database client and document shelf.
 */
import { describe, expect, it } from "vitest";
import { connectCade, documentReaders } from "../src/core/cade";
import { recordReadingsInFiling } from "../src/core/documentAnalysis";
import { DocumentShelf } from "../src/core/documentShelf";
import { FilingStore } from "../src/core/filingStore";
import { handleEngineRequest } from "../src/engine/engine.worker";
import { createSqliteKernel } from "./support/sqliteKernel";

/* A $1,000 loss, $300 of it a wash sale, and $200 withheld, on a fraction of a share. */
const LOSS = {
  description: "INDEX FUND ADM",
  symbol: "IDXF",
  quantity: 10.5,
  dateAcquired: "03/03/25",
  dateSold: "09/09/25",
  proceeds: 30000,
  costBasis: 31000,
  washSaleLossDisallowed: 300,
  federalIncomeTaxWithheld: 200,
  term: "short_term",
  basisReported: true,
};

const statement = (trades: object[]) => ({
  year: 2025,
  payer: { name: "Example Broker", tin: "00-0000002" },
  accountSlug: "example-broker",
  form: "1099-B",
  trades,
});

async function openReturn() {
  const kernel = await createSqliteKernel();
  await connectCade(kernel);
  const store = new FilingStore(kernel);
  const filing = await store.seedAlexDemoFiling();
  /* The sample has no sale, and says so: with one, the engine decides about these forms. */
  await kernel.db.execute(
    `DELETE FROM ai_decisions WHERE decision_key IN
       ('decisions.scope.must_file_schedule_d', 'decisions.scope.must_file_8949')`,
  );
  const reader = documentReaders().find(({ name }) => name === "ingest-1099-b")!;
  const ctx = { filingId: filing.id, taxYear: filing.taxYear, userId: filing.ownerId };
  const sales = async () =>
    (await store.listFacts(filing.id)).filter(({ key }) => key.includes(".trades."));
  const boxes = async () =>
    (await store.listDecisions(filing.id)).filter(({ decisionKey }) =>
      decisionKey.startsWith("decisions.trade."),
    );
  /* As App.tsx evaluates a return: the store's rows, in the engine worker. */
  const lines = async () => {
    const response = await handleEngineRequest({
      id: 1,
      type: "evaluate",
      inputs: {
        filing: { id: filing.id, taxYear: filing.taxYear },
        facts: await store.listFacts(filing.id),
        decisions: await store.listDecisions(filing.id),
      },
    });
    if (!response.ok || response.type !== "evaluate") throw new Error("evaluate failed");
    const { forms } = response.summary;
    const valueOf = (formId: string, line: string) =>
      forms
        .find((form) => form.formId === formId)
        ?.fields.find((field) => field.fieldId === `${formId}.${line}`)?.value;
    return {
      gain: valueOf("form-8949", "0.part1.row1_gain_loss"),
      withheld: valueOf("form-1040", "line.25b"),
    };
  };
  const ingest = (trades: object[]) => reader.execute(statement(trades), ctx);
  return { kernel, store, filing, sales, boxes, lines, ingest };
}

describe("1099-B sales in the desktop", () => {
  it("are on the return once, with their box, when a call comes twice", async () => {
    const { ingest, sales, lines } = await openReturn();
    await ingest([LOSS]);
    expect(await lines()).toEqual({ gain: -700, withheld: 200 });
    await ingest([LOSS]);
    expect(new Set((await sales()).map(({ key }) => key)).size).toBe(1);
    expect(await lines()).toEqual({ gain: -700, withheld: 200 });
  });

  it("are all stored or none, also when the last row fails", async () => {
    const { kernel, ingest, sales, boxes } = await openReturn();
    await kernel.db.execute(
      `CREATE TRIGGER full_disk BEFORE INSERT ON ai_decisions
       WHEN NEW.decision_key = 'decisions.scope.has_reportable_sales'
       BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
    );
    await expect(ingest([LOSS])).rejects.toThrow("disk full");
    expect([await sales(), await boxes()]).toEqual([[], []]);
    await kernel.db.execute("DROP TRIGGER full_disk");
    await ingest([LOSS]);
    expect([(await sales()).length, (await boxes()).length]).toEqual([1, 1]);
  });

  it("of two calls at once: the second sees the sales of the first", async () => {
    const { ingest, sales } = await openReturn();
    const calls = await Promise.allSettled([
      ingest([LOSS]),
      ingest([{ ...LOSS, costBasis: 32000 }]),
    ]);
    expect(calls.map(({ status }) => status)).toEqual(["fulfilled", "rejected"]);
    expect(await sales()).toHaveLength(1);
  });

  it("stay on the return while one of two copies of the statement is on the shelf", async () => {
    const { kernel, store, filing, sales, lines } = await openReturn();
    const shelf = new DocumentShelf(kernel);
    for (const filename of ["mailed.pdf", "downloaded.pdf"]) {
      const bytes = new TextEncoder().encode(filename);
      const { document } = await shelf.addFile({ profile: "you", filename, bytes });
      await shelf.replaceReadings(document.id, [
        {
          toolName: "ingest-1099-b",
          label: "Form 1099-B",
          issuer: "Example Broker",
          taxYear: 2025,
          input: statement([LOSS]),
          problem: null,
        },
      ]);
    }
    const readings = await shelf.listReadings("you");
    const used = await recordReadingsInFiling({
      shelf,
      store,
      filing,
      readings,
      filenameOf: String,
    });
    expect(used.failed).toEqual([]);
    expect(await lines()).toEqual({ gain: -700, withheld: 200 });

    const documents = await shelf.listDocuments("you");
    const inOrder = readings.map(({ documentId }) =>
      documents.find(({ id }) => id === documentId)!,
    );
    await shelf.remove(inOrder[0]);
    expect(await lines()).toEqual({ gain: -700, withheld: 200 });
    await shelf.remove(inOrder[1]);
    expect(await sales()).toEqual([]);
  });
});
