/*
 * A notary public's fees are not self-employment income: "Do not enter your
 * net profit from line 31 on Schedule SE (Form 1040), line 2"
 * (irs-1040sc-inst-2025::sec::line-31::b03; section 1402(c)(1); 26 CFR
 * 1.1402(c)-2(b)). Law audit schedule-c-F24. The synthetic caraline
 * scenario's identity with a W-2 job and a notary business.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeW2FactKey,
  type BusinessFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { caralineScenario as base } from "../../../scenarios/synthetic/caraline/index.js";

const identity = base.facts.filter((fact) => fact.category === "identity");
const template = base.facts[0]!;

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const job = row("wages", makeW2FactKey("prairie-hardware"), {
  owner: "taxpayer",
  employerName: "Prairie Hardware Co",
  employerEin: "00-0000301",
  box1: 30000,
  box2: 2000,
  box3: 30000,
  box5: 30000,
});

const business = (slug: string, receipts: number, notaryPublic?: boolean): TaxFactRow =>
  row("self_employment", makeBusinessFactKey(slug), {
    owner: "taxpayer",
    activity: slug,
    code: "541990",
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: receipts,
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
    ...(notaryPublic === undefined ? {} : { notaryPublic }),
  } satisfies BusinessFactValue);

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-se-notary", taxYear: base.taxYear },
    facts: [...identity, ...facts],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-se");
  const line = (id: string) => {
    const found = form?.fields.find((field) => field.fieldId === `schedule-se.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  return { line, files };
}

describe("a notary public's net profit (schedule-c-F24)", () => {
  it("files no Schedule SE for notary fees alone", () => {
    expect(evaluate([job, business("notary", 10000, true)]).files).toBe(false);
  });

  it("keeps the notary profit out of line 3 next to other self-employment income", () => {
    const result = evaluate([job, business("notary", 10000, true), business("tuning", 5000)]);
    expect(result.files).toBe(true);
    expect(result.line("0.line.3")).toBe(5000);
  });

  it("taxes the same profit when the business is not a notary's", () => {
    expect(evaluate([job, business("consulting", 10000)]).line("0.line.3")).toBe(10000);
  });
});
