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
  SPOUSE_KEYS,
  STUDENT_LOAN_KEYS,
  studentLoanInterestForms,
  type RdpPartnerCaliforniaValue,
  type RdpPartnerReturnValue,
} from "../../../facts/index.js";
import { resolve8958Info } from "../../../federal/8958/resolveInfo.js";
import type { MustFileResolution } from "../../../filingInfo.js";
import { sum } from "../../../money.js";
import {
  californiaFilingStatusOf,
  filingStatusOf,
  missingInputs,
  num,
  text,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import type { FilingStatus } from "../../../values.js";
import type { ScheduleRdpFilingInfo, ScheduleRdpScope } from "./filingInfo.js";
import { partnerAnswersMissing, type PartnerAsks, type RdpMode } from "./lines.js";
import { requiredAdjustments } from "./required.js";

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
 * (lines.ts, law audit schedule-rdp-F7). Whether the partner is someone's
 * dependent, when either paid student loan interest (law audit schedule-rdp-F21).
 */
function partnerAsksOf(
  inputs: ResolverInputs,
  partner: RdpPartnerReturnValue | undefined,
): PartnerAsks {
  const benefits =
    inputs.facts.some((fact) => isSocialSecurityFactKey(fact.key)) || sum(partner?.lines["6a"]) > 0;
  const interest =
    sum(
      ...studentLoanInterestForms(inputs.facts).map((form) => form.box1),
      partner?.studentLoanInterestPaid,
    ) > 0;
  return { exclusions: benefits || interest, claimedAsDependent: interest };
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

/* The joint return's answers: the partner's two facts, and this filing's dependent answer for line 21. */
function jointAnswers(
  inputs: ResolverInputs,
  partner: RdpPartnerReturnValue | undefined,
  partnerAsks: PartnerAsks,
  partnerCalifornia: RdpPartnerCaliforniaValue | undefined,
): Record<string, unknown> {
  // An incomplete partner fact is asked again, as a missing one is.
  const partnerAnswer =
    partner && !partnerAnswersMissing(partner, partnerAsks) ? partner : undefined;
  const dependent = inputs.factByKey.get(STUDENT_LOAN_KEYS.claimedAsDependent);
  return {
    [RDP_PARTNER_RETURN_KEY]: partnerAnswer,
    [RDP_PARTNER_CALIFORNIA_KEY]: partnerCalifornia,
    ...(partnerAsks.claimedAsDependent
      ? { [STUDENT_LOAN_KEYS.claimedAsDependent]: dependent }
      : {}),
  };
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
  const partnerCalifornia = mode === "joint" ? completePartnerCalifornia(inputs) : undefined;
  const dependent = inputs.factByKey.get(STUDENT_LOAN_KEYS.claimedAsDependent);
  return {
    mustFile: { "schedule-rdp": mustFile },
    missingInputs: {
      "schedule-rdp": missingInputs({
        ...(mode === "joint" ? jointAnswers(inputs, partner, partnerAsks, partnerCalifornia) : {}),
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
      ownClaimedAsDependent: typeof dependent === "boolean" ? dependent : undefined,
      stated,
      required,
      partnerCalifornia,
      communityIncome,
    },
  };
}
