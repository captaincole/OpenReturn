import type {
  ForeignAddressFactValue,
  OtherNotationFactValue,
  RefundDepositAccountFactValue,
  ReturnPreparerFactValue,
  ThirdPartyDesigneeFactValue,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Money } from "../../money.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form1310FilingInfo } from "../1310/filingInfo.js";
import type { Form2106FilingInfo } from "../2106/filingInfo.js";
import type { Form2210FilingInfo } from "../2210/filingInfo.js";
import type { Form2555FilingInfo } from "../2555/filingInfo.js";
import type { Form3903FilingInfo } from "../3903/filingInfo.js";
import type { Form4137FilingInfo } from "../4137/filingInfo.js";
import type { Form4972FilingInfo } from "../4972/filingInfo.js";
import type { Form5471FilingInfo } from "../5471/filingInfo.js";
import type { Form5713ScheduleCFilingInfo } from "../5713-schedule-c/filingInfo.js";
import type { Form8615FilingInfo } from "../8615/filingInfo.js";
import type { Form8621FilingInfo } from "../8621/filingInfo.js";
import type { Form8814FilingInfo } from "../8814/filingInfo.js";
import type { Form8863FilingInfo } from "../8863/filingInfo.js";
import type { Form8889FilingInfo } from "../8889/filingInfo.js";
import type { Form8915FFilingInfo } from "../8915-f/filingInfo.js";
import type { Form8919FilingInfo } from "../8919/filingInfo.js";
import type { Form8960FilingInfo } from "../8960/filingInfo.js";
import type { Form8978FilingInfo } from "../8978/filingInfo.js";
import type { Form965AFilingInfo } from "../965-a/filingInfo.js";
import type { Receipt } from "../passThrough/receipts.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import type { Schedule8812FilingInfo } from "../schedule-8812/filingInfo.js";
import type { ScheduleAFilingInfo } from "../schedule-a/filingInfo.js";
import type { ScheduleBFilingInfo } from "../schedule-b/filingInfo.js";
import type { RentalProperty, ScheduleEFilingInfo } from "../schedule-e/filingInfo.js";
import type { EicLineSlot } from "../schedule-eic/eicAnswers.js";
import type { ScheduleJFilingInfo } from "../schedule-j/filingInfo.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";

/*
 * The Dependents table reads Schedule 8812's `dependents` slot. Line 27a reads
 * its combat pay (Step 5 line 4), Schedule SE's Schedule C net profit
 * (Worksheet B line 2b), Schedule E's columns (Pub. 596 Worksheet 1) and the
 * EIC answers and counts. Line 12e reads Schedule A's increased standard
 * deduction mode. Line 1c reads Form 4137's tip income. Line 1g adds a
 * second Form 8919 (a spouse's) from its filers.
 * Line 1h reads Form 3903's excess reimbursement. Line 1a reads Form 2106's.
 * Lines 4b and 5b read Form 8915-F's totals. Line 4b reads Form 8889's holders (line 10).
 * Lines 3a–3c, 7a, 7b and 16 read Form 8814's totals. Line 16 reads Form 8615
 * and Form 4972's tax. Lines 3b and 16 read Form 8621's totals. Line 3b
 * reads Form 5471's copies (a gap for their dividends). Line 16
 * reads Form 8978's line 14 total, and Schedule J's answers (its line 23).
 * Line 29 reads Form 8863's figures to tell a gap from "no credit". Lines 17
 * and 18 read Form 1116's slots to tell a gap in the AMT from "no AMT".
 * Line 26 reads the estimated tax payments; lines 35a, 37 and 38 read Form 2210.
 * Line 31 reads Schedule 3's Part II slots and Form 4136's (schedule-3/partTwo.ts).
 * The main-home box reads Form 2555's qualifying days. The "Deceased" box reads
 * the dates of death (Form 1310's slot). Line 15 reads Schedule E's REMICs
 * (their excess inclusion, schedule-e/excessInclusion.ts). Line 1a reads the W-2
 * box 1 amounts that Schedule 1 lines 8t and 8u report instead (schedule-1/statedLines.ts).
 * The nonresident alien spouse box reads the couple's section 6013(g) or (h)
 * election (Form 8960's stated answer). Line 16 reads Forms 5471, 8992, 1118
 * and 8993 for the tax of a section 962 election (section962Tax.ts), through
 * Form 1116's slots, and Form 965-A's 2025 triggered liability ("965INC").
 */
