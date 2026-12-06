/*
 * Form 8866 on a whole return: who files, Schedule 2 line 17n with and without
 * Form 8697, the header, the refund case and the gaps. The synthetic isam
 * scenario (interest owed, two copies) is the base.
 */

import { describe, expect, it } from "vitest";
import {
  INCOME_FORECAST_LOOK_BACK_FACT_KEY,
  LOOK_BACK_CATEGORY,
  LOOK_BACK_FACT_KEY,
  type IncomeForecastLookBackFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { alexScenario as wagesOnly } from "../../../scenarios/alex/index.js";
import { dagdaraLookBack } from "../../../scenarios/synthetic/dagdara/facts.js";
import { isamScenario as base } from "../../../scenarios/synthetic/isam/index.js";

const isLookBack = (fact: TaxFactRow) => fact.key === INCOME_FORECAST_LOOK_BACK_FACT_KEY;
const otherFacts = base.facts.filter((fact) => !isLookBack(fact));
const template = base.facts.find(isLookBack)!;
const baseValue = template.value as IncomeForecastLookBackFactValue;

const lookBack = (value: Partial<IncomeForecastLookBackFactValue>): TaxFactRow => ({
  ...template,
  value: { ...baseValue, ...value },
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8866-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const missing = result.forms.get("form-8866")?.missingInputs;
  return { files, field, value, missing };
}

const LINE_17N = "1.line.17n_lookback_interest_section_167g_460b";
const LINE_10 = "0.line.10_net_interest_owed";
const LINE_9A = "0.line.9a_net_interest_refunded";
const UNSUPPORTED = { ok: false, unsupported: true };

describe("Form 8866 who files", () => {
  it("files for an income forecast look-back fact, and its line 10 is Schedule 2 line 17n", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-8866")).toBe(true);
    expect(run.value("form-8866", LINE_10)).toBe(1_233);
    expect(run.value("schedule-2", LINE_17N)).toBe(1_233);
  });

  it("the explicit decision turns it off; line 17n is blank", () => {
    const run = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8866", false),
    ]);
    expect(run.files("form-8866")).toBe(false);
    expect(run.field("schedule-2", LINE_17N)).not.toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-2", LINE_17N)).toBeUndefined();
  });

  it("a decision to file with no fact waits for the fact, so Cade asks for it", () => {
    const run = evaluate(otherFacts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8866", true),
    ]);
    expect(run.files("form-8866")).toBe(true);
    expect(run.missing).toContain(INCOME_FORECAST_LOOK_BACK_FACT_KEY);
    expect(run.value("form-8866", LINE_10)).toBeUndefined();
    expect(run.value("schedule-2", LINE_17N)).toBeUndefined();
  });
});

describe("with no income forecast fact, nothing changes", () => {
  const without = evaluate(otherFacts);

  it("the form does not file and line 17n is blank (Schedule 2 has a rule for every line)", () => {
    expect(without.files("form-8866")).toBe(false);
    expect(without.field("schedule-2", LINE_17N)).not.toMatchObject(UNSUPPORTED);
    expect(without.value("schedule-2", LINE_17N)).toBeUndefined();
  });

  it("Schedule 2 line 21 and Form 1040 line 23 hold the self-employment tax alone", () => {
    const seTax = without.value("schedule-2", "0.line.4_self_employment_tax");
    expect(without.value("schedule-2", "1.line.21_total_other_taxes")).toBe(seTax);
    expect(without.value("form-1040", "line.23")).toBe(seTax);
  });

  it("with the fact, line 23 rises by line 17n exactly", () => {
    const withFact = evaluate(base.facts);
    expect(withFact.value("form-1040", "line.23")).toBe(
      (without.value("form-1040", "line.23") as number) + 1_233,
    );
  });
});

