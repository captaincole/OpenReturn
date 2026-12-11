/*
 * A controlled foreign corporation's international boycott income (Schedule
 * C (Form 5713) line 3a(5) or 3b; federal/5713-schedule-c/income.ts), placed
 * on the Form 5471 of the corporation it comes from. Schedule I line 1h adds
 * a copy's part (incomeBindings.ts); the part with no Form 5471 Schedule I
 * goes to Schedule 1 line 8n by itself (receivers.ts).
 *
 * DECISION (2026-12-11, by the author, 5471-3): the engine adds the Schedule C
 * (Form 5713) amount to Schedule I line 1h, and the stated line 1h is
 * Worksheet A line 67 without the boycott income. Schedule C says "Enter here
 * and on line 22 of Worksheet A in the Form 5471 instructions"
 * (irs-5713-schc-form-2025::sec::face-page-1::b02, b03); the 2025 Worksheet A
 * puts "International boycott income (section 952(a)(3))" on line 19, before
 * "Shareholder's pro rata share" (line 41) and the translation to dollars
 * (line 67) (irs-5471-inst-2025::sec::worksheet-a::b11, b14, b18). Schedule C
 * line 3a(1) is already "your share of the income"
 * (irs-5713-schc-form-2025::sec::line-3a-1::b01), in dollars, so the worksheet
 * would prorate it twice. The engine follows the schedule's amount and puts it
 * after the worksheet, because one amount has one source. When no Form 5471
 * Schedule I is on the return for the corporation, the amount is still the
 * shareholder's "pro rata share ... of the corporation's subpart F income"
 * (usc-26-2025::sec::s951::a-1), so it goes to Schedule 1 line 8n, the
 * "Section 951(a) inclusion" (irs-1040-inst-2025::sec::line-8n::b01), alone.
 */

import type { ForeignCorporationFactValue } from "../../facts/index.js";
import type { BoycottEntity } from "../../facts/kinds/internationalBoycott.js";
import { roundDollars, sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { cfcBoycottIncome } from "../5713-schedule-c/income.js";
import { resolve5713Info } from "../5713/resolveInfo.js";
import { digitsOf } from "./copy.js";
import type { Form5471Copy, Form5471Totals } from "./corporations.js";

/* The parts: by Form 5471 copy (its slug), and the part with no Schedule I. */
export interface BoycottSubpartFParts {
  bySlug: Record<string, number>;
  withoutForm5471: number;
}

/* The placed income; undefined with none, "waits" while an answer is missing, or a gap. */
export type BoycottSubpartF = BoycottSubpartFParts | Unsupported | "waits";

const FACTOR_SPLIT_GAP =
  "The international boycott factor gives one amount of CFC boycott income for every controlled foreign corporation (Schedule C (Form 5713) line 3a(5)), and the boycott report lists more than one, at least one with a Form 5471: no answer splits the amount between their Schedules I, line 1h. Figure the loss by specifically attributing the income (Schedule B (Form 5713)), which names each operation's corporation.";

const sameText = (one: string | undefined, other: string | undefined) =>
  one !== undefined &&
  other !== undefined &&
  one.trim().toUpperCase() === other.trim().toUpperCase();

/* The report's entity is the copy's corporation: the same EIN or reference ID, else the same name. */
function sameCorporation(entity: BoycottEntity, fact: ForeignCorporationFactValue): boolean {
  const number = entity.identifyingNumber;
  if (number !== undefined && number.trim() !== "") {
    const digits = digitsOf(number);
    const sameEin = digits !== "" && fact.ein !== undefined && digitsOf(fact.ein) === digits;
    if (sameEin || sameText(number, fact.referenceId)) return true;
  }
  return sameText(entity.name, fact.name);
}

const scheduleICopiesOf = (totals: Form5471Totals | undefined): Form5471Copy[] =>
  (totals?.copies ?? []).filter((copy) => copy.required.scheduleI);

/* Each part rounds once on its copy (a document sum); the rest of the total has no Schedule I. */
function placedParts(amount: number, unrounded: Map<string, number>): BoycottSubpartFParts {
  const bySlug: Record<string, number> = {};
  for (const [slug, part] of unrounded) bySlug[slug] = roundDollars(part);
  return { bySlug, withoutForm5471: amount - sum(...Object.values(bySlug)) };
}

/*
 * The income on each copy. Specific attribution names the corporation of each
 * operation (Schedule B (Form 5713)); the factor gives one amount, which goes
 * to the one CFC of the report when it has a copy, else stays off Form 5471.
 */
export function boycottSubpartFOf(
  inputs: ResolverInputs,
  totals: Form5471Totals | undefined,
): BoycottSubpartF | undefined {
  const income = cfcBoycottIncome(inputs);
  if (income === "waits") return "waits";
  if ("gap" in income) return unsupported(income.gap);
  if (income.amount === 0) return undefined;
  const entities = resolve5713Info(inputs).form5713?.value.entities ?? [];
  const copies = scheduleICopiesOf(totals);
  const copyOf = (entityId: string) => {
    const entity = entities.find((each) => each.id === entityId);
    return entity && copies.find((copy) => sameCorporation(entity, copy.fact));
  };
  const unrounded = new Map<string, number>();
  if (income.byEntity !== undefined) {
    for (const part of income.byEntity) {
      const copy = copyOf(part.entityId);
      if (copy !== undefined)
        unrounded.set(copy.slug, (unrounded.get(copy.slug) ?? 0) + part.amount);
    }
    return placedParts(income.amount, unrounded);
  }
  const cfcs = entities.filter(
    (entity) => entity.kind === "foreign_corporation" && entity.controlledForeignCorporation,
  );
  const withCopy = cfcs.map((entity) => copyOf(entity.id)).filter((copy) => copy !== undefined);
  if (withCopy.length === 0) return placedParts(income.amount, unrounded);
  if (cfcs.length > 1) return unsupported(FACTOR_SPLIT_GAP);
  unrounded.set(withCopy[0].slug, income.amount);
  return placedParts(income.amount, unrounded);
}

/* A copy's part of Schedule I line 1h: 0 with none, undefined while it waits, or the gap. */
export function boycottOnCopy(
  placed: BoycottSubpartF | undefined,
  slug: string,
): number | Unsupported | undefined {
  if (placed === undefined) return 0;
  if (placed === "waits") return undefined;
  return "unsupported" in placed ? placed : (placed.bySlug[slug] ?? 0);
}

/* The part with no Form 5471 Schedule I to carry it: 0 with none or while the placement waits or is a gap. */
export const boycottWithoutForm5471 = (placed: BoycottSubpartF | undefined): number =>
  typeof placed === "object" && "bySlug" in placed ? placed.withoutForm5471 : 0;
