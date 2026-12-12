/*
 * A foreign partnership's Schedule K-1 next to Forms 1099 (law audit
 * schedule-e-F17). "Payors of income to the foreign partnership in most cases
 * are required to allocate and report payments of that income directly to each
 * of the partners", so a partner can get Forms 1099-B, 1099-DIV and 1099-INT for
 * partnership income: "If you received both Schedule K-1 and Form 1099 for the
 * same type and source of partnership income, report on Schedule E only the
 * income shown on Schedule K-1" (irs-1040se-inst-2025::sec::foreign-partnerships::b01).
 *
 * No fact ties a Form 1099 to a K-1, so the engine cannot tell an overlap from
 * two separate incomes, and the lines that add both would count it twice. When
 * a foreign partnership's K-1 has interest, dividends or a capital gain and the
 * return has a Form 1099 of the same type (1099-INT, 1099-DIV, 1099-B), the
 * return asks one answer
 * (FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY). While it is missing, the K-1's
 * receipts on those routes wait; with a yes they are a named gap, because the
 * engine does not take the Form 1099 amounts back out; with a no nothing changes.
 * The lines touched are the ones that add the K-1's items to the documents'
 * amounts: Schedule B lines 1 and 5 (with lines 2, 4 and 6), Form 1040 lines
 * 2b, 3a and 3b, and Schedule D lines 5, 12, 18 and 19.
 */

import {
  FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY,
  isDividendFactKey,
  isInterestFactKey,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import type { PassThroughEntity } from "./items.js";
import type { Receipt } from "./receipts.js";
import { itemsWithRoute, type Route, type RoutedEntity } from "./routing.js";

export const FOREIGN_PARTNERSHIP_1099_OVERLAP_GAP =
  "A Form 1099 reports income that a foreign partnership's Schedule K-1 also reports; only the K-1's amount is reported (irs-1040se-inst-2025::sec::foreign-partnerships::b01), and the engine does not take the Form 1099 amount back out.";

/*
 * The routes of the K-1 items a Form 1099 can also report, each with the Form
 * 1099 of the same type: interest on Form 1099-INT, dividends on Form 1099-DIV,
 * a capital gain on Form 1099-B (a sale) or Form 1099-DIV (a capital gain
 * distribution).
 */
type Form1099 = "int" | "div" | "b";
const FORMS_OF_ROUTE: Partial<Record<Route, ReadonlyArray<Form1099>>> = {
  interest_list: ["int"],
  dividend_list: ["div"],
  qualified_dividends: ["div"],
  schedule_d_line_5: ["b", "div"],
  schedule_d_line_12: ["b", "div"],
  schedule_d_line_18: ["b", "div"],
  schedule_d_line_19: ["b", "div"],
};

/* Schedule K-1 (Form 8865), or a Form 1065 K-1 that says the partnership is foreign. */
const isForeignPartnership = (entity: PassThroughEntity) =>
  entity.k1.form === "8865" || (entity.k1.form === "1065" && entity.k1.foreignPartnership === true);

/* The return has a Form 1099 of the type. */
function hasForm1099(inputs: ResolverInputs, form: Form1099): boolean {
  if (form === "b") return inputs.trades.factKeys.length > 0;
  const isOfType = form === "int" ? isInterestFactKey : isDividendFactKey;
  return inputs.facts.some((fact) => isOfType(fact.key));
}

/* A foreign partnership's K-1 has an item on the route, and the return a Form 1099 of its type. */
function mayOverlap(inputs: ResolverInputs, routed: ReadonlyArray<RoutedEntity>, route: Route) {
  const forms = FORMS_OF_ROUTE[route] ?? [];
  return (
    forms.some((form) => hasForm1099(inputs, form)) &&
    routed.some(
      ({ entity }) => isForeignPartnership(entity) && itemsWithRoute(entity, route).length > 0,
    )
  );
}

/* Whether the return asks the answer: Form 1040 lists it while it is missing. */
export function foreign1099OverlapAsked(
  inputs: ResolverInputs,
  routed: ReadonlyArray<RoutedEntity>,
): boolean {
  const routes = Object.keys(FORMS_OF_ROUTE) as Route[];
  return routes.some((route) => mayOverlap(inputs, routed, route));
}

/* The receipt of one route, held while the answer is missing or a yes. */
export function withForeign1099Overlap(
  inputs: ResolverInputs,
  routed: ReadonlyArray<RoutedEntity>,
  route: Route,
  receipt: Receipt,
): Receipt {
  if (receipt.kind === "unsupported" || !mayOverlap(inputs, routed, route)) return receipt;
  const overlap = inputs.factByKey.get(FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY);
  if (overlap === false) return receipt;
  if (overlap === true)
    return { kind: "unsupported", reason: FOREIGN_PARTNERSHIP_1099_OVERLAP_GAP };
  const waiting = receipt.kind === "waiting" ? receipt.factKeys : [];
  return { kind: "waiting", factKeys: [...waiting, FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY] };
}
