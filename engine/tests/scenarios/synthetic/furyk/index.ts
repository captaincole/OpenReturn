/*
 * A made-up single taxpayer in Nevada (README.md): a partner who received
 * property from two partnerships in 2025. The orchard partnership's March
 * distribution is not a liquidation, and the property's basis is limited to
 * his basis left after the cash (a decrease, section 732(a)(2)); the timber
 * partnership's October distribution liquidates his whole interest, and the
 * property takes all of his basis (an increase, section 732(b)). Two Forms
 * 7217, and both K-1s' income on Schedule E. Federal only. UNVERIFIED: no
 * answer key; the expected values are engine output checked by hand, so a
 * failure means "the engine changed".
 */

import { lockedGoldenPath } from "../../../helpers/scenarioPdfName.js";
import type { Scenario } from "../../../types.js";
import { furykDecisions } from "./decisions.js";
import { furykExpected } from "./expected.js";
import { FURYK_TAX_YEAR, FURYK_USER_ID, furykFacts } from "./facts.js";

const FORM_IDS = ["form-7217", "schedule-e", "schedule-1", "form-1040"];

export const furykScenario: Scenario = {
  name: "furyk",
  description:
    "Single NV filer: property distributed by two partnerships; a non-liquidating distribution limited by his basis (a decrease) and a liquidating one (an increase); Form 7217 in two copies; the K-1s' income on Schedule E.",
  verification: "unverified",
  taxYear: FURYK_TAX_YEAR,
  userId: FURYK_USER_ID,
  facts: furykFacts,
  decisions: furykDecisions,
  forms: FORM_IDS.map((formId) => ({
    formId,
    expected: furykExpected(formId),
    goldenPdfPath: lockedGoldenPath("furyk", formId),
  })),
};
