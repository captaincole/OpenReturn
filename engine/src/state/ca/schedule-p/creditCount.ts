/*
 * "Attach it to Form 540 only if any one of the following apply: ... You have
 * more than two credits" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).
 * The credits counted here are the Part III credits the engine takes from
 * facts other than the credit for prior year AMT, which attaches the schedule
 * by itself (Section A2): each California passive credit code (FTB 3801-CR),
 * the other state tax credit (Schedule S, one code for every state), the
 * PTE elective tax credit (FTB 3804-CR), the enterprise zone credit
 * carryovers (FTB 3805Z, one code for both), the TTA credit carryovers (FTB
 * 3809, one code for both), the College Access Tax Credit (FTB 3592, one
 * code for the certificate, the K-1 credits and the carryover), the
 * California Competes Tax Credit (FTB 3531, one code 233), FTB 3523's
 * research credit (code 183, with the passive one), the State Historic
 * Rehabilitation Tax Credit (FTB 3835, one code for the allocation and the
 * carryover) and FTB 3503's credit. A credit counts when its facts hold
 * an amount above 0; a passive credit that FTB 3801-CR then allows at 0 still
 * attaches the schedule, which the instructions say to complete in any case.
 */

import { CA_HOUSEHOLD_CREDITS_KEY, isCaHouseholdCredits } from "../../../facts/index.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { naturalHeritageCreditFactKeys } from "../3503/resolveInfo.js";
import { RESEARCH_CREDIT_CODE } from "../3523/lines.js";
import { nonPassiveResearchFactKeys } from "../3523/resolveInfo.js";
import { competesCreditFactKeys } from "../3531/resolveInfo.js";
import { repealedCreditFactKeys } from "../3540/resolveInfo.js";
import { FILM_PROGRAMS } from "../3541/lines.js";
import { caFilmCreditCodesClaimed } from "../3541/resolveInfo.js";
import { collegeAccessCreditFactKeys } from "../3592/resolveInfo.js";
import { caPassiveCreditsClaimed } from "../3801-cr/resolveInfo.js";
import { pteCreditFactKeys } from "../3804-cr/resolveInfo.js";
import { enterpriseZoneCreditKeys } from "../3805z/resolveInfo.js";
import { ttaCreditFactKeys } from "../3809/resolveInfo.js";
import { historicRehabCreditFactKeys } from "../3835/resolveInfo.js";
import { otherStateCreditInputs } from "../schedule-s/resolveInfo.js";

/*
 * The household credits of Section B1 lines 12 to 14 the fact claims, one each:
 * joint custody head of household or dependent parent (one of the two,
 * sectionB1.ts) and senior head of household. The engine's filing status and
 * income tests run on the lines themselves; a claim counts here.
 */
function householdCreditKeys(inputs: ResolverInputs): { count: number; factKeys: string[] } {
  const claim = inputs.factByKey.get(CA_HOUSEHOLD_CREDITS_KEY);
  if (!isCaHouseholdCredits(claim)) return { count: 0, factKeys: [] };
  const custody = claim.jointCustodyHeadOfHousehold === true || claim.dependentParent === true;
  const count = (custody ? 1 : 0) + (claim.seniorHeadOfHousehold === true ? 1 : 0);
  return { count, factKeys: count > 0 ? [CA_HOUSEHOLD_CREDITS_KEY] : [] };
}

export function moreThanTwoCreditsFallback(inputs: ResolverInputs, files540: boolean) {
  const passive = caPassiveCreditsClaimed(inputs);
  const otherState = otherStateCreditInputs(inputs).map((input) => input.factKey);
  const pte = pteCreditFactKeys(inputs);
  // Each FTB 3541 credit code is one credit: the certificates of a code share one line.
  const film = caFilmCreditCodesClaimed(inputs);
  // FTB 3805Z's two carryovers are one credit, code 176.
  const enterpriseZone = enterpriseZoneCreditKeys(inputs);
  // FTB 3809's two carryovers share code 210: one credit.
  const tta = ttaCreditFactKeys(inputs);
  // FTB 3503's contribution, pass-through credits and carryover share code 213: one credit.
  const heritage = naturalHeritageCreditFactKeys(inputs);
  // FTB 3592's certificate, pass-through credits and carryover share code 235: one credit.
  const collegeAccess = collegeAccessCreditFactKeys(inputs);
  // FTB 3531's agreements, pass-through credits and carryovers share code 233: one credit.
  const competes = competesCreditFactKeys(inputs);
  // FTB 3523's own, K-1 and carried research credits share code 183 with the passive ones: one credit.
  const research = nonPassiveResearchFactKeys(inputs);
  const researchOnlyHere = research.length > 0 && !passive.codes.includes(RESEARCH_CREDIT_CODE);
  // FTB 3835's allocation and carryover share code 243: one credit.
  const historicRehab = historicRehabCreditFactKeys(inputs);
  // FTB 3540: each repealed credit code is one credit.
  const repealed = repealedCreditFactKeys(inputs);
  const household = householdCreditKeys(inputs);
  const count =
    household.count +
    (researchOnlyHere ? 1 : 0) +
    (historicRehab.length > 0 ? 1 : 0) +
    repealed.length +
    (heritage.length > 0 ? 1 : 0) +
    passive.codes.length +
    (otherState.length > 0 ? 1 : 0) +
    (pte.length > 0 ? 1 : 0) +
    film.codes.length +
    (enterpriseZone.length > 0 ? 1 : 0) +
    (tta.length > 0 ? 1 : 0) +
    (collegeAccess.length > 0 ? 1 : 0) +
    (competes.length > 0 ? 1 : 0);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${count} credit(s) from FTB 3801-CR, Schedule S, FTB 3804-CR, FTB 3541, FTB 3805Z, FTB 3809, FTB 3531, FTB 3592, FTB 3835, FTB 3503, FTB 3523 and FTB 3540, more than two`,
    value: files540 && count > 2,
    triggeredByFactKeys: [
      ...passive.factKeys,
      ...otherState,
      ...pte,
      ...film.factKeys,
      ...enterpriseZone,
      ...tta,
      ...heritage,
      ...collegeAccess,
      ...competes,
      ...research,
      ...historicRehab,
      ...repealed,
      ...household.factKeys,
    ],
    triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
  };
}

/*
 * "You have credits that are reported in Part III, Section A1, Section A2, or
 * Section C" (::b-who-must-file::b01): FTB 3541's original (223) and new
 * (237) credits offset tax in Section A2 (ca-540-sched-p-inst-2025::sec::credit-table::b01, ::b02).
 */
export function filmSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const film = caFilmCreditCodesClaimed(inputs);
  const sectionA2 = film.codes.filter((code) => SECTION_A2_CODES.includes(code));
  return {
    rule: `fallback: Form 540 files (${files540}) with a Section A2 motion picture credit (${sectionA2.join(", ") || "none"})`,
    value: files540 && sectionA2.length > 0,
    triggeredByFactKeys: film.factKeys,
    triggeredByDecisionKeys: ["decisions.scope.must_file_ca_540"],
  };
}

const SECTION_A2_CODES = FILM_PROGRAMS.filter((program) => program.section === "A2").map(
  (program): string => program.code,
);
