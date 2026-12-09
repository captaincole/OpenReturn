/*
 * FTB 3835 on a whole return: who files, what it asks, lines 1 to 6 with
 * and without the tax limiting the credit, the gaps, the header, line 7 to
 * Form 540 line 63, and "no facts, nothing changes". The synthetic kumira
 * (an own allocation) and myrelle (a recapture) scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  CA_HISTORIC_REHAB_KEYS,
  makeInterestFactKey,
  makeSocialSecurityFactKey,
  makeW2FactKey,
  PUERTO_RICO_RESIDENCE_KEY,
  type CaHistoricRehabAllocationFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { kumiraScenario as base } from "../../../../scenarios/synthetic/kumira/index.js";
import { myrelleScenario } from "../../../../scenarios/synthetic/myrelle/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const REHAB_KEYS: string[] = Object.values(CA_HISTORIC_REHAB_KEYS);
const withoutRehab = (facts: TaxFactRow[]) =>
  facts.filter((fact) => !REHAB_KEYS.includes(fact.key));

const OWN: CaHistoricRehabAllocationFactValue = {
  confirmationNumber: "SHRTC-25-0418",
  generatedBy: "taxpayer",
  currentYearCredit: 22000,
  qualifiedResidence: true,
  priorResidenceCreditInLastNineYears: false,
};
const K1: CaHistoricRehabAllocationFactValue = {
  confirmationNumber: "SHRTC-25-0990",
  generatedBy: "pass_through_entity",
  entityName: "Mission Adobe Partners LLC",
  entityIdType: "sos_file_number",
  entityId: "202512345678",
  currentYearCredit: 3000.4,
  qualifiedResidence: false,
};

const allocation = (value: unknown) =>
  row("state_local_tax", CA_HISTORIC_REHAB_KEYS.allocation, value);
const carryover = (value: number) => row("other", CA_HISTORIC_REHAB_KEYS.carryover, value);
const recapture = (value: unknown) =>
  row("state_local_tax", CA_HISTORIC_REHAB_KEYS.recapture, value);

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3835-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-3835", `0.line.${id}`);
  const header = (id: string) => value("form-3835", `0.header.${id}`);
  const form540 = (id: string) => value("form-540", id);
  const missing = result.forms.get("form-3835")?.missingInputs ?? [];
  return { files, field, value, line, header, form540, missing };
}

const reasonOf = (result: unknown) =>
  (result as { unsupported?: boolean; reason?: string } | undefined)?.unsupported === true
    ? ((result as { reason: string }).reason ?? "")
    : "";

const base0 = withoutRehab(base.facts);

describe("FTB 3835 who files", () => {
  it("files with kumira's allocation and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3835")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("does not file with no facts, and Form 540 keeps its values", () => {
    const run = evaluate(base0);
    expect(run.files("form-3835")).toBe(false);
    expect(reasonOf(run.field("form-540", "line.43_credit_amount"))).not.toBe("");
    expect(run.form540("line.48_tax_after_credits")).toBe(9705);
    expect(run.form540("line.63_other_taxes_credit_recapture")).toBeUndefined();
    expect(run.form540("line.64_total_tax")).toBe(9705);
  });

  it("asks for the allocation when only a carryover or a recapture is stated", () => {
    const carried = evaluate([...base0, carryover(700)]);
    expect(carried.files("form-3835")).toBe(true);
    expect(carried.missing).toEqual([CA_HISTORIC_REHAB_KEYS.allocation]);
    const recaptured = evaluate([
      ...base0,
      recapture({ event: "residence_not_principal", creditAllowed: 9000 }),
    ]);
    expect(recaptured.missing).toEqual([
      CA_HISTORIC_REHAB_KEYS.allocation,
      CA_HISTORIC_REHAB_KEYS.carryover,
    ]);
  });

  it("asks for the carryover with an allocation", () => {
    const run = evaluate([...base0, allocation(OWN)]);
    expect(run.missing).toEqual([CA_HISTORIC_REHAB_KEYS.carryover]);
    expect(run.line("4_total_available_credit")).toBeUndefined();
  });

  it("follows the explicit decision", () => {
    const decisions = [
      ...base.decisions,
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key: "decisions.scope.must_file_3835",
        decision: false,
        rationale: "t",
      }),
    ];
    expect(evaluate(base.facts, decisions).files("form-3835")).toBe(false);
  });
});

describe("FTB 3835 the allocation's answers", () => {
  it("asks again for a residence credit outside $5,000 to $25,000", () => {
    for (const credit of [4999, 25001]) {
      const run = evaluate([
        ...base0,
        allocation({ ...OWN, currentYearCredit: credit }),
        carryover(0),
      ]);
      expect(run.missing).toEqual([CA_HISTORIC_REHAB_KEYS.allocation]);
      expect(run.line("1_ctcac_allocated_credit")).toBeUndefined();
    }
    const edge = evaluate([
      ...base0,
      allocation({ ...OWN, currentYearCredit: 25000 }),
      carryover(0),
    ]);
    expect(edge.line("1_ctcac_allocated_credit")).toBe(25000);
  });

  it("asks for the entity of a K-1 credit and the use of an own building", () => {
    const { entityName: _name, ...noName } = K1;
    expect(evaluate([...base0, allocation(noName), carryover(0)]).missing).toEqual([
      CA_HISTORIC_REHAB_KEYS.allocation,
    ]);
    const building = { ...OWN, qualifiedResidence: false };
    expect(evaluate([...base0, allocation(building), carryover(0)]).missing).toEqual([
      CA_HISTORIC_REHAB_KEYS.allocation,
    ]);
  });
});

describe("FTB 3835 lines", () => {
  it("kumira: the credit limited by the tax, the rest carried", () => {
    const run = evaluate(base.facts);
    expect(run.line("1_ctcac_allocated_credit")).toBe(22000);
    expect(run.line("2_pass_through_credit_k1")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBe(22000);
    expect(run.line("5a_credit_claimed")).toBe(9705);
    expect(run.line("6_credit_carryover_future_years")).toBe(12295);
    expect(run.form540("line.43_credit_code")).toBe("243");
    expect(run.form540("line.48_tax_after_credits")).toBe(0);
  });

  it("a K-1 credit with a carryover: line 2, line 3, and the whole credit used", () => {
    const run = evaluate([...base0, allocation(K1), carryover(1500)]);
    expect(run.line("1_ctcac_allocated_credit")).toBeUndefined();
    expect(run.line("2_pass_through_credit_k1")).toBe(3000);
    expect(run.line("3_credit_carryover_prior_year")).toBe(1500);
    expect(run.line("4_total_available_credit")).toBe(4500);
    expect(run.line("5a_credit_claimed")).toBe(4500);
    expect(run.line("6_credit_carryover_future_years")).toBe(0);
    expect(run.form540("line.43_credit_amount")).toBe(4500);
    expect(run.form540("line.48_tax_after_credits")).toBe(9705 - 4500);
  });

  it("a carryover alone, in a later year of the credit", () => {
    const later = { ...K1, currentYearCredit: 0 };
    const run = evaluate([...base0, allocation(later), carryover(800)]);
    expect(run.line("2_pass_through_credit_k1")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBe(800);
    expect(run.line("5a_credit_claimed")).toBe(800);
  });
});

describe("FTB 3835 header", () => {
  it("names the taxpayer for an own allocation, never 'same'", () => {
    const run = evaluate(base.facts);
    expect(run.header("generating_taxpayer_name")).toBe("Kumira Halvorsen");
    expect(run.header("generating_taxpayer_id_number_type")).toBe("ssn_or_itin");
    expect(run.header("allocation_confirmation_number")).toBe("SHRTC-25-0418");
  });

  it("puts an entity's Secretary of State number on its own line", () => {
    const run = evaluate([...base0, allocation(K1), carryover(0)]);
    expect(run.header("generating_taxpayer_name")).toBe("Mission Adobe Partners LLC");
    expect(run.header("generating_taxpayer_id_number_type")).toBeUndefined();
    expect(run.header("generating_taxpayer_id_number")).toBeUndefined();
    expect(run.header("generating_taxpayer_sos_file_number")).toBe("202512345678");
  });
});

describe("FTB 3835 gaps", () => {
  const gapOf = (value: Partial<CaHistoricRehabAllocationFactValue>) => {
    const run = evaluate([...base0, allocation({ ...OWN, ...value }), carryover(0)]);
    return [reasonOf(run.field("form-3835", "0.line.5a_credit_claimed")), run] as const;
  };

  it("a disregarded single member LLC, a second confirmation number, a business building", () => {
    expect(gapOf({ throughDisregardedSmllc: true })[0]).toContain("disregarded");
    expect(gapOf({ hasOtherConfirmationNumbers: true })[0]).toContain("separate form FTB 3835");
    const [reason, run] = gapOf({ qualifiedResidence: false, businessOrRentalUse: true });
    expect(reason).toContain("depreciation");
    expect(run.line("4_total_available_credit")).toBe(22000);
    expect(reasonOf(run.field("form-540", "line.43_credit_amount"))).toContain("depreciation");
  });

  it("an own building held for neither business nor rent has no gap", () => {
    const [reason, run] = gapOf({ qualifiedResidence: false, businessOrRentalUse: false });
    expect(reason).toBe("");
    expect(run.line("5a_credit_claimed")).toBe(9705);
  });
});

describe("FTB 3835 line 7 and Form 540 line 63", () => {
  it("myrelle: 60% of $40,000 recaptured two full years after it was placed in service", () => {
    const run = evaluate(myrelleScenario.facts, myrelleScenario.decisions);
    expect(run.line("7_credit_recapture")).toBe(24000);
    expect(run.form540("line.63_other_taxes_credit_recapture")).toBe(24000);
    const tax = run.form540("line.48_tax_after_credits") as number;
    expect(run.form540("line.64_total_tax")).toBe(tax + 24000);
  });

  it("a residence not used as the principal residence recaptures the whole credit", () => {
    const run = evaluate([
      ...base.facts,
      recapture({ event: "residence_not_principal", creditAllowed: 6000 }),
    ]);
    expect(run.line("7_credit_recapture")).toBe(6000);
    expect(run.form540("line.63_other_taxes_credit_recapture")).toBe(6000);
    expect(run.form540("line.64_total_tax")).toBe(6000);
  });

  it("an event with no dates waits, and so does Form 540 line 64", () => {
    const run = evaluate([...base.facts, recapture({ event: "disposition", creditAllowed: 6000 })]);
    expect(run.missing).toEqual([CA_HISTORIC_REHAB_KEYS.recapture]);
    expect(run.line("7_credit_recapture")).toBeUndefined();
    expect(run.form540("line.64_total_tax")).toBeUndefined();
  });
});

const withWages = (facts: TaxFactRow[], amount: number): TaxFactRow[] =>
  facts.map((fact) =>
    fact.key === makeW2FactKey("pacific-kelp")
      ? {
          ...fact,
          value: { ...(fact.value as W2FactValue), box1: amount, box16: amount },
        }
      : fact,
  );

const OWN_FIRST = OWN;

describe("FTB 3835 qualified residence $200,000 MAGI limit (3835-F1)", () => {
  it("disallows line 1 when federal AGI exceeds $200,000, while keeping line 3 carryover", () => {
    const over = evaluate([...withWages(base0, 250000), allocation(OWN_FIRST), carryover(0)]);
    expect(over.line("1_ctcac_allocated_credit")).toBeUndefined();
    expect(over.line("4_total_available_credit")).toBe(0);
    expect(over.line("5a_credit_claimed")).toBe(0);
    expect(over.form540("line.43_credit_amount")).toBeUndefined();

    const withCarry = evaluate([
      ...withWages(base0, 250000),
      allocation(OWN_FIRST),
      carryover(4000),
    ]);
    expect(withCarry.line("1_ctcac_allocated_credit")).toBeUndefined();
    expect(withCarry.line("3_credit_carryover_prior_year")).toBe(4000);
    expect(withCarry.line("4_total_available_credit")).toBe(4000);
    expect(withCarry.line("5a_credit_claimed")).toBe(4000);
  });

  it("allows line 1 at $200,000 MAGI and disallows it at $200,001", () => {
    const atLimit = evaluate([...withWages(base0, 200000), allocation(OWN_FIRST), carryover(0)]);
    expect(atLimit.line("1_ctcac_allocated_credit")).toBe(22000);

    const overLimit = evaluate([...withWages(base0, 200001), allocation(OWN_FIRST), carryover(0)]);
    expect(overLimit.line("1_ctcac_allocated_credit")).toBeUndefined();
    expect(overLimit.line("4_total_available_credit")).toBe(0);
  });

  it("uses IRC section 86(b)(2) MAGI: adds tax-exempt interest and Puerto Rico exclusion, excludes taxable social security", () => {
    const withTaxExempt = evaluate([
      ...withWages(base0, 195000),
      row("investment_income", makeInterestFactKey("muni"), { payerName: "CA Muni", box8: 6000 }),
      allocation(OWN_FIRST),
      carryover(0),
    ]);
    expect(withTaxExempt.line("1_ctcac_allocated_credit")).toBeUndefined();
    expect(withTaxExempt.line("4_total_available_credit")).toBe(0);

    // $190,000 wages + $20,000 SSA-1099 -> $17,000 taxable SS, $207,000 AGI, but $190,000 section 86(b)(2) MAGI.
    const withSocialSecurity = evaluate([
      ...withWages(base0, 190000),
      row("retirement", makeSocialSecurityFactKey("ssa"), { payerName: "SSA", box5: 20000 }),
      allocation(OWN_FIRST),
      carryover(0),
    ]);
    expect(withSocialSecurity.value("form-1040", "line.11b")).toBe(207000);
    expect(withSocialSecurity.line("1_ctcac_allocated_credit")).toBe(22000);

    const withPuertoRico = evaluate([
      ...withWages(base0, 180000),
      row("foreign", PUERTO_RICO_RESIDENCE_KEY, {
        excludedIncome: 30000,
        excludedGrossIncome: 0,
        socialSecurityTaxWithheld: 0,
        medicareTaxWithheld: 0,
      }),
      allocation(OWN_FIRST),
      carryover(0),
    ]);
    expect(withPuertoRico.line("1_ctcac_allocated_credit")).toBeUndefined();
    expect(withPuertoRico.line("4_total_available_credit")).toBe(0);
  });

  it("does not apply the $200,000 ceiling to non-residence or pass-through allocations", () => {
    const building = evaluate([
      ...withWages(base0, 250000),
      allocation({ ...OWN, qualifiedResidence: false, businessOrRentalUse: false }),
      carryover(0),
    ]);
    expect(building.line("1_ctcac_allocated_credit")).toBe(22000);

    const k1 = evaluate([...withWages(base0, 250000), allocation(K1), carryover(0)]);
    expect(k1.line("2_pass_through_credit_k1")).toBe(3000);
  });
});

describe("FTB 3835 disposition recapture carryover reduction (3835-F2)", () => {
  it("reduces line 3 carryover by the IRC section 50(a) recapture percentage on disposition", () => {
    /*
     * Placed in service 2023-06-15, disposed 2025-09-30: 2 full years -> 60% recapture.
     * $20,000 carryover reduced by $12,000 to $8,000.
     */
    const run = evaluate([
      ...base0,
      allocation({ ...K1, currentYearCredit: 0 }),
      carryover(20000),
      recapture({
        event: "disposition",
        creditAllowed: 40000,
        placedInService: "2023-06-15",
        eventDate: "2025-09-30",
      }),
    ]);
    expect(run.line("3_credit_carryover_prior_year")).toBe(8000);
    expect(run.line("4_total_available_credit")).toBe(8000);
    expect(run.line("5a_credit_claimed")).toBe(8000);
    expect(run.line("6_credit_carryover_future_years")).toBe(0);
    expect(run.line("7_credit_recapture")).toBe(24000);
  });

  it("leaves line 3 unchanged for residence_not_principal recapture", () => {
    const run = evaluate([
      ...base0,
      allocation({ ...OWN, currentYearCredit: 0 }),
      carryover(5000),
      recapture({ event: "residence_not_principal", creditAllowed: 6000 }),
    ]);
    expect(run.line("3_credit_carryover_prior_year")).toBe(5000);
    expect(run.line("4_total_available_credit")).toBe(5000);
  });

  it("waits on line 3 and line 4 while a recapture event is incomplete and carryover > 0", () => {
    const run = evaluate([
      ...base0,
      allocation({ ...K1, currentYearCredit: 0 }),
      carryover(5000),
      recapture({ event: "disposition", creditAllowed: 40000 }),
    ]);
    expect(run.missing).toEqual([CA_HISTORIC_REHAB_KEYS.recapture]);
    expect(run.line("3_credit_carryover_prior_year")).toBeUndefined();
    expect(run.line("4_total_available_credit")).toBeUndefined();
    expect(run.line("5a_credit_claimed")).toBeUndefined();
  });
});

