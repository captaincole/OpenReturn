/* FTB 3506: when Part III and Part IV apply, and the readings they share. */

import type { FormAccessor } from "../../../defineForm.js";
import { hasBenefits, type EarnedIncome } from "../../../federal/2441/lines.js";
import { excessEmployerOf } from "../../../federal/8889/otherIncome.js";
import { files8889 } from "../../../federal/8889/results.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { scheduleCaAmounts } from "../3504/lines.js";
import type { Form3506FilingInfo } from "./filingInfo.js";
import type { Form3506 } from "./types.js";

export type Form = FormAccessor<Form3506>;

export const NO_PROVIDER =
  "No care provider gave care in California (line 1), and the credit needs one: only care provided in California qualifies (ca-3506-inst-2025::sec::line-1::b01).";
export const NONRESIDENT_EARNED_INCOME =
  "A nonresident or part-year resident (Form 540NR) enters only earned income from California sources (the form, lines 4 and 5); no fact splits earned income by source.";
export const CA_BARRED_SPLIT_GAP =
  "A California care provider is a barred relative (the spouse, a dependent, a child under 19 or the child's other parent) and there are two or more qualifying persons: which person's expenses on line 2 column (e) the payments were part of is not recorded.";

/* Part IV is completed only with dependent care benefits (the form: "Did you receive dependent care benefits?"). */
export const receivedBenefits = (info: Form3506FilingInfo) => hasBenefits(info);

/*
 * Part III applies with expenses for care in California (line 2 column (e)).
 * A married filer filing separately takes it only when Section E applies
 * (ca-3506-inst-2025::sec::e-married-persons-or-rdps-filing-separate-tax-returns::b01).
 * Undefined while an answer waits.
 */
export function creditClaimed(info: Form3506FilingInfo): boolean | undefined {
  const persons = info.caCarePersons ?? [];
  if (!persons.some((person) => (person.californiaExpenses ?? 0) > 0)) {
    return persons.some((person) => person.californiaExpenses === undefined) ? undefined : false;
  }
  if (info.filingStatus === undefined) return undefined;
  if (info.filingStatus !== "married_filing_separately") return true;
  return info.dependentCareMfsTreatedAsUnmarried;
}

export const hasProvider = (info: Form3506FilingInfo) => (info.caCareProviders ?? []).length > 0;

/* The return is Form 540NR: lines 4, 5, 19 and 20 need California-source earned income. */
export const filesNonresidentReturn = (info: Form3506FilingInfo) =>
  info.mustFile?.["form-540nr"]?.value === true;

/*
 * Lines 7 and 9 read federal AGI from Form 540 line 13
 * (ca-3506-inst-2025::sec::line-7::b01), less FTB 3504 exempt military pay
 * (ftb-pub-1001-2025::sec::item-differences-between-federal::b02). Undefined
 * while Form 540 line 13 or FTB 3504 waits.
 */
export function federalAgi(form: Form, info: Form3506FilingInfo): number | undefined {
  const agi = numberOrBlank(form["form-540.line.13_federal_agi"]);
  if (agi === undefined) return undefined;
  if (info.mustFile?.["form-3504"]?.value !== true) return agi;
  const exempt = info.tribalExemptIncome;
  if (exempt === undefined) return agi;
  if (exempt.kind === "waits") return undefined;
  return agi - exempt.amounts.military;
}

/* FTB 3504 exempt wages and military pay per spouse (Cal. R&TC § 17052.6(d)(2)). */
function tribalExemptWagesByOwner(
  info: Form3506FilingInfo,
): { taxpayer: number; spouse: number } | "waits" {
  const exempt = info.tribalExemptIncome;
  if (exempt === undefined || info.mustFile?.["form-3504"]?.value !== true) {
    return { taxpayer: 0, spouse: 0 };
  }
  if (exempt.kind === "waits") return "waits";
  const copies = info.form3504Copies;
  if (copies === undefined) return { taxpayer: exempt.amounts.line1a, spouse: 0 };
  const ofPerson = (person: "taxpayer" | "spouse") =>
    sum(
      ...copies
        .filter((copy) => copy.person === person)
        .map((copy) => scheduleCaAmounts(copy.rows).line1a),
    );
  return { taxpayer: ofPerson("taxpayer"), spouse: ofPerson("spouse") };
}

/*
 * California-taxable employer HSA contributions from W-2 box 12 code W per
 * spouse, net of federal excess already in federal income (schedule-ca/movingExpenses.ts).
 */
function californiaEmployerHsaByOwner(
  info: Form3506FilingInfo,
): { taxpayer: number; spouse: number } | Unsupported {
  const holders = files8889(info) ? (info.hsaHolders ?? []) : [];
  const gap = holders.find((holder) => holder.employerGap !== undefined)?.employerGap;
  if (gap !== undefined) return unsupported(gap);
  const forOwner = (owner: "taxpayer" | "spouse") => {
    const holder = holders.find((each) => each.owner === owner);
    const amount = holder?.employerContributions;
    if (holder === undefined || amount === undefined || amount <= 0) return 0;
    const excess = excessEmployerOf(info, holder);
    return atLeast(0, roundDollars(amount) - (typeof excess === "number" ? excess : 0));
  };
  return { taxpayer: forOwner("taxpayer"), spouse: forOwner("spouse") };
}

/*
 * Adjust federal Form 2441 earned income to California-taxable earned income
 * (Cal. R&TC § 17052.6(d)(2)): subtract FTB 3504 exempt wages/military pay and
 * add California-taxable employer HSA contributions per spouse.
 */
export function withCaliforniaEarnedIncome(
  base: EarnedIncome | Unsupported | undefined,
  info: Form3506FilingInfo,
): EarnedIncome | Unsupported | undefined {
  if (base === undefined || "unsupported" in base) return base;
  const tribal = tribalExemptWagesByOwner(info);
  if (tribal === "waits") return undefined;
  const hsa = californiaEmployerHsaByOwner(info);
  if ("unsupported" in hsa) return hsa;
  if (info.filingStatus !== "married_filing_jointly") {
    const yours = base.yours - tribal.taxpayer + hsa.taxpayer;
    return { yours, spouse: yours };
  }
  return {
    yours: base.yours - tribal.taxpayer + hsa.taxpayer,
    spouse: base.spouse - tribal.spouse + hsa.spouse,
  };
}

/* Line 2 column (e), every row in whole dollars; undefined while a row waits. */
export function columnE(info: Form3506FilingInfo): number[] | undefined {
  const amounts = (info.caCarePersons ?? []).map((person) =>
    roundDollars(person.californiaExpenses),
  );
  return amounts.includes(undefined) ? undefined : (amounts as number[]);
}

export const columnETotal = (info: Form3506FilingInfo) => {
  const amounts = columnE(info);
  return amounts === undefined ? undefined : sum(...amounts);
};

/* The lines' values, or undefined while any line is blank. */
export function filledLines(...values: unknown[]): number[] | undefined {
  return values.every((value) => typeof value === "number") ? (values as number[]) : undefined;
}
