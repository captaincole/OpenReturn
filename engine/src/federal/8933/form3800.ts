/*
 * Form 8933's credit as Form 3800 sources: line 9, "All others, report this
 * amount on Form 3800, Part III, line 1x" (irs-8933-face-2025::sec::face-part-iii-2::b03).
 * Each facility copy is one source, with its transfer or elective payment
 * election ("you must complete a pre-filing registration for each facility",
 * irs-8933-inst-2025::sec::how-to-figure-the-credit::b09). Each received
 * election (line 7) is one source too, so its passive answer travels with it;
 * together they are the claimant copy's line 7f. The pass-through copy's K-1
 * credits already are Form 3800 sources of their own (3800/sources.ts, with
 * each entity's EIN and passive answer), so line 1x adds them to these.
 */

import {
  getCarbonOxideFacilityFacts,
  type GeneralBusinessCreditFactValue,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import type { CreditSource } from "../3800/filingInfo.js";
import type { FormCopy } from "./cells.js";
import { CLAIMANT_COPY, LINE_9 } from "./copies.js";
import { electionFigures, receivedElections } from "./election.js";
import { PAGE_4 } from "./partIII.js";
import { filedForm8933Copies } from "./resolveInfo.js";

/* Part III line 1x, Form 8933 (3800/rows.ts). */
export const FORM_3800_LINE = "1x";

const STATED_OWN_GAP =
  "Line 1x comes from Form 8933, which the engine figures for the taxpayer's own facility or a credit elected to it: state the facility or the election instead. A credit from a partnership or S corporation names its entity (passThroughEin), and a purchased credit names its transfer.";

/*
 * Why a stated Part III line 1x credit cannot be placed; undefined when it can
 * (3800/sources.ts). A pass-through credit goes "directly on line 1x in Part
 * III of Form 3800" with no Form 8933 (irs-8933-inst-2025::sec::general-instructions::b02),
 * and a purchased credit was reported on the seller's source form.
 */
export const statedOwnCarbonOxideGap = (
  value: GeneralBusinessCreditFactValue,
): string | undefined =>
  value.line === FORM_3800_LINE &&
  value.passThroughEin === undefined &&
  value.transfer?.direction !== "purchased"
    ? STATED_OWN_GAP
    : undefined;

function facilitySource(copy: FormCopy, inputs: ResolverInputs): CreditSource[] {
  const fact = getCarbonOxideFacilityFacts(inputs.facts).find((each) => each.key === copy.key);
  const line9 = copy.cells[`${PAGE_4}${LINE_9}`];
  if (
    fact === undefined ||
    line9 === undefined ||
    typeof line9 === "string" ||
    typeof line9 === "boolean"
  ) {
    return [];
  }
  const { passive, passiveActivity, transfer, electivePayment } = fact.value;
  return [
    {
      credit: {
        line: FORM_3800_LINE,
        key: copy.key,
        amount: line9,
        passive,
        activity: passive ? passiveActivity : undefined,
        transfer: transfer && { ...transfer, amount: roundDollars(transfer.amount) },
        electivePayment: electivePayment && {
          ...electivePayment,
          amount: roundDollars(electivePayment.amount),
        },
      },
    },
  ];
}

/* Each received election's credit (Schedule E Part II line 6), or its gap. */
function electionSources(inputs: ResolverInputs): CreditSource[] {
  return receivedElections(inputs).map((fact) => {
    const figures = electionFigures(inputs, fact);
    const credit = "credit" in figures ? figures.credit : undefined;
    const passive = fact.value.passive === true;
    return {
      credit: {
        line: FORM_3800_LINE,
        key: fact.key,
        amount: credit ?? unsupported(figures.gap ?? "A received Schedule E has no rate."),
        passive,
        activity: passive ? fact.value.passiveActivity : undefined,
      },
    };
  });
}

/* What a copy waits for: its fact, or the facility's Form 7220 fact. */
const waitsFor = (copy: FormCopy): string[] => [
  ...(copy.waiting ? [copy.key] : []),
  ...(copy.form7220Wait === undefined ? [] : [copy.form7220Wait]),
];

/* The line 1x sources while Form 8933 files, and the facts the waiting copies ask for. */
export function carbonOxideSourcesOf(inputs: ResolverInputs): {
  sources: CreditSource[];
  missing: string[];
} {
  const copies = filedForm8933Copies(inputs);
  const facilities = copies
    .filter((copy) => waitsFor(copy).length === 0)
    .flatMap((copy) => facilitySource(copy, inputs));
  const elections = copies.some((copy) => copy.key === CLAIMANT_COPY)
    ? electionSources(inputs)
    : [];
  return {
    sources: [...facilities, ...elections],
    missing: copies.flatMap(waitsFor),
  };
}
