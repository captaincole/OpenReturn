/*
 * Where Schedule I's amounts go on an individual's return, for the lines of
 * other forms that read them. Only a copy whose categories complete Schedule I
 * (Category 4, 5a or 5b) sends an amount.
 * - Lines 1 through 4: Schedule 1 line 8n, "Other income—section 951(a)
 *   inclusion" (irs-5471-inst-2025::sec::reporting-amounts-on-lines-1-through-4-on-your::b01;
 *   irs-1040-inst-2025::sec::line-8n::b01).
 * - Line 6: Schedule 1 line 8z, "Other income" (::line-6::b01). Its amount
 *   is separate Schedule P's section 986(c) gain (scheduleILine6.ts).
 * - A fact with no category but with Schedule I amounts (another person files
 *   for the filer) makes line 8n a gap.
 * - Line 1h adds a copy's CFC boycott income from Schedule C (Form 5713); the
 *   boycott income with no Schedule I is line 8n's other part (boycottIncome.ts).
 * - With a section 962 election, lines 1 through 4 do not go on line 8n: "do
 *   not report that income on line 8n or 8o ... Instead, report the tax with
 *   respect to the section 962 election on Form 1040 or 1040-SR, line 16"
 *   (irs-1040-inst-2025::sec::line-8o::b01). The election's tax reads the same
 *   amount (federal/section962Tax.ts).
 * - Lines 5a through 5e: dividends. The Form 5471 instructions place them only
 *   on a corporate return, and the same dividend can also be on a Form 1099-DIV
 *   fact, so the engine does not add them: Form 1040 line 3b names the gap.
 */

