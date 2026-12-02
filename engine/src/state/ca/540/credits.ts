/*
 * Form 540 lines 40, 43 to 45, 47 and 48: the special credits. Line 40 is FTB
 * 3506. Lines 43 to 45 hold the other credits the engine figures: the prison
 * inmate labor credit (FTB 3507), the credit for prior year AMT (FTB 3510), the passive credits (FTB 3801-CR,
 * with FTB 3521's low-income housing credit),
 * the enterprise zone credit (FTB 3805Z), the LAMBRA credit (FTB 3807), the
 * TTA credit carryovers (FTB 3809), the California Competes Tax Credit (FTB
 * 3531), the Homeless Hiring Tax Credit (FTB 3831), the New Employment Credit (FTB 3554), the
 * new donated fresh fruits or vegetables credit (FTB 3814), the cannabis
 * equity tax credit (FTB 3821), the high-road cannabis credit (FTB 3820), the MEA hiring credit carryover (FTB 3808), the disabled
 * access credit (FTB 3548), the
 * donated agricultural products transportation credit (FTB 3547), the College
 * Access Tax Credit (FTB 3592), the State Historic Rehabilitation Tax Credit
 * (FTB 3835), the natural heritage preservation credit
 * (FTB 3503), the research credit (FTB 3523, in FTB 3801-CR's list), the
 * repealed credit carryovers (FTB 3540, after FTB 3547's credit in Section A2
 * and after FTB 3503's in Section B2), the other
 * state tax credit (Schedule S) and the PTE elective tax credit (FTB 3804-CR).
 * They are unsupported when no such
 * form files. Line 46 stays unsupported in bindings.ts and reads as blank.
 */

