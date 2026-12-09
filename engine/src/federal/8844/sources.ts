/*
 * Form 8844's side of Form 3800 Part III line 3. "All others, stop here and
 * report this amount on Form 3800, Part III, line 3" (irs-8844-face-2025::sec::face-page-1::b01,
 * line 4). Line 4 is line 2 (the credit of the taxpayer's own employees) plus
 * line 3 (the pass-through credits). Form 3800 already holds each pass-through
 * credit as its own source, with its entity for Part V; this adds line 2 as
 * one source for each business or farm that paid the wages, passive when the
 * owner did not materially participate. So Part III line 3 adds to line 4.
 */

import { getEmpowermentZoneEmployeeFacts } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { gap } from "../3800/cells.js";
import type { CreditSource } from "../3800/filingInfo.js";
import type { Form8844Figures } from "./filingInfo.js";
import { form8844FiguresOf, resolve8844Info } from "./resolveInfo.js";

const LINE = "3";

const STATED_OWN_GAP =
  "Form 8844 figures the credit of the taxpayer's own employees from the empowerment zone employee facts (line 2), and this stated line 3 credit names no pass-through entity: state the employees instead.";

const DECISION_CONFLICT_GAP =
  "The decision decisions.scope.must_file_8844 is false, but the empowerment zone employee facts give a credit under section 1396(a), and it lowers the wage deduction whether or not it is claimed (usc-26-2025::sec::s280c::a; irs-8844-inst-2025::sec::line-2::b01). To claim the credit, remove the decision; if the employees do not qualify, correct their facts.";

/* A pass-through credit: a K-1 item, or a stated credit that names its entity (Form 8844 line 3). */
export const isPassThroughZoneCredit = (source: CreditSource) =>
  source.credit.line === LINE && (source.fromK1 !== undefined || source.credit.ein !== undefined);

/*
 * The Form 3800 sources with Form 8844 line 2 added, when Form 8844 files, and
 * the answers line 2 waits on (no source while it waits).
 */
export function withForm8844(
  inputs: ResolverInputs,
  current: CreditSource[],
): { sources: CreditSource[]; missing: string[] } {
  const info = resolve8844Info(inputs);
  const figures = info.form8844;
  /*
   * A stated line 3 credit that names no entity is the taxpayer's own credit,
   * which only Form 8844 figures: "Partnerships and S corporations must file
   * this form to claim the credit. All others are generally not required to
   * complete or file this form if their only source for this credit is a
   * partnership, S corporation, estate, trust, or cooperative"
   * (irs-8844-inst-2025::sec::general-instructions::b01), and it lowers the
   * wage deduction (line-2::b01). So it is a gap whether Form 8844 files or not.
   */
  const kept = current.map((source) =>
    source.credit.line === LINE && !isPassThroughZoneCredit(source)
      ? { ...source, credit: { ...source.credit, amount: gap(STATED_OWN_GAP) } }
      : source,
  );
  if (figures === undefined) {
    return { sources: [...kept, ...declinedSources(inputs)], missing: [] };
  }
  const missing = [...(info.missingInputs?.["form-8844"] ?? [])];
  if (figures.line2 === undefined) return { sources: kept, missing };
  return { sources: ownSources(kept, figures), missing };
}

/*
 * The decision keeps Form 8844 off the return while the employee facts give a
 * credit (or a gap or a wait): the wage deduction still goes down by it
 * (section 280C(a) takes the credits "determined" under section 1396(a), and
 * section 1396 has no election not to claim), so the unclaimed credit is a
 * gap on Form 3800 Part III line 3 for a person to settle.
 */
function declinedSources(inputs: ResolverInputs): CreditSource[] {
  const own = form8844FiguresOf(inputs);
  const claims = typeof own.line1 !== "number" || own.line1 > 0;
  if (getEmpowermentZoneEmployeeFacts(inputs.facts).length === 0 || !claims) return [];
  const amount = gap(DECISION_CONFLICT_GAP);
  return [{ credit: { line: LINE, key: "form-8844", amount, passive: false } }];
}

/* Line 2 as one source for each business or farm that paid the wages, or the gap that stops it. */
function ownSources(kept: CreditSource[], figures: Form8844Figures): CreditSource[] {
  if (typeof figures.line2 !== "number") {
    const credit = { line: LINE, key: "form-8844", amount: figures.line2, passive: false };
    return [...kept, { credit }];
  }
  const own: CreditSource[] = figures.employers
    .filter((employer) => employer.credit > 0)
    .map((employer) => ({
      credit: {
        line: LINE,
        key: employer.key,
        amount: employer.credit,
        passive: employer.passive,
        activity: employer.passive ? { name: employer.name, rentalRealEstate: false } : undefined,
      },
    }));
  return [...kept, ...own];
}
