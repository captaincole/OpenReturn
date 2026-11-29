/*
 * Where Schedule I's amounts go on an individual's return, for the lines of
 * other forms that read them. Only a copy whose categories complete Schedule I
 * (Category 4, 5a or 5b) sends an amount.
 * - Lines 1 through 4: Schedule 1 line 8n, "Other income—section 951(a)
 *   inclusion" (irs-5471-inst-2025::sec::reporting-amounts-on-lines-1-through-4-on-your::b01;
 *   irs-1040-inst-2025::sec::line-8n::b01).
 * - Line 6: Schedule 1 line 8z, "Other income" (::line-6::b01).
 * - Lines 5a through 5e: dividends. The Form 5471 instructions place them only
 *   on a corporate return, and the same dividend can also be on a Form 1099-DIV
 *   fact, so the engine does not add them: Form 1040 line 3b names the gap.
 */

import type { ForeignCorporationShareholderIncome } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { atLeast, sum } from "../../money.js";
import type { MustFileFallback, ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { digitsOf } from "./copy.js";
import { form5471Totals, type Form5471Copy, type Form5471Totals } from "./corporations.js";
import type { Form5471FilingInfo } from "./filingInfo.js";
import { dividendsAmount, line8nAmount } from "./lines.js";

type Info = BaseFilingInfo & Pick<Form5471FilingInfo, "form5471">;

/* The copies with a Schedule I, and whether one still waits for its answers. */
function scheduleICopies(totals: Form5471Totals | undefined) {
  const copies = (totals?.copies ?? []).filter((copy) => copy.required.scheduleI);
  const waits = copies.some((copy) => copy.needs.includes("schedule_i"));
  return { copies, waits };
}

const incomeOf = (copy: Form5471Copy): Partial<ForeignCorporationShareholderIncome> =>
  copy.fact.shareholderIncome ?? {};

/*
 * On a joint return, the other spouse named in item H as a shareholder has a
 * separate Schedule I of their own ("A separate Schedule I must be filed for
 * each person described in Category 4, 5a, or 5b",
 * irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b01), which
 * the engine does not print, so that spouse's inclusion is not known.
 */
function spouseInItemHGap(copies: Form5471Copy[], info: Info): Unsupported | undefined {
  if (info.filingStatus !== "married_filing_jointly") return undefined;
  const named = copies.find((copy) => {
    const other = copy.fact.owner === "spouse" ? info.taxpayerSSN : info.spouseSSN;
    return (copy.fact.otherFilers ?? []).some(
      (person) =>
        person.shareholder === true &&
        other !== undefined &&
        digitsOf(person.identifyingNumber) === other,
    );
  });
  return named === undefined
    ? undefined
    : unsupported(
        `Form 5471 for ${named.fact.name} names the other spouse in item H as a shareholder; that spouse's own Schedule I is not printed, so the spouse's section 951(a) inclusion is not known. State the spouse's interest as a foreign corporation fact of their own.`,
      );
}

/* Schedule 1 line 8n: Schedule I lines 1 through 4 of every copy; blank when 0 or while a Schedule I waits. */
export function form5471Line8n(info: Info): number | Unsupported | undefined {
  const { copies, waits } = scheduleICopies(info.form5471);
  if (copies.length === 0 || waits) return undefined;
  const gap = spouseInItemHGap(copies, info);
  if (gap) return gap;
  const total = sum(...copies.map((copy) => line8nAmount(incomeOf(copy))));
  return total === 0 ? undefined : total;
}

/* Schedule 1 line 8z's "Form 5471" amount: Schedule I line 6 of every copy; undefined when 0. */
export function form5471OtherIncome(totals: Form5471Totals | undefined): number | undefined {
  const { copies } = scheduleICopies(totals);
  const total = sum(...copies.map((copy) => incomeOf(copy).ptepExchangeGainOrLoss));
  return total === 0 ? undefined : total;
}

/* Form 1040 line 3b: the gap while any Schedule I reports dividends on lines 5a through 5e. */
export function form5471DividendGap(totals: Form5471Totals | undefined): Unsupported | undefined {
  const { copies } = scheduleICopies(totals);
  const total = sum(...copies.map((copy) => dividendsAmount(incomeOf(copy))));
  return total === 0
    ? undefined
    : unsupported(
        `Form 5471 Schedule I lines 5a through 5e report $${total} of dividends from a foreign corporation; the engine does not add them to line 3b or Schedule B, because the same dividend can also be on a Form 1099-DIV.`,
      );
}

/* Schedule 1 files for line 8n or line 8z's Form 5471 amount, or while a Schedule I waits. */
export function form5471ScheduleOneFallback(inputs: ResolverInputs): MustFileFallback {
  const totals = form5471Totals(inputs);
  const { copies, waits } = scheduleICopies(totals);
  const line8n = sum(...copies.map((copy) => line8nAmount(incomeOf(copy))));
  const other = form5471OtherIncome(totals) ?? 0;
  const value = waits || line8n !== 0 || other !== 0;
  return {
    rule: `fallback: Form 5471 Schedule I lines 1 through 4 $${line8n} on line 8n and line 6 $${other} on line 8z (or a Schedule I that waits)`,
    value,
    triggeredByFactKeys: value ? copies.map((copy) => copy.key) : [],
  };
}

/* Form 8960's MAGI upper bound: each Schedule I's income above 0 reaches AGI (lines 1 through 6). */
export function form5471IncomeUpperBound(inputs: ResolverInputs): number {
  const { copies } = scheduleICopies(form5471Totals(inputs));
  return sum(
    ...copies.map((copy) =>
      sum(
        atLeast(0, line8nAmount(incomeOf(copy))),
        dividendsAmount(incomeOf(copy)),
        atLeast(0, incomeOf(copy).ptepExchangeGainOrLoss ?? 0),
      ),
    ),
  );
}