describe("Schedule 2 line 17n adds Form 8697 and Form 8866", () => {
  const contracts: TaxFactRow = {
    ...template,
    id: "f-contracts",
    category: LOOK_BACK_CATEGORY,
    key: LOOK_BACK_FACT_KEY,
    value: dagdaraLookBack,
  };

  it("both forms file: line 17n is 1,291 (Form 8697 line 10) + 1,233 (Form 8866 line 10)", () => {
    const run = evaluate([...base.facts, contracts]);
    expect(run.value("form-8697", "0.part1.10_net_interest_owed")).toBe(1_291);
    expect(run.value("form-8866", LINE_10)).toBe(1_233);
    expect(run.value("schedule-2", LINE_17N)).toBe(2_524);
  });

  it("Form 8697 alone: line 17n is Form 8697's amount, as before", () => {
    expect(evaluate([...otherFacts, contracts]).value("schedule-2", LINE_17N)).toBe(1_291);
  });

  it("a gap on either form makes line 17n a gap", () => {
    const gap = lookBack({ priorYears: [{ ...baseValue.priorYears[0], carryoverChanged: true }] });
    expect(evaluate([...otherFacts, gap, contracts]).field("schedule-2", LINE_17N)).toMatchObject(
      UNSUPPORTED,
    );
  });

  // Law audit 8866-F1: a filing look-back form waiting for its fact holds line 17n blank instead of counting as $0.
  it("Form 8697 owes interest while Form 8866 waits for its fact: line 17n waits (blank)", () => {
    const run = evaluate(
      [...otherFacts, contracts],
      [...base.decisions, decision("decisions.scope.must_file_8866", true)],
    );
    expect(run.files("form-8697")).toBe(true);
    expect(run.files("form-8866")).toBe(true);
    expect(run.missing).toContain(INCOME_FORECAST_LOOK_BACK_FACT_KEY);
    expect(run.value("schedule-2", LINE_17N)).toBeUndefined();
    expect(run.value("schedule-2", "1.line.18_total_additional_taxes")).toBeUndefined();
  });

  it("Form 8866 owes interest while Form 8697 waits for its fact: line 17n waits (blank)", () => {
    const run = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_8697", true),
    ]);
    expect(run.files("form-8697")).toBe(true);
    expect(run.files("form-8866")).toBe(true);
    expect(run.value("schedule-2", LINE_17N)).toBeUndefined();
    expect(run.value("schedule-2", "1.line.18_total_additional_taxes")).toBeUndefined();
  });

  it("Form 8697 owes interest while Form 8866 files with a net refund ($0 owed): line 17n is 1,291", () => {
    const refund = lookBack({
      priorYears: baseValue.priorYears.map((year) => ({
        ...year,
        taxOnAdjustedIncome: year.taxAsReported - 2_000,
      })),
    });
    const run = evaluate([...otherFacts, refund, contracts]);
    expect(run.files("form-8697")).toBe(true);
    expect(run.files("form-8866")).toBe(true);
    expect(run.value("form-8866", LINE_9A)).toBeGreaterThan(0);
    expect(run.value("schedule-2", LINE_17N)).toBe(1_291);
  });
});

