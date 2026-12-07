/*
 * Part I's boxes: "Please check the appropriate box for the credit(s) and/or
 * HOH filing status claimed on the return"
 * (irs-8867-face-2025::sec::face-part-i::b01). Each box reads the return as it
 * figures the benefit: true when the return claims it, false when it does
 * not, blank while the benefit still waits, and the benefit's gap when the
 * engine cannot figure it (or behindGap via gapsOnRead). The engine takes the
 * form off the return when no box ends up checked (filesOnlyWithAmountOn).
 * Line 7a reads whether Form 8862 stays on the return, by its own line 2 boxes.
 */

import type { FormAccessor } from "../../defineForm.js";
import { aotcBox, aotcClaim, ctcBox, ctcClaim, eicBox, eicClaim } from "../8862/claims.js";
import type { Form8867FilingInfo } from "./filingInfo.js";
import { claimsOnlyHoh, type Claim, type Claims } from "./lines.js";

type Lines = FormAccessor<object>;

const files = (info: Form8867FilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

export { aotcClaim, ctcClaim, eicClaim };

/* The HOH box: the return's filing status; blank while it is not decided. */
export const hohClaim = (info: Form8867FilingInfo): Claim =>
  info.filingStatus === undefined ? undefined : info.filingStatus === "head_of_household";

const CLAIM_OF: Record<keyof Claims, (form: Lines, info: Form8867FilingInfo) => Claim> = {
  eic: eicClaim,
  ctc: ctcClaim,
  aotc: aotcClaim,
  hoh: (_form, info) => hohClaim(info),
};

/* One benefit's box. */
export const claimOf = (which: keyof Claims, form: Lines, info: Form8867FilingInfo): Claim =>
  CLAIM_OF[which](form, info);

/* All four boxes. */
export const claimsOf = (form: Lines, info: Form8867FilingInfo): Claims => ({
  eic: eicClaim(form, info),
  ctc: ctcClaim(form, info),
  aotc: aotcClaim(form, info),
  hoh: hohClaim(info),
});

/*
 * Head of household alone: settles to false without reading credit lines when
 * filing status is not HOH, and checks EIC and AOTC before CTC so a Schedule
 * 8812 line 18a behindGap cannot mask a settled false via gapsOnRead.
 */
export function onlyHohClaim(form: Lines, info: Form8867FilingInfo): Claim {
  const hoh = hohClaim(info);
  if (hoh === false) return false;
  const eic = eicClaim(form, info);
  if (eic === true) return false;
  const aotc = aotcClaim(form, info);
  if (aotc === true) return false;
  const ctc = ctcClaim(form, info);
  return claimsOnlyHoh({ eic, ctc, aotc, hoh });
}

/*
 * Form 8862 is attached when it files and a line 2 box is checked: the same
 * test that keeps it on the return (its filesOnlyWithAmountOn). Checks EIC
 * and AOTC before CTC and returns true on the first checked box so a ctcBox
 * behindGap read of Schedule 8812 line 27 does not mask another credit's box
 * via gapsOnRead. A box that waits keeps the answer open; a box's gap is
 * this line's gap (or behindGap via gapsOnRead).
 */
export function form8862Attached(form: Lines, info: Form8867FilingInfo): Claim {
  if (!files(info, "form-8862")) return false;
  const boxes: Claim[] = [];
  for (const box of [eicBox, aotcBox, ctcBox]) {
    const result = box(form, info);
    if (result === true) return true;
    boxes.push(result);
  }
  const gap = boxes.find((box) => typeof box === "object" && box !== null);
  if (gap !== undefined) return gap;
  return boxes.includes(undefined) ? undefined : false;
}
