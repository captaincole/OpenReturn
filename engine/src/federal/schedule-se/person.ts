/*
 * One person's Schedule SE from facts. "If both spouses have self-employment
 * income, each must file a separate Schedule SE"
 * (irs-1040sse-inst-2025::sec::joint-returns::b01), and the tax on a joint
 * return "shall be the sum of the taxes computed under such chapter on the
 * separate self-employment income of each spouse"
 * (usc-26-2025::sec::s6017::text). Each person's Schedule SE takes that
 * person's Schedule C businesses (line 2), farms (line 1a), partnership K-1s
 * (box 14 code A on line 1a or 2, partnerships.ts), answers (church employee
 * income, Form 4361, the optional methods) and W-2 social security wages
 * (line 8a: the wage base is per person).
 */

import {
  businessesOnReturn,
  farmOwnerOf,
  farmsOnReturn,
  isStatutoryEmployeeBusiness,
  ownerOf,
  readSelfEmploymentTaxAnswers,
  type BusinessFactValue,
} from "../../facts/index.js";
import { sum, sumOrBlank } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import {
  netProfit,
  grossIncome as scheduleCGrossIncome,
  tentativeProfit,
} from "../schedule-c/lines.js";
import { grossIncome as farmGrossIncome, grossIncomeWaits } from "../schedule-f/income.js";
import { scheduleFOpen } from "../schedule-f/resolveInfo.js";
import { farmsTotal } from "../schedule-f/totals.js";
import {
  NO_COST_OF_GOODS_SOLD,
  optionalMethodWaits,
  optionalMethods,
  type NonfarmAmounts,
} from "./optionalMethods.js";
import { partILines } from "./partI.js";
import { partnerSide, waitingKeys, type PartnerK1, type PartnerSide } from "./partnerships.js";

export type Owner = "taxpayer" | "spouse";

type Business = { key: string; value: BusinessFactValue };

/* Line 2's businesses and line 1a's farms of a joint return count for the spouse; an unknown status may turn out joint. */
export function jointOrUnknown(inputs: ResolverInputs): boolean {
  const status = filingStatusOf(inputs);
  return status === undefined || status === "married_filing_jointly";
}

/* The Schedule C businesses Form 4361 exempts; none without an approved Form 4361. */
function exemptBusinessKeys(answers: ReturnType<typeof readSelfEmploymentTaxAnswers>): Set<string> {
  return new Set(answers.form4361Approved === true ? (answers.form4361ExemptBusinesses ?? []) : []);
}

/*
 * "Notary public. Do not enter your net profit from line 31 on Schedule SE
 * (Form 1040), line 2" (irs-1040sc-inst-2025::sec::line-31::b03): a notary's
 * service "does not constitute a trade or business" (cfr-26-2025::sec::s1.1402(c)-2::b).
 * With other self-employment income, the Schedule SE instructions enter it on
 * line 2 and take it off on line 3 next to "Exempt—Notary"
 * (irs-1040sse-inst-2025::sec::income-and-losses-not-included-in-net::b01);
 * the form has no field for that note, so the engine leaves it off line 2, as
 * it does a business Form 4361 exempts. Line 3 is the same either way.
 */
const notaryBusiness = (business: Business) => business.value.notaryPublic === true;

/*
 * "Statutory employees ... do not report this amount on Schedule SE (Form
 * 1040), line 2" (irs-1040sc-inst-2025::sec::line-31::b03): social security
 * and Medicare tax were withheld (::line-1::b01). Their W-2 box 3 still counts
 * on line 8a (irs-1040sse-inst-2025::sec::statutory-employee-income::b01).
 */
const statutoryBusiness = (business: Business) => isStatutoryEmployeeBusiness(business.value);

/*
 * Line 2: the person's businesses that Form 4361 does not exempt, other than a
 * notary's, and the person's nonfarm partnership K-1s (box 14 code A). Line 31
 * is a business's net profit; line 7, its gross income, is what the nonfarm
 * optional method reads (the form, Part II, note 4), with a K-1's box 14 code C
 * (irs-1040sse-inst-2025::sec::instructions-for-part-ii::b04, ::b05). A blank
 * line 31 that is a tentative loss (line 29 < 0) can only add a limited loss,
 * so when the known profits alone stay under $400 the answer is still no.
 */
function line2Part(
  line2Businesses: Business[],
  profitOf: (business: Business) => number | undefined,
  k1: PartnerSide,
) {
  const profits = line2Businesses.map(profitOf);
  const k1Open = k1.waits || k1.gap !== undefined;
  const known = profits.every((profit) => profit !== undefined) && !k1Open;
  const grossParts = [
    ...line2Businesses.map((business) => scheduleCGrossIncome(business.value)),
    k1.grossIncome,
  ];
  const sellsGoods = line2Businesses.some((business) => business.value.sellsGoods === true);
  const any = line2Businesses.length > 0 || k1.any;
  const amounts: NonfarmAmounts = {
    any,
    profit: !any || !known ? undefined : sum(...profits, k1.profit),
    grossIncome: grossParts.every((part) => part !== undefined) ? sum(...grossParts) : undefined,
    grossIncomeGap: sellsGoods ? NO_COST_OF_GOODS_SOLD : undefined,
  };
  const onlyLossesUnknown =
    !k1Open &&
    line2Businesses.every(
      (business, index) =>
        profits[index] !== undefined || (tentativeProfit(business.value) ?? 0) < 0,
    );
  const knownProfit = sum(...profits.filter((value) => value !== undefined), k1.profit);
  return { amounts, known, onlyLossesUnknown, knownProfit, gap: k1.gap, k1 };
}

