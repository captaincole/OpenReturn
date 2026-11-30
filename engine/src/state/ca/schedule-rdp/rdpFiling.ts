/*
 * An RDP filing on the California returns. The worksheet gives Form 540 its
 * line 13 (and Schedule CA (540) its column A), but a California return of
 * registered domestic partners also needs the other partner's California
 * amounts (state wages, Schedule CA adjustments, itemized deductions,
 * withholding, payments and credits), which the engine does not hold. A
 * California form that reaches such a filing names that gap on each line it
 * cannot fill, so no line prints this filing's amounts alone as the couple's
 * (QUESTIONS.md, "Proposals for a discussion").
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
