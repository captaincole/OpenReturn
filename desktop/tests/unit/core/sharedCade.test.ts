/*
 * The desktop runs Cade's own tools against its own database: record a fact
 * with record-tax-facts, then read it back through get-case-state.
 */
import { describe, expect, it } from "vitest";
import { getAppDb } from "../../../../cade/src/db/appDb";
import { createOwnerFiling } from "../../../../cade/src/db/filings";
import { cadeAgent, connectCade } from "../../../src/core/cade";
import { ThreadMemoryStore } from "../../../src/core/memory";
import { createSqliteKernel } from "../support/sqliteKernel";

describe("Cade's shared tools in the desktop", () => {
  it("records a fact and reads it back in the case state", async () => {
    const kernel = await createSqliteKernel();
    await connectCade(kernel);
    await getAppDb().execute({
      sql: "INSERT INTO users (id, email, display_name) VALUES (?, ?, ?)",
      args: ["local", "local@openreturn.desktop", "You"],
    });
    await createOwnerFiling({ filingId: "f1", userId: "local", taxYear: 2025 });

    const memory = new ThreadMemoryStore(kernel.db);
    const { registry, instructions } = cadeAgent("return", memory, "local::2025");
    expect(instructions).toContain("record-tax-facts");
    expect(registry.getTool("ingest-w2-structured")?.lazy).toBe(true);
    expect(registry.listSkills().length).toBeGreaterThan(25);

    const ctx = { userId: "local", filingId: "f1", taxYear: 2025 };
    const record = registry.getTool("record-tax-facts")!;
    const recordInput = record.inputSchema.parse({
      year: 2025,
      facts: [
        {
          category: "filing_status",
          key: "filing_status.federal",
          value: "single",
          sourceNote: "verbal, test",
        },
      ],
    });
    await record.execute(recordInput, ctx);

    const state = (await registry.getTool("get-case-state")!.execute({}, ctx)) as {
      factCount?: number;
    };
    expect(state.factCount).toBe(1);
  });
});
