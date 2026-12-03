/*
 * Form 8889 line 13 also takes the prior-year excess that this year's room
 * absorbs: "Also include on your 2025 Form 8889, line 13, the smaller of:
 * Form 5329, line 43; or The excess, if any, of Form 5329, line 42, over Form
 * 5329, line 44" (irs-5329-inst-2025::sec::line-43::b01). Each spouse's Form
 * 8889 takes it from that spouse's own Form 5329 Part VII (5329/accounts.ts),
 * read by owner, not by the evaluated copy; Schedule 1 line 13 adds them all.
 */

import type { HsaOwner } from "../../facts/index.js";
import { sumWhenAllKnown, type LineAmount } from "../../lineAmount.js";
import type { Unsupported } from "../../types.js";
import { absorbedIntoDeduction } from "../5329/excessParts.js";
import type { Form5329FilingInfo } from "../5329/filingInfo.js";
import type { Form8889FilingInfo } from "./filingInfo.js";
import { files8889, form8889Lines, holderOfCopy, linesOfCopy } from "./results.js";

type Info = Form8889FilingInfo & Pick<Form5329FilingInfo, "form5329Filers">;

const LINE_13 = "0.line.13_hsa_deduction";

/* The prior-year excess the person's 2025 room absorbs (0 with no Form 5329 Part VII). */
export function absorbedPriorExcess(info: Info, owner: HsaOwner): number {
  const part = info.form5329Filers?.find((filer) => filer.owner === owner)?.accounts.partVII;
  return part?.kind === "lines" ? absorbedIntoDeduction(part.lines) : 0;
}

/* Line 13 of the copy being evaluated, with the holder's absorbed excess. */
export function line13OfCopy(info: Info): number | Unsupported | undefined {
  const line13 = linesOfCopy(info)[LINE_13];
  const holder = holderOfCopy(info);
  if (typeof line13 !== "number" || holder === undefined) return line13;
  return line13 + absorbedPriorExcess(info, holder.owner);
}

/*
 * Schedule 1 line 13: line 13 of every Form 8889, each with its holder's
 * absorbed excess. A copy's line 13 waits only for an answer its form asks,
 * so the total waits with it rather than add it as 0.
 */
export function line13OverCopies(info: Info): LineAmount {
  if (!files8889(info)) return 0;
  const copies = (info.hsaHolders ?? []).map((holder) => {
    const line13 = form8889Lines(info, holder)[LINE_13];
    return typeof line13 === "number" ? line13 + absorbedPriorExcess(info, holder.owner) : line13;
  });
  return sumWhenAllKnown(...copies);
}
