/*
 * Schedule G (Form 8865): the U.S. transferor's answers about each section
 * 721(c) property it contributed to a section 721(c) partnership under the
 * gain deferral method (irs-8865-inst-2025::sec::schedule-g-form-8865-statement::b01).
 * One fact per partnership, attached to its Form 8865 fact:
 * foreign_partnership.<slug>.schedule_g (makeForeignPartnershipPartKey). The
 * partnership's identity is the parent fact's; it is never restated here.
 *
 * Every amount is the U.S. transferor's, in U.S. dollars ("All amounts must be
 * stated in U.S. dollars", irs-8865-inst-2025::sec::specific-instructions::b01).
 * The partnership reports them to the transferor; no official document carries
 * them, so they are stated answers. A gain the transferor recognizes (an
 * acceleration event, a section 367 transfer) is recorded where a sale is
 * reported (Form 4797, Form 8949), never here: column (d) and (e) only print it.
 */

import { makeForeignPartnershipPartKey } from "./foreignPartnership.js";

type FactRow = { key: string; value: unknown; category: string };

/* Part I column 7: the events of the tax year for the property. */
export interface ScheduleGEvents {
  /* (a) An acceleration event or a partial acceleration event. */
  acceleration?: boolean;
  /* (b) A termination event. */
  termination?: boolean;
  /* (c) A successor event. */
  successor?: boolean;
  /* (d) A tax disposition of a portion of the partnership interest. */
  taxDisposition?: boolean;
  /* (e) A section 367 transfer. */
  section367Transfer?: boolean;
}

export const SCHEDULE_G_ITEMS = ["income", "gain", "deduction", "loss"] as const;
export type ScheduleGItem = (typeof SCHEDULE_G_ITEMS)[number];

/* Part III: the percentages (0 to 100) of one kind of item. */
export interface ScheduleGShares {
  usTransferor: number;
  relatedDomesticPartners: number;
  relatedForeignPartners: number;
}

/* Part IV: the amounts of one kind of item allocated to the U.S. transferor. */
export interface ScheduleGBookAndTax {
  book: number;
  tax: number;
}

export interface ScheduleGProperty {
  /*
   * The property's own name for other facts, unique within this fact: a
   * Schedule H (Form 8865) event names its property by it and prints the line
   * the property takes here (irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01).
   * Not printed. Absent: no Schedule H event can name the property.
   */
  id?: string;
  /* Column 1: the tax year of the contribution, as a year (2025). */
  contributionYear: number;
  /* Column 2. */
  description: string;
  /* Column 3, as printed ("15 years"); absent: the property has no cost recovery (land). */
  recoveryPeriod?: string;
  /* Column 4: an intangible described in section 197(f)(9). */
  section197f9: boolean;
  /* Column 5: effectively connected income property. */
  effectivelyConnected: boolean;
  /* Columns 6(a) and 6(b), on the date of contribution. */
  fairMarketValue: number;
  basis: number;
  events?: ScheduleGEvents;
  /* Part II (a) for property contributed before 2025: last year's column (b). */
  remainingGainAtStart?: number;
  /*
   * The year's book and tax cost recovery (depreciation or amortization) of
   * the property at the partnership. Needed when the property has a recovery
   * period: their difference is the year's decrease in the difference between
   * book value and tax basis (cfr-26-2025::sec::s1.721(c)-1::b-13).
   */
  costRecovery?: ScheduleGBookAndTax;
  /* Part II (c), (d), (e). */
  remedialIncome: number;
  accelerationGain?: number;
  /*
   * Positive section 734 basis adjustment on a partial acceleration event
   * (26 CFR 1.721(c)-5(d)(3)): reduces year-end remaining built-in gain by the
   * full adjustment even when section 731(a) gain reduces column (d).
   */
  section734BasisAdjustment?: number;
  section367Gain?: number;
  /*
   * The gain deferral method stops applying to the property during the year.
   * Asked after an acceleration event (column 7(a), which also covers a
   * partial one); a termination event or a section 367 transfer ends it with
   * no answer (cfr-26-2025::sec::s1.721(c)-5::b-1, ::e).
   */
  deferralEnds?: boolean;
  /*
   * With column 7(d): the percentage (above 0, below 100) of the U.S.
   * transferor's interest in the partnership disposed of during the year in
   * fully taxable dispositions. Column (b) keeps the rest of the remaining
   * built-in gain (cfr-26-2025::sec::s1.721(c)-5::f).
   */
  interestDisposedPercent?: number;
  /* Part III and Part IV. */
  shares: Record<ScheduleGItem, ScheduleGShares>;
  allocatedToTransferor: Record<ScheduleGItem, ScheduleGBookAndTax>;
}

