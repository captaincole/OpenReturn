/*
 * Schedule CA (540NR) line 8z with a child's interest and dividends
 * (schedule-ca/childIncome.ts, 3803/scheduleCaLine8z.ts):
 * - schedule-ca-540nr-F28: on Form 540NR the parents' FTB 3803 election is
 *   asked, as on Form 540, before line 8z subtracts the federal Form 8814 amount.
 * - schedule-ca-540nr-F29: with Schedule D (540NR), a child's capital gain
 *   distributions make line 8z a gap, as with Schedule D (540).
 */

import { describe, expect, it } from "vitest";
import {
  makeChildInvestmentIncomeFactKey,
  makeDependentFactKey,
} from "../../../../../src/facts/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { resolve3803Info } from "../../../../../src/state/ca/3803/resolveInfo.js";
import { SCHEDULE_CA_BINDINGS } from "../../../../../src/state/ca/schedule-ca/bindings.js";
import { CHILD_CAPITAL_GAIN_GAP } from "../../../../../src/state/ca/schedule-ca/childIncome.js";

const decision = (decisionKey: string, value: unknown) => ({ decisionKey, decision: value });

/* A 12-year-old daughter with $3,000 of interest and $1,700 of dividends, on the parents' Form 8814. */
const CHILD_FACTS = [
  {
    key: makeDependentFactKey("ana"),
    category: "dependents",
    value: {
      firstName: "Ana",
      lastName: "Doe",
      relationship: "Daughter",
      ssn: "400000901",
      dob: "06/15/2012",
    },
  },
  {
    key: makeChildInvestmentIncomeFactKey("ana"),
    category: "dependents",
    value: {
      taxableInterest: 3000,
      ordinaryDividends: 1700,
      qualifiedDividends: 1200,
      estimatedTaxPaid: false,
      californiaEstimatedTaxPaid: false,
      hadOtherIncome: false,
    },
  },
];

const resolveOn = (californiaReturn: string) =>
  resolve3803Info(
    makeResolverInputs({
      facts: CHILD_FACTS,
      decisions: [
        decision("decisions.scope.must_file_8814", true),
        decision(californiaReturn, true),
      ],
    }),
  );

describe("schedule-ca-540nr-F28: the FTB 3803 election on Form 540NR", () => {
  it("Form 540: no decision yet, so line 8z waits", () => {
    const info = resolveOn("decisions.scope.must_file_ca_540");
    expect(info.mustFile?.["form-3803"]?.value).toBeUndefined();
    expect(info.childIncomeLine8z?.kind).toBe("waits");
  });

  it("Form 540NR: the same, not a silent subtraction of Form 8814 line 6", () => {
    const info = resolveOn("decisions.scope.must_file_540nr");
    expect(info.mustFile?.["form-3803"]?.value).toBeUndefined();
    expect(info.childIncomeLine8z?.kind).toBe("waits");
  });
});

describe("schedule-ca-540nr-F29: a child's capital gain distributions with Schedule D (540NR)", () => {
  type Bind = (form: never, info: never) => unknown;
  const columnB = SCHEDULE_CA_BINDINGS["1.line.b8z_subtractions"] as Bind;
  /* Form 8814 line 6 $1,300 with $325 of capital gain distributions; line 12 $975 on Schedule 1 line 8z. */
  const line8z = {
    kind: "figured",
    subtraction: 1300,
    addition: undefined,
    childCapitalGainDistributions: true,
    federalLine12: 975,
  };
  const form = { "1.line.b8z_federal": 975 } as never;
  const withSchedule = (formId: string) =>
    ({
      childIncomeLine8z: line8z,
      mustFile: { [formId]: { decisionKey: "k", value: true } },
    }) as never;

  for (const formId of ["schedule-d-ca", "schedule-d-540nr"]) {
    it(`${formId} files: line 8z column B is the named gap, not $1,300 against $975`, () => {
      expect(columnB(form, withSchedule(formId))).toMatchObject({
        unsupported: true,
        reason: CHILD_CAPITAL_GAIN_GAP,
      });
    });
  }
});
