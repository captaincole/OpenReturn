import { statedFarmsOnReturn } from "../../facts/kinds/farm.js";
import { roundDollars, sum } from "../../money.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { k1EntitiesWithRoute } from "../passThrough/receipts.js";
import {
  healthCreditReturnFigures,
  type HealthCreditCopyFigures,
  type HealthCreditReturnFigures,
} from "./figures.js";
import type { Form8941Figures, Form8941FilingInfo, K1HealthCredits } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8941";

/* The K-1 detail of box 15 (Form 1065) or box 13 (Form 1120-S) code BA (federal/passThrough). */
export const K1_HEALTH_CREDIT_DETAIL = "small_employer_health";

const K1_AMOUNT_GAP =
  "A K-1 reports the credit for small employer health insurance premiums (code BA) with no amount; the entity's statement gives it.";

/* A spouse's business is on the return unless the spouses file separately. */
const isJointForBusinesses = (inputs: ResolverInputs) => {
  const status = filingStatusOf(inputs);
  return status === undefined || status === "married_filing_jointly";
};

/* All employer-group Form 8941 figures on this return; every resolver that reads them calls this one function. */
export function healthCreditReturnFiguresOf(inputs: ResolverInputs): HealthCreditReturnFigures {
  const joint = isJointForBusinesses(inputs);
  const statedFarms = statedFarmsOnReturn(inputs.facts, joint);
  return healthCreditReturnFigures(inputs.facts, joint, statedFarms.farms, statedFarms.spouseKeys);
}

/*
 * Line 15: the credit "from: Schedule K-1 (Form 1065) ... box 15 (code BA);
 * Schedule K-1 (Form 1120-S) ... box 13 (code BA)"
 * (irs-8941-inst-2025::sec::line-15::b01): each K-1's code BA in whole dollars,
 * as Form 3800 takes it (3800/k1Credits.ts). Undefined with none.
 *
 * DECISION (2026-11-27, by the author): each K-1 rounds before the add, the
 * rule of Form 8846 line 5 and Form 8820 line 3 (docs/rule-decisions.md A136, as A96 and A121).
 * Text A, the Form 1040 instructions: "include cents when adding the amounts
 * and round off only the total" (irs-1040-inst-2025::sec::rounding-off-to-whole::b01).
 * Text B, line 16: "All others, stop here and report this amount on Form 3800,
 * Part III, line 4h" (irs-8941-face-2025::sec::face-page-1::b04), where an
 * aggregate "from more than one pass-through entity" is broken down "by the
 * EIN of the pass-through entity ... in Part V" (irs-3800-inst-2025::sec::part-v-3::b01),
 * one whole-dollar amount for each K-1. The engine follows text B, so line 16
 * equals Form 3800 line 4h.
 */
export function k1HealthCreditsOf(inputs: ResolverInputs): K1HealthCredits | undefined {
  const items = k1EntitiesWithRoute(inputs, "form_3800").filter(
    ({ item }) => item.detail === K1_HEALTH_CREDIT_DETAIL,
  );
  if (items.length === 0) return undefined;
  if (items.some(({ item }) => item.amount === undefined)) return { gap: K1_AMOUNT_GAP };
  return { amount: sum(...items.map(({ item }) => roundDollars(item.amount))) };
}

/* Why the fact(s) file or do not file the form: the rule of the must-file fallback. */
function fallbackRule(
  copies: ReadonlyArray<HealthCreditCopyFigures>,
  malformedKeys: ReadonlyArray<string>,
): string {
  if (malformedKeys.length > 0)
    return "fallback: a small employer health credit fact to record again";
  if (copies.length === 0) return "fallback: no small employer health credit fact";
  const active = copies.filter((copy) => copy.claimsCredit || copy.waits);
  if (active.length > 0) {
    return active.some((copy) => copy.waits)
      ? "fallback: a small employer health credit fact waiting for qualifying arrangement confirmation"
      : "fallback: a small employer health credit fact of the taxpayer's own employees";
  }
  const first = copies[0]!.fact.value;
  if (!first.shopCoverage) return "fallback: line A is No (Stop. Do not file Form 8941)";
  if (first.creditClaimedBefore2024)
    return "fallback: line C is Yes, the 2-year credit period is over (Stop. Do not file Form 8941)";
  return "fallback: no qualifying arrangement (IRC section 45R(d)(4), Treas. Reg. section 1.45R-4(a))";
}

/*
 * Who files: an eligible small employer that paid premiums for coverage
 * through a SHOP Marketplace (line A "Yes") under a qualifying arrangement
 * (IRC section 45R(d)(4)) and whose 2-year credit period has not ended (line C
 * "No"); "No. Stop. Do not file Form 8941" and "Yes. Stop. Do not file Form
 * 8941" (irs-8941-face-2025::sec::face-page-1::b01, ::b02;
 * irs-8941-inst-2025::sec::credit-period::b01). A taxpayer whose only source is
 * a partnership or S corporation "must not complete or file this form" and
 * reports the credit "directly on line 4h in Part III of Form 3800"
 * (general-instructions::b02): a K-1 alone does not file it. The explicit
 * decision still wins; with it true, copy 0's line 15 holds the K-1 credits.
 */
export function resolve8941Info(inputs: ResolverInputs): Form8941FilingInfo {
  const { copies, malformedKeys } = healthCreditReturnFiguresOf(inputs);
  const active = copies.filter((copy) => copy.claimsCredit || copy.waits);
  const files = malformedKeys.length > 0 || active.length > 0;
  const triggeredByFactKeys = [...copies.map((copy) => copy.fact.key), ...malformedKeys];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: fallbackRule(copies, malformedKeys),
        value: files,
        triggeredByFactKeys,
      },
    ],
  });
  const filed = { mustFile: { "form-8941": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8941": [] } };
  const waitingKeys = copies.filter((copy) => copy.waits).map((copy) => copy.fact.key);
  const k1Credits = k1HealthCreditsOf(inputs);
  const printed = active.length > 0 ? active : copies.slice(0, 1);
  const form8941Copies: Form8941Figures[] =
    printed.length > 0
      ? printed.map((copy, index) => ({
          answers: {
            shopCoverage: copy.fact.value.shopCoverage,
            marketplaceIdentifier: copy.fact.value.marketplaceIdentifier,
            employmentTaxEin: copy.fact.value.employmentTaxEin,
            creditClaimedBefore2024: copy.fact.value.creditClaimedBefore2024,
          },
          claimsCredit: copy.claimsCredit,
          lines: copy.lines,
          gap: copy.gap,
          // Place K-1 Line 15 once on copy 0 so multiple copies never duplicate it.
          k1Credits: index === 0 ? k1Credits : undefined,
        }))
      : [{ claimsCredit: false, k1Credits }];
  return {
    ...filed,
    missingInputs: { "form-8941": [...malformedKeys, ...waitingKeys] },
    form8941Copies,
  };
}
