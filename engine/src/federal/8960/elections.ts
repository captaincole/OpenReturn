/*
 * The three election boxes above Part I and what each one changes
 * (irs-8960-inst-2025::sec::specific-instructions::b01: "If you're making the
 * section 6013(g) or 6013(h) election ..., check the corresponding checkbox.
 * If you're making or have made a section 1.1411-10(g) election ..., check the
 * corresponding checkbox").
 */

import type { NonresidentSpouseElection } from "../../facts/index.js";
import { sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form5471Line8n } from "../5471/receivers.js";
import { form8992Line8o } from "../8992/receivers.js";
import { hasSection962Election } from "../section962.js";
import type { Form8960FilingInfo } from "./filingInfo.js";
import { NIIT_THRESHOLDS } from "./lines.js";

/*
 * Default treatment of a U.S. citizen or resident married to a nonresident
 * alien: married filing separately for the NIIT, "and uses the applicable
 * threshold for married filing separately ($125,000)"
 * (irs-8960-inst-2025::sec::election-to-file-jointly-with-nonresident::b04).
 */
const SEPARATE_THRESHOLD = NIIT_THRESHOLDS.married_filing_separately;

const isJoint = (info: Form8960FilingInfo) => info.filingStatus === "married_filing_jointly";

/* The couple's section 6013(g) or (h) election, on a joint return; undefined otherwise. */
const jointElection = (info: Form8960FilingInfo): NonresidentSpouseElection | undefined =>
  isJoint(info) ? info.nonresidentSpouseElection : undefined;

/*
 * A 6013(g) or (h) box: checked when the couple applies that election for the
 * NIIT. Then "use your combined items of income, gain, loss, and deduction from
 * your joint return to figure your NII and MAGI; use the married filing jointly
 * return applicable threshold amount ($250,000); and check the appropriate
 * checkbox" (::election-to-file-jointly-with-nonresident::b01): the lines the
 * engine already figures for a joint return. Blank with no such election.
 */
export const jointElectionBox =
  (section: NonresidentSpouseElection) =>
  (_: unknown, info: Form8960FilingInfo): true | undefined => {
    if (jointElection(info) !== section) return undefined;
    return info.jointElectionAppliedForNiit === true ? true : undefined;
  };

/*
 * A couple with the election who do not apply it for the NIIT: "for NIIT
 * purposes, you'll be treated under the default method as married filing
 * separately" (::b03), and the U.S. spouse "figures his or her NII and MAGI
 * separately" (::b04). The engine does not split a joint return's items by
 * spouse, so lines 8, 12 and 13 are this gap (QUESTIONS.md, Proposals).
 */
export function separateSpouseGap(info: Form8960FilingInfo): Unsupported | undefined {
  if (jointElection(info) === undefined || info.jointElectionAppliedForNiit !== false) {
    return undefined;
  }
  return unsupported(
    "The couple's section 6013(g) or (h) election is not applied for the NIIT, so the U.S. spouse figures net investment income and MAGI alone; the engine does not split a joint return's items by spouse.",
  );
}

/* Whether lines 13 and 14 wait for the answer that says if the election applies for the NIIT. */
export const jointElectionWaits = (info: Form8960FilingInfo): boolean =>
  jointElection(info) !== undefined && info.jointElectionAppliedForNiit === undefined;

/*
 * Line 14: the filing status threshold (application-to-individuals::b01), or
 * $125,000 for the U.S. spouse when the couple's election is not applied for
 * the NIIT. Undefined while that answer or the filing status is missing.
 */
export function line14Threshold(info: Form8960FilingInfo): number | undefined {
  if (jointElectionWaits(info)) return undefined;
  if (separateSpouseGap(info) !== undefined) return SEPARATE_THRESHOLD;
  return info.filingStatus ? NIIT_THRESHOLDS[info.filingStatus] : undefined;
}

/*
 * The section 1.1411-10(g) box: checked when the election is in effect for a
 * QEF (its PFIC fund fact) or for the CFC stock on this return (the stated
 * answer). "If you're making or made the election in a prior year, you must
 * check the checkbox" (::disposition-of-partnership-interest-or::b06). Blank
 * with neither: no election is the default.
 */
export function election1411gBox(_: unknown, info: Form8960FilingInfo): true | undefined {
  const qef = info.form8621Totals?.section1411gElection === true;
  return qef || info.cfcSection1411gElection === true ? true : undefined;
}

/*
 * The CFC inclusions in AGI: Schedule 1 line 8n (section 951(a), Form 5471)
 * and line 8o (section 951A, Form 8992), read from their receivers so a gap
 * stays a gap. A blank line counts as 0. With a section 962 election both
 * lines are blank (irs-1040-inst-2025::sec::line-8o::b01): the inclusions are
 * not in AGI, so the MAGI worksheet takes nothing off for them.
 */
export function cfcInclusions(info: Form8960FilingInfo): number | Unsupported {
  const line8n = form5471Line8n(info);
  if (typeof line8n === "object") return line8n;
  const line8o = form8992Line8o(info);
  if (typeof line8o === "object") return line8o;
  return sum(line8n, line8o);
}

const ELECTION_962_NII_GAP =
  "The return has a section 962 election and a section 1.1411-10(g) election: the CFC inclusions are taxed at corporate rates on Form 1040 line 16 and are not in AGI, and the Form 8960 instructions do not say how line 6 adds them to NII.";

/*
 * Line 6, the CFC part: with a section 1.1411-10(g) election "you'll include
 * in NII any inclusions under section 951(a), 951A, or 1293(a) derived from the
 * CFC or QEF ... Use line 6 to make the increases to NII"
 * (irs-8960-inst-2025::sec::line-6-adjustments-to-investment-income-for::b03).
 * Without it the inclusions are on no line of Form 8960, so 0.
 */
export function cfcLine6(info: Form8960FilingInfo): number | Unsupported {
  if (info.cfcSection1411gElection !== true) return 0;
  return hasSection962Election(info) ? unsupported(ELECTION_962_NII_GAP) : cfcInclusions(info);
}

/*
 * The MAGI Worksheet line 3, the CFC part: without the election, "Decrease AGI
 * by the amount of any section 951(a), 951A, or 1293(a) inclusions"
 * (irs-8960-inst-2025::sec::line-13-modified-adjusted-gross-income-magi::b02).
 * With the election the inclusions stay in MAGI, so 0. Returned as a negative.
 */
export function cfcMagiAdjustment(info: Form8960FilingInfo): number | Unsupported {
  if (info.cfcSection1411gElection === true) return 0;
  const inclusions = cfcInclusions(info);
  return typeof inclusions === "number" ? 0 - inclusions : inclusions;
}
