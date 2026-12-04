/*
 * A partnership rental loss the at-risk limit carried from last year, allowed
 * this year (law audit schedule-e-F16). Section 465(a)(2) treats it as a
 * deduction of the activity this year; Form 6198 and Form 8582 allow it, and
 * Schedule E line 28 must show it even when the K-1 has no rental item this
 * year. Built on the synthetic ituralde scenario, without the film business.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeRentalFactKey,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { ituraldeScenario as base } from "../../../scenarios/synthetic/ituralde/index.js";

const RANCH = makePartnershipK1FactKey("kandor-ridge-cattle");
const HOLDING = makeK1HoldingFactKey("kandor-ridge-cattle");
const FILM = makeBusinessFactKey("varga-film-works");
const DUPLEX = makeRentalFactKey("duplex");

const valueOf = <T>(key: string) => base.facts.find((fact) => fact.key === key)!.value as T;

/* Box 1 income of $10,000 and no rental item this year. */
const ranch: PartnershipK1FactValue = {
  ...valueOf<PartnershipK1FactValue>(RANCH),
  boxes: [{ box: "1", amount: 10000 }],
};

/* A $4,000 rental real estate loss the at-risk limit held back last year. */
const holding: K1HoldingFactValue = {
  ...valueOf<K1HoldingFactValue>(HOLDING),
  carriedLosses: { atRisk: { netRentalRealEstateLoss: 4000 } },
  realEstateProfessional: false,
  // No active participation: Form 8582 Part IV for a K-1 is not modeled.
  activelyParticipated: false,
};

/* A rental with $5,000 of passive income, which frees the passive loss on Form 8582. */
const duplex: RentalFactValue = {
  propertyType: "multi_family",
  address: { street: "12 Elm St", city: "Spokane", state: "WA", zip: "99203" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 9000,
  expenses: { repairs: 4000 },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
  qualifiedBusiness: false,
};

const row = (key: string, value: unknown, category: string): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

function evaluate() {
  const facts = base.facts
    .filter((fact) => fact.key !== FILM)
    .map((fact) =>
      fact.key === RANCH
        ? { ...fact, value: ranch }
        : fact.key === HOLDING
          ? { ...fact, value: holding }
          : fact,
    );
  const result = evaluateScenario({
    filing: { id: "at-risk-carryover-test", taxYear: base.taxYear },
    facts: [
      ...facts,
      row(DUPLEX, duplex, "rental"),
      row("rental.payments_require_1099", false, "rental"),
      row("rental.real_estate_professional", false, "rental"),
    ],
    decisions: base.decisions,
    authEmail: null,
  });
  return (id: string) => {
    const found = result.forms
      .get("schedule-e")
      ?.fields.find((each) => each.fieldId === `schedule-e.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
}

describe("a carried at-risk rental loss allowed this year (schedule-e-F16)", () => {
  it("puts the $4,000 loss in column (g) of its own rental line", () => {
    const value = evaluate();
    expect(value("1.line.27_yes")).toBe(true);
    expect(value("1.line.28_row_a_col_k_nonpassive_income")).toBe(10000);
    expect(value("1.line.28_row_b_col_a_name")).toBe("Kandor Ridge Cattle LLC, rental real estate");
    expect(value("1.line.28_row_b_col_g_passive_loss_allowed")).toBe(4000);
  });

  it("takes it off lines 32 and 41", () => {
    const value = evaluate();
    expect(value("1.line.32_total_partnership_s_corp_income")).toBe(6000);
    // Line 26 is the duplex's $5,000; line 41 adds line 32.
    expect(value("0.line.26_total_income_or_loss")).toBe(5000);
    expect(value("1.line.41_total_income_or_loss")).toBe(11000);
  });
});
