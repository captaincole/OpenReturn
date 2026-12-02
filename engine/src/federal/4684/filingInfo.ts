import type {
  BusinessCasualtyEventFact,
  CasualtyEventFact,
  PonziTheftFact,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { CasualtyCapitalGains } from "./capitalGains.js";
import type { SectionBTotals } from "./partII.js";
import type { SectionDLines } from "./sectionD.js";

export interface Form4684FilingInfo extends BaseFilingInfo {
  /** One Form 4684 per casualty or theft event, in the order recorded. */
  casualtyEvents?: CasualtyEventFact[];
  /** Section B: one Part I per business or income-producing casualty, after the Section C losses. */
  businessCasualtyEvents?: BusinessCasualtyEventFact[];
  /** Section C: one per Ponzi-type scheme; scheme n prints on copy n with its Part I. */
  ponziThefts?: PonziTheftFact[];
  /** Section B Parts I (Section C losses first) and Part II; undefined when the form does not file or has none. */
  form4684SectionB?: SectionBTotals;
  /** Section D, Part I; undefined with no election or while a date is missing. */
  form4684SectionD?: SectionDLines;
  /** Why Section D cannot be filled (an election on an event not marked as a federally declared disaster). */
  form4684SectionDGap?: string;
  /** Line 15's net gain as Schedule D lines 4 and 11 take it. */
  form4684CapitalGains?: CasualtyCapitalGains;
  /** The copy being filled: 0 for the first, which also carries lines 13–18, Part II and Section D. */
  form4684CopyIndex?: number;
}
