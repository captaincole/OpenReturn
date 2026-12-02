/*
 * The stated answers Form 1040 reads beyond the ones resolve1040Info already
 * holds: the header boxes, the elections on lines 1i to 6c, line 12a and 12c,
 * line 26's former spouse, line 28's opt-out, lines 35b to 36, the third party
 * designee, the Identity Protection PINs and the paid preparer. Each fact kind
 * says why it has no document. Two answers are asked when the return reaches
 * them: line 36's amount when not all of the overpayment is refunded, and the
 * line 1i election when a W-2 shows nontaxable combat pay.
 */

import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  FEDERAL_RETURN_KEYS,
  RETURN_HEADER_KEYS,
  RETURN_PREPARER_KEY,
  getRefundDepositFacts,
  isW2FactKey,
  type ForeignAddressFactValue,
  type OtherNotationFactValue,
  type ReturnPreparerFactValue,
  type ThirdPartyDesigneeFactValue,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { factsInCategory, num, text, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1040Answers } from "./filingInfo.js";

/* W-2 box 12 code Q: "Nontaxable combat pay" (irs-1040s8-inst-2025::sec::line-18b::b01). */
const COMBAT_PAY_CODE = "Q";

const boolean = (inputs: ResolverInputs, key: string) => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

const record = <T>(inputs: ResolverInputs, key: string): T | undefined => {
  const value = inputs.factByKey.get(key);
  return typeof value === "object" && value !== null ? (value as T) : undefined;
};

function nontaxableCombatPay(inputs: ResolverInputs): number | undefined {
  const entries = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .flatMap((row) => (row.value as W2FactValue).box12 ?? [])
    .filter((entry) => entry.code.toUpperCase() === COMBAT_PAY_CODE);
  return entries.length === 0 ? undefined : sum(...entries.map((entry) => entry.amount));
}

/* Lines 35b–35d hold one account; "If you want ... more than one account", Form 8888 (refundDeposit.ts). */
function singleRefundAccount(inputs: ResolverInputs) {
  const accounts = getRefundDepositFacts(inputs.factByKey);
  return accounts.length === 1 ? accounts[0].value : undefined;
}

function headerAnswers(inputs: ResolverInputs) {
  const keys = FEDERAL_RETURN_KEYS;
  return {
    filedPursuant91002: boolean(inputs, keys.filedPursuant91002),
    combatZone: text(inputs, keys.combatZone),
    otherNotation: record<OtherNotationFactValue>(inputs, keys.otherNotation),
    foreignAddress: record<ForeignAddressFactValue>(inputs, RETURN_HEADER_KEYS.foreignAddress),
    presidentialCampaignTaxpayer: boolean(inputs, keys.presidentialCampaignTaxpayer),
    presidentialCampaignSpouse: boolean(inputs, keys.presidentialCampaignSpouse),
    residentSpouseChoice: text(inputs, keys.residentSpouseChoice),
  };
}

function incomeAnswers(inputs: ResolverInputs) {
  const keys = FEDERAL_RETURN_KEYS;
  return {
    householdEmployeeWages: num(inputs, keys.householdEmployeeWages),
    medicaidWaiverPayments: num(inputs, keys.medicaidWaiverPayments),
    combatPayElection: boolean(inputs, keys.combatPayElection),
    nontaxableCombatPay: nontaxableCombatPay(inputs),
    qcd: { taxpayer: num(inputs, keys.qcdTaxpayer), spouse: num(inputs, keys.qcdSpouse) },
    psoPremiums: {
      taxpayer: num(inputs, keys.psoPremiumsTaxpayer),
      spouse: num(inputs, keys.psoPremiumsSpouse),
    },
    lumpSumElection: boolean(inputs, keys.lumpSumElection),
  };
}

export function form1040Answers(inputs: ResolverInputs): Form1040Answers {
  const keys = FEDERAL_RETURN_KEYS;
  return {
    ...headerAnswers(inputs),
    ...incomeAnswers(inputs),
    claimableTaxpayer: boolean(inputs, CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer),
    claimableSpouse: boolean(inputs, CA_DEPENDENT_OF_ANOTHER_KEYS.spouse),
    dualStatusAlien: boolean(inputs, keys.dualStatusAlien),
    formerSpouseSsn: text(inputs, keys.formerSpouseSsn),
    educationCreditRecapture: num(inputs, keys.educationCreditRecapture),
    declineAdditionalChildTaxCredit: boolean(inputs, keys.declineAdditionalChildTaxCredit),
    appliedTo2026EstimatedTax: num(inputs, keys.appliedTo2026EstimatedTax),
    refundAccount: singleRefundAccount(inputs),
    thirdPartyDesignee: record<ThirdPartyDesigneeFactValue>(inputs, keys.thirdPartyDesignee),
    ipPinTaxpayer: text(inputs, keys.ipPinTaxpayer),
    ipPinSpouse: text(inputs, keys.ipPinSpouse),
    preparer: record<ReturnPreparerFactValue>(inputs, RETURN_PREPARER_KEY),
  };
}

/*
 * The answers asked when the return reaches them: line 36's amount when the
 * full overpayment is not refunded (decisions.refund.refund_full_overpayment_federal
 * false), and the line 1i election when a W-2 shows nontaxable combat pay.
 */
export function askedAnswers(
  found: Form1040Answers,
  refundFullOverpayment: boolean | undefined,
): Record<string, unknown> {
  return {
    ...(refundFullOverpayment === false
      ? { [FEDERAL_RETURN_KEYS.appliedTo2026EstimatedTax]: found.appliedTo2026EstimatedTax }
      : {}),
    ...(found.nontaxableCombatPay !== undefined
      ? { [FEDERAL_RETURN_KEYS.combatPayElection]: found.combatPayElection }
      : {}),
  };
}
