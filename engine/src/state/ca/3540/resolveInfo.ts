import {
  CA_CREDIT_LIMITATION_KEYS,
  CA_CREDIT_RECAPTURE_KEYS,
  getCaPassiveCreditFacts,
  getCaRepealedCreditCarryoverFacts,
  makeCaRepealedCreditCarryoverOriginFactKey,
  makeCaRepealedCreditDisregardedEntityFactKey,
  type CaEnvironmentalCreditRecaptureFactValue,
  type CaFarmworkerHousingRecaptureFactValue,
  type CaRepealedCreditOriginFactValue,
} from "../../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import { carryoverExpiry } from "./expiry.js";
import type {
  EnvironmentalCreditRecapture,
  FarmworkerHousingRecapture,
  Form3540FilingInfo,
  RepealedCreditRow,
} from "./filingInfo.js";
import {
  columnC,
  environmentalCreditRecaptureDue,
  farmworkerHousingRecaptureDue,
} from "./lines.js";
import { orderOfUse, repealedCreditOf } from "./repealedCredits.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3540";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";
const ORPHAN_DRUG_CODE = "185";

const amountOf = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;
const countOf = (value: unknown) => {
  const amount = amountOf(value);
  return amount !== undefined && amount >= 0 ? amount : undefined;
};
const yearOf = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) ? value : undefined;

const limitationDeniedOf = (inputs: ResolverInputs) => {
  const raw = inputs.factByKey.get(CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn);
  return typeof raw === "boolean" ? raw : undefined;
};

/*
 * A row whose period ended before 2025 leaves Part I (expiry.ts); one that
 * waits for the limitation answer is marked.
 */
function withExpiry(rows: RepealedCreditRow[], inputs: ResolverInputs): RepealedCreditRow[] {
  const denied = limitationDeniedOf(inputs);
  return rows
    .map((row) => ({ row, expiry: carryoverExpiry(row, denied) }))
    .filter(({ expiry }) => expiry !== "expired")
    .map(({ row, expiry }) => (expiry === "waits" ? { ...row, expiryWaits: true } : row));
}

/*
 * The answers a waiting row needs: the limitation answer, and after a yes the
 * row's origin fact with its extended last year.
 */
function expiryAnswerKeys(rows: RepealedCreditRow[], inputs: ResolverInputs): string[] {
  const waiting = rows.filter((row) => row.expiryWaits === true);
  if (waiting.length === 0) return [];
  if (limitationDeniedOf(inputs) === undefined) {
    return [CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn];
  }
  return waiting.map((row) => makeCaRepealedCreditCarryoverOriginFactKey(row.code));
}

/* The carryovers of $1 or more, or not stated yet, in the order of use. A stated 0 is no row. */
function repealedCreditRowsOf(inputs: ResolverInputs): RepealedCreditRow[] {
  const rows = getCaRepealedCreditCarryoverFacts(inputs.facts)
    .map((fact): RepealedCreditRow => {
      const throughDisregardedEntity =
        inputs.factByKey.get(makeCaRepealedCreditDisregardedEntityFactKey(fact.code)) === true;
      const origin = objectAt(inputs, makeCaRepealedCreditCarryoverOriginFactKey(fact.code)) as
        Partial<CaRepealedCreditOriginFactValue> | undefined;
      const originationYear = yearOf(origin?.originationYear);
      const extendedThroughYear = yearOf(origin?.extendedThroughYear);
      return {
        factKey: fact.key,
        code: fact.code,
        carryover: amountOf(fact.value),
        ...(throughDisregardedEntity ? { throughDisregardedEntity: true } : {}),
        ...(originationYear !== undefined ? { originationYear } : {}),
        ...(extendedThroughYear !== undefined ? { extendedThroughYear } : {}),
      };
    })
    .filter((row) => row.carryover === undefined || columnC(row.carryover) > 0);
  const open = withExpiry(rows, inputs);
  const order = orderOfUse(open.map((row) => row.code));
  return order.map((code) => open.find((row) => row.code === code) as RepealedCreditRow);
}

const objectAt = (inputs: ResolverInputs, key: string) => {
  const raw = inputs.factByKey.get(key);
  return typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : undefined;
};

function farmworkerHousingOf(inputs: ResolverInputs): FarmworkerHousingRecapture | undefined {
  const raw = objectAt(inputs, CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing) as
    Partial<CaFarmworkerHousingRecaptureFactValue> | undefined;
  if (raw === undefined) return undefined;
  const monthsOperated = countOf(raw.monthsOperated);
  // Stopped after the 360 months: no recapture, so no line 2a and nothing to ask.
  if (monthsOperated !== undefined && !farmworkerHousingRecaptureDue(monthsOperated)) {
    return undefined;
  }
  return { totalCreditClaimed: countOf(raw.totalCreditClaimed), monthsOperated };
}

