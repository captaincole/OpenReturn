/*
 * Foreign source income on the return that no foreign tax source holds and no
 * qualified payee statement shows: a controlled foreign corporation's
 * inclusions. The election to claim the credit without Form 1116 needs "All
 * of your foreign source gross income" passive and on a qualified payee
 * statement (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b01;
 * usc-26-2025::sec::s904::j-2). A section 951(a) inclusion (Form 5471
 * Schedule I) and a GILTI inclusion (Form 8992, section 951A category income)
 * are foreign source income that the shareholder reports from its own forms.
 * A PFIC's distributions are a source of their own (sources.ts).
 */

import type { ResolverInputs } from "../../resolverInputs.js";
import { form5471Section951aInclusion } from "../5471/receivers.js";
import { resolve5471Info } from "../5471/resolveInfo.js";
import { form8992Gilti } from "../8992/receivers.js";
import { resolve8992Info } from "../8992/resolveInfo.js";

/* An inclusion above 0, or one that waits or cannot be figured: the election cannot be shown to apply. */
const someIncome = (amount: number | object | string) => typeof amount !== "number" || amount > 0;

export function cfcInclusionOnReturn(inputs: ResolverInputs): boolean {
  // The Form 5471 copies and a CFC's boycott income (Schedule C (Form 5713), federal/5471/boycottIncome.ts).
  const section951a = form5471Section951aInclusion(resolve5471Info(inputs));
  return someIncome(section951a) || someIncome(form8992Gilti(resolve8992Info(inputs)));
}
