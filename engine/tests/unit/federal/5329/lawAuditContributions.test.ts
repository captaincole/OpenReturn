/*
 * Law audit 5329-F16 and 5329-F19: Roth IRA and ABLE contributions stated
 * only for the saver's credit (Form 8880 line 1) still file Form 5329 Parts IV
 * and VIII when they pass the limit ("The contributions for 2025 to your ...
 * Roth IRAs ... or ABLE accounts exceed your maximum contribution limit",
 * irs-5329-inst-2025::sec::who-must-file::b02; usc-26-2025::sec::s4973::f, ::h).
 * The base is alex: single, born 2002, one W-2, no other Schedule 2 tax.
 */

import { describe, expect, it } from "vitest";
import {
  makeSaversCreditFactKey,
  makeTaxFavoredAccountsFactKey,
  type SaversCreditFactValue,
  type TaxFavoredAccountsFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const template = base.facts[0];
const fact = (key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category: "retirement",
  key,
  value,
});
const saversCredit = (value: Partial<SaversCreditFactValue>) =>
  fact(makeSaversCreditFactKey("taxpayer"), {
    fullTimeStudent: false,
    claimedAsDependent: false,
    otherDistributions: 0,
    ...value,
  });
const accounts = (value: TaxFavoredAccountsFactValue) =>
  fact(makeTaxFavoredAccountsFactKey("taxpayer"), value);

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-5329-law-audit-contributions", taxYear: base.taxYear },
    facts: [...base.facts, ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-5329");
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    missing: form?.missingInputs ?? [],
    value,
    line8: value("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts"),
  };
}

describe("5329-F16: Roth IRA contributions stated for the saver's credit", () => {
  it("$8,000 against the $7,000 limit files Part IV and asks for the year-end value", () => {
    const run = evaluate([saversCredit({ rothIraContributions: 8_000 })]);
    expect(run.files).toBe(true);
    expect(run.missing).toContain(makeTaxFavoredAccountsFactKey("taxpayer"));
  });

  it("with the year-end value: line 23 is $1,000 and Schedule 2 line 8 takes $60", () => {
    const run = evaluate([
      saversCredit({ rothIraContributions: 8_000 }),
      accounts({ rothIraYearEndValue: 9_000 }),
    ]);
    expect(run.value("form-5329", "0.line.23_roth_ira_excess_2025")).toBe(1_000);
    expect(run.line8).toBe(60);
  });

  it("the Form 5329 answer wins when both state the contributions", () => {
    const run = evaluate([
      saversCredit({ rothIraContributions: 8_000 }),
      accounts({ rothIraContributions: 7_500, rothIraYearEndValue: 9_000 }),
    ]);
    expect(run.value("form-5329", "0.line.23_roth_ira_excess_2025")).toBe(500);
  });
});

describe("5329-F19: ABLE contributions stated for the saver's credit", () => {
  it("$21,000 against the $19,000 limit: line 50 is $2,000 and line 8 takes $120", () => {
    const run = evaluate([
      saversCredit({ ableContributions: 21_000 }),
      accounts({ ableYearEndValue: 30_000 }),
    ]);
    expect(run.files).toBe(true);
    expect(run.value("form-5329", "1.line.50_able_excess_contributions_2025")).toBe(2_000);
    expect(run.line8).toBe(120);
  });
});

describe("no excess and no early distribution: no Form 5329", () => {
  // ::who-must-file::b02: only contributions that "exceed your maximum contribution limit".
  it("$1,000 to a Roth IRA, stated for the saver's credit: no Form 5329 and no Schedule 2 line 8", () => {
    const run = evaluate([saversCredit({ rothIraContributions: 1_000, ableContributions: 500 })]);
    expect(run.files).toBe(false);
    expect(run.line8).toBeUndefined();
    expect(run.value("form-1040", "line.23")).toBeUndefined();
  });
});
