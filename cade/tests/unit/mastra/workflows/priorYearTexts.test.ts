import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DocumentRead } from "../../../../src/mastra/documents/page";
import { pageOf } from "../documents/pages";

/*
 * The parts of the import with REDACT_IDS on that a whole run does not reach yet:
 * what a page that was read in part tells the taxpayer, and how each text of an
 * answer becomes real again.
 */

process.env.APP_DB_PATH = path.join(mkdtempSync(path.join(tmpdir(), "prior-texts-")), "app.db");
const readDocument = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<DocumentRead>>());
vi.mock("../../../../src/mastra/documents/read", async (original) => ({
  ...(await original<typeof import("../../../../src/mastra/documents/read")>()),
  readDocument,
}));

const { createOwnerFiling } = await import("../../../../src/mastra/db/filings");
const { tokenFor } = await import("../../../../src/mastra/db/idVault");
const { returnTexts } =
  await import("../../../../src/mastra/workflows/ingestPriorReturn/pageTexts");
const { realValues } =
  await import("../../../../src/mastra/workflows/ingestPriorReturn/realValues");
const { withoutDetails, ImportError } =
  await import("../../../../src/mastra/workflows/ingestPriorReturn/errors");

let scope: { userId: string; filingId: string };
beforeEach(async () => {
  scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await createOwnerFiling({ ...scope, taxYear: 2025 });
});

describe("what the taxpayer is told of a page", () => {
  it("names each page once for every reason, whole ranges at a time", async () => {
    const page = (number: number, text = "Total tax 1,200.") =>
      pageOf([[40, 60, 10, text]], number);
    readDocument.mockResolvedValue({
      pages: [
        page(1),
        { number: 2, refused: "picture" },
        { ...page(3), notes: ["picture"] },
        page(4, "Total tax 1,2OO.?"),
        { number: 5, refused: "failed" },
        ...[6, 7, 9].map((number) => ({ number, refused: "limit" as const })),
      ],
    });
    const pages = await returnTexts(scope, new Uint8Array());
    expect(pages).toMatchObject({ count: 8, readable: [1, 3, 4] });
    expect(pages.warnings).toEqual([
      "Page 2 was not read. It is a picture, and no text could be read from it safely. A sharper scan may work.",
      "Pages 6-7, 9 were not read, each for this reason: The file is too long to read in one go. The rest can be uploaded as a file of its own.",
      "Page 5 was not read. It could not be read.",
      "Page 3 was read in part. This page also has a picture that was not read.",
      "Page 4 was hard to read in places. Check what was taken from it against your own copy.",
    ]);
    expect(readDocument).toHaveBeenCalledWith(expect.anything(), { pages: 300, pictures: 60 });
  });
});

describe("realValues", () => {
  it("puts the value for each token, by its field, and takes the mark of an unsure word off", async () => {
    const ssn = await tokenFor(scope, "SSN", "666-47-3826");
    const ein = await tokenFor(scope, "EIN", "98-7654321");
    const answer = {
      taxpayer: { ssn: `${ssn}.`, lastName: "Ashgrove (?)" },
      k1s: [{ entityName: `Kelp LP, EIN ${ein}`, ein: `${ein} (?)`, endingBasis: 1200 }],
      interestPayers: ["Harbor Bank (?)"],
      dividendPayers: [],
      hasScheduleA: true,
      line7: null,
    };
    expect(await realValues(scope, answer, new Set([ssn, ein]))).toEqual({
      leftOut: 0,
      output: {
        ...answer,
        taxpayer: { ssn: "666-47-3826", lastName: "Ashgrove" },
        k1s: [{ entityName: "Kelp LP, EIN 98-7654321", ein: "98-7654321", endingBasis: 1200 }],
        interestPayers: ["Harbor Bank"],
      },
    });
  });

  it.each([
    ["a token of another page or document", { ssn: "[SSN-2]" }],
    ["a token nobody issued", { ssn: "[SSN-7]" }],
    ["a token of another kind", { ein: "[SSN-1]" }],
    ["a token without its brackets", { ssn: "SSN-1" }],
    ["a kind nobody has", { ssn: "[TAXPAYER-1]" }],
  ])("leaves %s blank and counts it", async (_, answer) => {
    const shown = await tokenFor(scope, "SSN", "666-47-3826");
    await tokenFor(scope, "SSN", "666-12-3456");
    const [field] = Object.keys(answer);
    const read = await realValues(scope, { ...answer, line11: 5 }, new Set([shown]));
    expect(read).toEqual({ output: { [field]: "", line11: 5 }, leftOut: 1 });
  });

  it("drops a payer it can't name, and does not count a masked number", async () => {
    const masked = await tokenFor(scope, "SSN", "XXX-XX-3826");
    const answer = { ssn: masked, interestPayers: ["Bank of [EIN-4]", "Harbor Bank"] };
    expect(await realValues(scope, answer, new Set([masked]))).toEqual({
      output: { ssn: "", interestPayers: ["Harbor Bank"] },
      leftOut: 1,
    });
  });
});

describe("withoutDetails", () => {
  const status = Object.assign(new Error("near 666-47-3826"), {
    name: "APICallError",
    statusCode: 429,
  });
  it.each([
    ["the status inside a wrapped error", new Error("x", { cause: status }), "(Error, status 429)"],
    [
      "no name that came from data",
      Object.assign(new Error("x"), { name: "SSN 666-47-3826" }),
      "(Error)",
    ],
    ["what was thrown, when it is no error", "666-47-3826", "(string)"],
  ])("gives %s", (_, error, words) => {
    vi.stubEnv("REDACT_IDS", "1");
    const { message, stack, cause } = withoutDetails(error) as Error;
    expect(message).toContain(words);
    expect(`${message} ${stack} ${String(cause)}`).not.toContain("666-47-3826");
    vi.unstubAllEnvs();
  });

  it("passes on our own words, and with the flag off every error as it is", () => {
    const ours = new ImportError("The file is damaged.");
    vi.stubEnv("REDACT_IDS", "1");
    expect(withoutDetails(ours)).toBe(ours);
    vi.stubEnv("REDACT_IDS", "");
    expect(withoutDetails(status)).toBe(status);
    vi.unstubAllEnvs();
  });
});
