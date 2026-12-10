import {
  CA_COMPETES_KEYS,
  CA_CREDIT_LIMITATION_KEYS,
  getCaCompetesAgreementFacts,
  getCaCompetesPassThroughFacts,
  type CaCompetesAgreementFactValue,
  type CaCompetesCarryoverRow,
  type CaCompetesFact,
  type CaCompetesPassThroughFactValue,
  type CaCompetesRecaptureFactValue,
} from "../../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import type {
  CompetesAgreement,
  CompetesCarryover,
  CompetesInputs,
  CompetesPassThroughRow,
  CompetesRecapture,
  Form3531FilingInfo,
} from "./filingInfo.js";
import { FIRST_CREDIT_YEAR, pastSixYears, TAX_YEAR } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3531";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";
const ID_TYPES = ["fein", "ca_corporation_number", "sos_file_number"];

const amountOf = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const textOf = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
const booleanOf = (value: unknown) => (typeof value === "boolean" ? value : undefined);
/* A four-digit year from 2014 to `last`. */
const yearOf = (value: unknown, last: number) =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= FIRST_CREDIT_YEAR &&
  value <= last
    ? value
    : undefined;

function agreementOf(fact: CaCompetesFact<CaCompetesAgreementFactValue>): CompetesAgreement {
  const value = fact.value ?? ({} as Partial<CaCompetesAgreementFactValue>);
  return {
    factKey: fact.key,
    agreementNumber: textOf(value.agreementNumber),
    creditEarned: amountOf(value.creditEarned),
    milestonesFromMoreThanOneYear: booleanOf(value.milestonesFromMoreThanOneYear),
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
  };
}

function passThroughOf(
  fact: CaCompetesFact<CaCompetesPassThroughFactValue>,
): CompetesPassThroughRow {
  const value = fact.value ?? ({} as Partial<CaCompetesPassThroughFactValue>);
  return {
    factKey: fact.key,
    entityName: textOf(value.entityName),
    entityIdType: ID_TYPES.includes(value.entityIdType as string) ? value.entityIdType : undefined,
    entityId: textOf(value.entityId),
    agreementNumber: textOf(value.agreementNumber),
    yearEarned: yearOf(value.yearEarned, TAX_YEAR),
    credit: amountOf(value.credit),
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
  };
}

const agreementComplete = (row: CompetesAgreement) =>
  row.agreementNumber !== undefined &&
  row.creditEarned !== undefined &&
  row.milestonesFromMoreThanOneYear !== undefined;

const passThroughComplete = (row: CompetesPassThroughRow) =>
  row.entityName !== undefined &&
  row.entityIdType !== undefined &&
  row.entityId !== undefined &&
  row.agreementNumber !== undefined &&
  row.yearEarned !== undefined &&
  row.credit !== undefined;

/* The agreements with a credit above 0, or not stated yet. A stated credit of 0 is no line. */
const agreementsOf = (inputs: ResolverInputs) =>
  getCaCompetesAgreementFacts(inputs.facts)
    .map(agreementOf)
    .filter((row) => row.creditEarned === undefined || row.creditEarned > 0);

/* The answer on the business credit limitation: true, false, or undefined while it waits. */
const creditLimitDeniedOf = (inputs: ResolverInputs) =>
  booleanOf(inputs.factByKey.get(CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn));

/*
 * A row earned before 2019 stays only while the limitation answer waits or is
 * yes. "The carryover period for any credit that is not allowed due to the
 * application of this section shall be increased by the number of taxable
 * years the credit or any portion thereof was not allowed"
 * (ca-rtc-2025::sec::s17039.3::f, ::s17039.4::i;
 * ca-3531-inst-2025::sec::general-information::b02). With no credit that a
 * limitation denied, a credit earned before 2019 had only its six years
 * (::f-carryover::b01; ca-rtc-2025::sec::s17059.2::e), which ended before
 * 2025: no amount of it is "available for use in the current year"
 * (::line-11-column-c-credit-amount-available-for-use::b01).
 */
const stillOpen = (inputs: ResolverInputs) => (row: { yearEarned?: number }) =>
  !pastSixYears(row.yearEarned) || creditLimitDeniedOf(inputs) !== false;

/* The pass-through credits above 0, or not stated yet, still inside their period. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaCompetesPassThroughFacts(inputs.facts)
    .map(passThroughOf)
    .filter((row) => row.credit === undefined || row.credit > 0)
    .filter(stillOpen(inputs));

/* One carryover row, or undefined when an answer in it is missing; a credit earned before 2025. */
function carryoverOf(raw: unknown): CompetesCarryover | undefined {
  const row = (raw ?? {}) as Partial<CaCompetesCarryoverRow>;
  const agreementNumber = textOf(row.agreementNumber);
  const yearEarned = yearOf(row.yearEarned, TAX_YEAR - 1);
  const amount = amountOf(row.amount);
  if (agreementNumber === undefined || yearEarned === undefined || amount === undefined) {
    return undefined;
  }
  return {
    agreementNumber,
    yearEarned,
    amount,
    throughDisregardedSmllc: row.throughDisregardedSmllc === true,
  };
}

