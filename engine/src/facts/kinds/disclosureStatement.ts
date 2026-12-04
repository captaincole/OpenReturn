/*
 * Form 8275: one disclosure statement, which is one Form 8275. The form
 * discloses "items or positions, except those taken contrary to a regulation,
 * that are not otherwise adequately disclosed on a tax return"
 * (irs-8275-inst-2025::sec::general-instructions::b01). One fact per form: "you
 * must complete and file a separate Form 8275 for items reported by each
 * entity", and "a separate Form 8275 for each foreign entity"
 * (how-to-file::b01). The taxpayer's own items share one statement.
 *
 * Every answer is stated: whether to disclose, which items, and what the
 * explanation says. The engine does not judge a position. No document holds
 * these answers. An item's amount is stated, or it names the line of another
 * form that holds it (`amountField`), and then the form reads that line.
 */

type FactRow = { key: string; value: unknown; category: string };

/* One item or group of items: a row of Part I and a line of Part II. */
export interface DisclosureItem {
  /* Column (a): the rule the position is contrary to, "Rev. Rul. 2004-1" (part-i::b01). Absent: blank. */
  authority?: string;
  /* Column (b): the item by name; an item from a pass-through entity says so (part-i::b01). */
  item: string;
  /* Column (c): a complete description of the item(s) (part-i::b01). */
  description: string;
  /* Column (d): the form or schedule where the item is, "Schedule 1". */
  formOrSchedule: string;
  /* Column (e): the line number, "8z". */
  line: string;
  /* Column (f): the amount, stated. Not read when `amountField` names a line. */
  amount?: number;
  /*
   * Column (f) from the return: the full field id of the line that holds the
   * whole amount ("schedule-1.0.line.8z"). Only for an item that is the whole
   * line; a part of a line is a stated amount.
   */
  amountField?: string;
  /* Part II: the relevant facts and the nature of the controversy (part-ii::b01). */
  explanation: string;
}

/* Part III: the pass-through entity the items come from (face-part-iii::b01). */
export interface DisclosurePassThroughEntity {
  /* Line 1: name, address and ZIP code; a line break ("\n") starts a new line. */
  nameAndAddress: string;
  /* Line 2: the entity's employer identification number, 9 digits. */
  identifyingNumber: string;
  /* Line 3: the entity's tax year, YYYY-MM-DD. */
  taxYearBegin: string;
  taxYearEnd: string;
  /* Line 4: true when the entity filed its return with e-file (line-4::b01). */
  efiled?: boolean;
  /* Line 4: the service center where the entity filed; needed unless `efiled`. */
  irsCenter?: string;
}

/* The header lines for a statement that relates to a foreign entity's information return. */
export interface DisclosureForeignEntity {
  name: string;
  /* "Employer identification number, if any": 9 digits. Absent: blank. */
  ein?: string;
  /*
   * The reference ID number entered on the information return
   * (specific-instructions::b01). Needed only with no EIN; with one, only when
   * the information return shows a reference ID number too.
   */
  referenceId?: string;
}

export interface DisclosureStatementFactValue {
  items: DisclosureItem[];
  passThroughEntity?: DisclosurePassThroughEntity;
  foreignEntity?: DisclosureForeignEntity;
}

/* The answers as recorded; an answer of the wrong type is left out. */
export interface ParsedDisclosureStatement {
  items: Array<Partial<DisclosureItem>>;
  passThroughEntity?: Partial<DisclosurePassThroughEntity>;
  foreignEntity?: Partial<DisclosureForeignEntity>;
}

export interface DisclosureStatementFact {
  key: string;
  value: ParsedDisclosureStatement;
  /* The answers the form needs that the fact does not hold (missingDisclosureAnswers). */
  missing: string[];
}

const DISCLOSURE_STATEMENT_CATEGORY = "other";
const DISCLOSURE_STATEMENT_PREFIX = "disclosure_statement.";
const OWN_FORM_PREFIX = "form-8275.";

export function makeDisclosureStatementFactKey(statementSlug: string): string {
  return `${DISCLOSURE_STATEMENT_PREFIX}${statementSlug}`;
}

export function isDisclosureStatementFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === DISCLOSURE_STATEMENT_PREFIX && parts[1] !== "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const numberOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

/* Another form's field id: "form-…" or "schedule-…", never a line of Form 8275 itself. */
function otherFormFieldOf(value: unknown): string | undefined {
  const id = textOf(value);
  if (id === undefined || id.startsWith(OWN_FORM_PREFIX)) return undefined;
  return id.startsWith("form-") || id.startsWith("schedule-") ? id : undefined;
}

function itemOf(row: unknown): Partial<DisclosureItem> {
  if (!isRecord(row)) return {};
  return {
    authority: textOf(row.authority),
    item: textOf(row.item),
    description: textOf(row.description),
    formOrSchedule: textOf(row.formOrSchedule),
    line: textOf(row.line),
    amount: numberOf(row.amount),
    amountField: otherFormFieldOf(row.amountField),
    explanation: textOf(row.explanation),
  };
}

