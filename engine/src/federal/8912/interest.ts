/*
 * The credit is also interest income: "The current year credit on line 4 ...
 * is deemed to be a payment of qualified stated interest ... treated as
 * taxable interest income paid on the credit allowance date"
 * (irs-8912-inst-2025::sec::line-20::b01). Schedule B line 1 and Form 1040
 * line 2b take the rows below.
 *
 * DECISION (2026-11-26, by the author): the engine adds as interest only the
 * line 20 credit of each held bond for which no Form 1099-INT reports the
 * credit; it adds nothing for line 1, line 3 or a pass-through Part IV.
 * - Form 8912 instructions: "The current year credit on line 4 (or for estates
 *   and trusts, line 6) is deemed to be a payment of qualified stated interest"
 *   (irs-8912-inst-2025::sec::line-20::b01); line 4 adds lines 1 to 3.
 * - Form 1099-INT instructions: "Interest to holders of tax credit bonds. Report
 *   tax credits in amounts of $10 or more allowed from the following tax credit
 *   bonds" in box 1 (irs-1099int-inst-2025::sec::box-1-interest-income::b03); the
 *   Form 1097-BTC instructions: the credit "must be reported as interest income
 *   on a Form 1099-INT or Form 1099-OID"; and line 3 is "the credit carryforward
 *   (from prior years)" (irs-8912-inst-2025::sec::line-3::b01).
 * Each credit is interest once: a Form 1097-BTC credit is already in a Form
 * 1099-INT's box 1, a pass-through credit in the entity's interest on the K-1,
 * and a carryforward in the year the credit arose.
 */

import type { TaxCreditBondFactValue } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { claimingBonds, partIVForm } from "./bonds.js";
import type { BondCreditInterest } from "./filingInfo.js";
import { CALENDAR_2025 } from "./lines.js";
import { files8912, resolve8912Info } from "./resolveInfo.js";

/*
 * A bond bought between credit allowance dates or interest payment dates: "the
 * interest accrued as of the date of the purchase ... isn't included as
 * interest ... Instead, the payment of the deemed interest is treated as a
 * return of capital to the extent of the accrued interest"
 * (irs-8912-inst-2025::sec::line-20::b01, ::b02; 26 CFR § 1.61-7(c)).
 */
const BOUGHT_BETWEEN_DATES_GAP =
  "The bond was bought between credit allowance or interest payment dates, so part of its deemed interest is a return of capital (irs-8912-inst-2025::sec::line-20::b02), and the engine does not have the interest accrued at the purchase.";

/*
 * A bond sold between credit allowance dates or interest payment dates: "part
 * of the sales price is treated as accrued interest to the date of the sale and
 * must be reported as interest income" (irs-8912-inst-2025::sec::line-20::b01;
 * 26 CFR §§ 1.1397E-1(l), 1.61-7(d)).
 */
const SOLD_BETWEEN_DATES_GAP =
  "The bond was sold in 2025 between credit allowance or interest payment dates, so part of the sales price is accrued deemed interest (irs-8912-inst-2025::sec::line-20::b01; 26 CFR § 1.61-7(d)), and the engine does not figure that accrued interest.";

/* Build America Bonds pay on their own interest payment dates (often semiannual), not quarterly. */
const BAB_PRIOR_YEAR_START = "2024-01-01";
const DAYS_AFTER_ALLOWANCE_DATES = ["2025-03-16", "2025-06-16", "2025-09-16", "2025-12-16"];

function boughtBetweenDates(bond: TaxCreditBondFactValue): boolean {
  const { acquiredDate } = bond;
  if (acquiredDate === undefined) return false;
  if (bond.bondType === "bab") {
    return acquiredDate >= BAB_PRIOR_YEAR_START && acquiredDate !== bond.issueDate;
  }
  return acquiredDate > CALENDAR_2025.previous && !CALENDAR_2025.dates.includes(acquiredDate);
}

/*
 * On a sale, the buyer holds the bond on the sale date (lines.ts `heldOn`), so
 * for a quarterly bond only a sale on the day immediately after a credit
 * allowance date leaves zero accrued deemed interest for the seller. BAB
 * interest payment dates are not tracked, so every 2025 BAB sale is guarded.
 */
function soldBetweenDates(bond: TaxCreditBondFactValue): boolean {
  if (bond.disposal !== "sold" || bond.disposedDate === undefined) return false;
  if (bond.disposedDate < CALENDAR_2025.yearStart || bond.disposedDate > CALENDAR_2025.yearEnd) {
    return false;
  }
  if (bond.bondType === "bab") return true;
  return !DAYS_AFTER_ALLOWANCE_DATES.includes(bond.disposedDate);
}

/*
 * One row for each held bond whose credit no Form 1099-INT reports; the amount
 * waits while the bond's lines or that answer are missing. None when Form
 * 8912 does not file. A credit of 0 adds no row unless a 2025 sale between
 * dates makes accrued deemed interest an engine gap.
 */
export function bondCreditInterest(inputs: ResolverInputs): BondCreditInterest[] {
  if (!files8912(resolve8912Info(inputs))) return [];
  return claimingBonds(inputs)
    .filter((fact) => fact.value.source === "held" && fact.value.creditOnForm1099Int !== true)
    .map((fact): BondCreditInterest => {
      const payerName = fact.value.issuerNameCityState;
      const credit = partIVForm(fact).lines?.line20;
      const answered = fact.value.creditOnForm1099Int === false;
      if (answered && soldBetweenDates(fact.value)) {
        return { payerName, amount: undefined, gap: SOLD_BETWEEN_DATES_GAP };
      }
      if (answered && credit !== 0 && boughtBetweenDates(fact.value)) {
        return { payerName, amount: undefined, gap: BOUGHT_BETWEEN_DATES_GAP };
      }
      return { payerName, amount: answered ? credit : undefined };
    })
    .filter((row) => row.amount !== 0);
}