/* The carryover rows above 0 still inside their period; undefined while the list is missing or a row is not complete. */
function carryoversOf(inputs: ResolverInputs): CompetesCarryover[] | undefined {
  const raw = inputs.factByKey.get(CA_COMPETES_KEYS.carryovers);
  if (!Array.isArray(raw)) return undefined;
  const rows = raw.map(carryoverOf);
  if (rows.some((row) => row === undefined)) return undefined;
  return (rows as CompetesCarryover[]).filter((row) => row.amount > 0).filter(stillOpen(inputs));
}

/* The recapture: "absent" with no fact, undefined while it is not complete. */
function recaptureOf(inputs: ResolverInputs): CompetesRecapture | "absent" | undefined {
  if (!inputs.factByKey.has(CA_COMPETES_KEYS.recapture)) return "absent";
  const raw = (inputs.factByKey.get(CA_COMPETES_KEYS.recapture) ??
    {}) as Partial<CaCompetesRecaptureFactValue>;
  const recaptured = amountOf(raw.recaptured);
  const previouslyUsed = amountOf(raw.previouslyUsed);
  if (recaptured === undefined || previouslyUsed === undefined) return undefined;
  // Line 10b is "the amount of line 10a used on prior tax returns": never more than line 10a.
  return previouslyUsed > recaptured ? undefined : { recaptured, previouslyUsed };
}

/*
 * The fact keys that put the credit on the return: an agreement or a K-1
 * credit (above 0, or not complete), or carryover rows (above 0, or a
 * carryover fact that is not complete yet). Schedule P (540) counts the
 * credit (creditCount.ts). A recapture alone is no credit.
 */
export function competesCreditFactKeys(inputs: ResolverInputs): string[] {
  const carryovers = carryoversOf(inputs);
  const carried =
    inputs.factByKey.has(CA_COMPETES_KEYS.carryovers) &&
    (carryovers === undefined || carryovers.length > 0);
  return [
    ...agreementsOf(inputs).map((row) => row.factKey),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carried ? [CA_COMPETES_KEYS.carryovers] : []),
  ];
}

/* A recapture fact that holds an amount, or is not complete. */
function recaptureFactKeys(inputs: ResolverInputs): string[] {
  const recapture = recaptureOf(inputs);
  if (recapture === "absent") return [];
  const holdsAmount = recapture === undefined || recapture.recaptured > 0;
  return holdsAmount ? [CA_COMPETES_KEYS.recapture] : [];
}

/* The answers the form reads that are missing or not complete. */
function missingOf(inputs: ResolverInputs, competes: CompetesInputs): string[] {
  return [
    ...competes.agreements.filter((row) => !agreementComplete(row)).map((row) => row.factKey),
    ...competes.passThroughRows
      .filter((row) => !passThroughComplete(row))
      .map((row) => row.factKey),
    ...(competes.carryovers === undefined ? [CA_COMPETES_KEYS.carryovers] : []),
    ...(competes.recaptureWaits ? [CA_COMPETES_KEYS.recapture] : []),
    ...(limitAnswerWaits(competes) ? [CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn] : []),
    ...llcTaxMissing(throughLlc(competes), competes.llcTaxes),
  ];
}

/* An agreement, K-1 credit or carryover came through a disregarded single member LLC. */
const throughLlc = (competes: CompetesInputs): boolean =>
  [...competes.agreements, ...competes.passThroughRows, ...(competes.carryovers ?? [])].some(
    (row) => row.throughDisregardedSmllc,
  );

/* A row earned before 2019 is on the form and the limitation answer is not in. */
function limitAnswerWaits(competes: CompetesInputs): boolean {
  const old =
    (competes.carryovers ?? []).some((row) => pastSixYears(row.yearEarned)) ||
    competes.passThroughRows.some((row) => pastSixYears(row.yearEarned));
  return old && competes.creditLimitDenied === undefined;
}

/*
 * Who files: "Use form FTB 3531, California Competes Tax Credit, to report the
 * credit amount for the current year, the amount to carryover to future
 * years, and any amount recaptured. Also, use this form to claim pass-through
 * credits" (ca-3531-inst-2025::sec::a-purpose::b01), attached to the
 * California return (the form's heading). The form files with a California
 * return that has an agreement credit, a K-1 credit, a carryover or a
 * recapture above 0 (one not stated yet counts, so it is asked). The explicit
 * decision still wins.
 */
export function resolve3531Info(inputs: ResolverInputs): Form3531FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = [...competesCreditFactKeys(inputs), ...recaptureFactKeys(inputs)];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} California Competes Tax Credit input(s) above 0`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3531": resolution }, missingInputs: { "form-3531": [] } };
  }
  const recapture = recaptureOf(inputs);
  const competes: CompetesInputs = {
    agreements: agreementsOf(inputs),
    passThroughRows: passThroughRowsOf(inputs),
    carryovers: carryoversOf(inputs),
    recapture: typeof recapture === "object" ? recapture : undefined,
    recaptureWaits: recapture === undefined,
    creditLimitDenied: creditLimitDeniedOf(inputs),
  };
  if (throughLlc(competes)) competes.llcTaxes = llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY));
  return {
    mustFile: { "form-3531": resolution },
    missingInputs: { "form-3531": missingOf(inputs, competes) },
    competes,
  };
}
