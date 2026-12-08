import {
  CA_CANNABIS_EQUITY_KEYS,
  getCaCannabisEquityPassThroughFacts,
  type CaCannabisEquityLicenseeFactValue,
  type CaCannabisEquityPassThroughFact,
} from "../../../facts/index.js";
import { atLeast } from "../../../money.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type { CannabisEquityForm, Form3821FilingInfo } from "./filingInfo.js";
import { formLines, TAX_YEAR } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3821";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

function licenseeOf(
  inputs: ResolverInputs,
): Partial<CaCannabisEquityLicenseeFactValue> | undefined {
  const raw = inputs.factByKey.get(CA_CANNABIS_EQUITY_KEYS.licensee);
  return typeof raw === "object" && raw !== null
    ? (raw as Partial<CaCannabisEquityLicenseeFactValue>)
    : undefined;
}

/*
 * The own form: the taxpayer's license, or last year's carryover of the own
 * form. Undefined when neither puts an amount on it: a license with no fee
 * relief this year and a carryover of 0. An answer not stated yet counts, so
 * it is asked: the carryover, or the approval that decides line 1 ("A
 * qualified taxpayer ... means an equity licensee that has received
 * approval", ca-3821-inst-2025::sec::b-qualified-taxpayer::b01).
 */
function ownFormOf(inputs: ResolverInputs): CannabisEquityForm | undefined {
  const licensee = licenseeOf(inputs);
  const carryover = num(inputs, CA_CANNABIS_EQUITY_KEYS.carryover);
  const qualified = licensee?.feeReliefApprovedForPeriod === true;
  const approvalPending =
    licensee !== undefined && typeof licensee.feeReliefApprovedForPeriod !== "boolean";
  const carries = carryover === undefined ? licensee !== undefined : carryover > 0;
  if (!qualified && !carries && !approvalPending) return undefined;
  return {
    kind: "own",
    factKey: CA_CANNABIS_EQUITY_KEYS.licensee,
    licenseeName: filled(licensee?.licenseeName),
    licenseNumber: filled(licensee?.licenseNumber),
    qualified,
    ...(approvalPending ? { approvalPending } : {}),
    carryover: carryover === undefined ? undefined : atLeast(0, carryover),
  };
}

function passThroughFormOf(fact: CaCannabisEquityPassThroughFact): CannabisEquityForm {
  const value = fact.value ?? ({} as Partial<CaCannabisEquityPassThroughFact["value"]>);
  return {
    kind: "pass_through",
    factKey: fact.key,
    licenseeName: filled(value.licenseeName),
    licenseNumber: filled(value.licenseNumber),
    qualified: false,
    passThroughCredit: finite(value.credit),
    // "Absent: no carryover from that form" (the fact kind).
    carryover: finite(value.carryover) ?? 0,
  };
}

/* The K-1 forms with an amount above 0 on line 2 or 3, or a credit not stated yet. */
const passThroughFormsOf = (inputs: ResolverInputs) =>
  getCaCannabisEquityPassThroughFacts(inputs.facts)
    .map(passThroughFormOf)
    .filter(
      (form) =>
        form.passThroughCredit === undefined ||
        form.passThroughCredit > 0 ||
        (form.carryover ?? 0) > 0,
    );

/* Every form the facts put on the return: the own one first. */
export function cannabisEquityFormsOf(inputs: ResolverInputs): CannabisEquityForm[] {
  const own = ownFormOf(inputs);
  return [...(own ? [own] : []), ...passThroughFormsOf(inputs)];
}

/* The fact keys that put the credit on the return. Schedule P (540) reads them: a Section A2 credit attaches it. */
export function cannabisEquityCreditFactKeys(inputs: ResolverInputs): string[] {
  return cannabisEquityFormsOf(inputs).map((form) =>
    form.kind === "own" && licenseeOf(inputs) === undefined
      ? CA_CANNABIS_EQUITY_KEYS.carryover
      : form.factKey,
  );
}

/* The answers a form still waits for: Part I, the approval, the K-1 credit, the carryover. */
function missingOf(form: CannabisEquityForm, inputs: ResolverInputs): string[] {
  const partI = form.licenseeName === undefined || form.licenseNumber === undefined;
  if (form.kind === "pass_through") {
    return partI || form.passThroughCredit === undefined ? [form.factKey] : [];
  }
  return [
    ...(partI || form.approvalPending === true ? [form.factKey] : []),
    ...(form.carryover === undefined ? [CA_CANNABIS_EQUITY_KEYS.carryover] : []),
  ];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 247 offsets tax in Section A2 (::credit-table::b01).
 */
export function cannabisEquitySectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const keys = cannabisEquityCreditFactKeys(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${keys.length} cannabis equity tax credit form(s) (FTB 3821, Section A2)`,
    value:
      files540 &&
      keys.length > 0 &&
      resolve3821Info(inputs).mustFile?.["form-3821"]?.value === true,
    triggeredByFactKeys: keys,
    triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_KEY],
  };
}

/*
 * Who files: "Use form FTB 3821 ... to calculate and report allowable credit
 * for a qualified taxpayer", and a shareholder, beneficiary, partner or member
 * to "claim pass-through Cannabis Equity Tax Credit received from" an entity
 * (ca-3821-inst-2025::sec::a-purpose::b01), attached to the California return
 * (the form's heading). A carryover from 2024 is claimed on line 3. The form
 * files with a California return that has one of these (an answer not stated
 * yet counts, so it is asked). The explicit decision still wins: false is a
 * taxpayer who does not claim the credit.
 */
export function resolve3821Info(inputs: ResolverInputs): Form3821FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const forms = cannabisEquityFormsOf(inputs);
  const keys = cannabisEquityCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${forms.length} cannabis equity tax credit form(s) for ${TAX_YEAR}`,
        value: filesCalifornia && forms.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  const files = resolution.value === true;
  return {
    mustFile: { "form-3821": resolution },
    missingInputs: { "form-3821": files ? forms.flatMap((form) => missingOf(form, inputs)) : [] },
    cannabisEquityForms: files ? forms : [],
    cannabisEquityThroughSmllc: files && licenseeOf(inputs)?.throughDisregardedSmllc === true,
  };
}

/* The own form on the return, else undefined (FTB 3821 does not file, or no own form). */
const ownFormFiled = (inputs: ResolverInputs) =>
  resolve3821Info(inputs).cannabisEquityForms?.find((form) => form.kind === "own");

/*
 * FTB 4197's CBIS row, column (c): the credit the taxpayer's own license
 * generated this year, FTB 3821 line 1 (ca-4197-inst-2025::sec::column-a::b02:
 * "the total credits generated this year from the trade or business
 * activity"). 0 while FTB 3821 does not file or no own credit is generated;
 * undefined while the own license's fee-relief approval answer waits.
 */
export function cannabisEquityGenerated(inputs: ResolverInputs): number | undefined {
  const own = ownFormFiled(inputs);
  if (own === undefined) return 0;
  if (own.approvalPending === true) return undefined;
  return formLines({ qualified: own.qualified, carryover: 0 }).line1 ?? 0;
}

/*
 * The own FTB 3821 files, so FTB 4197's CBIS column (d) holds its line 5a,
 * a carryover used this year included ("the total credits claimed/used this
 * year from the trade or business activity", ca-4197-inst-2025::sec::column-a::b03).
 */
export const cannabisEquityOwnFormFiles = (inputs: ResolverInputs): boolean =>
  ownFormFiled(inputs) !== undefined;
