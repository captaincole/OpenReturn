import {
  CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY,
  getCaRefundableCreditElectionFacts,
  type CaRefundableCreditElectionFact,
} from "../../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type { Form3870FilingInfo, StatedElectedCredit } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3870";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const amountOf = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const codeOf = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

function statedCreditOf(fact: CaRefundableCreditElectionFact): StatedElectedCredit {
  const value = fact.value ?? ({} as Partial<CaRefundableCreditElectionFact["value"]>);
  return {
    factKey: fact.key,
    creditCode: codeOf(value.creditCode),
    amount: amountOf(value.amount),
    assigned: value.assignedOnFtb3544 === true,
  };
}

const complete = (credit: StatedElectedCredit) =>
  credit.creditCode !== undefined && credit.amount !== undefined;

/*
 * Who files: a taxpayer who makes "an irrevocable election to receive an
 * annual refundable credit for business credits disallowed due to the current
 * $5,000,000 credit limitation" (ca-3870-inst-2025::sec::a-purpose::b01), with
 * "an original, timely filed return" (ca-3870-inst-2025::sec::general-information::b02).
 * The fallback: a California return and the election stated yes, or a stated
 * credit while the election is not stated yet (it is then asked). A no files
 * nothing. The form then files only with an amount on line 2 (spec.ts): with
 * nothing disallowed there is nothing to elect. The explicit decision wins.
 */
export function resolve3870Info(inputs: ResolverInputs): Form3870FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const raw = inputs.factByKey.get(CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY);
  const elects = typeof raw === "boolean" ? raw : undefined;
  const stated = getCaRefundableCreditElectionFacts(inputs.facts).map(statedCreditOf);
  const triggers = [
    ...(elects === true ? [CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY] : []),
    ...stated.map((credit) => credit.factKey),
  ];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with the FTB 3870 election (${elects}) or ${stated.length} stated credit(s)`,
        value: filesCalifornia && (elects === true || (elects === undefined && stated.length > 0)),
        triggeredByFactKeys: triggers,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  const files = resolution.value === true;
  return {
    mustFile: { "form-3870": resolution },
    /* The election when it is not stated, and each stated credit while its code or amount is missing. */
    missingInputs: {
      "form-3870": files
        ? [
            ...(elects === undefined ? [CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY] : []),
            ...stated.filter((credit) => !complete(credit)).map((credit) => credit.factKey),
          ]
        : [],
    },
    statedElectedCredits: files ? stated : [],
  };
}
