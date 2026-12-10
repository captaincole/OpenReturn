/*
 * Schedule 8812 Earned Income Worksheet lines 2a–2c from facts
 * (irs-1040s8-inst-2025::sec::earned-income-worksheet::b01–b03).
 * Lines 1a, 1b, 2d, 2e, 3–7 read evaluated form lines (worksheetB.ts).
 */

import {
  businessesOnReturn,
  farmOwnerOf,
  farmsOnReturn,
  isPartnershipK1Form,
  isStatutoryEmployeeBusiness,
  isW2FactKey,
  ownerOf,
  readK1Facts,
  readSelfEmploymentTaxAnswers,
  type W2FactValue,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { factsInCategory, filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { netProfit } from "../schedule-c/lines.js";
import { netFarmProfit } from "../schedule-f/lines.js";

/* Schedule K-1 (Form 1065) box 14, code A: net earnings from self-employment. */
const PARTNER_EARNINGS_BOX = { box: "14", code: "A" };

export const PARTNERSHIP_SE_EARNED_INCOME =
  "A partnership K-1 shows net earnings from self-employment (box 14, code A): Schedule 8812 Earned Income Worksheet does not include partnership SE earnings yet, so line 18a cannot be figured.";

export const STATUTORY_EMPLOYEE_SCHEDULE_C_GAP =
  "A W-2 has box 13 'Statutory employee' checked with no Schedule C business fact, so Schedule 8812 Earned Income Worksheet line 2a cannot be figured.";

export interface Schedule8812EarnedIncomeParts {
  /* Line 2a: statutory employee income reported on Schedule C line 1, whole dollars. */
  statutoryEmployeeIncome: number;
  /* Line 2b: non-statutory, SE-non-exempt Schedule C line 31 total, whole dollars; undefined while waiting. */
  businessNetProfit?: number;
  /* Line 2c: SE-non-exempt Schedule F line 34 less exempt CRP payments, whole dollars; undefined while waiting. */
  farmNetProfit?: number;
  /* True while a business or farm line waits or a fact is malformed. */
  waits: boolean;
  /* Why lines 2a–2c cannot be figured. */
  gap?: string;
}

function hasPartnershipSeEarnings(inputs: ResolverInputs): boolean {
  return readK1Facts(inputs.facts).k1s.some(
    (k1) =>
      isPartnershipK1Form(k1.value.form) &&
      k1.value.boxes.some(
        (each) =>
          each.box === PARTNER_EARNINGS_BOX.box &&
          each.code === PARTNER_EARNINGS_BOX.code &&
          (each.amount ?? 0) !== 0,
      ),
  );
}

/*
 * Lines 2a, 2b and 2c of the Earned Income Worksheet
 * (irs-1040s8-inst-2025::sec::earned-income-worksheet::b01–b03):
 * - Joint returns combine both spouses' amounts ("include your spouse's amounts with yours").
 * - Line 2a: statutory employee income from Schedule C line 1.
 * - Line 2b: Schedule C line 31, excluding statutory employee income and amounts exempt
 *   from SE tax (Form 4029, social security agreement, Form 4361 exempt businesses, notary).
 * - Line 2c: Schedule F line 34, excluding amounts exempt from SE tax (Form 4029, social
 *   security agreement, exempt CRP payments).
 */
export function resolveSchedule8812EarnedIncome(
  inputs: ResolverInputs,
): Schedule8812EarnedIncomeParts {
  if (hasPartnershipSeEarnings(inputs)) {
    return { statutoryEmployeeIncome: 0, waits: false, gap: PARTNERSHIP_SE_EARNED_INCOME };
  }
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  const { businesses, malformedKeys: badBusinesses } = businessesOnReturn(inputs.facts, joint);
  const { farms, malformedKeys: badFarms } = farmsOnReturn(inputs.facts, joint);
  const w2Statutory = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .some((row) => (row.value as W2FactValue).box13?.statutoryEmployee === true);
  const statutory = businesses.filter((each) => isStatutoryEmployeeBusiness(each.value));
  if (w2Statutory && statutory.length === 0) {
    return { statutoryEmployeeIncome: 0, waits: false, gap: STATUTORY_EMPLOYEE_SCHEDULE_C_GAP };
  }
  const statutoryEmployeeIncome = sum(
    ...statutory.map((each) => roundDollars(each.value.grossReceipts)),
  );
  const owners: Array<"taxpayer" | "spouse"> = joint ? ["taxpayer", "spouse"] : ["taxpayer"];
  const allBusinesses = businesses.map((each) => each.value);
  let waits = badBusinesses.length > 0 || badFarms.length > 0;
  let businessTotal = 0;
  let farmTotal = 0;
  for (const owner of owners) {
    const answers = readSelfEmploymentTaxAnswers(inputs.facts, owner);
    if (answers.form4029Approved === true || answers.socialSecurityAgreementExempt === true) {
      continue;
    }
    const exempt = new Set(
      answers.form4361Approved === true ? (answers.form4361ExemptBusinesses ?? []) : [],
    );
    const ownBusinesses = businesses.filter(
      (each) =>
        ownerOf(each.value) === owner &&
        !isStatutoryEmployeeBusiness(each.value) &&
        each.value.notaryPublic !== true &&
        !exempt.has(each.key),
    );
    for (const each of ownBusinesses) {
      const profit = netProfit(each.value, allBusinesses);
      if (profit === undefined) {
        waits = true;
      } else {
        businessTotal += roundDollars(profit);
      }
    }
    const ownFarms = farms.filter((each) => farmOwnerOf(each.value) === owner);
    for (const each of ownFarms) {
      const result = netFarmProfit(each.value, each.key);
      if (result.kind === "gap") {
        return { statutoryEmployeeIncome, waits: false, gap: result.reason };
      }
      if (result.kind === "waits") {
        waits = true;
      } else {
        const crp = roundDollars(each.value.crpPaymentsWhileReceivingSocialSecurity ?? 0);
        farmTotal += roundDollars(result.amount) - crp;
      }
    }
  }
  return {
    statutoryEmployeeIncome,
    businessNetProfit: waits ? undefined : businessTotal,
    farmNetProfit: waits ? undefined : farmTotal,
    waits,
  };
}
