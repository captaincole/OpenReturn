/*
 * Form 8275-R: one Regulation Disclosure Statement, the positions on the
 * return that are contrary to Treasury regulations. "When a return position is
 * contrary to regulations, you must file Form 8275-R" (irs-8275r-inst-2025::
 * sec::how-to-file::b01). One fact per form: "you must complete and file a
 * separate Form 8275-R for items reported by each entity", and "a separate Form
 * 8275-R for each foreign entity" (the same block). The taxpayer's own items
 * with no entity share one fact.
 *
 * Every answer is stated: no document holds them. The engine does not judge
 * whether a position is contrary to a regulation or has a reasonable basis. An
 * item's amount is stated, or names the engine line it is (amountFieldId): then
 * column (f) reads that line.
 */

type FactRow = { key: string; value: unknown; category: string };

/* One row of Part I and its line of Part II. */
export interface RegulationDisclosureItem {
  /* Column (a): "the full citation", "1.482-7(d)(1)(iii)" (part-i::b01). */
  regulationSection: string;
  /*
   * Column (b): "Identify the item by name" (part-i::b01). On a disclosure with
   * a pass-through entity the form labels each item "Pass-through item: "
   * unless the name already says pass-through ("If any item you disclose is
   * from a pass-through entity, you must identify the item as such").
   */
  itemName: string;
  /* Column (c): "a complete description of the item(s)" (part-i::b01). */
  description: string;
  /* Column (d): the form number or schedule (part-i::b02), as it prints: "Sch C". */
  formOrSchedule: string;
  /* Column (e): the line number (part-i::b02), as it prints: "16b". */
  lineNumber: string;
  /* Column (f): the amount of the item(s) (part-i::b02), when it is stated. */
  amount?: number;
  /*
   * Column (f), when the item is a whole line the engine computes: that line's
   * full field id ("schedule-c.0.line.16b"). Column (f) then reads the line, and
   * the stated amount is not used. A field id names the first copy of a form
   * that prints in copies (Schedule C, one for each business): an item on a
   * later copy states its amount (federal/8275-r/QUESTIONS.md item 13).
   */
  amountFieldId?: string;
  /*
   * Part II, the same line number: the relevant facts, and "A statement
   * explaining why you believe this regulation to be invalid" (part-ii::b01,
   * b02). A line break starts a new row.
   */
  explanation: string;
}

/* Part III: the pass-through entity of the items, "only if you are making adequate disclosure for a pass-through item". */
export interface RegulationDisclosurePassThroughEntity {
  /* Line 1: the name. */
  name: string;
  /* Line 1: the address and ZIP code, as it prints; a line break starts a new line. */
  address: string;
  /* Line 2: the entity's identifying number, "00-0001234". */
  identifyingNumber: string;
  /* Line 3: the first and last day of the entity's tax year, "2025-01-01". */
  taxYearBegin: string;
  taxYearEnd: string;
  /* Line 4: the service center where the entity filed, or "e-file" (line-4::b01). */
  serviceCenter: string;
}

/* The header lines for a form that "relates to an information return for a foreign entity (for example, Form 5471)". */
export interface RegulationDisclosureForeignEntity {
  name: string;
  /* "Employer identification number, if any". Absent: blank. */
  ein?: string;
  /* "the same reference ID number for the foreign entity that is entered on the information return" (specific-instructions::b01). Absent: blank. */
  referenceId?: string;
}

export interface RegulationDisclosureFactValue {
  /* The items, in the order they print: lines 1 to 6, then Part IV. */
  items: RegulationDisclosureItem[];
  passThroughEntity?: RegulationDisclosurePassThroughEntity;
  foreignEntity?: RegulationDisclosureForeignEntity;
}

/* The answers as recorded; an answer of the wrong type is left out. */
export interface RegulationDisclosureAnswers {
  items: Array<Partial<RegulationDisclosureItem>>;
  passThroughEntity?: Partial<RegulationDisclosurePassThroughEntity>;
  foreignEntity?: Partial<RegulationDisclosureForeignEntity>;
}

export interface RegulationDisclosureFact {
  key: string;
  value: RegulationDisclosureAnswers;
  /* The answers the form needs that the fact does not hold (missingRegulationDisclosureAnswers). */
  missing: string[];
}

const REGULATION_DISCLOSURE_CATEGORY = "other";
const REGULATION_DISCLOSURE_PREFIX = "regulation_disclosure.";

export function makeRegulationDisclosureFactKey(formSlug: string): string {
  return `${REGULATION_DISCLOSURE_PREFIX}${formSlug}`;
}

