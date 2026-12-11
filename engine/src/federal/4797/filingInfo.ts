import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Section1250Property } from "../../worksheets/unrecapturedSection1250.js";
import type { Form4797Activities } from "./activities.js";
import type { Form4797Lines } from "./lines.js";
import type { PassiveLimit } from "./passiveLimit.js";

export interface Form4797FilingInfo extends BaseFilingInfo {
  /* The figured form; undefined with no sale or recapture fact, or with a gap. */
  form4797?: Form4797Lines;
  /* Why no line of the form can be figured (a malformed fact, a sale with no price). */
  form4797Gap?: string;
  /*
   * Why lines 7–12, 17 and 18b and what they send on (Schedule D line 11,
   * Schedule 1 line 4) are a gap: a K-1 section 1231 item, or a Form 6252 or
   * Form 8824 amount the engine cannot carry.
   */
  form4797SummaryGap?: string;
  /* Why lines 3 and 14 (Form 4684 Section B) are a gap; the summary gap holds lines 7–18b too. */
  form4797CasualtyGap?: string;
  /* Why lines 5 and 16 (Form 8824) are a gap. */
  form4797ExchangeGap?: string;
  /* Why a Form 6252 amount for line 4, 10 or 15 is not known (a sale's gap); the summary is a gap too. */
  form4797InstallmentGaps?: { line4?: string; line10?: string; line15?: string };
  /* Which copy this render prints (renderCopies sets it; copies.ts); absent means the first. */
  form4797CopyIndex?: number;
  /* Why a Part IV column's line 35 cannot reach its schedule. */
  form4797PartIVGap?: { section179?: string; section280f?: string };
  /*
   * Why the return's income leaves out part of line 35 (a recapture that reaches
   * no schedule, or a production-of-income part): Schedule 1 line 4 is a gap.
   */
  form4797IncomeGap?: string;
  /* Line 35 of each employee's car (Form 2106), for Schedule 1 line 8z (employeeVehicle.ts); undefined with none. */
  form4797EmployeeRecapture?: number;
  /* The section 1250 properties of Part III, for the Unrecaptured Section 1250 Gain Worksheet lines 1–3. */
  form4797Section1250?: Section1250Property[];
  /*
   * A passive rental's loss on line 2 or 10 while Form 8582 files: the rows and
   * lines 7–18b take Form 8582's allowed loss at evaluation (passiveLimit.ts),
   * reading Form 8582's activities from the return's info (Schedule E's
   * properties and K-1 rows), as Schedule E line 22 does. form4797 keeps every
   * loss in full: Form 8582 Parts IV and V and the filing decisions read it.
   */
  form4797PassiveLimit?: PassiveLimit;
  /* The amounts of each activity that sold property, for QBI and Form 8960 line 5b; undefined when the form does not file. */
  form4797Activities?: Form4797Activities;
}
