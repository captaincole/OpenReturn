/*
 * An RDP filing on the California returns. The worksheet gives Form 540 its
 * line 13 (and Schedule CA (540) its column A); the other partner's stated
 * California amounts (facts/kinds/caRdpPartnerCalifornia.ts) give Form 540
 * and Schedule CA the rest of a joint return (partnerCalifornia.ts). Every
 * other California form that figures an amount figures it from this filing's
 * facts alone, so it names a gap on each line it cannot fill, and no line
 * prints this filing's amounts alone as the couple's.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { unsupported } from "../../../types.js";

/* The worksheet files on this return. */
export const filesScheduleRdp = (info: BaseFilingInfo): boolean =>
  info.mustFile?.["schedule-rdp"]?.value === true;

/* The worksheet files, or the California filing status is not the federal one. */
export const isRdpFiling = (info: BaseFilingInfo): boolean =>
  filesScheduleRdp(info) ||
  (info.californiaFilingStatus !== undefined &&
    info.filingStatus !== undefined &&
    info.californiaFilingStatus !== info.filingStatus);

type AnyBinding = (form: FormAccessor<never>, info: never) => unknown;

/*
 * The bindings of a form, each a named gap on an RDP filing unless `keeps`
 * keeps it. On every other return each binding is unchanged.
 */
export function withRdpFilingGaps<TBindings extends object>(
  bindings: TBindings,
  keeps: (key: string, info: BaseFilingInfo) => boolean,
  reason: (key: string, info: BaseFilingInfo) => string,
): TBindings {
  return Object.fromEntries(
    Object.entries(bindings).map(([key, bind]) => [
      key,
      !bind
        ? bind
        : (form: FormAccessor<never>, info: BaseFilingInfo) =>
            isRdpFiling(info) && !keeps(key, info)
              ? unsupported(reason(key, info))
              : (bind as AnyBinding)(form, info as never),
    ]),
  ) as TBindings;
}

/* A form that the engine does not fill for an RDP filing at all. */
export const keepsNothing = (): boolean => false;

/*
 * Form 540NR and Schedule CA (540NR): the worksheet's line 27 goes to Form
 * 540NR line 13 too (ftb-pub-737-2025::sec::line-27-total::b01), but a
 * nonresident or part-year RDP filing also needs the other partner's
 * California-source amounts.
 */
export const RDP_ON_FORM_540NR =
  "An RDP filing on Form 540NR (a nonresident or part-year resident couple): Schedule RDP line 27 and the other partner's California and California-source amounts are not carried to Form 540NR or Schedule CA (540NR) yet.";

/* Form 540 2EZ adds both partners' wages, interest and withholding, and the engine has only this filing's. */
export const RDP_ON_FORM_540_2EZ =
  "An RDP filing on Form 540 2EZ: the form adds both partners' income and withholding, and the engine holds only this filing's federal return and documents; file Form 540 with Schedule RDP.";

/* Every binding a named gap on an RDP filing. */
export const gapsOnRdpFiling = <TBindings extends object>(
  bindings: TBindings,
  reason: string,
): TBindings => withRdpFilingGaps(bindings, keepsNothing, () => reason);

/*
 * Every other California form that figures income, deductions, credits,
 * payments or tax: each amount would be this filing's alone, and the couple's
 * return needs both partners' (QUESTIONS.md, "Pattern change", proposal 2).
 */
export const RDP_PARTNER_CALIFORNIA_AMOUNTS =
  "An RDP filing: a registered domestic partners' California return needs the other partner's California amounts on this form, which the engine does not hold.";

/* The parts of a form that name the people on the return, not an amount. */
const IDENTITY_PARTS = new Set(["header", "signing"]);

/* "0.header.ssn" and "header.ssn" are header fields; "0.line.1" is not. */
const isIdentityField = (key: string): boolean =>
  key
    .split(".")
    .slice(0, 2)
    .some((part) => IDENTITY_PARTS.has(part));

/* The forms wrapped with withRdpPartnerGaps, by form id: each adds itself when it registers. */
const PARTNER_GAP_FORMS = new Set<string>();

/*
 * A California form's bindings on an RDP filing: the header and signing
 * fields stay, every other field is a named gap. On every other return each
 * binding is unchanged. The form's id joins the list that Form 540 and
 * Schedule CA (540) check (partnerGapFormsFiling).
 */
export function withRdpPartnerGaps<TBindings extends object>(
  formId: string,
  bindings: TBindings,
): TBindings {
  PARTNER_GAP_FORMS.add(formId);
  return withRdpFilingGaps(bindings, isIdentityField, () => RDP_PARTNER_CALIFORNIA_AMOUNTS);
}

/*
 * The forms with the partner gap that file on this return. Their amounts are
 * gaps on an RDP filing, and a form that reads one would see a blank, so Form
 * 540 and Schedule CA (540) name them instead of printing a total without them.
 */
export const partnerGapFormsFiling = (info: BaseFilingInfo): string[] =>
  [...PARTNER_GAP_FORMS].filter((formId) => info.mustFile?.[formId]?.value === true).sort();
