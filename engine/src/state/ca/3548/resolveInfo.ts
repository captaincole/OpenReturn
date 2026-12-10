import {
  CA_DISABLED_ACCESS_KEYS,
  getCaDisabledAccessPassThroughFacts,
  type CaDisabledAccessPassThroughFact,
} from "../../../facts/index.js";
import { disabledAccessFiguresOf } from "../../../federal/8826/resolveInfo.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import type {
  DisabledAccessFacility,
  DisabledAccessPassThroughRow,
  Form3548FilingInfo,
} from "./filingInfo.js";
import { ownCreditLines, type OwnCreditLines } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3548";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

function rowOf(fact: CaDisabledAccessPassThroughFact): DisabledAccessPassThroughRow {
  const value = fact.value ?? ({} as Partial<CaDisabledAccessPassThroughFact["value"]>);
  return {
    factKey: fact.key,
    entityName: filled(value.entityName),
    entityId: filled(value.entityId),
    credit: finite(value.credit),
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
  };
}

const complete = (row: DisabledAccessPassThroughRow) =>
  row.entityName !== undefined && row.entityId !== undefined && row.credit !== undefined;

/* The pass-through credits above 0, or not stated yet. A stated credit of 0 is no row. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaDisabledAccessPassThroughFacts(inputs.facts)
    .map(rowOf)
    .filter((row) => row.credit === undefined || row.credit > 0);

/*
 * The taxpayer's own expenditures: the federal disabled access facts, "the
 * total eligible access expenditures paid or incurred during the current
 * taxable year" (ca-3548-form-2025::sec::line-1::b01), and the same eligible
 * small business test (ca-3548-form-2025::sec::e-definitions::b01;
 * federal/8826/lines.ts). Not eligible: no own credit. Federal Form 8826's gap
 * (capitalized expenditures, a controlled group, a business that is not a
 * Schedule C business) is a gap here too: line 1 needs the group's
 * expenditures, or the deduction the credit lowers cannot be placed.
 */
function ownCreditOf(inputs: ResolverInputs) {
  const figures = disabledAccessFiguresOf(inputs);
  const keys = [...figures.factKeys, ...figures.malformedKeys];
  const claims = keys.length > 0 && figures.eligible !== false;
  const gap =
    claims && figures.gap !== undefined
      ? `FTB 3548 reads the same expenditures as federal Form 8826, which cannot figure them: ${figures.gap}`
      : undefined;
  const own: OwnCreditLines | undefined =
    claims && figures.lines !== undefined ? ownCreditLines(figures.lines.line1) : undefined;
  const address = figures.credits[0]?.business.address;
  const facility: DisabledAccessFacility | undefined =
    claims && address !== undefined ? { ...address } : undefined;
  return {
    keys: claims ? keys : [],
    missing: claims ? [...figures.missing, ...figures.malformedKeys] : [],
    own,
    gap,
    facility,
    hasOwnExpenditures: claims,
  };
}

/*
 * The fact keys that put a California disabled access credit on the return:
 * the taxpayer's own expenditures from an eligible small business (or the test
 * waits on an answer), a pass-through credit row, or a 2024 carryover above 0.
 * Schedule P (540) reads them: a Section A2 credit attaches it.
 */
export function disabledAccessCreditFactKeys(inputs: ResolverInputs): string[] {
  const carryover = (num(inputs, CA_DISABLED_ACCESS_KEYS.carryover) ?? 0) > 0;
  return [
    ...ownCreditOf(inputs).keys,
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_DISABLED_ACCESS_KEYS.carryover] : []),
  ];
}

const filesCaliforniaOf = (inputs: ResolverInputs) =>
  inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
  inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 205 offsets tax in Section A2 (::credit-table::b01).
 */