function environmentalCreditOf(inputs: ResolverInputs): EnvironmentalCreditRecapture | undefined {
  const raw = objectAt(inputs, CA_CREDIT_RECAPTURE_KEYS.environmental) as
    Partial<CaEnvironmentalCreditRecaptureFactValue> | undefined;
  if (raw === undefined) return undefined;
  const yearsRemaining = countOf(raw.yearsRemaining);
  // Sold after the five-year term: no recapture, so no line 2b and nothing to ask.
  if (yearsRemaining !== undefined && !environmentalCreditRecaptureDue(yearsRemaining)) {
    return undefined;
  }
  return { totalCreditClaimed: countOf(raw.totalCreditClaimed), yearsRemaining };
}

const incomplete = (value: object | undefined) =>
  value !== undefined && Object.values(value).some((field) => field === undefined);

/*
 * The fact keys that put a Part I credit on the return: a carryover above 0,
 * or not stated yet. Schedule P (540) counts them (one code is one credit).
 */
export function repealedCreditFactKeys(inputs: ResolverInputs): string[] {
  return repealedCreditRowsOf(inputs).map((row) => row.factKey);
}

/* The tax on the LLC's income, read when a carryover came through a disregarded LLC (../disregardedEntityCredit.ts). */
function llcTaxesFor(rows: RepealedCreditRow[], inputs: ResolverInputs) {
  const throughLlc = rows.some((row) => row.throughDisregardedEntity === true);
  const taxes = throughLlc ? llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY)) : undefined;
  return { taxes, missing: llcTaxMissing(throughLlc, taxes) };
}

/*
 * Unstated carryover fact keys, expiry answers and the tax on an LLC's
 * income, reported on Schedule P (540) when FTB 3540 does not file.
 */
export function missingRepealedCreditFactKeys(inputs: ResolverInputs): string[] {
  const rows = repealedCreditRowsOf(inputs);
  return [
    ...rows.filter((row) => row.carryover === undefined).map((row) => row.factKey),
    ...expiryAnswerKeys(rows, inputs),
    ...llcTaxesFor(rows, inputs).missing,
  ];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).
 * Most FTB 3540 credits offset tax in Section A2, and the solar energy (180)
 * and commercial solar energy (181) credits in Section B2 and Section C
 * (ca-540-sched-p-inst-2025::sec::credit-table::b05 to ::b08).
 */
export function repealedCreditSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const rows = repealedCreditRowsOf(inputs).filter((row) => {
    const credit = repealedCreditOf(row.code);
    return credit?.section === "A2" || credit?.alsoSectionC === true;
  });
  return {
    rule: `fallback: Form 540 files (${files540}) with ${rows.length} repealed credit carryover(s) in Section A2 or Section C (FTB 3540)`,
    value: files540 && rows.length > 0,
    triggeredByFactKeys: rows.map((row) => row.factKey),
    triggeredByDecisionKeys: [MUST_FILE_540_KEY],
  };
}

/*
 * Who files: "Use form FTB 3540 ... to figure a prior year credit carryover of
 * one or more repealed credits" (ca-3540-inst-2025::sec::part-i-credit-carryover::b01),
 * and "complete this form if you are required to report a credit recapture on
 * Part II" (::part-i-credit-carryover::b03). The form files with a California
 * return that has a carryover above 0 (one not stated yet counts, so it is
 * asked) or a recapture fact. With Schedule P (540) the form is not required
 * for Part I (::b03); the engine files it anyway (QUESTIONS.md). The explicit
 * decision still wins.
 */
export function resolve3540Info(inputs: ResolverInputs): Form3540FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const rows = repealedCreditRowsOf(inputs);
  const farmworker = farmworkerHousingOf(inputs);
  const environmental = environmentalCreditOf(inputs);
  const recaptureKeys = [
    ...(farmworker ? [CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing] : []),
    ...(environmental ? [CA_CREDIT_RECAPTURE_KEYS.environmental] : []),
  ];
  const keys = [...rows.map((row) => row.factKey), ...recaptureKeys];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${rows.length} repealed credit carryover(s) and ${recaptureKeys.length} credit recapture(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  const files = resolution.value === true;
  const hasPartI = files || filesCalifornia;
  const passiveOrphanDrug = getCaPassiveCreditFacts(inputs.facts).some(
    (fact) => fact.value?.creditCode === ORPHAN_DRUG_CODE,
  );
  const llc = llcTaxesFor(rows, inputs);
  return {
    mustFile: { "form-3540": resolution },
    /* Each carryover not stated yet, and each recapture fact with an answer missing. */
    missingInputs: {
      "form-3540": files
        ? [
            ...rows.filter((row) => row.carryover === undefined).map((row) => row.factKey),
            ...expiryAnswerKeys(rows, inputs),
            ...llc.missing,
            ...(incomplete(farmworker) ? [CA_CREDIT_RECAPTURE_KEYS.farmworkerHousing] : []),
            ...(incomplete(environmental) ? [CA_CREDIT_RECAPTURE_KEYS.environmental] : []),
          ]
        : [],
    },
    repealedCredits: hasPartI ? rows : [],
    repealedLlcTaxes: hasPartI ? llc.taxes : undefined,
    passiveOrphanDrugCredit: hasPartI && passiveOrphanDrug,
    farmworkerHousingRecapture: files ? farmworker : undefined,
    environmentalCreditRecapture: files ? environmental : undefined,
  };
}