import { atLeast, numberOrBlank, sum, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import {
  files3503,
  NATURAL_HERITAGE_CREDIT_CODE,
  NATURAL_HERITAGE_CREDIT_NAME,
  naturalHeritageCreditUsed,
} from "../3503/creditUsed.js";
import { files3507, prisonLaborCreditOnReturn } from "../3507/creditUsed.js";
import { PRISON_LABOR_CREDIT_CODE, PRISON_LABOR_CREDIT_NAME } from "../3507/lines.js";
import { files3510, priorYearAmtCreditUsed, priorYearAmtCreditWaits } from "../3510/creditUsed.js";
import { files3521 } from "../3521/available.js";
import { files3523 } from "../3523/creditUsed.js";
import {
  COMPETES_CREDIT_CODE,
  COMPETES_CREDIT_NAME,
  competesCreditOnReturn,
  files3531,
} from "../3531/creditUsed.js";
import { files3540, repealedCreditsOnReturn } from "../3540/creditUsed.js";
import { files3541, filmCreditsUsed } from "../3541/creditUsed.js";
import { agTransportCreditOnReturn, files3547 } from "../3547/creditUsed.js";
import { AG_TRANSPORT_CREDIT_CODE, AG_TRANSPORT_CREDIT_NAME } from "../3547/lines.js";
import { disabledAccessCreditOnReturn, files3548 } from "../3548/creditUsed.js";
import { DISABLED_ACCESS_CREDIT_CODE, DISABLED_ACCESS_CREDIT_NAME } from "../3548/lines.js";
import { files3554, newEmploymentCreditOnReturn } from "../3554/creditUsed.js";
import { NEW_EMPLOYMENT_CREDIT_CODE, NEW_EMPLOYMENT_CREDIT_NAME } from "../3554/lines.js";
import {
  COLLEGE_ACCESS_CREDIT_CODE,
  COLLEGE_ACCESS_CREDIT_NAME,
  collegeAccessCreditOnReturn,
  files3592,
} from "../3592/creditUsed.js";
import { files3801Cr, passiveCreditsUsed } from "../3801-cr/creditUsed.js";
import { files3804Cr, pteCreditOnReturn } from "../3804-cr/creditUsed.js";
import { PTE_CREDIT_CODE, PTE_CREDIT_NAME } from "../3804-cr/lines.js";
import { enterpriseZoneCreditUsed, files3805Z } from "../3805z/creditUsed.js";
import { ENTERPRISE_ZONE_CREDIT_CODE, ENTERPRISE_ZONE_CREDIT_NAME } from "../3805z/lines.js";
import { files3807, lambraCreditOnReturn } from "../3807/creditUsed.js";
import { LAMBRA_CREDIT_CODE, LAMBRA_CREDIT_NAME } from "../3807/lines.js";
import { files3808, meaCreditOnReturn } from "../3808/creditUsed.js";
import { MEA_CREDIT_CODE, MEA_CREDIT_NAME } from "../3808/lines.js";
import { files3809, TTA_CREDIT_CODE, TTA_CREDIT_NAME, ttaCreditUsed } from "../3809/creditUsed.js";
import { files3814, freshFruitCreditOnReturn } from "../3814/creditUsed.js";
import { FRESH_FRUIT_CREDIT_CODE, FRESH_FRUIT_CREDIT_NAME } from "../3814/lines.js";
import { files3820, highRoadCreditOnReturn } from "../3820/creditUsed.js";
import { HIGH_ROAD_CREDIT_CODE, HIGH_ROAD_CREDIT_NAME } from "../3820/lines.js";
import { cannabisEquityCreditOnReturn, files3821 } from "../3821/creditUsed.js";
import { CANNABIS_EQUITY_CREDIT_CODE, CANNABIS_EQUITY_CREDIT_NAME } from "../3821/lines.js";
import { files3831, homelessHiringCreditOnReturn } from "../3831/creditUsed.js";
import { HOMELESS_HIRING_CREDIT_CODE, HOMELESS_HIRING_CREDIT_NAME } from "../3831/lines.js";
import {
  files3835,
  HISTORIC_REHAB_CREDIT_CODE,
  HISTORIC_REHAB_CREDIT_NAME,
  historicRehabCreditOnReturn,
} from "../3835/creditUsed.js";
import {
  claimsHouseholdCredit,
  householdCreditsOnReturn,
  rentersCreditOnReturn,
} from "../schedule-p/sectionB1.js";
import { OTHER_STATE_CREDIT_CODE, OTHER_STATE_CREDIT_NAME } from "../schedule-s/lines.js";
import { filesScheduleS, otherStateCreditTotal } from "../schedule-s/returnAmounts.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Form, Form540Line } from "./form540Binding.js";

const files3506 = (info: Form540FilingInfo) => info.mustFile?.["form-3506"]?.value === true;
const ftb3506Credit = (form: Form540Form) =>
  numberOrBlank(form["form-3506.0.line.12_child_dependent_care_credit"]);

const CREDIT_LINES = [
  "line.40_child_dependent_care_credit",
  "line.43_credit_amount",
  "line.44_credit_amount",
  "line.45_schedule_p_credits",
  "line.46_renters_credit",
] as const;

/*
 * FTB 3506 line 12 (ca-540-inst-2025::sec::line-40-nonrefundable-child-and-dependent-care-expenses-credit-code-232::b01).
 * With Schedule P (540) completed, the credit it allows: Section A1 line 5
 * column (b) (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01).
 * Blank with no credit.
 */
export const line40ChildDependentCareCredit: Form540Line<"line.40_child_dependent_care_credit"> = (
  form,
  info,
) => {
  const credit = ftb3506Credit(form);
  if (credit === undefined || credit <= 0) return undefined;
  if (info.mustFile?.["schedule-p"]?.value !== true) return credit;
  return numberOrBlank(form["schedule-p.1.part3.5_child_dependent_care_credit_col_b"]);
};

/*
 * Line 46, the nonrefundable renter's credit: the Nonrefundable Renter's
 * Credit Qualification Record (ca-540-inst-2025::sec::line-46-nonrefundable-renter-s-credit::b01),
 * and with Schedule P (540) completed its Section B1 line 15 column (b)
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01). The record
 * and the limit are Schedule P's (schedule-p/sectionB1.ts). With no record
 * the line keeps its reason, unless California AGI is over the limit: no credit.
 */
export const line46RentersCredit: Form540Line<"line.46_renters_credit"> = (form, info) =>
  rentersCreditOnReturn((fieldId) => form[fieldId], info);

type OtherCredit = { name: string; code: string; amount: number };

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * The credit for prior year AMT, code 188 (the Credit Table,
 * ca-540-sched-p-inst-2025::sec::credit-table::b01). The Credit Table's name,
 * "Prior Year Alternative Minimum Tax", does not fit the printed box, so the
 * name is shortened; the code names the credit.
 */
const PRIOR_YEAR_AMT_CREDIT_NAME = "Prior Year AMT";
const PRIOR_YEAR_AMT_CREDIT_CODE = "188";

/*
 * The other state tax credit: the total of every Schedule S line 12
 * (ca-540-sched-s-inst-2025::sec::specific-line-instructions::b01). With
 * Schedule P (540) completed, the credit it allows: Section B3 line 20 column
 * (b). Undefined while it waits; 0 with no Schedule S.
 */
function otherStateCreditUsed(form: Form540Form, info: Form540FilingInfo) {
  if (!filesScheduleS(info)) return 0;
  const total = otherStateCreditTotal((fieldId) => form[fieldId], info);
  if (typeof total !== "number") return total;
  if (total === 0 || info.mustFile?.["schedule-p"]?.value !== true) return total;
  return numberOrBlank(form["schedule-p.3.part3.20_other_state_tax_credit_used_col_b"]);
}

/*
 * The other credits taken, each from Schedule P (540) column (b) when it is
 * completed (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01),
 * in Part III order: line 4 (prison inmate labor, FTB 3507), lines 6 and 7
 * (FTB 3541's original and new credits), the next Section A2 line (the LAMBRA
 * credit, FTB 3807), the next line (FTB 3831's Homeless Hiring Tax Credit,
 * code 244, the DECISION in 3831/creditUsed.ts), the next line (FTB 3554's New Employment Credit, code 234,
 * the DECISION in 3554/creditUsed.ts), the next line (FTB 3814's new donated
 * fresh fruits or vegetables credit, code 238; the DECISION in
 * 3814/creditUsed.ts), the next line (FTB 3821's cannabis equity tax credit,
 * code 247; the DECISION in 3821/creditUsed.ts), the next line (FTB 3820's high-road cannabis credit,
 * code 246; the DECISION in 3820/creditUsed.ts), the next line (FTB 3808's MEA hiring credit, code 211;
 * the DECISION in 3808/creditUsed.ts), the next line (FTB 3548's disabled access credit, code
 * 205), the line after it (FTB 3547's credit, code 204; the DECISIONs in
 * 3548/creditUsed.ts and 3547/creditUsed.ts), then FTB 3540's Section A2
 * credits (the DECISION in 3540/repealedCredits.ts), line 10 (prior year AMT), lines 16 to 18 (FTB 3541's
 * other film credits, FTB 3805Z's enterprise zone credit, FTB 3809's TTA
 * credit, FTB 3531's California Competes Tax Credit, code 233, FTB 3592's
 * College Access Tax Credit, code 235, FTB 3835's State
 * Historic Rehabilitation Tax Credit, code 243, then FTB 3503's
 * natural heritage preservation credit, code 213, the DECISIONs in
 * 3592/creditUsed.ts, 3835/creditUsed.ts and 3503/creditUsed.ts, then FTB
 * 3540's Section B2 credits, then FTB 3801-CR's passive credits with FTB
 * 3523's research and FTB 3521's low-income housing credits), line 20 (other state tax), line
 * 21 (PTE elective tax). The LAMBRA credit (198) offsets tax in Section A2 and
 * the enterprise zone credit (176) and the TTA credit (210) in Section B2
 * (ca-540-sched-p-inst-2025::sec::credit-table::b06, ::b08), and "If your credits are
 * taken in more than one section, complete each section before going to the
 * next section" (::to-complete-part-iii::b01): the enterprise zone credit takes
 * the tax the LAMBRA credit leaves, and the TTA credit the tax the enterprise
 * zone credit leaves (the DECISION in 3809/creditUsed.ts). "The prior year AMT credit must be applied before
 * any credits that can reduce regular tax below the TMT"
 * (ca-540-sched-p-inst-2025::sec::section-a-instructions::b01), and the PTE
 * credit is applied "after the other state tax credit"
 * (ca-540-sched-p-inst-2025::sec::pass-through-entity-pte-elective-tax-credit::b01).
 * No text says which credit prints on line 43 and which on line 44; the list
 * order is our choice (3510/QUESTIONS.md). A credit of 0 is not taken.
 * Undefined while any credit waits.
 */
function otherCredits(
  form: Form540Form,
  info: Form540FilingInfo,
): OtherCredit[] | Unsupported | undefined {
  const read = (fieldId: string) => form[fieldId];
  if (priorYearAmtCreditWaits(read, info)) return undefined;
  const prisonLabor = prisonLaborCreditOnReturn(read, info);
  if (typeof prisonLabor !== "number") return prisonLabor;
  const otherState = otherStateCreditUsed(form, info);
  if (typeof otherState !== "number") return otherState;
  const pte = pteCreditOnReturn(read, info);
  if (typeof pte !== "number") return pte;
  const passive = passiveCreditsUsed(read, info);
  if (passive === undefined || isGap(passive)) return passive;
  const film = filmCreditsUsed(read, info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOnReturn(read, info);
  if (typeof lambra !== "number") return lambra;
  const homelessHiring = homelessHiringCreditOnReturn(read, info);
  if (typeof homelessHiring !== "number") return homelessHiring;
  const newEmployment = newEmploymentCreditOnReturn(read, info);
  if (typeof newEmployment !== "number") return newEmployment;
  const freshFruit = freshFruitCreditOnReturn(read, info);
  if (typeof freshFruit !== "number") return freshFruit;
  const cannabisEquity = cannabisEquityCreditOnReturn(read, info);
  if (typeof cannabisEquity !== "number") return cannabisEquity;
  const highRoad = highRoadCreditOnReturn(read, info);
  if (typeof highRoad !== "number") return highRoad;
  const mea = meaCreditOnReturn(read, info);
  if (typeof mea !== "number") return mea;
  const agTransport = agTransportCreditOnReturn(read, info);
  if (typeof agTransport !== "number") return agTransport;
  const enterpriseZone = enterpriseZoneCreditUsed(read, info);
  if (typeof enterpriseZone !== "number") return enterpriseZone;
  const tta = ttaCreditUsed(read, info);
  if (typeof tta !== "number") return tta;
  const competes = competesCreditOnReturn(read, info);
  if (typeof competes !== "number") return competes;
  const disabledAccess = disabledAccessCreditOnReturn(read, info);
  if (typeof disabledAccess !== "number") return disabledAccess;
  const collegeAccess = collegeAccessCreditOnReturn(read, info);
  if (typeof collegeAccess !== "number") return collegeAccess;
  const historicRehab = historicRehabCreditOnReturn(read, info);
  if (typeof historicRehab !== "number") return historicRehab;
  const heritage = naturalHeritageCreditUsed(read, info);
  if (typeof heritage !== "number") return heritage;
  const repealed = repealedCreditsOnReturn(read, info);
  if (repealed === undefined || isGap(repealed)) return repealed;
  const repealedIn = (section: string) =>
    repealed
      .filter((credit) => credit.section === section)
      .map(({ name, code, used }) => ({ name, code, amount: used }));
  const filmIn = (section: string) =>
    film
      .filter((credit) => credit.program.section === section)
      .map(({ program, used }) => ({ name: program.name, code: program.code, amount: used }));
  const priorYearAmt = files3510(info) ? (priorYearAmtCreditUsed(read) ?? 0) : 0;
  // Schedule P (540) Section B1 lines 12 to 14, after line 10 and before Section B2 (schedule-p/sectionB1.ts).
  const household = householdCreditsOnReturn(read, info);
  if (household === undefined || isGap(household)) return household;
  return [
    { name: PRISON_LABOR_CREDIT_NAME, code: PRISON_LABOR_CREDIT_CODE, amount: prisonLabor },
    ...filmIn("A2"),
    { name: LAMBRA_CREDIT_NAME, code: LAMBRA_CREDIT_CODE, amount: lambra },
    {
      name: HOMELESS_HIRING_CREDIT_NAME,
      code: HOMELESS_HIRING_CREDIT_CODE,
      amount: homelessHiring,
    },
    { name: NEW_EMPLOYMENT_CREDIT_NAME, code: NEW_EMPLOYMENT_CREDIT_CODE, amount: newEmployment },
    { name: FRESH_FRUIT_CREDIT_NAME, code: FRESH_FRUIT_CREDIT_CODE, amount: freshFruit },
    // FTB 3821 (code 247) after code 238 (the DECISION in 3821/creditUsed.ts).
    {
      name: CANNABIS_EQUITY_CREDIT_NAME,
      code: CANNABIS_EQUITY_CREDIT_CODE,
      amount: cannabisEquity,
    },
    // FTB 3820 (code 246) after FTB 3821 in Section A2, then FTB 3808 (the DECISIONs in 3820/creditUsed.ts, 3808/creditUsed.ts).
    { name: HIGH_ROAD_CREDIT_NAME, code: HIGH_ROAD_CREDIT_CODE, amount: highRoad },
    { name: MEA_CREDIT_NAME, code: MEA_CREDIT_CODE, amount: mea },
    {
      name: DISABLED_ACCESS_CREDIT_NAME,
      code: DISABLED_ACCESS_CREDIT_CODE,
      amount: disabledAccess,
    },
    { name: AG_TRANSPORT_CREDIT_NAME, code: AG_TRANSPORT_CREDIT_CODE, amount: agTransport },
    ...repealedIn("A2"),
    { name: PRIOR_YEAR_AMT_CREDIT_NAME, code: PRIOR_YEAR_AMT_CREDIT_CODE, amount: priorYearAmt },
    ...household,
    ...filmIn("B2"),
    {
      name: ENTERPRISE_ZONE_CREDIT_NAME,
      code: ENTERPRISE_ZONE_CREDIT_CODE,
      amount: enterpriseZone,
    },
    { name: TTA_CREDIT_NAME, code: TTA_CREDIT_CODE, amount: tta },
    // FTB 3531 (code 233), FTB 3592 (code 235), FTB 3835 (code 243), then FTB 3503 (code 213): Section B2 after the TTA credit (each creditUsed.ts).
    { name: COMPETES_CREDIT_NAME, code: COMPETES_CREDIT_CODE, amount: competes },
    {
      name: COLLEGE_ACCESS_CREDIT_NAME,
      code: COLLEGE_ACCESS_CREDIT_CODE,
      amount: collegeAccess,
    },
    {
      name: HISTORIC_REHAB_CREDIT_NAME,
      code: HISTORIC_REHAB_CREDIT_CODE,
      amount: historicRehab,
    },
    {
      name: NATURAL_HERITAGE_CREDIT_NAME,
      code: NATURAL_HERITAGE_CREDIT_CODE,
      amount: heritage,
    },
    ...repealedIn("B2"),
    ...passive.map((credit) => ({ name: credit.name, code: credit.code, amount: credit.used })),
    { name: OTHER_STATE_CREDIT_NAME, code: OTHER_STATE_CREDIT_CODE, amount: otherState },
    { name: PTE_CREDIT_NAME, code: PTE_CREDIT_CODE, amount: pte },
  ].filter((credit) => credit.amount > 0);
}

const filesOtherCreditForm = (info: Form540FilingInfo) =>
  files3507(info) ||
  files3510(info) ||
  filesScheduleS(info) ||
  files3804Cr(info) ||
  files3801Cr(info) ||
  files3521(info) ||
  files3541(info) ||
  files3805Z(info) ||
  files3807(info) ||
  files3808(info) ||
  files3809(info) ||
  files3503(info) ||
  files3547(info) ||
  files3548(info) ||
  files3554(info) ||
  files3592(info) ||
  files3531(info) ||
  files3523(info) ||
  files3814(info) ||
  files3831(info) ||
  files3821(info) ||
  files3820(info) ||
  files3835(info) ||
  files3540(info) ||
  claimsHouseholdCredit(info);

/*
 * "To claim only one or two credits, enter the credit name, code, and amount of
 * the credit on line 43 and line 44. To claim more than two credits, use
 * Schedule P (540), Part III" (ca-540-inst-2025::sec::line-43-through-line-45-additional-special-credits::b01);
 * then lines 43 and 44 stay blank and line 45 holds the total
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01). With no
 * such form filed, no other special credit has facts, and the line is
 * unsupported. With a form filed and fewer credits than the slot, the line is
 * blank.
 */
function otherCreditField<T>(slot: 0 | 1, pick: (credit: OtherCredit) => T, noFacts: Unsupported) {
  return (form: Form540Form, info: Form540FilingInfo): T | Unsupported | undefined => {
    if (!filesOtherCreditForm(info)) return noFacts;
    const credits = otherCredits(form, info);
    if (credits === undefined || !Array.isArray(credits)) return credits;
    const credit = credits.length > 2 ? undefined : credits[slot];
    return credit === undefined ? undefined : pick(credit);
  };
}

/* With neither form filed: main's reasons, word for word. */
const LINE_43_NAME_UNSUPPORTED = unsupported(
  "Free-text credit name for an additional special credit on line 43. No ingestion path for user-supplied special credits (e.g., CA Competes, PTE, etc.) exists yet.",
);
const LINE_43_CODE_UNSUPPORTED = unsupported(
  "Credit code for additional special credit on line 43. No ingestion path for user-supplied special credits exists yet.",
);
const LINE_43_AMOUNT_UNSUPPORTED = unsupported(
  "Credit amount for additional special credit on line 43. No ingestion path for user-supplied special credits (requires supporting schedules/FTB forms) exists yet.",
);
const LINE_44_NAME_UNSUPPORTED = unsupported(
  "Free-text credit name for an additional special credit on line 44. No ingestion path for user-supplied special credits exists yet.",
);
const LINE_44_CODE_UNSUPPORTED = unsupported(
  "Credit code for additional special credit on line 44. No ingestion path for user-supplied special credits exists yet.",
);
const LINE_44_AMOUNT_UNSUPPORTED = unsupported(
  "Credit amount for additional special credit on line 44. No ingestion path for user-supplied special credits (requires supporting schedules/FTB forms) exists yet.",
);

const nameOf = (credit: OtherCredit) => credit.name;
const codeOf = (credit: OtherCredit) => credit.code;
const amountOf = (credit: OtherCredit) => credit.amount;

export const line43CreditName: Form540Line<"line.43_credit_name"> = otherCreditField(
  0,
  nameOf,
  LINE_43_NAME_UNSUPPORTED,
);
export const line43CreditCode: Form540Line<"line.43_credit_code"> = otherCreditField(
  0,
  codeOf,
  LINE_43_CODE_UNSUPPORTED,
);
export const line43CreditAmount: Form540Line<"line.43_credit_amount"> = otherCreditField(
  0,
  amountOf,
  LINE_43_AMOUNT_UNSUPPORTED,
);
export const line44CreditName: Form540Line<"line.44_credit_name"> = otherCreditField(
  1,
  nameOf,
  LINE_44_NAME_UNSUPPORTED,
);
export const line44CreditCode: Form540Line<"line.44_credit_code"> = otherCreditField(
  1,
  codeOf,
  LINE_44_CODE_UNSUPPORTED,
);
export const line44CreditAmount: Form540Line<"line.44_credit_amount"> = otherCreditField(
  1,
  amountOf,
  LINE_44_AMOUNT_UNSUPPORTED,
);

/* With no other credit form filed: main's reason, word for word. */
const LINE_45_UNSUPPORTED = unsupported(
  "Line 45 is for additional credits claimed via Schedule P (540). No ingestion path for Schedule P credits exists yet — would require a separate Schedule P catalog and credit data.",
);

/*
 * "If you have more than two other credits, do not use line 43 or 44 on Form
 * 540. Add the amounts from column (b) for the other credits and enter the
 * total on Form 540, line 45" (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01).
 * Blank with two credits or fewer.
 */
export const line45SchedulePCredits: Form540Line<"line.45_schedule_p_credits"> = (form, info) => {
  if (!filesOtherCreditForm(info)) return LINE_45_UNSUPPORTED;
  const credits = otherCredits(form, info);
  if (credits === undefined || !Array.isArray(credits)) return credits;
  return credits.length > 2 ? sum(...credits.map(amountOf)) : undefined;
};

/*
 * "Add line 40 through line 46" (the form). With FTB 3506 filed, the total
 * waits while its credit, or Schedule P's share of it, waits; it also waits
 * while another credit waits, and has the gap of one that has a gap.
 */
export const line47TotalCredits: Form540Line<"line.47_total_credits"> = (form, info) => {
  const credits = CREDIT_LINES.map((id) => form[id]);
  const others = otherCredits(form, info);
  if (others === undefined || isGap(others)) return others;
  if (!files3506(info)) return sumOrBlank(...credits);
  const credit = ftb3506Credit(form);
  if (credit === undefined) return undefined;
  if (credit > 0 && form["line.40_child_dependent_care_credit"] === undefined) return undefined;
  return sum(...credits);
};

// ca-540-inst-2025::sec::line-48::b01: line 35 less line 47, not less than 0.
export const line48TaxAfterCredits: Form540Line<"line.48_tax_after_credits"> = (form, info) => {
  const tax = form["line.35_total_tax_after_credits"];
  if (typeof tax !== "number") return undefined;
  const credits = form["line.47_total_credits"];
  if (files3506(info) && credits === undefined) return undefined;
  const others = otherCredits(form, info);
  if (others === undefined || isGap(others)) return others;
  return atLeast(0, sum(tax, credits === undefined ? 0 : -credits));
};
