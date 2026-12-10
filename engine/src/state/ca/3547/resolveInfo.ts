import {
  CA_AG_TRANSPORT_KEYS,
  getCaAgTransportPassThroughFacts,
  type CaAgTransportCostsFactValue,
  type CaAgTransportDeductedOn,
  type CaAgTransportPassThroughFact,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import type { AgTransportPassThroughRow, Form3547FilingInfo } from "./filingInfo.js";
import { actualCosts, mileageCosts } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3547";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const DEDUCTED_ON: ReadonlyArray<CaAgTransportDeductedOn> = [
  "schedule_c",
  "schedule_f",
  "schedule_a",
  "not_deducted",
];

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

function rowOf(fact: CaAgTransportPassThroughFact): AgTransportPassThroughRow {
  const value = fact.value ?? ({} as Partial<CaAgTransportPassThroughFact["value"]>);
  return {
    factKey: fact.key,
    entityName: filled(value.entityName),
    entityId: filled(value.entityId),
    credit: finite(value.credit),
  };
}

const complete = (row: AgTransportPassThroughRow) =>
  row.entityName !== undefined && row.entityId !== undefined && row.credit !== undefined;

/* The pass-through credits above 0, or not stated yet. A stated credit of 0 is no row. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaAgTransportPassThroughFacts(inputs.facts)
    .map(rowOf)
    .filter((row) => row.credit === undefined || row.credit > 0);

/* Line 1 by the stated method (ca-3547-form-2025::sec::line-1::b01); undefined while it waits. */
function line1Of(raw: Partial<CaAgTransportCostsFactValue>): number | undefined {
  if (raw.method === "mileage") {
    const miles = finite(raw.miles);
    return miles === undefined ? undefined : mileageCosts(miles);
  }
  if (raw.method === "actual") {
    const costs = finite(raw.actualCosts);
    return costs === undefined ? undefined : actualCosts(costs);
  }
  return undefined;
}

/* Line 1's fact: the costs and where they were deducted, each undefined while it waits. */
function costsOf(inputs: ResolverInputs) {
  const raw = inputs.factByKey.get(CA_AG_TRANSPORT_KEYS.costs) as
    Partial<CaAgTransportCostsFactValue> | undefined;
  const stated = raw !== undefined && typeof raw === "object" && raw !== null;
  const value = stated ? raw : {};
  const rawLine1 = line1Of(value);
  const certified =
    typeof value.hasDoneeCertificate === "boolean" ? value.hasDoneeCertificate : undefined;
  /*
   * R&TC 17053.12(c) and FTB 3547 instructions (c-qualifications::b01,
   * line-1::b01): line 1 includes only eligible transportation costs for which
   * the taxpayer received a signed, dated certificate from the donee nonprofit
   * charitable organization. Positive own costs wait until certification is
   * answered and are disallowed to 0 when no certificate was received.
   */
  const line1 =
    rawLine1 === undefined || rawLine1 === 0
      ? rawLine1
      : certified === true
        ? rawLine1
        : certified === false
          ? 0
          : undefined;
  const deductedOn = DEDUCTED_ON.find((each) => each === value.deductedOn);
  return {
    stated,
    line1,
    deductedOn,
    throughSmllc: value.throughDisregardedSmllc === true,
  };
}

/*
 * The fact keys that put the credit on the return: costs above 0 (or a costs
 * fact not complete), a pass-through credit row, or a 2024 carryover above 0.
 * Schedule P (540) reads them: a Section A2 credit attaches it.
 */
export function agTransportCreditFactKeys(inputs: ResolverInputs): string[] {
  const costs = costsOf(inputs);
  const ownCosts = costs.stated && (costs.line1 === undefined || costs.line1 > 0);
  const carryover = (num(inputs, CA_AG_TRANSPORT_KEYS.carryover) ?? 0) > 0;
  return [
    ...(ownCosts ? [CA_AG_TRANSPORT_KEYS.costs] : []),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_AG_TRANSPORT_KEYS.carryover] : []),
  ];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 204 offsets tax in Section A2 (::credit-table::b01).
 */
export function agTransportSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const keys = agTransportCreditFactKeys(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${keys.length} donated agricultural products transportation credit input(s) (FTB 3547, Section A2)`,
    value: files540 && keys.length > 0,
    triggeredByFactKeys: keys,
    triggeredByDecisionKeys: [MUST_FILE_540_KEY],
  };
}

/*
 * Who files: a taxpayer in the business of processing, distributing or
 * selling agricultural products who paid to transport donated products
 * (ca-3547-form-2025::sec::a-purpose::b01, ::c-qualifications::b01), an owner
 * who received the credit on a Schedule K-1 (::a-purpose::b01), and a taxpayer
 * with a carryover from 2024 (line 5), attached to the California return (the
 * form's heading). The form files with a California return that has one of
 * these above 0 (one not stated yet counts, so it is asked). The explicit
 * decision still wins.
 */
export function resolve3547Info(inputs: ResolverInputs): Form3547FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = agTransportCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} donated agricultural products transportation credit input(s) above 0`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  const files = resolution.value === true;
  const costs = costsOf(inputs);
  const rows = passThroughRowsOf(inputs);
  const carryover = num(inputs, CA_AG_TRANSPORT_KEYS.carryover);
  const costsWait = costs.line1 === undefined || costs.deductedOn === undefined;
  const carryoverThroughSmllc =
    files &&
    (carryover ?? 0) > 0 &&
    inputs.factByKey.get(CA_AG_TRANSPORT_KEYS.carryoverDisregardedSmllc) === true;
  const throughLlc = (files && costs.throughSmllc) || carryoverThroughSmllc;
  const llcTaxes = throughLlc ? llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY)) : undefined;
  return {
    mustFile: { "form-3547": resolution },
    /*
     * Line 1 with where it was deducted, and line 5, always; each row while an
     * answer inside it is missing; the tax on the LLC's income when a credit
     * came through one.
     */
    missingInputs: {
      "form-3547": files
        ? [
            ...(costsWait ? [CA_AG_TRANSPORT_KEYS.costs] : []),
            ...rows.filter((row) => !complete(row)).map((row) => row.factKey),
            ...(carryover === undefined ? [CA_AG_TRANSPORT_KEYS.carryover] : []),
            ...llcTaxMissing(throughLlc, llcTaxes),
          ]
        : [],
    },
    agTransportCosts: files ? costs.line1 : undefined,
    agTransportDeductedOn: files ? costs.deductedOn : undefined,
    agTransportThroughSmllc: files && costs.throughSmllc,
    agTransportCarryoverThroughSmllc: carryoverThroughSmllc,
    agTransportLlcTaxes: llcTaxes,
    agTransportPassThroughRows: files ? rows : [],
    agTransportCarryover: files && carryover !== undefined ? Math.max(0, carryover) : undefined,
  };
}