export function disabledAccessSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const keys = disabledAccessCreditFactKeys(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${keys.length} disabled access credit input(s) (FTB 3548, Section A2)`,
    value:
      files540 &&
      keys.length > 0 &&
      resolve3548Info(inputs).mustFile?.["form-3548"]?.value === true,
    triggeredByFactKeys: keys,
    triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_KEY],
  };
}

/*
 * Who files: an eligible small business that elects the credit "by filing
 * form FTB 3548", and a shareholder, beneficiary, partner or member who
 * received the credit on a Schedule K-1 (ca-3548-form-2025::sec::e-definitions::b01,
 * ::a-purpose::b01), attached to the California return (the form's heading),
 * and a taxpayer with a carryover from 2024 (line 7). The form files with a
 * California return that has one of these (an answer not stated yet counts, so
 * it is asked). The explicit decision still wins: false is a taxpayer who does
 * not claim the California credit.
 */
export function resolve3548Info(inputs: ResolverInputs): Form3548FilingInfo {
  const filesCalifornia = filesCaliforniaOf(inputs);
  const keys = disabledAccessCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} disabled access credit input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3548": resolution }, missingInputs: { "form-3548": [] } };
  }
  const own = ownCreditOf(inputs);
  const rows = passThroughRowsOf(inputs);
  const carryover = num(inputs, CA_DISABLED_ACCESS_KEYS.carryover);
  const ownLlc = inputs.factByKey.get(CA_DISABLED_ACCESS_KEYS.ownBusinessDisregardedSmllc) === true;
  // The carryover is the LLC's when its answer says so, or when the own business is an LLC and that answer is not "no" (3548-F1).
  const carryoverAnswer = inputs.factByKey.get(CA_DISABLED_ACCESS_KEYS.carryoverDisregardedSmllc);
  const carryoverThroughSmllc =
    (carryover ?? 0) > 0 && (carryoverAnswer === true || (ownLlc && carryoverAnswer !== false));
  const throughLlc =
    (own.hasOwnExpenditures && ownLlc) ||
    carryoverThroughSmllc ||
    rows.some((row) => row.throughDisregardedSmllc);
  const llcTaxes = throughLlc ? llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY)) : undefined;
  return {
    mustFile: { "form-3548": resolution },
    /*
     * The prior-year test answers, each row while an answer inside it is
     * missing, line 7, and the tax on the LLC's income when a credit came
     * through one.
     */
    missingInputs: {
      "form-3548": [
        ...own.missing,
        ...rows.filter((row) => !complete(row)).map((row) => row.factKey),
        ...(carryover === undefined ? [CA_DISABLED_ACCESS_KEYS.carryover] : []),
        ...llcTaxMissing(throughLlc, llcTaxes),
      ],
    },
    form3548: {
      own: own.own,
      hasOwnExpenditures: own.hasOwnExpenditures,
      gap: own.gap,
      ownThroughSmllc: (own.hasOwnExpenditures || (carryover ?? 0) > 0) && ownLlc,
      carryoverThroughSmllc,
      llcTaxes,
      passThroughRows: rows,
      carryover,
      facility: own.facility,
    },
  };
}

/*
 * The California credit for the taxpayer's own expenditures that lowers their
 * California deduction (Schedule CA (540) line 3 column C): line 4 while FTB
 * 3548 files; the gap of lines 1 to 4; or that they wait. Undefined with no
 * such credit above 0.
 *
 * DECISION (2026-11-28, by the author): the California deduction falls by
 * line 4, the credit for this year's own expenditures, not by lines 9a and 9b.
 * Text A, FTB 3548: "Any deduction allowed for these same expenditures must
 * be reduced by the amount of credit claimed and/or assigned to an affiliated
 * corporation for the current taxable year (the amount shown on line 9a and
 * 9b)" (ca-3548-form-2025::sec::f-limitations::b03). Text B, FTB Publication
 * 1001, the guide to the Schedule CA adjustments: "No deduction is permitted
 * for any amount for which a disabled access credit is allowed. California
 * law conforms to this provision, but the maximum credit is $125"
 * (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b04); the
 * credit is "allowed in accordance with Section 44" (ca-rtc-2025::sec::s17053.42::a).
 * The engine follows text B: line 9a also holds the K-1 credits and last
 * year's carryover, which are not credits for this year's expenditures, and it
 * depends on the tax, which depends on this deduction.
 */
export function californiaDisabledAccessCredit(
  inputs: ResolverInputs,
): number | { gap: string } | { waits: true } | undefined {
  const info = resolve3548Info(inputs).form3548;
  if (info === undefined || !info.hasOwnExpenditures) return undefined;
  if (info.gap !== undefined) return { gap: info.gap };
  const credit = info.own?.line4;
  if (credit === undefined) return { waits: true };
  return credit > 0 ? credit : undefined;
}
