import type {
  DependentCredit,
  DependentFactValue,
  PuertoRicoResidence,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Money } from "../../money.js";
import type { Form8396FilingInfo } from "../8396/filingInfo.js";
import type { RentalProperty } from "../schedule-e/filingInfo.js";
import type { EicLineSlot } from "../schedule-eic/eicAnswers.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import type { Schedule8812EarnedIncomeParts } from "./earnedIncome.js";
import type { RrtaInfo } from "./rrta.js";

/*
 * One dependent with every derived Dependents-table answer decided in one
 * place (the Schedule 8812 resolver): undefined while an answer is missing.
 */
export interface DependentRow {
  factKey: string;
  dependent: DependentFactValue;
  /** Row (5)(a): lived with the taxpayer more than half the year. */
  livedWithYouOverHalfYear: boolean | undefined;
  /** Row (5)(b): and in the U.S., a sub-question of (a). */
  livedWithYouInUs: boolean | undefined;
  /** Row (7): the credit box. */
  credit: DependentCredit | undefined;
}

/* Line 24 reads Form 1040 line 27a's outcome: the EIC slot, Schedule SE's net profit and Schedule E's columns. */
/* MANUAL EDIT: line 13 reads Form 8396's gap, which needs the certificate. */
export interface Schedule8812FilingInfo
  extends
    BaseFilingInfo,
    EicLineSlot,
    RrtaInfo,
    Pick<ScheduleSEFilingInfo, "scheduleCNetProfit">,
    Pick<Form8396FilingInfo, "mortgageCreditCertificate"> {
  /** Schedule E's resolver fills it (Pub. 596 Worksheet 1). */
  rentalProperties?: RentalProperty[];
  /** Every dependent claimed on the return, in the order recorded (not a child released on Form 8332). */
  dependents?: DependentRow[];
  /** Line 4: dependents whose row (7) "Child tax credit" box is checked. */
  childTaxCreditCount?: number;
  /** Line 6: dependents whose row (7) "Credit for other dependents" box is checked. */
  otherDependentCount?: number;
  /** Line 18b: W-2 box 12 code Q on every W-2; undefined when no W-2 has one. */
  w2NontaxableCombatPay?: Money;
  /** Line 21: W-2 box 4 (social security tax withheld) on every W-2. */
  w2SocialSecurityTaxWithheld?: Money;
  /** Line 21: W-2 box 6 (Medicare tax withheld) on every W-2. */
  schedule8812MedicareTaxWithheld?: Money;
  /** Lines 2a, 20 Next and 21: a bona fide resident of Puerto Rico; undefined without one. */
  puertoRicoResidence?: PuertoRicoResidence;
  /** Line 18a: Earned Income Worksheet lines 2a–2c from facts (earnedIncome.ts). */
  schedule8812EarnedIncome?: Schedule8812EarnedIncomeParts;
}
