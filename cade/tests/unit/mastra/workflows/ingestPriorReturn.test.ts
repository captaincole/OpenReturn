import { PDFDocument } from "@cantoo/pdf-lib";
import { PRIOR_YEAR_RETURN_KEYS } from "@openreturn/engine/facts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formYearText } from "../../../../src/mastra/workflows/ingestPriorReturn/formYears";
import {
  countPages,
  slicePdfPages,
} from "../../../../src/mastra/workflows/ingestPriorReturn/pdfPages";
import type { TriagedPage } from "../../../../src/mastra/workflows/ingestPriorReturn/schemas";
import { buildPriorYearFacts } from "../../../../src/mastra/workflows/ingestPriorReturn/toFacts";
import {
  MAX_GROUP_PAGES,
  planExtractionGroups,
} from "../../../../src/mastra/workflows/ingestPriorReturn/triage";

const REPO_ROOT = path.resolve(__dirname, "../../../../..");
const TCB_2024_PDF = path.join(
  REPO_ROOT,
  "engine/tests/scenarios/tcb-us-010/docs/04-form-1040-2024.pdf",
);

describe("prior-year return PDF plumbing", () => {
  it("counts the pages and slices a single page cleanly", async () => {
    const bytes = new Uint8Array(readFileSync(TCB_2024_PDF));
    expect(await countPages(bytes)).toBe(2);
    expect(await countPages(await slicePdfPages(bytes, [2]))).toBe(1);
  });

  it("rejects non-PDF bytes with a clear message", async () => {
    await expect(countPages(new TextEncoder().encode("not a pdf"))).rejects.toThrow(/valid PDF/i);
  });

  it("slices a file that is protected against changes with its content", async () => {
    const plain = readFileSync(TCB_2024_PDF);
    const guarded = await protect(plain, "");
    const [fromPlain, fromGuarded] = [
      await slicePdfPages(plain, [1]),
      await slicePdfPages(guarded, [1]),
    ];
    expect(fromGuarded.length).toBeGreaterThan(fromPlain.length * 0.9);
  });

  it("says so when a file needs a password", async () => {
    const locked = await protect(readFileSync(TCB_2024_PDF), "secret");
    await expect(countPages(locked)).rejects.toThrow(/password-protected/);
  });
});

async function protect(bytes: Uint8Array, userPassword: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(bytes);
  pdf.encrypt({ ownerPassword: "owner", userPassword, permissions: {} });
  return pdf.save();
}

describe("the words of the reader's prompts", () => {
  it("name the standard deduction and the lines of the return's own year", () => {
    expect(formYearText(2024)).toMatchObject({ year: "2024 ", nextYear: "2025", movedLines: "" });
    expect(formYearText(2024).standardDeduction).toContain("$14,600");
    /* The engine's own table for 2025 (engine/src/data/standardDeduction.ts). */
    for (const amount of ["$15,750", "$31,500", "$23,625"])
      expect(formYearText(2025).standardDeduction).toContain(amount);
    expect(formYearText(2025).movedLines).toContain("line 11a as line11");
  });

  it("name no amount for a year that nobody checked", () => {
    for (const year of [2021, undefined])
      expect(formYearText(year).standardDeduction).not.toContain("$");
  });
});

describe("planExtractionGroups (triage planner)", () => {
  it("drops boilerplate, chunks large groups to <= MAX_GROUP_PAGES, and detects return year", () => {
    const pages: TriagedPage[] = [
      {
        page: 1,
        formCode: "boilerplate",
        taxYear: null,
        jurisdiction: "unknown",
        title: "Cover letter",
      },
      {
        page: 2,
        formCode: "form_1040",
        taxYear: 2024,
        jurisdiction: "federal",
        title: "Form 1040 p1",
      },
      {
        page: 3,
        formCode: "form_1040",
        taxYear: 2024,
        jurisdiction: "federal",
        title: "Form 1040 p2",
      },
      {
        page: 4,
        formCode: "schedule_2",
        taxYear: 2024,
        jurisdiction: "federal",
        title: "Schedule 2",
      },
      {
        page: 5,
        formCode: "schedule_a",
        taxYear: 2024,
        jurisdiction: "federal",
        title: "Schedule A",
      },
      ...Array.from({ length: 8 }, (_, idx) => ({
        page: 6 + idx,
        formCode: "schedule_e" as const,
        taxYear: 2024,
        jurisdiction: "federal" as const,
        title: `Schedule E copy ${idx + 1}`,
      })),
      {
        page: 14,
        formCode: "boilerplate",
        taxYear: null,
        jurisdiction: "unknown",
        title: "Form 8879 e-file",
      },
    ];

    const plan = planExtractionGroups(pages, 2024);
    expect(plan.detectedReturnYear).toBe(2024);
    expect(plan.boilerplatePages).toEqual([1, 14]);
    expect(plan.warnings).toEqual([]);

    const core = plan.groups.find((group) => group.kind === "federal_core");
    expect(core?.pages).toEqual([2, 3, 4]);

    const entityGroups = plan.groups.filter((group) => group.kind === "federal_entities");
    expect(entityGroups).toHaveLength(2);
    expect(entityGroups.every((group) => group.pages.length <= MAX_GROUP_PAGES)).toBe(true);
  });

  it("warns on Form 1040-X amended return or mismatched tax year", () => {
    const pages: TriagedPage[] = [
      {
        page: 1,
        formCode: "form_1040x",
        taxYear: 2023,
        jurisdiction: "federal",
        title: "Form 1040-X",
      },
    ];
    const plan = planExtractionGroups(pages, 2024);
    expect(plan.warnings.some((warning) => /1040-X/i.test(warning))).toBe(true);
    expect(plan.warnings.some((warning) => /2023/.test(warning))).toBe(true);
  });
});