/*
 * Line 1a: the person's farms, Schedule F line 34 (irs-1040sf-inst-2025::sec::line-34::b02);
 * line 1b: their taxable CRP payments received while on social security
 * (irs-1040sse-inst-2025::sec::line-1b::b01); Schedule F line 9, the gross farm
 * income the farm optional method reads.
 */
function farmPart(inputs: ResolverInputs, owner: Owner) {
  const { farms, malformedKeys } = farmsOnReturn(inputs.facts, jointOrUnknown(inputs));
  const own = farms.filter((farm) => farmOwnerOf(farm.value) === owner);
  const total = farmsTotal(own);
  const crp = sumOrBlank(...own.map((farm) => farm.value.crpPaymentsWhileReceivingSocialSecurity));
  const grossWaits = own.some((farm) => grossIncomeWaits(farm.value));
  return {
    own,
    keys: own.map((farm) => farm.key),
    any: own.length > 0,
    profit: total?.kind === "amount" ? total.amount : undefined,
    grossIncome: grossWaits ? undefined : sum(...own.map((farm) => farmGrossIncome(farm.value))),
    gap: total?.kind === "gap" ? total.reason : undefined,
    waits: total?.kind === "waits",
    known: total === undefined || total.kind === "amount",
    decided: malformedKeys.length === 0 && !scheduleFOpen(inputs) && total?.kind !== "gap",
    crp: crp === undefined || crp === 0 ? undefined : crp,
  };
}

type FarmPart = ReturnType<typeof farmPart>;

/*
 * Line 1a's whole part: the person's farms (Schedule F line 34) and farm
 * partnership K-1s (box 14 code A); gross farm income adds the K-1's box 14
 * code B (irs-1040sse-inst-2025::sec::instructions-for-part-ii::b03). The farm
 * part alone stays the Schedule F slots.
 */
function farmLinePart(farm: FarmPart, k1: PartnerSide) {
  const k1Open = k1.waits || k1.gap !== undefined;
  const any = farm.any || k1.any;
  const scheduleF = farm.any ? farm.profit : 0;
  const known = farm.known && !k1Open;
  return {
    any,
    profit: !any || !known || scheduleF === undefined ? undefined : sum(scheduleF, k1.profit),
    grossIncome:
      farm.grossIncome === undefined || k1.grossIncome === undefined
        ? undefined
        : sum(farm.grossIncome, k1.grossIncome),
    gap: farm.gap ?? k1.gap,
    waits: farm.waits || k1.waits,
    known,
    decided: farm.decided && k1.gap === undefined,
    crp: farm.crp,
    keys: [...farm.keys, ...k1.k1s.map((each) => each.key)],
    k1,
  };
}

/* The person's parts of Schedule SE from facts: the businesses, the farms, the K-1s, Part II and lines 1a to 6. */
export function selfEmploymentParts(
  inputs: ResolverInputs,
  owner: Owner,
  k1s: ReadonlyArray<PartnerK1> = [],
) {
  const { businesses, malformedKeys } = businessesOnReturn(inputs.facts, jointOrUnknown(inputs));
  // A statutory employee's Schedule C is never on Schedule SE (statutoryBusiness).
  const own = businesses.filter(
    (business) => ownerOf(business.value) === owner && !statutoryBusiness(business),
  );
  const onReturn = businesses.map((business) => business.value);
  const answers = readSelfEmploymentTaxAnswers(inputs.facts, owner);
  const exempt = exemptBusinessKeys(answers);
  const profitOf = (business: Business) => netProfit(business.value, onReturn);
  const profits = own.map(profitOf);
  const allKnown = profits.every((profit) => profit !== undefined);
  const scheduleCNetProfit = own.length === 0 || !allKnown ? undefined : sum(...profits);
  // A notary public's fees are not self-employment income (notaryBusiness).
  const line2Businesses = own.filter(
    (business) => !exempt.has(business.key) && !notaryBusiness(business),
  );
  const line2 = line2Part(line2Businesses, profitOf, partnerSide(k1s, owner, "nonfarm"));
  const farm = farmPart(inputs, owner);
  const farmLine = farmLinePart(farm, partnerSide(k1s, owner, "farm"));
  const methods = optionalMethods(answers, farmLine, line2.amounts);
  const lines = partILines({
    farmProfit: farmLine.profit,
    crp: farm.crp,
    any: { farm: farmLine.any, nonfarm: line2.amounts.any },
    nonfarmProfit: line2.amounts.profit,
    churchEmployeeIncome: answers.churchEmployeeIncome,
    methods,
  });
  const ownKeys = own.map((business) => business.key);
  const exemptKnown = [...exempt].every((key) => ownKeys.includes(key));
  return {
    owner,
    own,
    line2Businesses,
    answers,
    scheduleCNetProfit,
    line2,
    farm,
    farmLine,
    methods,
    lines,
    regularKnown: line2.known && farmLine.known && !optionalMethodWaits(methods),
    businessesSettled: malformedKeys.length === 0 && exemptKnown,
  };
}

export type Parts = ReturnType<typeof selfEmploymentParts>;

/* Whether the person has anything for Schedule SE: a business, a farm, a partnership K-1's box 14 code A, or church employee income. */
export const hasSelfEmployment = (parts: Parts): boolean =>
  parts.own.length > 0 ||
  parts.farmLine.any ||
  parts.line2.k1.any ||
  (parts.answers.churchEmployeeIncome ?? 0) > 0;

/* The fact keys the person's partnership K-1s wait on (partnerships.ts). */
export const k1WaitingKeys = (parts: Parts): string[] => [
  ...waitingKeys(parts.line2.k1),
  ...waitingKeys(parts.farmLine.k1),
];