export function isRegulationDisclosureFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === REGULATION_DISCLOSURE_PREFIX && parts[1] !== "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value : undefined;

const amountOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const DIGITS = "0123456789";
const isDigits = (text: string): boolean =>
  text !== "" && [...text].every((character) => DIGITS.includes(character));

/* A date written "YYYY-MM-DD"; undefined for any other text. */
function isoDateOf(value: unknown): string | undefined {
  const text = textOf(value);
  if (text === undefined) return undefined;
  const [year, month, day, ...rest] = text.split("-");
  const shaped =
    rest.length === 0 &&
    year?.length === 4 &&
    month?.length === 2 &&
    day?.length === 2 &&
    [year, month, day].every(isDigits);
  return shaped ? text : undefined;
}

function itemOf(row: unknown): Partial<RegulationDisclosureItem> {
  if (!isRecord(row)) return {};
  return {
    regulationSection: textOf(row.regulationSection),
    itemName: textOf(row.itemName),
    description: textOf(row.description),
    formOrSchedule: textOf(row.formOrSchedule),
    lineNumber: textOf(row.lineNumber),
    amount: amountOf(row.amount),
    amountFieldId: textOf(row.amountFieldId),
    explanation: textOf(row.explanation),
  };
}

function passThroughOf(row: unknown): Partial<RegulationDisclosurePassThroughEntity> | undefined {
  if (!isRecord(row)) return undefined;
  return {
    name: textOf(row.name),
    address: textOf(row.address),
    identifyingNumber: textOf(row.identifyingNumber),
    taxYearBegin: isoDateOf(row.taxYearBegin),
    taxYearEnd: isoDateOf(row.taxYearEnd),
    serviceCenter: textOf(row.serviceCenter),
  };
}

function foreignEntityOf(row: unknown): Partial<RegulationDisclosureForeignEntity> | undefined {
  if (!isRecord(row)) return undefined;
  return { name: textOf(row.name), ein: textOf(row.ein), referenceId: textOf(row.referenceId) };
}

function answersOf(value: unknown): RegulationDisclosureAnswers {
  if (!isRecord(value)) return { items: [] };
  return {
    items: Array.isArray(value.items) ? value.items.map(itemOf) : [],
    passThroughEntity: passThroughOf(value.passThroughEntity),
    foreignEntity: foreignEntityOf(value.foreignEntity),
  };
}

const ITEM_ANSWERS = [
  "regulationSection",
  "itemName",
  "description",
  "formOrSchedule",
  "lineNumber",
  "explanation",
] as const;

const PASS_THROUGH_ANSWERS = [
  "name",
  "address",
  "identifyingNumber",
  "taxYearBegin",
  "taxYearEnd",
  "serviceCenter",
] as const;

function missingItemAnswers(item: Partial<RegulationDisclosureItem>, index: number): string[] {
  const missing = ITEM_ANSWERS.filter((name) => item[name] === undefined);
  const noAmount = item.amount === undefined && item.amountFieldId === undefined;
  return [...missing, ...(noAmount ? ["amount"] : [])].map((name) => `items[${index}].${name}`);
}

/*
 * The answers a filed Form 8275-R needs and the fact lacks: at least one item,
 * each item's six texts and its amount (stated or read), and every line of
 * Part III when the items are from a pass-through entity ("provide all of the
 * information requested in Parts I, II, and III (if applicable)",
 * specific-instructions::b01). A foreign entity needs its name; its EIN is "if
 * any", and its reference ID is the one on the information return.
 */
export function missingRegulationDisclosureAnswers(value: RegulationDisclosureAnswers): string[] {
  const items = value.items.length === 0 ? ["items"] : value.items.flatMap(missingItemAnswers);
  const entity = value.passThroughEntity;
  const passThrough = entity
    ? PASS_THROUGH_ANSWERS.filter((name) => entity[name] === undefined).map(
        (name) => `passThroughEntity.${name}`,
      )
    : [];
  const foreign = value.foreignEntity && !value.foreignEntity.name ? ["foreignEntity.name"] : [];
  return [...items, ...passThrough, ...foreign];
}

/* Every regulation disclosure fact, in the order recorded: the order of the Forms 8275-R. */
export function getRegulationDisclosureFacts(
  facts: ReadonlyArray<FactRow>,
): RegulationDisclosureFact[] {
  return facts
    .filter(
      (row) =>
        row.category === REGULATION_DISCLOSURE_CATEGORY && isRegulationDisclosureFactKey(row.key),
    )
    .map((row) => {
      const value = answersOf(row.value);
      return { key: row.key, value, missing: missingRegulationDisclosureAnswers(value) };
    });
}