function passThroughOf(row: unknown): Partial<DisclosurePassThroughEntity> | undefined {
  if (!isRecord(row)) return undefined;
  return {
    nameAndAddress: textOf(row.nameAndAddress),
    identifyingNumber: textOf(row.identifyingNumber),
    taxYearBegin: textOf(row.taxYearBegin),
    taxYearEnd: textOf(row.taxYearEnd),
    efiled: flagOf(row.efiled),
    irsCenter: textOf(row.irsCenter),
  };
}

function foreignEntityOf(row: unknown): Partial<DisclosureForeignEntity> | undefined {
  if (!isRecord(row)) return undefined;
  return { name: textOf(row.name), ein: textOf(row.ein), referenceId: textOf(row.referenceId) };
}

/* The 9 digits of an identifying number as entered, dashes and spaces dropped; undefined otherwise. */
const isDigit = (character: string): boolean => character >= "0" && character <= "9";

export function nineDigitsOf(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const digits = [...raw].filter(isDigit).join("");
  const others = [...raw].filter((character) => character !== "-" && character !== " ");
  return digits.length === 9 && others.length === 9 ? digits : undefined;
}

/* A YYYY-MM-DD date as [year, month, day]; undefined when malformed. */
export function datePartsOf(raw: string | undefined): [string, string, string] | undefined {
  const parts = raw?.split("-") ?? [];
  if (parts.length !== 3) return undefined;
  const [year, month, day] = parts;
  if (year.length !== 4 || month.length !== 2 || day.length !== 2) return undefined;
  return parts.every((part) => [...part].every(isDigit)) ? [year, month, day] : undefined;
}

function missingItemAnswers(item: Partial<DisclosureItem>, index: number): string[] {
  const needed: Array<[string, unknown]> = [
    ["item", item.item],
    ["description", item.description],
    ["formOrSchedule", item.formOrSchedule],
    ["line", item.line],
    ["amount", item.amount ?? item.amountField],
    ["explanation", item.explanation],
  ];
  return needed
    .filter(([, answer]) => answer === undefined)
    .map(([name]) => `items[${index}].${name}`);
}

function missingPassThroughAnswers(entity: Partial<DisclosurePassThroughEntity>): string[] {
  const needed: Array<[string, unknown]> = [
    ["nameAndAddress", entity.nameAndAddress],
    ["identifyingNumber", nineDigitsOf(entity.identifyingNumber)],
    ["taxYearBegin", datePartsOf(entity.taxYearBegin)],
    ["taxYearEnd", datePartsOf(entity.taxYearEnd)],
    ["irsCenter", entity.efiled === true ? "e-file" : entity.irsCenter],
  ];
  return needed
    .filter(([, answer]) => answer === undefined)
    .map(([name]) => `passThroughEntity.${name}`);
}

/*
 * The reference ID number is needed only with no EIN: the information return
 * requires one "only in cases where no EIN was entered"
 * (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b03;
 * irs-8865-inst-2025::sec::item-g2-b::b01), and Form 8275 repeats the one
 * entered there (irs-8275-inst-2025::sec::specific-instructions::b01).
 */
function missingForeignEntityAnswers(entity: Partial<DisclosureForeignEntity>): string[] {
  const badEin = entity.ein !== undefined && nineDigitsOf(entity.ein) === undefined;
  const hasEin = nineDigitsOf(entity.ein) !== undefined;
  const needed: Array<[string, unknown]> = [
    ["name", entity.name],
    ["referenceId", hasEin ? "not needed" : entity.referenceId],
  ];
  return [
    ...needed.filter(([, answer]) => answer === undefined).map(([name]) => name),
    ...(badEin ? ["ein"] : []),
  ].map((name) => `foreignEntity.${name}`);
}

/*
 * The answers a filed Form 8275 needs and the fact lacks: at least one item,
 * and for each item columns (b) to (f) and its Part II explanation ("Be sure to
 * provide all of the information requested in Parts I, II, and III (if
 * applicable)", specific-instructions::b01). Column (a) is needed only for a
 * position contrary to a rule (part-i::b01), so it is optional. Part III and the
 * foreign entity lines are needed only when the statement names an entity.
 */
export function missingDisclosureAnswers(value: ParsedDisclosureStatement): string[] {
  return [
    ...(value.items.length === 0 ? ["items"] : []),
    ...value.items.flatMap(missingItemAnswers),
    ...(value.passThroughEntity ? missingPassThroughAnswers(value.passThroughEntity) : []),
    ...(value.foreignEntity ? missingForeignEntityAnswers(value.foreignEntity) : []),
  ];
}

function statementOf(raw: unknown): ParsedDisclosureStatement {
  if (!isRecord(raw)) return { items: [] };
  return {
    items: Array.isArray(raw.items) ? raw.items.map(itemOf) : [],
    passThroughEntity: passThroughOf(raw.passThroughEntity),
    foreignEntity: foreignEntityOf(raw.foreignEntity),
  };
}

/* Every disclosure statement fact, in the order recorded: the order of the Forms 8275. */
export function getDisclosureStatementFacts(
  facts: ReadonlyArray<FactRow>,
): DisclosureStatementFact[] {
  return facts
    .filter(
      (row) =>
        row.category === DISCLOSURE_STATEMENT_CATEGORY && isDisclosureStatementFactKey(row.key),
    )
    .map((row) => {
      const value = statementOf(row.value);
      return { key: row.key, value, missing: missingDisclosureAnswers(value) };
    });
}