export interface Form1040FilingInfo
  extends
    BaseFilingInfo,
    EicLineSlot,
    Pick<Form2106FilingInfo, "form2106Totals" | "form2106TotalsGap">,
    Pick<Form3903FilingInfo, "movingReimbursementExcess" | "movingTotalsGap">,
    Pick<
      Schedule8812FilingInfo,
      "dependents" | "w2NontaxableCombatPay" | "puertoRicoResidence" | "schedule8812EarnedIncome"
    >,
    Pick<ScheduleSEFilingInfo, "scheduleCNetProfit">,
    Pick<ScheduleAFilingInfo, "increasedStandardDeduction">,
    Pick<
      Form4137FilingInfo,
      "tipIncomeNotOnLine1a" | "employeeCashTips" | "tipsSubjectToMedicareTotal"
    >,
    Pick<Form8814FilingInfo, "form8814Totals">,
    Pick<Form8621FilingInfo, "form8621Totals">,
    Pick<Form5471FilingInfo, "form5471" | "form5471BoycottSubpartFGap">,
    Pick<Form5713ScheduleCFilingInfo, "icDiscBoycottDividendGap">,
    Pick<Form965AFilingInfo, "section965Triggered">,
    Pick<Form8978FilingInfo, "form8978">,
    Omit<Form8615FilingInfo, keyof BaseFilingInfo | "useItemizedDeductions">,
    Pick<Form8863FilingInfo, "form8863">,
    Pick<Form8919FilingInfo, "form8919Filers" | "uncollectedWagesTotal">,
    Pick<Form8915FFilingInfo, "form8915FReturn">,
    Pick<Form4972FilingInfo, "form4972Tax" | "form4972TaxGap">,
    Pick<Form2210FilingInfo, "estimatedTaxPaid" | "form2210" | "form2210Gap">,
    Pick<Form2555FilingInfo, "form2555Filers">,
    Pick<ScheduleJFilingInfo, "scheduleJ">,
    Pick<Form1310FilingInfo, "datesOfDeath">,
    Pick<ScheduleEFilingInfo, "remicResidualInterests">,
    Pick<Form8889FilingInfo, "hsaHolders">,
    Pick<Schedule1FilingInfo, "w2WagesOnScheduleOne" | "educatorExpenses">,
    Pick<Form8960FilingInfo, "nonresidentSpouseElection">,
    Pick<
      ScheduleBFilingInfo,
      "interestPayers" | "savingsBondExclusionGap" | "savingsBondExclusion"
    >,
    Form1116FilingInfo {
  /** Social Security with a traditional IRA contribution and a plan: Pub. 590-A figures line 6b (schedule-1/pub590a.ts). */
  pub590aWorksheets?: boolean;

  /** Every filer must answer. Undefined fills neither box, so the gap shows. */
  hasDigitalAssets?: boolean;
  /** Schedule E's resolver fills it (Pub. 596 Worksheet 1). */
  rentalProperties?: RentalProperty[];
  /** Line 1a: W-2 box 1, a statutory employee's W-2 left out (wageLines.ts). */
  w2WagesTotal?: Money;
  /** Line 1a waits: a W-2 has box 11 and its nonqualified plan answer is missing (wageLines.ts). */
  line1aWaits?: boolean;
  w2FederalWithholding?: Money;
  ordinaryDividends?: Money;
  qualifiedDividends?: Money;
  /** Lines 2a and 3b wait: a foreign-currency 1099-DIV lacks its rate date (investmentSlots.ts). */
  ordinaryDividendsWaits?: boolean;
  /** Lines 2a and 3b: why a foreign-currency 1099-DIV could not be converted (investmentSlots.ts). */
  ordinaryDividendsGap?: string;
  /** Line 25b. */
  form1099FederalWithholding?: Money;
  /** Line 25c: W-2G box 4 sum, not rounded. */
  w2gFederalWithholding?: Money;
  capitalGainDistributionsNoScheduleD?: Money;
  taxableInterestTotal?: Money;
  taxExemptInterestTotal?: Money;
  /** Lines 2a and 2b wait: a foreign-currency 1099-INT lacks its rate date, or a tax credit bond waits (investmentSlots.ts). */
  taxableInterestWaits?: boolean;
  /** Lines 2a and 2b: why a foreign-currency 1099-INT could not be converted (investmentSlots.ts). */
  taxableInterestGap?: string;
  /** Lines 2b, 3b and 3a: what the K-1s send there (passThrough/receipts.ts); undefined with no K-1. */
  passThroughInterest?: Receipt;
  passThroughOrdinaryDividends?: Receipt;
  passThroughQualifiedDividends?: Receipt;
  /** Line 2a: a K-1's tax-exempt interest (S corporation box 16 code A). */
  passThroughTaxExemptInterest?: Receipt;
  /** Lines 4a–4c. */
  iraDistributions?: IraLine;
  /** Line 1h: disability pensions before the minimum retirement age; undefined while an answer is missing. */
  disabilityPensionWages?: number;
  /** Line 1h: corrective distributions (1099-R code 8 from an employer plan). */
  correctiveDistributionWages?: number;
  /** Line 1h: excess elective deferrals not from Roth contributions (excessDeferrals.ts); undefined when none. */
  excessDeferralWages?: number;
  /** Line 1h waits: a disability pension's answer, or a taxable amount, is missing. */
  line1hWaits?: boolean;
  /** Line 1h: why it cannot be figured (a corrective distribution); undefined when it can. */
  line1hGap?: string;
  /** Lines 5a–5c. */
  pensionDistributions?: RetirementLine;
  /** Lines 5a and 5b: why a Form 4972 leaves them unfigured (federal/4972/line5.ts). */
  pensionDistributionsGap?: string;
  /** Line 6a. */
  socialSecurityBenefits?: Money;
  /** MFS: the line 6d box, and a $25,000 worksheet base instead of 0. */
  livedApartFromSpouseAllYear?: boolean;
  /** MFS or HOH: the page 1 box (lived apart the last 6 months of the year). */
  livedApartFromSpouseLastSixMonths?: boolean;
  /** MFS or HOH: the page 1 box (legally separated, not in the spouse's household at year end). */
  legallySeparatedApartAtYearEnd?: boolean;
  /** MFS: the line 12b box. */
  spouseItemizesSeparately?: boolean;
  /** Federal only. Form 540 has its own: a taxpayer can choose per jurisdiction. */
  refundFullOverpaymentFederal?: boolean;
  useItemizedDeductions?: boolean;
  /** HOH: the qualifying child released on Form 8332, who is not a dependent (federal/8332/headOfHousehold.ts). */
  hohChildNotDependentName?: string;
  /** The stated answers of the header, the elections and the signing area (answers.ts). */
  form1040Answers?: Form1040Answers;
}

