/*
 * What other forms read from Form 8866. Schedule 2 line 17n: "For taxpayers
 * other than partnerships and S corporations, include any interest due in the
 * appropriate line on your return (for example, 2025 Schedule 2 (Form 1040),
 * Part II, line 17n ...)" (irs-8866-inst-2025::sec::change-of-taxpayer::b02):
 * line 10. "Enter any look-back interest under section 167(g) or 460(b). See
 * Form 8697 or 8866" (irs-1040-inst-2025::sec::line-17n::b01), so the line adds
 * both forms. Interest to be refunded is claimed on the form itself, filed
 * separately (::interest-to-be-refunded-to-you::b01), so it adds nothing. Form
 * 8697 is treated the same way (federal/8697/results.ts).
 */

import { sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8697FilingInfo } from "../8697/filingInfo.js";
import { lookBackInterestForSchedule2, NO_LOOK_BACK_FORM } from "../8697/results.js";
import type { Form8866FilingInfo } from "./filingInfo.js";

type Received = number | Unsupported | undefined;

const isUnsupported = (value: Received): value is Unsupported =>
  typeof value === "object" && value.unsupported === true;

/* Form 8866 line 10; blank while the form waits for its fact or owes none. */
export function incomeForecastInterestForSchedule2(info: Form8866FilingInfo): Received {
  const plan = info.form8866;
  if (plan === undefined) return undefined;
  if (plan.gap !== undefined) return unsupported(plan.gap);
  if (plan.interestGap !== undefined) return unsupported(plan.interestGap);
  return plan.totals?.net.owed;
}

/*
 * Schedule 2 line 17n: Form 8697's net interest owed plus Form 8866's. With
 * neither form filing it keeps the reason it had (QUESTIONS.md, item 9); with
 * Form 8697 alone it is exactly Form 8697's amount, as before. Waits (blank)
 * while either filing form still awaits its look-back fact, rather than
 * committing the other form's amount alone.
 */
export function line17nFromLookBackForms(info: Form8697FilingInfo & Form8866FilingInfo): Received {
  const contracts = info.mustFile?.["form-8697"]?.value === true;
  const forecast = info.mustFile?.["form-8866"]?.value === true;
  if (!contracts && !forecast) return unsupported(NO_LOOK_BACK_FORM);
  const fromContracts = contracts ? lookBackInterestForSchedule2(info) : undefined;
  const fromForecast = forecast ? incomeForecastInterestForSchedule2(info) : undefined;
  if (isUnsupported(fromContracts)) return fromContracts;
  if (isUnsupported(fromForecast)) return fromForecast;
  if ((contracts && info.form8697 === undefined) || (forecast && info.form8866 === undefined))
    return undefined;
  if (fromContracts === undefined && fromForecast === undefined) return undefined;
  return sum(fromContracts, fromForecast);
}