describe("buildPriorYearFacts", () => {
  it("converts extracted bundles into clean prior_year_return.* facts without empty/redacted fields", () => {
    const facts = buildPriorYearFacts({
      returnYear: 2024,
      filename: "becerra-2024.pdf",
      bundle: {
        federalCore: {
          returnYear: 2024,
          filingStatus: "married_filing_jointly",
          taxpayer: {
            firstName: "Xavier",
            lastName: "Becerra",
            ssn: "",
            occupation: "US HHS Secretary",
            bornBeforeThreshold: "yes",
            blind: "no",
          },
          spouse: {
            firstName: "Carolyn",
            lastName: "Reyes",
            ssn: "",
            occupation: "Physician",
            bornBeforeThreshold: "yes",
            blind: "no",
          },
          address: { street: "", apt: "", city: "", state: "", zip: "" },
          dependents: [],
          spouseItemizesSeparate: "unknown",
          digitalAssets: "no",
          itemized: "no",
          filedForm2555: "no",
          preparerName: "Robert J. Herrera, EA",
          form1040Lines: [
            { line: "line11", amount: 481_105 },
            { line: "line15", amount: 432_413 },
            { line: "line22", amount: 91_836 },
            { line: "line24", amount: 116_022 },
            { line: "line36", amount: 13_661 },
          ],
          schedule2Lines: [
            { line: "line4", amount: 15_000 },
            { line: "line11", amount: 1_500 },
            { line: "line12", amount: 5_000 },
            { line: "line21", amount: 24_186 },
          ],
          schedule3Lines: [],
        },
        federalSchedule1: {
          schedule1Lines: [
            { line: "line3", amount: 151_711 },
            { line: "line5", amount: 109_894 },
            { line: "line10", amount: 263_048 },
          ],
        },
        federalEntities: [
          {
            k1s: [],
            rentals: [
              {
                description: "Property A",
                address: "",
                propertyType: "single_family",
                ubia: 48_866,
                suspendedPassiveLoss: null,
                priorYearDepreciation: null,
              },
            ],
            businesses: [],
            interestPayers: ["Sierra Savings Bank"],
            dividendPayers: ["Capitol Brokerage"],
            childcareProviders: [],
            hasHouseholdEmployee: "no",
            hasForeignAccounts: "no",
          },
        ],
        tokens: { input: 0, output: 0 },
      },
      groups: [
        {
          id: "federal_core",
          kind: "federal_core",
          pages: [1, 2, 3],
          formCodes: ["form_1040", "schedule_2"],
        },
        {
          id: "federal_entities",
          kind: "federal_entities",
          pages: [6, 7],
          formCodes: ["schedule_b", "schedule_e"],
        },
      ],
      formsDetected: ["form_1040", "schedule_2", "schedule_b", "schedule_e"],
    });

    const byKey = new Map(facts.map((fact) => [fact.key, fact]));
    const form1040 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form1040);
    expect(form1040?.category).toBe("prior_year_return");
    expect(form1040?.sourceNote).toContain("pp. 1, 2, 3");
    /* Redacted all-empty address must be stripped completely. */
    expect((form1040?.value as { address?: unknown }).address).toBeUndefined();
    expect(byKey.has(PRIOR_YEAR_RETURN_KEYS.schedule2)).toBe(true);
    expect(byKey.has(PRIOR_YEAR_RETURN_KEYS.entityCarryovers)).toBe(true);
    expect(byKey.has(PRIOR_YEAR_RETURN_KEYS.recurringSources)).toBe(true);
  });
});