describe("FTB 3835 multiple confirmation numbers with $0 line 4 (3835-F3)", () => {
  it("flags lines 5a, 5c, 6, 7 and Form 540 credit and recapture lines even when line 4 is $0", () => {
    const run = evaluate([
      ...base0,
      allocation({ ...K1, currentYearCredit: 0, hasOtherConfirmationNumbers: true }),
      carryover(0),
      recapture({
        event: "disposition",
        creditAllowed: 40000,
        placedInService: "2023-06-15",
        eventDate: "2025-09-30",
      }),
    ]);
    for (const line of [
      "0.line.5a_credit_claimed",
      "0.line.5c_credit_elected_refundable",
      "0.line.6_credit_carryover_future_years",
      "0.line.7_credit_recapture",
    ]) {
      expect(reasonOf(run.field("form-3835", line)), line).toContain("separate form FTB 3835");
    }
    expect(reasonOf(run.field("form-540", "line.43_credit_amount"))).toContain(
      "separate form FTB 3835",
    );
    expect(reasonOf(run.field("form-540", "line.48_tax_after_credits"))).toContain(
      "separate form FTB 3835",
    );
    // Form 540 line 63 reads form-3835 line 7 and is blank behind that gap.
    const line63 = run.field("form-540", "line.63_other_taxes_credit_recapture") as
      { ok: boolean; behindGap?: { fieldId: string; reason: string } } | undefined;
    expect(line63?.ok).toBe(false);
    expect(line63?.behindGap?.fieldId).toBe("form-3835.0.line.7_credit_recapture");
    expect(line63?.behindGap?.reason).toContain("separate form FTB 3835");
  });
});

