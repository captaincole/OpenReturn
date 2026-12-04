/*
 * Law-audit findings of Form 8396 (docs/law-audit/fixes/8396.md): the Line 8
 * Credit Limit Worksheet's line 2 with Schedule 3 lines 2 and 3 that wait or
 * are gaps (F1), and a Form 8880 that files (F2).
 */

import { describe, expect, it } from "vitest";
import { creditLimitOf, type CreditLimitInfo } from "../../../../src/federal/8396/creditGap.js";

const files = (...formIds: string[]) =>
  Object.fromEntries(
    formIds.map((formId) => [
      formId,
      {
        decisionKey: `decisions.scope.must_file_${formId}`,
        value: true,
        derivation: {
          decidedBy: "engine" as const,
          rule: "test",
          triggeredByFactKeys: [],
          triggeredByDecisionKeys: [],
        },
      },
    ]),
  );

/* Form 1040 line 18 $3,000; no other credit. */
const FORM = { "form-1040.line.18": 3000, "form-1040.line.19": 0 };

const limit = (form: Record<string, unknown>, ...formIds: string[]) =>
  creditLimitOf(form, {
    filingStatus: "single",
    mustFile: files("form-8396", ...formIds),
  } as CreditLimitInfo);

describe("8396-F2: Form 8880 is computed, so line 2 takes Schedule 3 line 4", () => {
  it("a $400 saver's credit: line 3 is $2,600, not a gap", () => {
    expect(limit({ ...FORM, "schedule-3.0.line.4": 400 }, "form-8880")).toEqual({
      line1: 3000,
      line2: 400,
      line3: 2600,
    });
  });
});

describe("8396-F1: Schedule 3 lines 2 and 3 that wait are not $0", () => {
  it("Form 8863 files and line 3 is blank: the worksheet waits, not line 3 at $3,000", () => {
    expect(limit(FORM, "form-8863")).toBeUndefined();
  });

  it("Form 8863 files with a $1,500 credit: line 2 takes it", () => {
    expect(limit({ ...FORM, "schedule-3.0.line.3": 1500 }, "form-8863")).toMatchObject({
      line3: 1500,
    });
  });
});

describe("8396-F1: Form 2441's credit that waits", () => {
  it("Form 2441 claims a credit and line 11 is blank behind its tax limit: the worksheet waits", () => {
    const info = {
      filingStatus: "single",
      mustFile: files("form-8396", "form-2441"),
      dependentCareProviders: [{ name: "ABC Care", amountPaid: 3000 }],
      dependentCarePersons: [
        { factKey: "dependent_care.qualifying_person.kid", expensesPaid: 3000 },
      ],
    } as unknown as CreditLimitInfo;
    const form = { ...FORM, "form-2441.0.line.10_tax_liability_limit": 3000 };
    expect(creditLimitOf(form, info)).toBeUndefined();
  });
});