/** Amounts stated for each person; the spouse's counts on a joint return only. */
export interface PerPerson {
  taxpayer?: number;
  spouse?: number;
}

/** The stated answers Form 1040 reads (facts/kinds/federalReturnAnswers.ts and the shared kinds). */
export interface Form1040Answers {
  filedPursuant91002?: boolean;
  combatZone?: string;
  otherNotation?: OtherNotationFactValue;
  foreignAddress?: ForeignAddressFactValue;
  presidentialCampaignTaxpayer?: boolean;
  presidentialCampaignSpouse?: boolean;
  /** Line 12a: someone can claim the person as a dependent (the shared answer, claimable/claimableAsDependent.ts). */
  claimableTaxpayer?: boolean;
  claimableSpouse?: boolean;
  /** A sign that someone could claim a person on the return, and no answer: lines 12a and 12e wait. */
  claimableWaits?: boolean;
  /** The keys asked while the answer waits (missingInputs). */
  claimableQuestion?: Record<string, undefined>;
  dualStatusAlien?: boolean;
  /** Line 12e waits for the dual-status answer: a nonresident alien for part of the year on a return that is neither single nor joint (answers.ts). */
  dualStatusAlienWaits?: boolean;
  /** Line 12d on a separate return: the spouse had no income, files no return and can't be claimed (SPOUSE_KEYS.noIncomeNoReturn). */
  separateSpouseNoIncome?: boolean;
  /** The answers lines 12c to 12e ask only when the return reaches them (answers.ts, deductionQuestions). */
  deductionQuestions?: Record<string, unknown>;
  householdEmployeeWages?: number;
  medicaidWaiverPayments?: number;
  /** Line 1i: the election, and W-2 box 12 code Q (Schedule 8812's sum). */
  combatPayElection?: boolean;
  nontaxableCombatPay?: number;
  qcd: PerPerson;
  /** The people with a 1099-R that shows box 7 code Y; their QCD is asked. */
  qcdCodedOwners: Array<"taxpayer" | "spouse">;
  psoPremiums: PerPerson;
  lumpSumElection?: boolean;
  formerSpouseSsn?: string;
  /** Line 16 box 3, "ECR". */
  educationCreditRecapture?: number;
  /** A Form 1098-T shows box 4, a refund of an earlier year's tuition: the recapture is asked. */
  priorYearTuitionRefund?: boolean;
  declineAdditionalChildTaxCredit?: boolean;
  appliedTo2026EstimatedTax?: number;
  /** Lines 35b–35d: the one stated refund account; two or more go on Form 8888. */
  refundAccount?: RefundDepositAccountFactValue;
  thirdPartyDesignee?: ThirdPartyDesigneeFactValue;
  ipPinTaxpayer?: string;
  ipPinSpouse?: string;
  preparer?: ReturnPreparerFactValue;
}

/** `taxable` is undefined while a row waits for an answer (pensionRows.ts, the Roth IRA answers). */
export interface RetirementLine {
  gross: number;
  taxable?: number;
  /** Why a row's taxable amount cannot be figured (the General Rule of Pub. 939). */
  taxableGap?: string;
  rollover: boolean;
}

/**
 * `taxable` leaves out a Form 8606 Part I filer's traditional IRA rows (line 4b
 * adds line 15c) and every filer's Roth conversions (line 4b adds line 18).
 */
export interface IraLine extends RetirementLine {
  /** People who file Form 8606 (0, 1 or 2). */
  form8606Filers: number;
  /** The one filer's traditional distributions or conversion go through Form 8606 Part I (line 15c). */
  form8606PartI: boolean;
  /** Why Form 8606 line 1, and so line 15c, is not figured (8606 resolveInfo worksheetLine1). */
  form8606Line1Gap?: string;
  /**
   * Two filers: what both Forms 8606 add (lines 15c and 18, 8606 lines.ts
   * line4bPart), a gap, or undefined while a line waits. Only the first copy is evaluated.
   */
  form8606BothFilers?: { amount: number } | { gap: string };
  /** Each Form 8606 Part I filer's code Y rows' box 1, which Form 8606 line 7 leaves out (retirementSlots.ts). */
  qcdRowsOffForm8606?: PerPerson;
}