describe("FTB 3835 qualified residence 10-year frequency limit (3835-F4)", () => {
  it("asks for priorResidenceCreditInLastNineYears on an own qualified residence credit > 0", () => {
    const { priorResidenceCreditInLastNineYears: _prior, ...withoutPrior } = OWN;
    const missing = evaluate([...base0, allocation(withoutPrior), carryover(0)]);
    expect(missing.missing).toEqual([CA_HISTORIC_REHAB_KEYS.allocation]);
    expect(missing.line("1_ctcac_allocated_credit")).toBeUndefined();

    // Not asked when currentYearCredit is 0 (later-year carryover).
    const later = evaluate([
      ...base0,
      allocation({ ...withoutPrior, currentYearCredit: 0 }),
      carryover(3000),
    ]);
    expect(later.missing).toEqual([]);
    expect(later.line("3_credit_carryover_prior_year")).toBe(3000);
  });

  it("disallows line 1 when a qualified residence credit was allowed in the prior nine years, keeping line 3 carryover", () => {
    const disallowed = evaluate([
      ...base0,
      allocation({ ...OWN, priorResidenceCreditInLastNineYears: true }),
      carryover(0),
    ]);
    expect(disallowed.missing).toEqual([]);
    expect(disallowed.line("1_ctcac_allocated_credit")).toBeUndefined();
    expect(disallowed.line("4_total_available_credit")).toBe(0);
    expect(disallowed.line("5a_credit_claimed")).toBe(0);
    expect(disallowed.form540("line.48_tax_after_credits")).toBe(9705);

    const withCarry = evaluate([
      ...base0,
      allocation({ ...OWN, priorResidenceCreditInLastNineYears: true }),
      carryover(4000),
    ]);
    expect(withCarry.line("1_ctcac_allocated_credit")).toBeUndefined();
    expect(withCarry.line("3_credit_carryover_prior_year")).toBe(4000);
    expect(withCarry.line("4_total_available_credit")).toBe(4000);
    expect(withCarry.line("5a_credit_claimed")).toBe(4000);
  });
});
