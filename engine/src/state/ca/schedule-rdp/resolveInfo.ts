/*
 * Who files the California RDP Adjustments Worksheet, and the answers it
 * reads. "RDPs filing as married/RDP filing separately, former RDPs filing
 * single, and RDPs with RDP adjustments will use the California RDP
 * Adjustments Worksheet" for Form 540 line 13
 * (ca-540-inst-2025::sec::line-13-federal-adjusted-gross-income-agi-from-federal-form-1040-or-form-1040-sr-line-11b::b02).
 */

import {
  CA_FILING_STATUS_KEY,
  isSocialSecurityFactKey,
  MORTGAGE_KEYS,
  RDP_COMMUNITY_INCOME_SPLIT_KEY,
  RDP_PARTNER_CALIFORNIA_KEY,
  RDP_PARTNER_RETURN_KEY,
  rdpAdjustmentKey,
  readRdpAdjustments,
  readRdpCommunityIncomeSplit,
  readRdpPartnerCalifornia,
  readRdpPartnerReturn,
  readTraditionalIraFact,
  SPOUSE_KEYS,
  studentLoanInterestForms,
  type RdpAdjustmentLine,
  type RdpPartnerCaliforniaValue,
  type RdpPartnerReturnValue,
} from "../../../facts/index.js";
import { resolve8958Info } from "../../../federal/8958/resolveInfo.js";
import { resolveScheduleEInfo } from "../../../federal/schedule-e/resolveInfo.js";
import type { MustFileResolution } from "../../../filingInfo.js";
import { sum } from "../../../money.js";
import {
  californiaFilingStatusOf,
  filingStatusOf,
  missingInputs,
  num,
  sumW2Box,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import type { FilingStatus } from "../../../values.js";
import type { ScheduleRdpFilingInfo, ScheduleRdpScope } from "./filingInfo.js";
import { partnerAnswersMissing, type PartnerAsks, type RdpMode } from "./lines.js";

export const MUST_FILE_SCHEDULE_RDP_KEY = "decisions.scope.must_file_schedule_rdp";

const FEDERAL_UNMARRIED: ReadonlySet<FilingStatus | undefined> = new Set<FilingStatus>([
  "single",
  "head_of_household",
]);
const CALIFORNIA_RDP: ReadonlySet<FilingStatus | undefined> = new Set<FilingStatus>([
  "married_filing_jointly",
  "married_filing_separately",
]);

const resolution = (value: boolean, rule: string): MustFileResolution => ({
  decisionKey: MUST_FILE_SCHEDULE_RDP_KEY,
  value,
  derivation: {
    decidedBy: "engine",
    rule,
    triggeredByFactKeys: [CA_FILING_STATUS_KEY],
    triggeredByDecisionKeys: [MUST_FILE_SCHEDULE_RDP_KEY, "decisions.scope.filing_status"],
  },
});

/*
 * A joint federal return never files it: the worksheet figures single federal
 * returns again as a married couple's. Otherwise the explicit decision decides
 * (a former RDP who files single). Without one, it files when the California
 * status is an RDP status and the federal status is single or head of household
 * (ftb-pub-737-2025::sec::ftb-pub-737-2025-page-3::b02).
 *
 * DECISION (2026-11-29, by the author, schedule-rdp-3): an RDP filing always
 * takes the worksheet, adjustments or not. Text A, method 1: "If you do not
 * have any RDP adjustments: Combine the amount on federal Form 1040 ... line
 * 11b from each individual federal Form 1040"
 * (ftb-pub-737-2025::sec::ftb-pub-737-2025-page-3::b04). Text B, method 2:
 * "Complete the California RDP Adjustments Worksheet" (::ftb-pub-737-2025-page-3::b05).
 * The engine follows Text B: with no adjustment its line 27, column D is the
 * sum of the two AGIs, so one rule gives method 1's line 13 too.
 */
export function scheduleRdpMustFile(inputs: ResolverInputs): MustFileResolution {
  const federal = filingStatusOf(inputs);
  const california = californiaFilingStatusOf(inputs);
  if (federal === "married_filing_jointly") {
    return resolution(false, "a joint federal return is already a married couple's return");
  }
  const explicit = inputs.decisionByKey.get(MUST_FILE_SCHEDULE_RDP_KEY);
  if (typeof explicit === "boolean") {
    return resolution(explicit, `explicit decision: ${MUST_FILE_SCHEDULE_RDP_KEY} = ${explicit}`);
  }
  const rdp = FEDERAL_UNMARRIED.has(federal) && CALIFORNIA_RDP.has(california);
  return resolution(
    rdp,
    rdp
      ? `fallback: the California status (${String(california)}) differs from the federal status (${String(federal)})`
      : "no triggering signal: the California status is the federal status",
  );
}

/* Joint when the California return is married/RDP filing jointly; separate otherwise. */
const modeOf = (inputs: ResolverInputs): RdpMode =>
  californiaFilingStatusOf(inputs) === "married_filing_jointly" ? "joint" : "separate";

/* The user's traditional IRA contributions: this filing's own line 20 may hold a deduction. */
const ownIraContributions = (inputs: ResolverInputs): boolean =>
  sum(readTraditionalIraFact(inputs.factByKey, "taxpayer")?.contributions) > 0;

/*
 * The stated adjustments this filing must answer (0 is an answer), where a
 * federal limit must be figured again and the engine does not figure it:
 * - line 1h, when either partner has W-2 wages: "California allows an
 *   exclusion from gross income for employer-provided accident or health
 *   insurance ... for RDPs" (ftb-pub-737-2025::sec::line-1h::b02), and the
 *   partner's coverage is imputed income in W-2 box 1;
 * - line 20, when this filing contributed to a traditional IRA, and on every
 *   joint return: "If you made contributions to a traditional IRA for 2025,
 *   you may be able to take an IRA deduction" (::line-20::b01), and a partner
 *   who contributed but deducted nothing on a single return prints no line 20;
 * - line 5, when either partner has Schedule E amounts: the rental loss
 *   allowance of a recalculated Form 8582 (::line-5::b01);
 * - line 1e, when this filing has dependent care benefits: the joint
 *   exclusion is $5,000 (::line-1e::b01);
 * - on a separate return, lines 6b and 21 too, which the engine figures only
 *   for a joint one.
 * A former RDP filing single keeps the federal status, so its federal limits
 * stand and nothing is asked.
 */
export function requiredAdjustments(
  inputs: ResolverInputs,
  mode: RdpMode,
  partner: RdpPartnerReturnValue | undefined,
): RdpAdjustmentLine[] {
  if (californiaFilingStatusOf(inputs) === filingStatusOf(inputs)) return [];
  const lines = partner?.lines ?? {};
  const rental =
    resolveScheduleEInfo(inputs).mustFile?.["schedule-e"]?.value === true || sum(lines.b5) !== 0;
  const wages = sumW2Box(inputs, "box1") > 0 || sum(lines["1a"]) > 0;
  const required: Array<[RdpAdjustmentLine, boolean]> = [
    ["1e", sumW2Box(inputs, "box10") > 0],
    ["1h", wages],
    ["b5", rental],
    ["c20", ownIraContributions(inputs) || mode === "joint"],
    ["6b", mode === "separate" && inputs.facts.some((fact) => isSocialSecurityFactKey(fact.key))],
    ["c21", mode === "separate" && studentLoanInterestForms(inputs.facts).length > 0],
  ];
  return required.filter(([, needed]) => needed).map(([line]) => line);
}

/* The partner's identity (the spouse facts) on a California married/RDP return. */
const partnerIdentity = (inputs: ResolverInputs): Record<string, unknown> =>
  CALIFORNIA_RDP.has(californiaFilingStatusOf(inputs))
    ? {
        [SPOUSE_KEYS.firstName]: text(inputs, SPOUSE_KEYS.firstName),
        [SPOUSE_KEYS.lastName]: text(inputs, SPOUSE_KEYS.lastName),
        [SPOUSE_KEYS.ssn]: text(inputs, SPOUSE_KEYS.ssn),
      }
    : {};

/* This filing's own home mortgage interest and points (federal Schedule A lines 8a to 8c). */
function ownMortgageInterest(inputs: ResolverInputs): number {
  return sum(
    num(inputs, MORTGAGE_KEYS.interestForm1098),
    num(inputs, MORTGAGE_KEYS.interestNotForm1098),
    num(inputs, MORTGAGE_KEYS.pointsNotForm1098),
  );
}

const PARTNER_MORTGAGE_LINES = ["8a", "8b", "8c"] as const;

/*
 * The partner's California amounts when complete. With home mortgage
 * interest on both sides, the combined debt answer is part of the fact
 * (ftb-pub-737-2025::sec::part-ii-adjustments-to-federal::b01): without it
 * the fact is incomplete and asked again.
 *
 * DECISION (2026-12-02, schedule-rdp-5): the other partner's California
 * amounts are stated answers, one fact, as the partner's federal return is.
 * The owner decided it: the product reads no filed return, and "one partner
 * might not want to use our engine to do their taxes". No second computed
 * return, no linked filings, no partner documents.
 */
function completePartnerCalifornia(inputs: ResolverInputs): RdpPartnerCaliforniaValue | undefined {
  const stated = readRdpPartnerCalifornia(inputs.facts);
  const itemized = stated?.itemizedDeductions;
  if (!stated || itemized === undefined || itemized === "none") return stated;
  const partnerInterest = sum(...PARTNER_MORTGAGE_LINES.map((line) => itemized.scheduleA[line]));
  const bothHaveInterest = partnerInterest > 0 && ownMortgageInterest(inputs) > 0;
  return bothHaveInterest && itemized.combinedHomeDebtWithinLimit === undefined
    ? undefined
    : stated;
}

/*
 * The answers inside the partner's fact that a joint return needs. The
 * partner's exclusions, when the couple's line 6b or line 21 is figured: with
 * social security benefits or student loan interest on either return
 * (lines.ts, law audit schedule-rdp-F7).
 */
function partnerAsksOf(
  inputs: ResolverInputs,
  partner: RdpPartnerReturnValue | undefined,
): PartnerAsks {
  const benefits =
    inputs.facts.some((fact) => isSocialSecurityFactKey(fact.key)) ||
    sum(partner?.lines["6a"]) > 0;
  const interest =
    sum(
      ...studentLoanInterestForms(inputs.facts).map((form) => form.box1),
      partner?.studentLoanInterestPaid,
    ) > 0;
  return { exclusions: benefits || interest };
}

/*
 * A separate return: "each RDP reports half of the community property plus all
 * separate income" (ftb-pub-737-2025::sec::division-of-income::b01). With
 * Form 8958's items, this filing's federal return reports that half
 * (federal/1040/communityProperty.ts); without them the couple says whether it
 * already does. Undefined on a joint return or with Form 8958.
 */
function communityIncomeOf(
  inputs: ResolverInputs,
  mode: RdpMode,
): ScheduleRdpScope["communityIncome"] {
  if (mode !== "separate") return undefined;
  if (resolve8958Info(inputs).mustFile?.["form-8958"]?.value === true) return undefined;
  const split = readRdpCommunityIncomeSplit(inputs.facts);
  if (split === undefined) return "waits";
  return split ? "split" : "not_split";
}

export function resolveScheduleRdpInfo(inputs: ResolverInputs): ScheduleRdpFilingInfo {
  const mustFile = scheduleRdpMustFile(inputs);
  if (mustFile.value !== true) return { mustFile: { "schedule-rdp": mustFile } };
  const mode = modeOf(inputs);
  const communityIncome = communityIncomeOf(inputs, mode);
  const partner = mode === "joint" ? readRdpPartnerReturn(inputs.facts) : undefined;
  const stated = readRdpAdjustments(inputs.facts);
  const required = requiredAdjustments(inputs, mode, partner);
  const partnerAsks = partnerAsksOf(inputs, partner);
  // An incomplete partner fact is asked again, as a missing one is.
  const partnerAnswer = partner && !partnerAnswersMissing(partner, partnerAsks) ? partner : undefined;
  const partnerCalifornia = mode === "joint" ? completePartnerCalifornia(inputs) : undefined;
  return {
    mustFile: { "schedule-rdp": mustFile },
    missingInputs: {
      "schedule-rdp": missingInputs({
        ...(mode === "joint"
          ? {
              [RDP_PARTNER_RETURN_KEY]: partnerAnswer,
              [RDP_PARTNER_CALIFORNIA_KEY]: partnerCalifornia,
            }
          : {}),
        ...partnerIdentity(inputs),
        ...Object.fromEntries(required.map((line) => [rdpAdjustmentKey(line), stated[line]])),
        ...(communityIncome
          ? { [RDP_COMMUNITY_INCOME_SPLIT_KEY]: readRdpCommunityIncomeSplit(inputs.facts) }
          : {}),
      }),
    },
    scheduleRdp: {
      mode,
      partner,
      partnerAsks,
      stated,
      required,
      partnerCalifornia,
      communityIncome,
    },
  };
}
