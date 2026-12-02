/*
 * Form 540 Side 4: the voluntary contributions, codes 400 to 449, and line
 * 110. "You can make voluntary contributions to the funds listed on Side 4"
 * (ca-540-inst-2025::sec::contributions::b01). Each amount is the
 * taxpayer's stated choice (facts/kinds/caContributions.ts), whole dollars.
 */

import { CA_CONTRIBUTION_CODES, type CaContributionCode } from "../../../facts/index.js";
import { roundDollars, sumOrBlank } from "../../../money.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Form } from "./form540Binding.js";

/* The amount given to one fund; blank with none. */
const amountFor = (info: Form540FilingInfo, code: CaContributionCode): number | undefined => {
  const amount = roundDollars(info.form540Answers?.contributions[code]);
  return amount !== undefined && amount > 0 ? amount : undefined;
};

/* Code 400 to 449: the stated amount for that fund. */
export const contribution =
  (code: CaContributionCode) =>
  (_: Form540Form, info: Form540FilingInfo): number | undefined =>
    amountFor(info, code);

/* Line 110: "Add amounts in code 400 through code 449" (ca-540-inst-2025::sec::line-110-total-contributions::b01); blank with none. */
export const line110TotalContributions = (
  _: Form540Form,
  info: Form540FilingInfo,
): number | undefined => sumOrBlank(...CA_CONTRIBUTION_CODES.map((code) => amountFor(info, code)));
