import type { NonresidentSpouseElection } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form4797FilingInfo } from "../4797/filingInfo.js";
import type { Form5471FilingInfo } from "../5471/filingInfo.js";
import type { Form6252FilingInfo } from "../6252/filingInfo.js";
import type { Form8621FilingInfo } from "../8621/filingInfo.js";
import type { Form8814FilingInfo } from "../8814/filingInfo.js";
import type { Form8992FilingInfo } from "../8992/filingInfo.js";
import type { Receipt } from "../passThrough/receipts.js";
import type { RentalProperty } from "../schedule-e/filingInfo.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import type { TradingBusiness } from "./traders.js";

/* Line 7 reads Form 8814's totals; lines 5b and 6 read Form 8621's; line 5b reads Form 4797's activities and Form 6252's sales. */
export interface Form8960FilingInfo
  extends
    BaseFilingInfo,
    Pick<Form8814FilingInfo, "form8814Totals">,
    Pick<Form8621FilingInfo, "form8621Totals">,
    Pick<Form4797FilingInfo, "form4797Activities">,
    Pick<Form6252FilingInfo, "form6252Totals">,
    Pick<Form5471FilingInfo, "form5471" | "form5471BoycottSubpartF">,
    Pick<Form8992FilingInfo, "form8992Figures" | "form8992Gap">,
    Pick<ScheduleSEFilingInfo, "scheduleSEPeople"> {
  /** Some Schedule C business has line G "Yes" (materially participated): line 4b takes its income out. */
  scheduleCNonpassive?: boolean;
  /** Line 4b: line 31 of the businesses without line G "Yes", which Schedule 1 line 3 holds and NII keeps; undefined while one is blank. */
  passiveScheduleCProfit?: number;
  /** Line 5b: the fact keys of the Schedule C businesses with line G "Yes" that do not trade financial instruments (line5b.ts). */
  nonpassiveBusinessKeys?: string[];
  /** Lines 4b and 10: the Schedule C businesses of trading in financial instruments with line G "Yes" (traders.ts). */
  tradingBusinesses?: TradingBusiness[];
  /** Line 5b: a capital loss carried into 2025 (worksheet line 2(h) is not known). */
  capitalLossCarriedIn?: boolean;
  /** Line 4b: the Schedule E Part I properties, when Schedule E files. */
  rentalProperties?: RentalProperty[];
  /** Line 9b: the part of the deducted Schedule A state and local taxes (line 5e, after the cap) allocated to NII (the taxpayer's answer). */
  stateLocalTaxAllocableToInvestmentIncome?: number;
  /** Line 10: additional deductions or modifications properly allocable to NII (the taxpayer's answer). */
  additionalModifications?: number;
  /** Line 4b: the K-1 trade or business items on Schedule E Part II (the schedule_e_part_ii route). */
  passThroughBusiness?: Receipt;
  /** Lines 7 and 13: each K-1's net investment income adjustment (Schedule K-1 (Form 1041) box 14 code H). */
  passThroughNetInvestmentAdjustment?: Receipt;
  /** Line 3: the 1099-R box 2a amounts with code D in box 7, or "undetermined" when one leaves box 2a blank (box 2b). */
  nonqualifiedAnnuities?: number[] | "undetermined";
  /** Line 5c: the Lines 5a–5d Worksheet line 3(d) the taxpayer states. */
  partnershipDispositionAdjustment?: number;
  /** Line 5b: the gain on employer securities attributable to NUA (worksheet line 2(e)), as stated. */
  nuaGain?: number;
  /** Line 7: the other modifications the taxpayer states. */
  otherModifications?: number;
  /** Line 13: the MAGI change a trust indicated for a negative box 14 code H amount. */
  trustMagiAdjustment?: number;
  /** Lines 6 and 13: the part of QEF distributions out of section 1293(a) inclusions of earlier years after 2012 (pficMagi.ts). */
  qefEarlierInclusionDistributions?: number;
  /** Line 9c: the allowed miscellaneous investment expenses the taxpayer states. */
  allowedMiscInvestmentExpenses?: number;
  /** The section 1.1411-10(g) box: the election stated for the CFC stock on this return. */
  cfcSection1411gElection?: boolean;
  /** The section 6013(g) or (h) box: the couple's election, on a joint return only. */
  nonresidentSpouseElection?: NonresidentSpouseElection;
  /** Whether the couple applies that election for the NIIT; undefined while not stated. */
  jointElectionAppliedForNiit?: boolean;
}