export interface ForeignPartnershipScheduleGFactValue {
  /* The header boxes. */
  successorPartnership: boolean;
  successorUsTransferor: boolean;
  /* "Name of U.S. transferor": absent means the filer. */
  usTransferorName?: string;
  /* "Do the tiered partnership rules of Regulations section 1.721(c)-3(d) apply?" */
  tieredPartnershipRules: boolean;
  /*
   * DECISION (2026-11-29, by the author, 8865-schedule-g-2): the list holds
   * the reportable section 721(c) properties only. Part V line 6a says
   * "include each contributed property in Part I above"
   * (irs-8865-schg-face-2025::sec::face-part-v::b02); the instructions report
   * "reportable section 721(c) properties", those under the gain deferral
   * method (irs-8865-inst-2025::sec::general-instructions-2::b01). The engine
   * follows the instructions, because Part II's amounts exist only for
   * property under the method; other property goes on Schedule O.
   *
   * Every reportable section 721(c) property, in any order.
   */
  properties: ScheduleGProperty[];
  /* Part V lines 6a and 6b (6b only with 6a "Yes"). */
  additionalPropertyContributed: boolean;
  additionalGainDeferral?: boolean;
  /* Part V lines 7a and 7b (7b only with 7a "Yes"). */
  treatyWaiverFiled: boolean;
  incomeRemainedEffectivelyConnected?: boolean;
  /* Part VI, one entry per line. */
  supplementalInformation?: string[];
}

export const SCHEDULE_G_PART = "schedule_g";
export const SCHEDULE_G_CATEGORY = "foreign";