import {
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  type ForeignCorporationShareholderIncome,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { type MustFileFallback, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SCHEDULE_P_FILER_CATEGORIES } from "../5471-schedule-p/copies.js";
import { hasSection962Election, section962ElectionDecided } from "../section962.js";
import {
  boycottOnCopy,
  boycottSubpartFOf,
  boycottWithoutForm5471,
  type BoycottSubpartF,
} from "./boycottIncome.js";
import { form5471Totals, type Form5471Copy, type Form5471Totals } from "./corporations.js";
import type { Form5471FilingInfo } from "./filingInfo.js";
import {
  coveredSpouseKeys,
  itemHSpouses,
  spousesOfInputs,
  type ItemHSpouses,
} from "./itemHSpouse.js";
import { dividendsAmount, line8nAmount } from "./lines.js";
import { scheduleILine6ByCorporation, type ScheduleILine6 } from "./scheduleILine6.js";

type Info = BaseFilingInfo & Pick<Form5471FilingInfo, "form5471" | "form5471BoycottSubpartF">;
type Line6Info = BaseFilingInfo & Pick<Form5471FilingInfo, "form5471" | "form5471ScheduleILine6">;
type HoldInfo = Info & Pick<Form5471FilingInfo, "form5471ScheduleILine6">;

/*
 * The copies with a Schedule I, and whether one still waits for its answers.
 * The other spouse named in item H of a copy has a separate Schedule I of the
 * same categories (item-h-person-s-on-whose-behalf-this::b01; itemHSpouse.ts).
 */
function scheduleICopies(totals: Form5471Totals | undefined, spouses: ItemHSpouses) {
  const own = (totals?.copies ?? []).filter((copy) => copy.required.scheduleI);
  const ofSpouse = spouses.covered
    .filter((each) => each.namedOn.required.scheduleI)
    .map((each) => each.interest);
  const copies = [...own, ...ofSpouse];
  const waits = copies.some((copy) => copy.needs.includes("schedule_i"));
  return { copies, waits };
}

const completesScheduleP = (copy: Form5471Copy) =>
  copy.fact.dormantSummaryFiling !== true &&
  copy.fact.categories.some((category) => SCHEDULE_P_FILER_CATEGORIES.includes(category));

/*
 * Every non-dormant copy whose category completes separate Schedule P
 * (Categories 1a, 1b, 4, 5a, 5b; ::schedule-p::b01), and the item H spouse's
 * separate Schedule P of such a copy. Section 986(c) PTEP exchange gain or
 * loss reaches Schedule 1 line 8z for all five categories, not only Schedule
 * I categories 4, 5a, and 5b (5471-F47).
 */
function schedulePCopies(
  totals: Form5471Totals | undefined,
  spouses: ItemHSpouses,
): Form5471Copy[] {
  const own = (totals?.copies ?? []).filter(completesScheduleP);
  const ofSpouse = spouses.covered
    .filter((each) => completesScheduleP(each.namedOn))
    .map((each) => each.interest);
  return [...own, ...ofSpouse];
}

const incomeOf = (copy: Form5471Copy): Partial<ForeignCorporationShareholderIncome> =>
  copy.fact.shareholderIncome ?? {};

const spousesOf = (
  info: Pick<BaseFilingInfo, "filingStatus" | "taxpayerSSN" | "spouseSSN">,
  totals: Form5471Totals | undefined,
) => itemHSpouses(totals, info);

/*
 * On a joint return, the other spouse named in item H as a shareholder with
 * no foreign corporation fact of their own for the corporation: the spouse's
 * separate Schedule I and Schedule P amounts are not known (itemHSpouse.ts).
 */
function spouseInItemHGap(
  copies: Form5471Copy[],
  spouses: ItemHSpouses,
  context:
    | "section 951(a) inclusion"
    | "section 986(c) PTEP exchange gain or loss"
    | "dividends" = "section 951(a) inclusion",
): Unsupported | undefined {
  const named = spouses.uncovered.find((copy) => copies.includes(copy));
  return named === undefined
    ? undefined
    : unsupported(
        `Form 5471 for ${named.fact.name} names the other spouse in item H as a shareholder, and the spouse has no foreign corporation fact of their own for it, so the spouse's ${context} is not known. State the spouse's interest as a foreign corporation fact with no category and the same EIN or reference ID, with the spouse's Schedule I amounts and Schedule P.`,
      );
}

/* Any Schedule I amount that reaches the return: lines 1 through 4, line 5's dividends or line 6. */
const hasScheduleIAmount = (income: Partial<ForeignCorporationShareholderIncome>) =>
  line8nAmount(income) !== 0 ||
  dividendsAmount(income) !== 0 ||
  roundDollars(income.ptepExchangeGainOrLoss ?? 0) !== 0;

/*
 * A corporation with no category whose fact still states Schedule I amounts.
 * Another person may file the Form 5471 for the filer ("All persons
 * identified in item H must attach a statement to their income tax return",
 * irs-5471-inst-2025::sec::additional-filing-exceptions::b02), and the filer's
 * own inclusion stays on the filer's return; the engine prints no copy and no
 * statement for it, so the amounts do not reach the return silently.
 */
const withoutCopyWithIncome = (totals: Form5471Totals | undefined, spouses: ItemHSpouses) => {
  const spouseKeys = coveredSpouseKeys(spouses);
  return (totals?.withoutCopy ?? []).filter(
    (each) => !spouseKeys.has(each.key) && hasScheduleIAmount(each.fact.shareholderIncome ?? {}),
  );
};

const withoutCopyKeys = (totals: Form5471Totals | undefined, spouses: ItemHSpouses) =>
  withoutCopyWithIncome(totals, spouses).map((each) => each.key);

function withoutCopyGap(
  totals: Form5471Totals | undefined,
  spouses: ItemHSpouses,
): Unsupported | undefined {
  const named = withoutCopyWithIncome(totals, spouses)[0];
  return named === undefined
    ? undefined
    : unsupported(
        `The foreign corporation fact for ${named.fact.name} states Schedule I amounts but no category of filer, so no Form 5471 copy is printed for it. When another person files the form for the filer (item H), the filer's own section 951(a) inclusion still goes on this return; the engine does not send Schedule I amounts without a copy.`,
      );
}

/* A copy's Schedule I lines 1 through 4, line 1h with its CFC boycott income (boycottIncome.ts). */
function copyInclusion(copy: Form5471Copy, placed: BoycottSubpartF | undefined): number {
  const boycott = boycottOnCopy(placed, copy.slug);
  return sum(line8nAmount(incomeOf(copy)), typeof boycott === "number" ? boycott : 0);
}

/*
 * Schedule I lines 1 through 4 of every copy (irs-1040-inst-2025::sec::line-8n::b01),
 * 0 with none, "waits" while a Schedule I or the boycott income waits, and a
 * gap when the amount is not known.
 */
function scheduleIInclusion(info: Info): number | Unsupported | "waits" {
  const spouses = spousesOf(info, info.form5471);
  const withoutCopy = withoutCopyGap(info.form5471, spouses);
  if (withoutCopy) return withoutCopy;
  const { copies, waits } = scheduleICopies(info.form5471, spouses);
  const placed = info.form5471BoycottSubpartF;
  if (waits || placed === "waits") return "waits";
  if (placed !== undefined && "unsupported" in placed) return placed;
  if (copies.length === 0) return 0;
  const gap = spouseInItemHGap(copies, spouses, "section 951(a) inclusion");
  if (gap) return gap;
  return sum(...copies.map((copy) => copyInclusion(copy, placed)));
}

/*
 * The section 951(a) inclusion, line 8n's two parts: every Form 5471
 * Schedule I, and the CFC boycott income of Schedule C (Form 5713) that no
 * Schedule I carries (decision 5471-3).
 */
export function form5471Section951aInclusion(info: Info): number | Unsupported | "waits" {
  const scheduleI = scheduleIInclusion(info);
  if (typeof scheduleI !== "number") return scheduleI;
  const boycottWithNoScheduleI = boycottWithoutForm5471(info.form5471BoycottSubpartF);
  return sum(scheduleI, boycottWithNoScheduleI);
}

/*
 * Schedule 1 line 8n: the section 951(a) inclusion; blank when 0, while a
 * Schedule I waits, and with a section 962 election (its tax is on Form 1040
 * line 16, irs-1040-inst-2025::sec::line-8o::b01).
 */
export function form5471Line8n(info: Info): number | Unsupported | undefined {
  if (hasSection962Election(info)) return undefined;
  const amount = form5471Section951aInclusion(info);
  return amount === "waits" || amount === 0 ? undefined : amount;
}

/* Schedule I line 6 / Schedule P section 986(c) gain of every Schedule P-eligible copy (1a, 1b, 4, 5a, 5b): whole dollars or a gap; waits while one waits. */
function line6Total(
  pCopies: Form5471Copy[],
  line6: Record<string, ScheduleILine6> | undefined,
): ScheduleILine6 {
  const lines = pCopies.map((copy) => line6?.[copy.slug]);
  if (lines.some((line) => line?.waits === true)) return { amount: undefined, waits: true };
  const gap = lines.find((line) => typeof line?.amount === "object")?.amount;
  if (gap !== undefined) return { amount: gap, waits: false };
  const total = sum(...lines.map((line) => line?.amount as number | undefined));
  return { amount: total === 0 ? undefined : total, waits: false };
}

/*
 * Schedule 1 line 8z's "Form 5471" amount: section 986(c) PTEP exchange gain
 * or loss of every Category 1a, 1b, 4, 5a, or 5b copy (whole dollars, like
 * line 8n): undefined when 0, a gap when a copy's line 6 or an item H spouse
 * shareholder is one, and waits while a Schedule P waits.
 */
export function form5471OtherIncome(info: Line6Info): ScheduleILine6 {
  const spouses = spousesOf(info, info.form5471);
  const pCopies = schedulePCopies(info.form5471, spouses);
  const gap = spouseInItemHGap(pCopies, spouses, "section 986(c) PTEP exchange gain or loss");
  if (gap) return { amount: gap, waits: false };
  return line6Total(pCopies, info.form5471ScheduleILine6);
}

/*
 * Schedule 1 lines 9 and 10 hold while Form 5471's line 8n or line 8z waits
 * for an answer or is a gap (5471-F3, mirroring form8992Line9Hold).
 */
export function form5471Line9Hold(info: HoldInfo): Unsupported | "waiting" | undefined {
  if (!hasSection962Election(info)) {
    const inclusion = form5471Section951aInclusion(info);
    if (inclusion === "waits") return "waiting";
    if (typeof inclusion === "object") return inclusion;
  }
  const other = form5471OtherIncome(info);
  if (other.waits) return "waiting";
  if (typeof other.amount === "object") return other.amount;
  return undefined;
}

/* Form 1040 line 3b: the gap while any Schedule I reports dividends on lines 5a through 5e, or the other spouse is named in item H as a shareholder. */
export function form5471DividendGap(
  totals: Form5471Totals | undefined,
  info?: Pick<BaseFilingInfo, "filingStatus" | "taxpayerSSN" | "spouseSSN">,
): Unsupported | undefined {
  const spouses = itemHSpouses(totals, info ?? { filingStatus: undefined });
  const { copies } = scheduleICopies(totals, spouses);
  const spouseGap = spouseInItemHGap(copies, spouses, "dividends");
  if (spouseGap) return spouseGap;
  const total = sum(...copies.map((copy) => dividendsAmount(incomeOf(copy))));
  return total === 0
    ? undefined
    : unsupported(
        `Form 5471 Schedule I lines 5a through 5e report $${total} of dividends from a foreign corporation; the engine does not add them to line 3b or Schedule B, because the same dividend can also be on a Form 1099-DIV.`,
      );
}

/*
 * Schedule 1 files for line 8n or line 8z's Form 5471 amount, while a Schedule
 * I or Schedule P waits, or to show a gap (no copy, item H spouse shareholder,
 * unsupported line 6), and for the CFC boycott income of Schedule C (Form
 * 5713), with or without a Form 5471 (boycottIncome.ts).
 */
export function form5471ScheduleOneFallback(inputs: ResolverInputs): MustFileFallback {
  const totals = form5471Totals(inputs);
  const spouses = itemHSpouses(totals, spousesOfInputs(inputs));
  const { copies, waits } = scheduleICopies(totals, spouses);
  const pCopies = schedulePCopies(totals, spouses);
  const has962 = section962ElectionDecided(inputs);
  // With a section 962 election the inclusion is not on line 8n.
  const line8n = has962 ? 0 : sum(...copies.map((copy) => line8nAmount(incomeOf(copy))));
  const line6 = line6Total(pCopies, scheduleILine6ByCorporation(inputs, totals));
  const line6Triggered =
    line6.waits ||
    typeof line6.amount === "object" ||
    (typeof line6.amount === "number" && line6.amount !== 0);
  const other = typeof line6.amount === "number" ? line6.amount : 0;
  const withoutCopy = withoutCopyKeys(totals, spouses);
  const spouseGap =
    (!has962 && spouseInItemHGap(copies, spouses) !== undefined) ||
    spouseInItemHGap(pCopies, spouses) !== undefined;
  const boycott = !has962 && boycottSubpartFOf(inputs, totals) !== undefined;
  const value =
    waits || line8n !== 0 || line6Triggered || withoutCopy.length > 0 || spouseGap || boycott;
  const triggerKeys = [
    ...new Set([
      ...copies.map((copy) => copy.key),
      ...pCopies.map((copy) => copy.key),
      ...withoutCopy,
      ...(boycott ? [INTERNATIONAL_BOYCOTT_REPORT_KEY] : []),
    ]),
  ];
  return {
    rule: `fallback: Form 5471 Schedule I lines 1 through 4 $${line8n} on line 8n and line 6 $${other} on line 8z, CFC boycott income (Schedule C, Form 5713), or a Schedule I/P that waits or has a gap`,
    value,
    triggeredByFactKeys: value ? triggerKeys : [],
  };
}

/*
 * Form 8960's MAGI upper bound: each Schedule I's income above 0 (including
 * withoutCopy facts), plus section 986(c) PTEP exchange gain for all Schedule
 * P-eligible categories (1a, 1b, 4, 5a, 5b). Returns Infinity while any line 6
 * or Schedule I is waiting or unsupported so Form 8960 is not falsely suppressed (5471-F5).
 */
export function form5471IncomeUpperBound(inputs: ResolverInputs): number {
  const totals = form5471Totals(inputs);
  const spouses = itemHSpouses(totals, spousesOfInputs(inputs));
  const { copies, waits } = scheduleICopies(totals, spouses);
  const pCopies = schedulePCopies(totals, spouses);
  const line6 = scheduleILine6ByCorporation(inputs, totals);
  const boycott = boycottSubpartFOf(inputs, totals);
  if (waits || boycott === "waits") return Infinity;
  if (boycott !== undefined && "unsupported" in boycott) return Infinity;
  for (const copy of pCopies) {
    const entry = line6[copy.slug];
    if (entry?.waits === true || typeof entry?.amount === "object") return Infinity;
  }
  const gainOf = (slug: string) => {
    const amount = line6[slug]?.amount;
    return typeof amount === "number" ? atLeast(0, amount) : 0;
  };
  const spouseKeys = coveredSpouseKeys(spouses);
  return sum(
    ...copies.map((copy) =>
      sum(atLeast(0, copyInclusion(copy, boycott)), atLeast(0, dividendsAmount(incomeOf(copy)))),
    ),
    atLeast(0, boycottWithoutForm5471(boycott)),
    ...pCopies.map((copy) => gainOf(copy.slug)),
    ...(totals?.withoutCopy ?? [])
      .filter((each) => !spouseKeys.has(each.key))
      .map((each) => {
        const income: Partial<ForeignCorporationShareholderIncome> =
          each.fact.shareholderIncome ?? {};
        return sum(
          atLeast(0, line8nAmount(income)),
          atLeast(0, dividendsAmount(income)),
          atLeast(0, roundDollars(income.ptepExchangeGainOrLoss)),
        );
      }),
  );
}
