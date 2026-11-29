/*
 * Schedule R-2, Sales and General Questionnaire: the taxpayer's stated answers
 * (facts/kinds/caApportioningBusiness.ts). "Individuals complete only
 * Schedules R-1, R-2, and lines 17, 18a, and 18b" (ca-100-sched-r-inst-2025::sec::b-individuals::b01).
 * An explanation prints only with the answer the form asks to explain.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { CaApportionmentQuestionnaire } from "../../../facts/index.js";
import type { ScheduleRCaFilingInfo } from "./filingInfo.js";
import { businessOf, type Bindings } from "./scheduleR1.js";
import type { ScheduleRCa } from "./types.js";

type Rule = (form: FormAccessor<ScheduleRCa>, info: ScheduleRCaFilingInfo) => unknown;
type Answer = keyof CaApportionmentQuestionnaire;

const answers = (info: ScheduleRCaFilingInfo) => businessOf(info)?.value.questionnaire;

const box =
  (answer: Answer): Rule =>
  (_, info) => {
    const value = answers(info)?.[answer];
    if (typeof value !== "boolean") return undefined;
    return value ? "yes" : "no";
  };

/* The explanation, when the answer is `when` (the form: "If 'No,' explain" or "If 'Yes,' ..."). */
const explanation =
  (answer: Answer, when: boolean, text: Answer): Rule =>
  (_, info) => {
    const questionnaire = answers(info);
    const said = questionnaire?.[text];
    return questionnaire?.[answer] === when && typeof said === "string" ? said : undefined;
  };

const textOf =
  (answer: Answer): Rule =>
  (_, info) => {
    const value = answers(info)?.[answer];
    return typeof value === "string" ? value : undefined;
  };

/*
 * Line 7's first line has room for about 40 characters after the question;
 * the rest goes on the line below, at a space.
 */
const FIRST_LINE_CHARACTERS = 40;
function splitAtSpace(text: string): [string, string | undefined] {
  if (text.length <= FIRST_LINE_CHARACTERS) return [text, undefined];
  const space = text.lastIndexOf(" ", FIRST_LINE_CHARACTERS);
  const cut = space > 0 ? space : FIRST_LINE_CHARACTERS;
  return [text.slice(0, cut), text.slice(cut).trim() || undefined];
}
const methodChange =
  (part: 0 | 1): Rule =>
  (form, info) => {
    const text = explanation(
      "apportionmentMethodChanged",
      true,
      "methodChangeExplanation",
    )(form, info);
    return typeof text === "string" ? splitAtSpace(text)[part] : undefined;
  };

/* Line 5b is asked after a "Yes" on line 5a (ca-100-sched-r-inst-2025::sec::line-5b::b01). */
const afterApproximation =
  (rule: Rule): Rule =>
  (form, info) =>
    answers(info)?.reasonableApproximationUsed === true ? rule(form, info) : undefined;

/* A box at the end of a question line with room for a word: the text goes on the full line below it. */
const blank: Rule = () => undefined;

export const SCHEDULE_R2 = {
  "3.r2.1_california_business_activities": textOf("californiaActivities"),
  "3.r2.2_joint_ventures_partnerships_llcs": blank,
  "3.r2.2_joint_ventures_continued": textOf("jointVentures"),
  "3.r2.3_us_government_sales_included": box("usGovernmentSalesIncluded"),
  "3.r2.3_us_government_sales_explanation": explanation(
    "usGovernmentSalesIncluded",
    false,
    "usGovernmentExplanation",
  ),
  "3.r2.4_sales_to_untaxed_states_included": box("untaxedStateSalesIncluded"),
  "3.r2.4_untaxed_states_explanation": explanation(
    "untaxedStateSalesIncluded",
    false,
    "untaxedStatesExplanation",
  ),
  "3.r2.5a_reasonable_approximation_used": box("reasonableApproximationUsed"),
  "3.r2.5a_reasonable_approximation_description": explanation(
    "reasonableApproximationUsed",
    true,
    "approximationDescription",
  ),
  "3.r2.5b_approximation_method_changed": afterApproximation(box("approximationMethodChanged")),
  "3.r2.5b_new_method_description": afterApproximation(
    explanation("approximationMethodChanged", true, "newMethodDescription"),
  ),
  "3.r2.6_items_treated_consistently": box("itemsTreatedConsistently"),
  "3.r2.6_consistency_explanation": explanation(
    "itemsTreatedConsistently",
    false,
    "consistencyExplanation",
  ),
  "3.r2.7_apportionment_method_changed": box("apportionmentMethodChanged"),
  "3.r2.7_method_change_explanation": methodChange(0),
  "3.r2.7_method_change_explanation_continued": methodChange(1),
  "3.r2.8_california_destination_sales_included": box("californiaDestinationSalesIncluded"),
  "3.r2.8_immune_sales_explanation": blank,
  "3.r2.8_immune_sales_explanation_continued": explanation(
    "californiaDestinationSalesIncluded",
    false,
    "immuneSalesExplanation",
  ),
  "3.r2.9_ultimate_destination_sales_included": box("ultimateDestinationSalesIncluded"),
  "3.r2.9_ultimate_destination_explanation": explanation(
    "ultimateDestinationSalesIncluded",
    false,
    "ultimateDestinationExplanation",
  ),
} as Bindings;
