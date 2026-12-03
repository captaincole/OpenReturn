/*
 * Form 5329 Parts III and IV for one person, from the facts: the traditional
 * IRA part as lines (excessParts.ts), and the Roth IRA part as the inputs its
 * bindings finish once Form 1040 line 11a gives the modified AGI.
 */

import {
  ROTH_IRA_CODES,
  SPOUSE_KEYS,
  hasDistributionCode,
  isQualifiedCodeT,
  readTraditionalIraFact,
  type IraOwner,
  type RetirementDistributionFactValue,
  type TaxFavoredAccountsFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { rowTaxable } from "../1040/rowTaxable.js";
import { partIIIRows } from "../8606/partIII.js";
import { form8606Filers } from "../8606/resolveInfo.js";
import { excessPartLines } from "./excessParts.js";
import type { PartRead, RothPartInputs } from "./filingInfo.js";
import { iraLimitOf, withinEveryLimit } from "./iraCompensation.js";
import { rothPhaseOut } from "./iraLimits.js";

const DIRECT_ROLLOVER_CODE = "G";
/* Box 7 code 4: a distribution because of the owner's death, paid to a beneficiary. */
const DEATH_CODE = "4";
/* Code Q: a qualified distribution from a Roth IRA (line 20 adds it); code B is a designated Roth account. */
const QUALIFIED_ROTH_CODE = "Q";
const DESIGNATED_ROTH_CODE = "B";

export const IRA_BASIS_LINE_11_GAP =
  "Line 11 takes the traditional IRA distributions included in income; with IRA basis that is Form 8606 line 15c, which the engine figures only on that form.";
const UNDETERMINED_GAP =
  "A traditional IRA distribution's taxable amount is not determined (1099-R box 2b), so line 11 is not known.";
export const CONVERSION_BASIS_GAP =
  "A Roth conversion with IRA basis: Worksheet 2-1 line 2 takes the taxable conversion (Form 8606 line 18), which the engine figures only on that form, so the Roth IRA limit is not known.";

const ownerOf = (row: RetirementDistributionFactValue): IraOwner => row.owner ?? "taxpayer";
const isTraditionalIra = (row: RetirementDistributionFactValue) =>
  row.box7IraSepSimple && !hasDistributionCode(row, ROTH_IRA_CODES);

/*
 * Line 11: "any withdrawals from your traditional IRAs that are included in
 * your income. Don't include any withdrawn contributions reported on line 12"
 * (::line-11::b01). A code 4 distribution is paid to a beneficiary from an IRA
 * inherited from someone else, not from the person's own IRAs, so it stays off
 * (QUESTIONS.md). The stated line 12 comes off the 1099-R amounts.
 */
function line11(
  inputs: ResolverInputs,
  owner: IraOwner,
  rows: RetirementDistributionFactValue[],
  returned: number,
): number | string {
  const own = rows.filter(
    (row) =>
      ownerOf(row) === owner && isTraditionalIra(row) && !hasDistributionCode(row, [DEATH_CODE]),
  );
  if (own.length === 0) return 0;
  if (form8606Filers(inputs).some((holder) => holder.owner === owner && holder.partI))
    return IRA_BASIS_LINE_11_GAP;
  const taxable = own.map(rowTaxable);
  if (taxable.some((amount) => amount === undefined)) return UNDETERMINED_GAP;
  const direct = own.filter((row) => hasDistributionCode(row, [DIRECT_ROLLOVER_CODE]));
  const rolledOver = readTraditionalIraFact(inputs.factByKey, owner)?.rolledOver ?? 0;
  const indirect = atLeast(0, rolledOver - sum(...direct.map((row) => row.box1)));
  return atLeast(0, sum(...taxable) - indirect - returned);
}

/* The traditional IRA contributions for 2025 (the IRA Deduction Worksheet's line 11). */
export const traditionalContributionsOf = (inputs: ResolverInputs, owner: IraOwner): number => {
  const ira = readTraditionalIraFact(inputs.factByKey, owner);
  return ira?.contributions ?? ira?.nondeductibleContributions ?? 0;
};

/* Part III: lines 9–17 (irs-5329-inst-2025::sec::part-iii-additional-tax-on-excess::b01 to ::line-15::b02). */
export function partIII(
  inputs: ResolverInputs,
  owner: IraOwner,
  answers: TaxFavoredAccountsFactValue | undefined,
  rows: RetirementDistributionFactValue[],
): PartRead<ReturnType<typeof excessPartLines>> {
  const prior = answers?.traditionalIraPriorExcess ?? 0;
  const traditional = traditionalContributionsOf(inputs, owner);
  const roth = answers?.rothIraContributions ?? 0;
  if (prior <= 0 && withinEveryLimit(inputs, owner, traditional)) return { kind: "blank" };
  const limit = iraLimitOf(inputs, owner);
  if (limit.kind === "gap") return { kind: "gap", reason: limit.reason };
  if (limit.kind === "waits") return { kind: "waits", keys: [limit.key] };
  const excess2025 = atLeast(0, traditional - limit.limit);
  if (prior <= 0 && excess2025 <= 0) return { kind: "blank" };
  const returned = answers?.traditionalIraPriorExcessReturned ?? 0;
  const distributions = prior > 0 ? line11(inputs, owner, rows, returned) : 0;
  if (typeof distributions === "string") return { kind: "gap", reason: distributions };
  const lines = excessPartLines({
    priorExcess: prior,
    // Line 10: "your contribution limit for traditional IRAs less your contributions to traditional IRAs and Roth IRAs".
    shortfall: limit.limit - traditional - roth,
    distributions,
    priorReturned: prior > 0 ? returned : undefined,
    excess2025,
    yearEndValue: answers?.traditionalIraYearEndValue,
  });
  return { kind: "lines", lines };
}

/*
 * Line 20: "Generally, enter the amount from Form 8606, line 19, plus any
 * qualified distributions. But if you withdrew the entire balance of all of
 * your Roth IRAs, don't enter less than the amount on Form 5329, line 18"
 * (::line-20::b01). Form 8606 line 19 is the box 1 total of the code J and T
 * 1099-Rs less what the Roth IRA answers leave off it (8606/partIII.ts).
 */
function line20(
  inputs: ResolverInputs,
  rows: RetirementDistributionFactValue[],
  owner: IraOwner,
  notOnLine19: number,
  prior: number,
  entireBalance: boolean,
): number {
  const own = rows.filter((row) => ownerOf(row) === owner);
  const nonqualified = partIIIRows(own, inputs.factByKey);
  // A code T row with a Roth IRA contribution for 2020 or earlier is qualified (isQualifiedCodeT).
  const qualified = own.filter(
    (row) =>
      (hasDistributionCode(row, [QUALIFIED_ROTH_CODE]) &&
        !hasDistributionCode(row, [DESIGNATED_ROTH_CODE])) ||
      isQualifiedCodeT(row, inputs.factByKey),
  );
  const form8606Line19 = atLeast(0, sum(...nonqualified.map((row) => row.box1)) - notOnLine19);
  const total = form8606Line19 + sum(...qualified.map((row) => row.box1));
  return entireBalance ? Math.max(total, prior) : total;
}

/*
 * Worksheet 2-1 line 2: income from converting an IRA to a Roth IRA (with no
 * basis, the whole conversion) and the taxable amount of a direct rollover
 * from a qualified plan (1099-R code G, not an IRA) on line 5b.
 */
function conversionIncome(
  inputs: ResolverInputs,
  rows: RetirementDistributionFactValue[],
): number | string {
  const owners: IraOwner[] = ["taxpayer", "spouse"];
  const withBasis = form8606Filers(inputs)
    .filter((holder) => holder.partI)
    .map((holder) => holder.owner);
  const converted = owners.map(
    (owner) => readTraditionalIraFact(inputs.factByKey, owner)?.convertedToRoth ?? 0,
  );
  if (owners.some((owner, index) => converted[index] > 0 && withBasis.includes(owner)))
    return CONVERSION_BASIS_GAP;
  const planRollovers = rows.filter(
    (row) => !row.box7IraSepSimple && hasDistributionCode(row, [DIRECT_ROLLOVER_CODE]),
  );
  return sum(...converted, ...planRollovers.map((row) => rowTaxable(row) ?? 0));
}

/* Part IV's inputs (irs-5329-inst-2025::sec::part-iv-additional-tax-on-excess::b01 to ::line-23::b02). */
export function partIV(
  inputs: ResolverInputs,
  owner: IraOwner,
  answers: TaxFavoredAccountsFactValue | undefined,
  rows: RetirementDistributionFactValue[],
  notOnLine19: number,
): PartRead<RothPartInputs> {
  const prior = answers?.rothIraPriorExcess ?? 0;
  const contributions = answers?.rothIraContributions ?? 0;
  if (prior <= 0 && contributions <= 0) return { kind: "blank" };
  const limit = iraLimitOf(inputs, owner);
  if (limit.kind === "gap") return { kind: "gap", reason: limit.reason };
  if (limit.kind === "waits") return { kind: "waits", keys: [limit.key] };
  const conversions = conversionIncome(inputs, rows);
  if (typeof conversions === "string") return { kind: "gap", reason: conversions };
  const status = filingStatusOf(inputs);
  const livedApart = inputs.factByKey.get(SPOUSE_KEYS.livedApartAllYear);
  if (status === "married_filing_separately" && typeof livedApart !== "boolean")
    return { kind: "waits", keys: [SPOUSE_KEYS.livedApartAllYear] };
  return {
    kind: "lines",
    lines: {
      priorExcess: prior,
      contributions,
      baseLimit: limit.limit,
      traditionalContributions: traditionalContributionsOf(inputs, owner),
      distributions:
        prior > 0
          ? line20(
              inputs,
              rows,
              owner,
              notOnLine19,
              prior,
              answers?.rothIraEntireBalanceWithdrawn === true,
            )
          : 0,
      yearEndValue: answers?.rothIraYearEndValue,
      phaseOut: rothPhaseOut(status, livedApart === false),
      conversionIncome: conversions,
    },
  };
}