export function makeForeignPartnershipScheduleGKey(slug: string): string {
  return makeForeignPartnershipPartKey(slug, SCHEDULE_G_PART);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isNumber = (value: unknown): boolean => typeof value === "number" && Number.isFinite(value);
const isFlag = (value: unknown): boolean => typeof value === "boolean";
const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

/* The names of the answers in `checks` that fail, each with its prefix. */
const failing = (prefix: string, checks: Array<[string, boolean]>): string[] =>
  checks.filter(([, passes]) => !passes).map(([name]) => `${prefix}${name}`);

function missingItemAnswers(prefix: string, property: Record<string, unknown>): string[] {
  const shares = isRecord(property.shares) ? property.shares : {};
  const allocated = isRecord(property.allocatedToTransferor) ? property.allocatedToTransferor : {};
  return SCHEDULE_G_ITEMS.flatMap((item) => {
    const share = isRecord(shares[item]) ? shares[item] : {};
    const amounts = isRecord(allocated[item]) ? allocated[item] : {};
    return failing(prefix, [
      [`shares.${item}.usTransferor`, isNumber(share.usTransferor)],
      [`shares.${item}.relatedDomesticPartners`, isNumber(share.relatedDomesticPartners)],
      [`shares.${item}.relatedForeignPartners`, isNumber(share.relatedForeignPartners)],
      [`allocatedToTransferor.${item}.book`, isNumber(amounts.book)],
      [`allocatedToTransferor.${item}.tax`, isNumber(amounts.tax)],
    ]);
  });
}

/* The answers one property lacks; the tax year decides which start amount it needs. */
function missingPropertyAnswers(row: unknown, index: number, taxYear: number): string[] {
  const property = isRecord(row) ? row : {};
  const prefix = `properties.${index}.`;
  const year = property.contributionYear;
  const contributedEarlier = typeof year === "number" && year < taxYear;
  const recovery = isRecord(property.costRecovery) ? property.costRecovery : undefined;
  const hasRecovery = property.recoveryPeriod !== undefined;
  const events = isRecord(property.events) ? property.events : {};
  const disposed = property.interestDisposedPercent;
  const disposedIsShare =
    typeof disposed === "number" && Number.isFinite(disposed) && disposed > 0 && disposed < 100;
  return [
    ...failing(prefix, [
      ["id", property.id === undefined || isText(property.id)],
      ["contributionYear", Number.isInteger(year) && (year as number) <= taxYear],
      ["description", isText(property.description)],
      ["recoveryPeriod", property.recoveryPeriod === undefined || isText(property.recoveryPeriod)],
      ["section197f9", isFlag(property.section197f9)],
      ["effectivelyConnected", isFlag(property.effectivelyConnected)],
      ["fairMarketValue", isNumber(property.fairMarketValue)],
      ["basis", isNumber(property.basis)],
      ["remainingGainAtStart", !contributedEarlier || isNumber(property.remainingGainAtStart)],
      ["costRecovery", !hasRecovery || (isNumber(recovery?.book) && isNumber(recovery?.tax))],
      ["remedialIncome", isNumber(property.remedialIncome)],
      ["deferralEnds", events.acceleration !== true || isFlag(property.deferralEnds)],
      ["accelerationGain", events.acceleration !== true || isNumber(property.accelerationGain)],
      [
        "section734BasisAdjustment",
        property.section734BasisAdjustment === undefined ||
          isNumber(property.section734BasisAdjustment),
      ],
      ["section367Gain", events.section367Transfer !== true || isNumber(property.section367Gain)],
      ["interestDisposedPercent", events.taxDisposition !== true || disposedIsShare],
    ]),
    ...missingItemAnswers(prefix, property),
  ];
}

/*
 * The answers a filed Schedule G needs and the fact lacks. Line 6b is asked
 * only after 6a "Yes", and line 7b only after 7a "Yes" (the form face, Part V).
 */
export function missingScheduleGAnswers(value: unknown, taxYear: number): string[] {
  const row = isRecord(value) ? value : {};
  const properties = Array.isArray(row.properties) ? row.properties : [];
  return [
    ...failing("", [
      ["successorPartnership", isFlag(row.successorPartnership)],
      ["successorUsTransferor", isFlag(row.successorUsTransferor)],
      ["tieredPartnershipRules", isFlag(row.tieredPartnershipRules)],
      ["properties", properties.length > 0],
      ["additionalPropertyContributed", isFlag(row.additionalPropertyContributed)],
      [
        "additionalGainDeferral",
        row.additionalPropertyContributed !== true || isFlag(row.additionalGainDeferral),
      ],
      ["treatyWaiverFiled", isFlag(row.treatyWaiverFiled)],
      [
        "incomeRemainedEffectivelyConnected",
        row.treatyWaiverFiled !== true || isFlag(row.incomeRemainedEffectivelyConnected),
      ],
    ]),
    ...properties.flatMap((property, index) => missingPropertyAnswers(property, index, taxYear)),
  ];
}

/* The Schedule G fact of one partnership; undefined when none is recorded. */
export function foreignPartnershipScheduleGOf(
  facts: ReadonlyArray<FactRow>,
  slug: string,
): { key: string; value: unknown } | undefined {
  const key = makeForeignPartnershipScheduleGKey(slug);
  const row = facts.find((fact) => fact.key === key && fact.category === SCHEDULE_G_CATEGORY);
  return row === undefined ? undefined : { key, value: row.value };
}
