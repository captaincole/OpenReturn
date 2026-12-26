/* California prior-year derivation: Form 540 safe harbor, carryovers, Schedule P AMT. */

import {
  CA_CAPITAL_LOSS_CARRYOVER_KEY,
  CA_NOL_CATEGORY,
  CA_NOL_KEYS,
  CA_PAYMENT_KEYS,
  CA_PRIOR_YEAR_AMT_KEYS,
  INVESTMENT_INTEREST_KEYS,
  PRIOR_YEAR_KEYS,
  PRIOR_YEAR_RETURN_KEYS,
  type PriorYearForm540FactValue,
  type PriorYearFtb3526FactValue,
  type PriorYearFtb3805vFactValue,
  type PriorYearScheduleDCaFactValue,
  type PriorYearSchedulePCaFactValue,
  type TaxFactRow,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { emit, emitPositive, emitShare, type EmitContext } from "./emitContext.js";
import { dividesPayments, hasNewSpouse, isSplit } from "./filers.js";
import { computePriorYearCaTax } from "./ftb5805PriorTax.js";

function factVal<Value>(byKey: ReadonlyMap<string, TaxFactRow>, key: string): Value | undefined {
  return byKey.get(key)?.value as Value | undefined;
}

/* The amounts of FTB 5805: the 2024 tax and California AGI, what was withheld, and the lump-sum tax. */
function resolveFtb5805Amounts(ctx: EmitContext, form540: PriorYearForm540FactValue): void {
  const tag = `${form540.returnYear} Form ${form540.returnForm.toUpperCase()}`;
  if (hasNewSpouse(ctx.filers)) {
    ctx.warnings.push(
      `The ${tag} is not from both of this year's spouses. FTB 5805 needs the ${form540.returnYear} California tax and adjusted gross income of both, so it is not filled from this return.`,
    );
    return;
  }
  if (dividesPayments(ctx.filers)) {
    /* No FTB text divides them. $500 is the limit of the form's own exception. */
    ctx.warnings.push(
      `FTB 5805 takes the tax, the withholding and the adjusted gross income of the joint ${tag} whole. With this filer's own part of them, its penalty can be smaller, or be owed where the couple's tax less withholding was under $500.`,
    );
  }
  emit(ctx, "other", PRIOR_YEAR_KEYS.caAgi, form540.lines.line17, `${tag} line 17`);
  const { line34, line71, line73 } = form540.lines;
  const caTax = computePriorYearCaTax(form540);
  if (caTax.warning) ctx.warnings.push(caTax.warning);
  emit(ctx, "other", PRIOR_YEAR_KEYS.caTax, caTax.tax, `${tag} FTB 5805 line 5 worksheet`);

  if (line71 !== undefined || line73 !== undefined) {
    const withheld = roundDollars(sum(line71, line73));
    emit(ctx, "other", PRIOR_YEAR_KEYS.caWithholding, withheld, `${tag} lines 71 & 73`);
  }
  emitPositive(ctx, "other", PRIOR_YEAR_KEYS.caLumpSumTax, line34, `${tag} line 34`, false);
}

function resolveForm540Core(ctx: EmitContext, form540: PriorYearForm540FactValue): void {
  const tag = `${form540.returnYear} Form ${form540.returnForm.toUpperCase()}`;
  resolveFtb5805Amounts(ctx, form540);
  const overpayKey = CA_PAYMENT_KEYS.priorYearOverpaymentApplied;
  emitPositive(
    ctx,
    "estimated_payments",
    overpayKey,
    form540.lines.line98,
    `${tag} line 98`,
    dividesPayments(ctx.filers),
  );
}

function resolveCaCarryovers(ctx: EmitContext, byKey: ReadonlyMap<string, TaxFactRow>): void {
  const schedDCa = factVal<PriorYearScheduleDCaFactValue>(
    byKey,
    PRIOR_YEAR_RETURN_KEYS.scheduleDCa,
  );
  emitPositive(
    ctx,
    "capital_gains",
    CA_CAPITAL_LOSS_CARRYOVER_KEY,
    schedDCa?.capitalLossCarryover,
    "2024 Schedule D (540)",
  );

  const ftb3526 = factVal<PriorYearFtb3526FactValue>(byKey, PRIOR_YEAR_RETURN_KEYS.ftb3526);
  emitPositive(
    ctx,
    "investment_income",
    INVESTMENT_INTEREST_KEYS.caDisallowedCarryover,
    ftb3526?.line7,
    "2024 FTB 3526 line 7",
  );

  const ftb3805v = factVal<PriorYearFtb3805vFactValue>(byKey, PRIOR_YEAR_RETURN_KEYS.ftb3805v);
  if (ftb3805v && ftb3805v.carryovers.length > 0) {
    emitShare(
      ctx,
      CA_NOL_CATEGORY,
      CA_NOL_KEYS.priorYearCarryovers,
      ftb3805v.carryovers,
      `${ftb3805v.returnYear} FTB 3805V`,
    );
  }
}

function resolveCaAmt(ctx: EmitContext, byKey: ReadonlyMap<string, TaxFactRow>): void {
  const schedP = factVal<PriorYearSchedulePCaFactValue>(byKey, PRIOR_YEAR_RETURN_KEYS.schedulePCa);
  if (!schedP || ((schedP.amt ?? 0) <= 0 && (schedP.creditCarryover ?? 0) <= 0)) return;
  const note = `${schedP.returnYear} Schedule P (540)`;
  emitPositive(ctx, "other", CA_PRIOR_YEAR_AMT_KEYS.amt, schedP.amt, note);
  emitPositive(ctx, "other", CA_PRIOR_YEAR_AMT_KEYS.creditCarryover, schedP.creditCarryover, note);
  if (schedP.exclusions && !isSplit(ctx.filers)) {
    emit(ctx, "other", CA_PRIOR_YEAR_AMT_KEYS.exclusions, schedP.exclusions, note);
  }
}

export function resolveCalifornia(ctx: EmitContext, byKey: ReadonlyMap<string, TaxFactRow>): void {
  const form540 = factVal<PriorYearForm540FactValue>(byKey, PRIOR_YEAR_RETURN_KEYS.form540);
  if (form540) resolveForm540Core(ctx, form540);
  resolveCaCarryovers(ctx, byKey);
  resolveCaAmt(ctx, byKey);
}