describe("Schedule 2 files for look-back interest alone", () => {
  // A W-2 return with no other Schedule 2 tax: only line 17n can make it file.
  const onWages = (fact: TaxFactRow) =>
    evaluateScenario({
      filing: { id: "form-8866-wages", taxYear: wagesOnly.taxYear },
      facts: [
        ...wagesOnly.facts,
        { ...fact, userId: wagesOnly.userId, taxYear: wagesOnly.taxYear },
      ],
      decisions: wagesOnly.decisions,
      authEmail: null,
    });
  const valueOf = (result: ReturnType<typeof onWages>, formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const filesSchedule2 = (result: ReturnType<typeof onWages>) => {
    const form = result.forms.get("schedule-2");
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const before = evaluateScenario({
    filing: { id: "form-8866-wages", taxYear: wagesOnly.taxYear },
    facts: wagesOnly.facts,
    decisions: wagesOnly.decisions,
    authEmail: null,
  });

  it("Form 8866 interest owed files Schedule 2 and reaches Form 1040 lines 23 and 24", () => {
    const run = onWages(template);
    expect(filesSchedule2(before)).toBe(false);
    expect(filesSchedule2(run)).toBe(true);
    expect(valueOf(run, "schedule-2", LINE_17N)).toBe(1_233);
    expect(valueOf(run, "schedule-2", "1.line.21_total_other_taxes")).toBe(1_233);
    expect(valueOf(run, "form-1040", "line.23")).toBe(1_233);
    expect(valueOf(run, "form-1040", "line.24")).toBe(
      (valueOf(before, "form-1040", "line.24") as number) + 1_233,
    );
  });

  it("Form 8697 interest owed files Schedule 2 the same way", () => {
    const run = onWages({
      ...template,
      id: "f-contracts",
      category: LOOK_BACK_CATEGORY,
      key: LOOK_BACK_FACT_KEY,
      value: dagdaraLookBack,
    });
    expect(filesSchedule2(run)).toBe(true);
    expect(valueOf(run, "schedule-2", LINE_17N)).toBe(1_291);
    expect(valueOf(run, "form-1040", "line.23")).toBe(1_291);
  });

  it("interest to be refunded alone does not file Schedule 2", () => {
    const refund = lookBack({
      priorYears: baseValue.priorYears.map((year) => ({
        ...year,
        taxOnAdjustedIncome: year.taxAsReported - 2_000,
      })),
    });
    expect(filesSchedule2(onWages(refund))).toBe(false);
  });
});

describe("the header", () => {
  it("an individual: the SSN, the Individual box, no address with interest owed", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-8866", "0.header.identifying_number")).toBe("400008866");
    expect(run.value("form-8866", "0.header.taxpayer_type_individual")).toBe(true);
    expect(run.value("form-8866", "0.header.taxpayer_type_corporation")).toBeUndefined();
    expect(run.value("form-8866", "0.header.street_address")).toBeUndefined();
    expect(run.value("form-8866", "0.header.recomputation_year_ending")).toBe("12/31/2025");
  });

  it("one pass-through entity fills item C with its EIN digits; more than one is a gap", () => {
    const one = evaluate([
      ...otherFacts,
      lookBack({ entities: [{ name: "Riverbend Pictures LLC", ein: "00-0008866" }] }),
    ]);
    expect(one.value("form-8866", "0.header.pass_through_entity_name")).toBe(
      "Riverbend Pictures LLC",
    );
    expect(one.value("form-8866", "0.header.pass_through_entity_ein")).toBe("000008866");
    const two = evaluate([
      ...otherFacts,
      lookBack({
        entities: [
          { name: "A LLC", ein: "00-0000001" },
          { name: "B LLC", ein: "00-0000002" },
        ],
      }),
    ]);
    expect(two.field("form-8866", "0.header.pass_through_entity_name")).toMatchObject(UNSUPPORTED);
    expect(two.value("form-8866", LINE_10)).toBe(1_233);
  });

  it("an EIN that is not 9 digits is a gap on its box only", () => {
    const run = evaluate([
      ...otherFacts,
      lookBack({ entities: [{ name: "C LLC", ein: "12-345" }] }),
    ]);
    expect(run.field("form-8866", "0.header.pass_through_entity_ein")).toMatchObject(UNSUPPORTED);
    expect(run.value("form-8866", "0.header.pass_through_entity_name")).toBe("C LLC");
  });
});

describe("interest to be refunded", () => {
  const refund = evaluate([
    ...otherFacts,
    lookBack({
      priorYears: baseValue.priorYears.map((year) => ({
        ...year,
        taxOnAdjustedIncome: year.taxAsReported - 2_000,
      })),
      refundDeposit: {
        routingNumber: "111000025",
        accountNumber: "8866-01",
        accountType: "checking",
      },
    }),
  ]);

  it("line 9a, the deposit lines and the address print; line 10 and line 17n are blank", () => {
    expect(refund.value("form-8866", LINE_9A)).toBeGreaterThan(0);
    expect(refund.value("form-8866", LINE_10)).toBeUndefined();
    expect(refund.value("form-8866", "0.line.9b_routing_number")).toBe("111000025");
    expect(refund.value("form-8866", "0.line.9c_type_checking")).toBe(true);
    expect(refund.value("form-8866", "0.line.9c_type_savings")).toBeUndefined();
    expect(refund.value("form-8866", "0.line.9d_account_number")).toBe("8866-01");
    expect(refund.value("form-8866", "0.header.street_address")).toBe("2207 Pecan Hollow Drive");
    expect(refund.value("form-8866", "0.header.zip")).toBe("78745");
    expect(refund.value("schedule-2", LINE_17N)).toBeUndefined();
  });

  it("the paid-preparer section stays blank", () => {
    expect(refund.value("form-8866", "0.signing.preparer_name")).toBeUndefined();
  });
});

/* A refund of interest (line 9a above 0), with the account stated. */
const refundWith = (refundDeposit: IncomeForecastLookBackFactValue["refundDeposit"]) =>
  lookBack({
    priorYears: baseValue.priorYears.map((year) => ({
      ...year,
      taxOnAdjustedIncome: year.taxAsReported - 2_000,
    })),
    refundDeposit,
  });

const ACCOUNT = {
  routingNumber: "111000025",
  accountNumber: "8866-01",
  accountType: "checking",
} as const;

/* Law audit 8866-F2: "Include the apartment, suite, room, or other unit number after the street address" (::specific-instructions::b01). */
describe("the address line names the unit", () => {
  const apt: TaxFactRow = {
    ...otherFacts[0]!,
    id: "f-apt",
    category: "identity",
    key: "identity.address.apt",
    value: "Apt 4B",
  };

  it("prints the apartment after the street when filing separately for a refund", () => {
    const run = evaluate([...otherFacts, apt, refundWith(ACCOUNT)]);
    expect(run.value("form-8866", "0.header.street_address")).toBe(
      "2207 Pecan Hollow Drive Apt 4B",
    );
  });

  it("stays blank when interest is owed, even with an apartment on file", () => {
    const run = evaluate([...base.facts, apt]);
    expect(run.value("form-8866", "0.header.street_address")).toBeUndefined();
  });
});

/*
 * Law audit 8866-F3: "The routing number must be nine digits. The first two
 * digits must be 01 through 12 or 21 through 32" (::line-9b::b01); "The account
 * number can be up to 17 characters (both numbers and letters). Include hyphens
 * but omit spaces and special symbols" (::line-9d::b01).
 */
describe("the direct deposit account", () => {
  it("prints the account number without spaces and special symbols", () => {
    const run = evaluate([...otherFacts, refundWith({ ...ACCOUNT, accountNumber: "8866 -01#" })]);
    expect(run.value("form-8866", "0.line.9b_routing_number")).toBe("111000025");
    expect(run.value("form-8866", "0.line.9c_type_checking")).toBe(true);
    expect(run.value("form-8866", "0.line.9d_account_number")).toBe("8866-01");
    expect(run.missing).toEqual([]);
  });

  it("accepts routing prefix 21-32 and a 17-character alphanumeric-and-hyphen account number", () => {
    const run = evaluate([
      ...otherFacts,
      refundWith({
        routingNumber: "321270742",
        accountNumber: "AB12-3456-7890-12",
        accountType: "savings",
      }),
    ]);
    expect(run.value("form-8866", "0.line.9b_routing_number")).toBe("321270742");
    expect(run.value("form-8866", "0.line.9c_type_savings")).toBe(true);
    expect(run.value("form-8866", "0.line.9d_account_number")).toBe("AB12-3456-7890-12");
    expect(run.missing).toEqual([]);
  });

  it.each([
    ["a routing number that starts 13", { ...ACCOUNT, routingNumber: "131000025" }],
    ["a routing number that starts 00", { ...ACCOUNT, routingNumber: "001000025" }],
    ["an eight-digit routing number", { ...ACCOUNT, routingNumber: "11100002" }],
    ["a non-digit routing number", { ...ACCOUNT, routingNumber: "11100002A" }],
    ["an account number of 18 characters", { ...ACCOUNT, accountNumber: "123456789012345678" }],
    ["an account number with only spaces and symbols", { ...ACCOUNT, accountNumber: "   ###" }],
  ])("%s: lines 9b to 9d stay blank and Cade asks again", (_, account) => {
    const run = evaluate([...otherFacts, refundWith(account)]);
    expect(run.value("form-8866", LINE_9A)).toBeGreaterThan(0);
    expect(run.value("form-8866", "0.line.9b_routing_number")).toBeUndefined();
    expect(run.value("form-8866", "0.line.9c_type_checking")).toBeUndefined();
    expect(run.value("form-8866", "0.line.9c_type_savings")).toBeUndefined();
    expect(run.value("form-8866", "0.line.9d_account_number")).toBeUndefined();
    expect(run.missing).toEqual([INCOME_FORECAST_LOOK_BACK_FACT_KEY]);
  });
});

describe("gaps on the return", () => {
  it("a prior year that is not before 2025 is a gap on every amount line and on line 17n", () => {
    const run = evaluate([
      ...otherFacts,
      lookBack({ priorYears: [{ ...baseValue.priorYears[0], taxYear: 2025 }] }),
    ]);
    expect(run.field("form-8866", "0.line.1_taxable_income_prior_years_col_a")).toMatchObject(
      UNSUPPORTED,
    );
    expect(run.field("schedule-2", LINE_17N)).toMatchObject(UNSUPPORTED);
  });

  it("a negative line 3 stops lines 7, 8, (c), 10 and 17n, not lines 1 to 6", () => {
    const run = evaluate([
      ...otherFacts,
      lookBack({ priorYears: [{ ...baseValue.priorYears[0], taxableIncome: -50_000 }] }),
    ]);
    expect(run.value("form-8866", "0.line.6_increase_or_decrease_in_tax_col_a")).toBe(7_319);
    expect(run.field("form-8866", "0.line.7_interest_due_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-8866", LINE_10)).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-2", LINE_17N)).toMatchObject(UNSUPPORTED);
  });
});
