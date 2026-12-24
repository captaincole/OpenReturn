/* Federal prior-year derivation: 1040 safe harbor, State Refund baseline, carryovers, AMT. */

import {
  CAPITAL_LOSS_CARRYOVER_KEYS,
  CARRYOVER_FROM_FORM_8283_GIFT,
  ESTIMATED_TAX_KEYS,
  FOREIGN_TAX_CARRYOVER_CATEGORY,
  FOREIGN_TAX_CARRYOVER_KEYS,
  INVESTMENT_INTEREST_KEYS,
  isNewSpouseUnknown,
  NOL_CATEGORY,
  NOL_KEYS,
  PRIOR_YEAR_KEYS,
  PRIOR_YEAR_MINIMUM_TAX_KEYS,
  PRIOR_YEAR_RETURN_KEYS,
  QBI_LOSS_CARRYFORWARD_KEY,
  QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
  STATE_REFUND_KEYS,
  type PriorYearCharitableCarryoverFactValue,
  type PriorYearForm1040FactValue,
  type PriorYearForm1116ReturnFactValue,
  type PriorYearForm4952ReturnFactValue,
  type PriorYearForm6251ReturnFactValue,
  type PriorYearForm8801ReturnFactValue,
  type PriorYearForm8995ReturnFactValue,
  type PriorYearNolReturnFactValue,
  type PriorYearSchedule2FactValue,
  type PriorYearSchedule3FactValue,
  type PriorYearScheduleAFactValue,
  type PriorYearScheduleDFactValue,
  type TaxFactRow,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { computeCapitalLossCarryoverFrom2024 } from "./capitalLossCarryover.js";
import { emit, emitPositive, emitShare, type EmitContext } from "./emitContext.js";
import { dividesPayments, hasNewSpouse, isSplit } from "./filers.js";
import { computePriorYearFederalTax } from "./form2210PriorTax.js";

function factVal<Value>(byKey: ReadonlyMap<string, TaxFactRow>, key: string): Value | undefined {
  return byKey.get(key)?.value as Value | undefined;
}

function countAgeAndBlindnessBoxes(form1040: PriorYearForm1040FactValue): number | undefined {
  const { taxpayer, spouse } = form1040;
  if (!taxpayer && !spouse) return undefined;
  return [
    taxpayer?.bornBeforeThreshold,
    taxpayer?.blind,
    spouse?.bornBeforeThreshold,
    spouse?.blind,
  ].filter((flag) => flag === true).length;
}

/*
 * "Add your 2024 tax ... to your spouse's 2024 tax" (irs-2210-inst-2025::sec::line-19::b03),
 * and the 110% rule of line 8 then tests both adjusted gross incomes, added
 * (2210/QUESTIONS.md, item 12). One spouse's alone would make the penalty too low.
 */
function newSpouseWarning(byKey: ReadonlyMap<string, TaxFactRow>, year: number): string {
  const { federalTax, federalAgi } = PRIOR_YEAR_KEYS;
  const isUnknown = isNewSpouseUnknown((key) => byKey.get(key)?.value, federalTax, federalAgi);
  const then = isUnknown
    ? "The taxpayer does not know the other spouse's, so Form 2210 (Form 2210-F for a farmer) is left to the CPA: page 1 goes with this return only when box E applies, which needs line 8. The penalty line is blank. If a penalty is owed, the IRS figures it and sends a bill."
    : "They are asked if Form 2210 needs them.";
  return `The ${year} return is not from both of this year's spouses. Form 2210 line 8 takes the ${year} tax of both, and their adjusted gross incomes, so neither is taken from it. ${then}`;
}

export function resolveFederalCore(
  ctx: EmitContext,
  byKey: ReadonlyMap<string, TaxFactRow>,
  form1040: PriorYearForm1040FactValue,
): void {
  const year = form1040.returnYear;
  const sched2 = factVal<PriorYearSchedule2FactValue>(byKey, PRIOR_YEAR_RETURN_KEYS.schedule2);
  const sched3 = factVal<PriorYearSchedule3FactValue>(byKey, PRIOR_YEAR_RETURN_KEYS.schedule3);

  const isDivided = dividesPayments(ctx.filers);
  const taxResult = computePriorYearFederalTax(form1040, sched2, sched3);
  if (hasNewSpouse(ctx.filers)) {
    ctx.warnings.push(newSpouseWarning(byKey, year));
  } else {
    if (taxResult.warning) ctx.warnings.push(taxResult.warning);
    emit(
      ctx,
      "other",
      PRIOR_YEAR_KEYS.federalAgi,
      form1040.lines.line11,
      `${year} Form 1040 line 11`,
    );
    /* Of a joint tax of 0, each share is 0. */
    const taxNote = `${year} Form 2210 line 8 worksheet`;
    const isTaxDivided = isDivided && taxResult.tax !== 0;
    emitShare(ctx, "other", PRIOR_YEAR_KEYS.federalTax, taxResult.tax, taxNote, isTaxDivided);
  }

  if (form1040.filingStatus) {
    const statusNote = `${year} Form 1040 filing status`;
    const isJoint = form1040.filingStatus === "married_filing_jointly";
    emit(ctx, "other", PRIOR_YEAR_KEYS.filedJointReturn, isJoint, statusNote);
    emit(ctx, "other", PRIOR_YEAR_MINIMUM_TAX_KEYS.filingStatus, form1040.filingStatus, statusNote);
  }
  const overpayKey = ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied;
  emitPositive(
    ctx,
    "estimated_payments",
    overpayKey,
    form1040.lines.line36,
    `${year} Form 1040 line 36`,
    isDivided,
  );
}

function emitScheduleARefundLines(
  ctx: EmitContext,
  form1040: PriorYearForm1040FactValue | undefined,
  schedA: PriorYearScheduleAFactValue,
): void {
  const year = schedA.returnYear;
  const line12 = form1040?.lines.line12;
  if (
    line12 !== undefined &&
    schedA.line17 !== undefined &&
    roundDollars(line12) !== roundDollars(schedA.line17)
  ) {
    ctx.warnings.push(
      `${year} Form 1040 line 12 ($${line12}) differs from Schedule A line 17 ($${schedA.line17}).`,
    );
  }
  const deducted = schedA.electedGeneralSalesTax !== true && (schedA.line5a ?? 0) > 0;
  emit(
    ctx,
    "other",
    STATE_REFUND_KEYS.deductedIncomeTaxes2024,
    deducted,
    `${year} Schedule A line 5a`,
  );
  emit(
    ctx,
    "other",
    STATE_REFUND_KEYS.scheduleALine5d2024,
    schedA.line5d,
    `${year} Schedule A line 5d`,
  );
  emit(
    ctx,
    "other",
    STATE_REFUND_KEYS.scheduleALine5e2024,
    schedA.line5e,
    `${year} Schedule A line 5e`,
  );
  emit(
    ctx,
    "other",
    STATE_REFUND_KEYS.scheduleALine17_2024,
    schedA.line17,
    `${year} Schedule A line 17`,
  );
}

function tookFederalStandardDeduction(
  form1040: PriorYearForm1040FactValue | undefined,
  schedA: PriorYearScheduleAFactValue | undefined,
): boolean {
  if (form1040?.itemized === false) return true;
  const line12 = form1040?.lines.line12;
  return (
    line12 !== undefined &&
    schedA?.line17 !== undefined &&
    roundDollars(line12) > roundDollars(schedA.line17)
  );
}

export function resolveStateRefundBaseline(
  ctx: EmitContext,
  form1040: PriorYearForm1040FactValue | undefined,
  schedA: PriorYearScheduleAFactValue | undefined,
): void {
  const year = form1040?.returnYear ?? schedA?.returnYear;
  if (!year) return;
  if (form1040?.filingStatus) {
    emit(
      ctx,
      "other",
      STATE_REFUND_KEYS.filingStatus2024,
      form1040.filingStatus,
      `${year} Form 1040`,
    );
  }
  const boxes = form1040 ? countAgeAndBlindnessBoxes(form1040) : undefined;
  if (boxes !== undefined) {
    emit(
      ctx,
      "other",
      STATE_REFUND_KEYS.boxesChecked2024,
      boxes,
      `${year} Form 1040 age/blind boxes`,
    );
  }
  if (form1040?.spouseItemizesSeparate !== undefined) {
    emit(
      ctx,
      "other",
      STATE_REFUND_KEYS.spouseItemized2024,
      form1040.spouseItemizesSeparate,
      `${year} Form 1040`,
    );
  }
  if (tookFederalStandardDeduction(form1040, schedA)) {
    emit(
      ctx,
      "other",
      STATE_REFUND_KEYS.deductedIncomeTaxes2024,
      false,
      `${year} Form 1040 standard deduction`,
    );
    return;
  }
  if (schedA) emitScheduleARefundLines(ctx, form1040, schedA);
}

function resolveForeignTaxCarryovers(
  ctx: EmitContext,
  byKey: ReadonlyMap<string, TaxFactRow>,
): void {
  const form1116 = factVal<PriorYearForm1116ReturnFactValue>(
    byKey,
    PRIOR_YEAR_RETURN_KEYS.form1116,
  );
  if (!form1116) return;
  const cat = FOREIGN_TAX_CARRYOVER_CATEGORY;
  const note = `${form1116.returnYear} Form 1116`;
  emitPositive(
    ctx,
    cat,
    PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive,
    form1116.passiveCarryover,
    note,
  );
  emitPositive(
    ctx,
    cat,
    PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral,
    form1116.generalCarryover,
    note,
  );
  /* By year of origin: of a share, only the taxpayer knows it, so the form asks (Schedule B, Form 1116). */
  if (isSplit(ctx.filers)) return;
  if (form1116.passiveByYear && Object.keys(form1116.passiveByYear).length > 0) {
    emit(
      ctx,
      cat,
      FOREIGN_TAX_CARRYOVER_KEYS.byYear.passive,
      { carryover: form1116.passiveByYear },
      note,
    );
  }
  if (form1116.generalByYear && Object.keys(form1116.generalByYear).length > 0) {
    emit(
      ctx,
      cat,
      FOREIGN_TAX_CARRYOVER_KEYS.byYear.general,
      { carryover: form1116.generalByYear },
      note,
    );
  }
}

function resolveOtherCarryovers(ctx: EmitContext, byKey: ReadonlyMap<string, TaxFactRow>): void {
  const form4952 = factVal<PriorYearForm4952ReturnFactValue>(
    byKey,
    PRIOR_YEAR_RETURN_KEYS.form4952,
  );
  emitPositive(
    ctx,
    "investment_income",
    INVESTMENT_INTEREST_KEYS.disallowedCarryover,
    form4952?.line7,
    "2024 Form 4952 line 7",
  );

  const nol = factVal<PriorYearNolReturnFactValue>(byKey, PRIOR_YEAR_RETURN_KEYS.nol);
  if (nol && nol.carryovers.length > 0) {
    const note = `${nol.returnYear} Form 172 NOL`;
    emitShare(ctx, NOL_CATEGORY, NOL_KEYS.carryovers, nol.carryovers, note);
  }

  const charity = factVal<PriorYearCharitableCarryoverFactValue>(
    byKey,
    PRIOR_YEAR_RETURN_KEYS.charitableCarryover,
  );
  if (charity && charity.totalCarryover > 0) {
    emitShare(
      ctx,
      "charitable",
      "charitable.carryover",
      roundDollars(charity.totalCarryover),
      `${charity.returnYear} charitable carryover`,
    );
    if (charity.fromForm8283Gift !== undefined && !isSplit(ctx.filers)) {
      emit(
        ctx,
        "charitable",
        CARRYOVER_FROM_FORM_8283_GIFT,
        charity.fromForm8283Gift,
        `${charity.returnYear} Form 8283 carryover`,
      );
    }
  }
}

export function resolveFederalCarryovers(
  ctx: EmitContext,
  byKey: ReadonlyMap<string, TaxFactRow>,
  form1040: PriorYearForm1040FactValue | undefined,
): void {
  const schedD = factVal<PriorYearScheduleDFactValue>(byKey, PRIOR_YEAR_RETURN_KEYS.scheduleD);
  const capLoss = computeCapitalLossCarryoverFrom2024(form1040, schedD);
  if (capLoss.warning) ctx.warnings.push(capLoss.warning);
  const capNote = `${schedD?.returnYear ?? 2024} Schedule D carryover (${capLoss.source})`;
  emitPositive(
    ctx,
    "capital_gains",
    CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm,
    capLoss.shortTerm,
    capNote,
  );
  emitPositive(
    ctx,
    "capital_gains",
    CAPITAL_LOSS_CARRYOVER_KEYS.longTerm,
    capLoss.longTerm,
    capNote,
  );

  const form8995 = factVal<PriorYearForm8995ReturnFactValue>(
    byKey,
    PRIOR_YEAR_RETURN_KEYS.form8995,
  );
  if (form8995) {
    const note = `${form8995.returnYear} Form ${form8995.formKind}`;
    emitPositive(ctx, "other", QBI_LOSS_CARRYFORWARD_KEY, form8995.qbiLossCarryforward, note);
    emitPositive(
      ctx,
      "other",
      QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
      form8995.reitPtpLossCarryforward,
      note,
    );
  }
  resolveForeignTaxCarryovers(ctx, byKey);
  resolveOtherCarryovers(ctx, byKey);
}

export function resolveFederalAmt(
  ctx: EmitContext,
  byKey: ReadonlyMap<string, TaxFactRow>,
  form1040: PriorYearForm1040FactValue | undefined,
): void {
  const form6251 = factVal<PriorYearForm6251ReturnFactValue>(
    byKey,
    PRIOR_YEAR_RETURN_KEYS.form6251,
  );
  const form8801 = factVal<PriorYearForm8801ReturnFactValue>(
    byKey,
    PRIOR_YEAR_RETURN_KEYS.form8801,
  );
  /* Guard: presence of prior_year.form_6251 puts Form 8801 in scope; emit only with prior AMT or carryforward. */
  if ((form6251?.line11 ?? 0) <= 0 && (form8801?.line26 ?? 0) <= 0) return;

  if (form6251) {
    const { returnYear, ...lines } = form6251;
    emitShare(ctx, "other", PRIOR_YEAR_MINIMUM_TAX_KEYS.form6251, lines, `${returnYear} Form 6251`);
  }
  emitPositive(
    ctx,
    "other",
    PRIOR_YEAR_MINIMUM_TAX_KEYS.creditCarryforward,
    form8801?.line26,
    "2024 Form 8801 line 26",
  );
  /* It describes the 2024 return, but a yes puts Form 8801 in scope, so on a split return it waits for a share. */
  const { form6251: taxKey, creditCarryforward: creditKey } = PRIOR_YEAR_MINIMUM_TAX_KEYS;
  const hasShare = [taxKey, creditKey].some((key) => Boolean(byKey.get(key)?.value));
  if (form1040?.filedForm2555 !== undefined && (hasShare || !isSplit(ctx.filers))) {
    emit(
      ctx,
      "other",
      PRIOR_YEAR_MINIMUM_TAX_KEYS.filedForm2555,
      form1040.filedForm2555,
      `${form1040.returnYear} Form 2555 check`,
    );
  }
}
