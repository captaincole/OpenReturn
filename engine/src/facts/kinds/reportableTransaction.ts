/*
 * Form 8886: one reportable transaction the return discloses. "Use Form 8886
 * to disclose information for each reportable transaction in which you
 * participated", one form for each transaction, or one for transactions that
 * "are the same or substantially similar" (irs-8886-inst-2025::sec::purpose-of-form::b01).
 *
 * Every answer is stated. The engine does not decide whether a transaction is
 * reportable: the categories (listed, confidential, contractual protection,
 * loss, transaction of interest) turn on published guidance, advisor fees and
 * the section 165 loss thresholds (listed-transactions::b01 to
 * loss-transactions::b04), and the taxpayer or the preparer answers them. A
 * fact is a transaction to disclose this year. The amounts the transaction
 * puts on the return are recorded where they land (a Schedule K-1, a Form
 * 8949 row), never here. No document holds these answers.
 */

type FactRow = { key: string; value: unknown; category: string };

/* Line 2, a to e: "Check the box(es) for all categories that apply" (line-2::b01). */
export const REPORTABLE_TRANSACTION_TYPES = [
  "listed",
  "confidential",
  "contractual_protection",
  "loss",
  "transaction_of_interest",
] as const;
export type ReportableTransactionType = (typeof REPORTABLE_TRANSACTION_TYPES)[number];

/* Line 7a: the boxes of the form, in the order printed (irs-8886-face-2025::sec::face-page-2::b01). */
export const TAX_BENEFIT_KINDS = [
  "deductions",
  "exclusions_from_gross_income",
  "absence_of_basis_adjustments",
  "tax_credits",
  "capital_loss",
  "nonrecognition_of_gain",
  "deferral",
  "ordinary_loss",
  "adjustments_to_basis",
  "other",
] as const;
export type TaxBenefitKind = (typeof TAX_BENEFIT_KINDS)[number];

/* Line 5a: "indicate whether each entity is a partnership, S corporation, or trust" (line-5::b01). */
export const TRANSACTION_ENTITY_TYPES = ["partnership", "s_corporation", "trust"] as const;
export type TransactionEntityType = (typeof TRANSACTION_ENTITY_TYPES)[number];

export interface TransactionAddress {
  line1: string;
  city: string;
  /* Two letters, as the form's State box takes. */
  state: string;
  zip: string;
}

/* Line 5: an entity through which the taxpayer took part (line-5::b01). */
export interface TransactionEntity {
  type: TransactionEntityType;
  /* "if the entity is foreign, check the box for 'Foreign'". Absent: not foreign. */
  foreign?: boolean;
  name: string;
  /* Line 5c, "if known": nine digits; the hyphen is optional. */
  ein?: string;
  /* Line 5d: whether a Schedule K-1 came; false prints "none". */
  k1Received: boolean;
  /* Line 5d, when k1Received: the date it came, YYYY-MM-DD. */
  k1ReceivedDate?: string;
}

/* Line 6: a person paid a fee who promoted, solicited or recommended, or gave tax advice (line-6::b01). */
export interface TransactionFeeRecipient {
  name: string;
  /* SSN or EIN, "if known", with hyphens. */
  identifyingNumber?: string;
  /* "the approximate fees paid", in dollars. */
  feesPaid: number;
  address: TransactionAddress;
}

/* Line 8: an individual or entity involved in the transaction (line-8::b01). */
export interface TransactionParty {
  /* The three boxes; absent: not checked. A party may check none (federal/8886/QUESTIONS.md item 1). */
  taxExempt?: boolean;
  foreign?: boolean;
  related?: boolean;
  name: string;
  /* EIN or SSN with hyphens, "if known". */
  identifyingNumber?: string;
  /* The address on one or two lines ("\n" starts the second), "if known". */
  address?: string;
  /*
   * The involvement (purchaser, lender, seller, broker), a foreign entity's
   * country of incorporation or existence, and how a related party is related.
   */
  description: string;
}

export interface ReportableTransactionFactValue {
  /* Line 1a: the name, or a short identifying description (line-1a::b01). */
  name: string;
  /* Line 1b: the first year the taxpayer participated, YYYY (line-1b::b01). */
  initialYear?: number;
  /*
   * Line 1b, when reporting more than one substantially similar transaction
   * (line 4 > 1): all initial years, each YYYY (line-1b::b01).
   */
  initialYears?: number[];
  /* Line 1c: each reportable transaction number received, "MA" ones too (line-1c::b01). Absent: none. */
  registrationNumber?: string;
  /* Line 2: at least one category. */
  types: ReportableTransactionType[];
  /* Line 3, with a listed transaction or a transaction of interest: the published guidance (line-3::b01). */
  publishedGuidance?: string;
  /* Line 4: the number of "same as or substantially similar" transactions on this form, at least 1. */
  similarTransactions: number;
  /* Item C: the first year this transaction is disclosed (item-c::b01). */
  initialYearFiler: boolean;
  /* Item C: a protective disclosure under Regulations section 1.6011-4(f). */
  protectiveDisclosure: boolean;
  /* Line 5, in column order. Absent or empty: no entity. */
  entities?: TransactionEntity[];
  /* Line 6, in row order. Absent or empty: no fee paid. */
  feeRecipients?: TransactionFeeRecipient[];
  /* Line 7a: at least one kind. */
  taxBenefits: TaxBenefitKind[];
  /* Line 7a "Other": the benefit, when taxBenefits has "other" (line-7a::b01). */
  otherTaxBenefit?: string;
  /* Line 7b: the total anticipated benefits over the life of the transaction, in dollars (line-7b::b01). */
  totalTaxBenefits: number;
  /* Line 7c: the anticipated number of tax years (line-7c::b01). */
  benefitYears: number;
  /* Line 7d: the total investment or basis, in dollars (line-7d::b01). */
  totalInvestment: number;
  /* Line 7e: the description (line-7e::b01 to b03). A line break starts a new row. */
  description: string;
  /* Line 8, in row order. Absent or empty: no party to list. */
  parties?: TransactionParty[];
}

/* The recorded answers, each kept only when it has the right type. */
export type ParsedReportableTransaction = Omit<
  Partial<ReportableTransactionFactValue>,
  "entities" | "feeRecipients" | "parties"
> & {
  entities: Array<Partial<TransactionEntity>>;
  feeRecipients: Array<
    Omit<Partial<TransactionFeeRecipient>, "address"> & {
      address: Partial<TransactionAddress>;
    }
  >;
  parties: Array<Partial<TransactionParty>>;
};

export interface ReportableTransactionFact {
  key: string;
  value: ParsedReportableTransaction;
  /* The answers the form needs that the fact does not hold (missingReportableTransactionAnswers). */
  missing: string[];
}

const REPORTABLE_TRANSACTION_CATEGORY = "other";
const REPORTABLE_TRANSACTION_PREFIX = "reportable_transaction.";

export function makeReportableTransactionFactKey(transactionSlug: string): string {
  return `${REPORTABLE_TRANSACTION_PREFIX}${transactionSlug}`;
}

export function isReportableTransactionFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === REPORTABLE_TRANSACTION_PREFIX && parts[1] !== "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value : undefined;

/*
 * Regulations section 1.6011-4(d) and irs-8886-inst-2025::sec::multiple-disclosures::b03
 * prohibit "Information provided upon request", "Details available upon request",
 * and similar statements in narrative disclosure fields. Match standalone
 * upon-request placeholders and explicit "information/details ... upon request"
 * clauses without rejecting ordinary prose describing transaction terms.
 */
const STANDALONE_UPON_REQUEST =
  /^["']?(?:(?:additional|further|more|full|complete|supporting|all)\s+)?(?:(?:information|details|facts|description|documents?|documentation|records?|data|particulars)\s+)?(?:(?:is|are|will\s+be|can\s+be|to\s+be)\s+)?(?:(?:provided|available|furnished|supplied|disclosed|given|made\s+available)\s+)?(?:upon|on)\s+(?:irs\s+)?request(?:\s+(?:by|from|of)\s+(?:the\s+)?irs)?[.!?]*["']?$/i;

const EMBEDDED_UPON_REQUEST =
  /\b(?:information|details|facts|description|particulars)\s+(?:(?:is|are|will\s+be|can\s+be|to\s+be)\s+)?(?:provided|available|furnished|supplied|disclosed|made\s+available)\s+(?:upon|on)\s+(?:irs\s+)?request(?:\s+(?:by|from|of)\s+(?:the\s+)?irs)?(?=$|[.,;!?)"']|\s+(?!(?:by|from|of|to)\b))/i;

function isUponRequestPlaceholder(text: string): boolean {
  const normalized = text.trim().replace(/\s+/g, " ");
  return STANDALONE_UPON_REQUEST.test(normalized) || EMBEDDED_UPON_REQUEST.test(normalized);
}

function disclosureTextOf(value: unknown): string | undefined {
  const text = textOf(value);
  return text !== undefined && !isUponRequestPlaceholder(text) ? text : undefined;
}

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

const amountOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;

const countOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 ? value : undefined;

/* Line 1b requires four-digit YYYY format (irs-8886-inst-2025::sec::line-1b::b01). */
const yearOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isInteger(value) && value >= 1000 && value <= 9999
    ? value
    : undefined;

/*
 * Multiple initial years for grouped transactions (line 4 > 1): every entry
 * must be a 4-digit YYYY integer, deduplicated in ascending order. Multiple
 * distinct years are rejected when similarTransactions is 1.
 */
function initialYearListOf(
  value: unknown,
  similarTransactions: number | undefined,
): number[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const parsed = value.map(yearOf);
  if (parsed.some((year) => year === undefined)) return undefined;
  const distinct = [...new Set(parsed as number[])].sort((left, right) => left - right);
  if (similarTransactions === 1 && distinct.length > 1) return undefined;
  return distinct;
}

/* The validated initial year(s) for line 1b, from initialYears or single initialYear. */
export function initialYearsOf(value: ParsedReportableTransaction): number[] | undefined {
  if (value.initialYears !== undefined) {
    return initialYearListOf(value.initialYears, value.similarTransactions);
  }
  const single = yearOf(value.initialYear);
  return single === undefined ? undefined : [single];
}

/* The members of a closed list that the answer names, in the list's order. */
function choicesOf<T extends string>(value: unknown, allowed: readonly T[]): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const chosen = allowed.filter((choice) => value.includes(choice));
  return chosen.length > 0 ? chosen : undefined;
}

const recordsOf = (value: unknown): Array<Record<string, unknown>> =>
  Array.isArray(value) ? value.map((each) => (isRecord(each) ? each : {})) : [];

const DIGITS = "0123456789";
const digitsOf = (text: string): string =>
  [...text].filter((char) => DIGITS.includes(char)).join("");

/* A date as YYYY-MM-DD: three parts of 4, 2 and 2 digits. */
function isoDateOf(value: unknown): string | undefined {
  const text = textOf(value);
  const parts = text?.split("-") ?? [];
  const lengths = parts.map((part) => (digitsOf(part) === part ? part.length : 0));
  return lengths.join(",") === "4,2,2" ? text : undefined;
}

/* An EIN with nine digits, with or without its hyphen. */
function einOf(value: unknown): string | undefined {
  const text = textOf(value);
  return text !== undefined && digitsOf(text).length === 9 ? text : undefined;
}

function entityOf(row: Record<string, unknown>): Partial<TransactionEntity> {
  return {
    type: TRANSACTION_ENTITY_TYPES.find((type) => type === row.type),
    foreign: flagOf(row.foreign),
    name: textOf(row.name),
    ein: einOf(row.ein),
    k1Received: flagOf(row.k1Received),
    k1ReceivedDate: isoDateOf(row.k1ReceivedDate),
  };
}

function addressOf(value: unknown): Partial<TransactionAddress> {
  const row = isRecord(value) ? value : {};
  return {
    line1: textOf(row.line1),
    city: textOf(row.city),
    state: textOf(row.state),
    zip: textOf(row.zip),
  };
}

function feeRecipientOf(
  row: Record<string, unknown>,
): ParsedReportableTransaction["feeRecipients"][number] {
  return {
    name: textOf(row.name),
    identifyingNumber: textOf(row.identifyingNumber),
    feesPaid: amountOf(row.feesPaid),
    address: addressOf(row.address),
  };
}

function partyOf(row: Record<string, unknown>): Partial<TransactionParty> {
  return {
    taxExempt: flagOf(row.taxExempt),
    foreign: flagOf(row.foreign),
    related: flagOf(row.related),
    name: textOf(row.name),
    identifyingNumber: textOf(row.identifyingNumber),
    address: textOf(row.address),
    description: disclosureTextOf(row.description),
  };
}

function answersOf(row: Record<string, unknown>): ParsedReportableTransaction {
  const similarTransactions = countOf(row.similarTransactions);
  const hasInitialYears = row.initialYears !== undefined;
  return {
    name: disclosureTextOf(row.name),
    initialYear: hasInitialYears ? undefined : yearOf(row.initialYear),
    initialYears: hasInitialYears
      ? initialYearListOf(row.initialYears, similarTransactions)
      : undefined,
    registrationNumber: textOf(row.registrationNumber),
    types: choicesOf(row.types, REPORTABLE_TRANSACTION_TYPES),
    publishedGuidance: textOf(row.publishedGuidance),
    similarTransactions,
    initialYearFiler: flagOf(row.initialYearFiler),
    protectiveDisclosure: flagOf(row.protectiveDisclosure),
    entities: recordsOf(row.entities).map(entityOf),
    feeRecipients: recordsOf(row.feeRecipients).map(feeRecipientOf),
    taxBenefits: choicesOf(row.taxBenefits, TAX_BENEFIT_KINDS),
    otherTaxBenefit: disclosureTextOf(row.otherTaxBenefit),
    totalTaxBenefits: amountOf(row.totalTaxBenefits),
    benefitYears: countOf(row.benefitYears),
    totalInvestment: amountOf(row.totalInvestment),
    description: disclosureTextOf(row.description),
    parties: recordsOf(row.parties).map(partyOf),
  };
}

/* The names of the answers in `needed` that are undefined, each with its prefix. */
const absent = (prefix: string, needed: Array<[string, unknown]>): string[] =>
  needed.filter(([, answer]) => answer === undefined).map(([name]) => `${prefix}${name}`);

/* Line 3 is needed "If you checked box 2a or 2e" (irs-8886-face-2025::sec::face-page-1::b02). */
export const needsPublishedGuidance = (types: readonly ReportableTransactionType[] | undefined) =>
  types?.includes("listed") === true || types?.includes("transaction_of_interest") === true;

function missingInLists(value: ParsedReportableTransaction): string[] {
  const entities = value.entities.flatMap((entity, index) =>
    absent(`entities.${index}.`, [
      ["type", entity.type],
      ["name", entity.name],
      ["k1Received", entity.k1Received],
      ["k1ReceivedDate", entity.k1Received === true ? entity.k1ReceivedDate : true],
    ]),
  );
  const fees = value.feeRecipients.flatMap((recipient, index) =>
    absent(`feeRecipients.${index}.`, [
      ["name", recipient.name],
      ["feesPaid", recipient.feesPaid],
      ["address.line1", recipient.address.line1],
      ["address.city", recipient.address.city],
      ["address.state", recipient.address.state],
      ["address.zip", recipient.address.zip],
    ]),
  );
  const parties = value.parties.flatMap((party, index) =>
    absent(`parties.${index}.`, [
      ["name", party.name],
      ["description", party.description],
    ]),
  );
  return [...entities, ...fees, ...parties];
}

/*
 * The answers a filed Form 8886 needs and the fact lacks. "Form 8886 must be
 * completed in its entirety" (specific-instructions::b01); line 1c, an
 * entity's EIN, an advisor's number and a party's number and address are "if
 * known" or only when received, so they are optional.
 */
export function missingReportableTransactionAnswers(value: ParsedReportableTransaction): string[] {
  const other = value.taxBenefits?.includes("other") === true;
  return [
    ...absent("", [
      ["name", value.name],
      ["initialYear", initialYearsOf(value)],
      ["types", value.types],
      ["publishedGuidance", needsPublishedGuidance(value.types) ? value.publishedGuidance : true],
      ["similarTransactions", value.similarTransactions],
      ["initialYearFiler", value.initialYearFiler],
      ["protectiveDisclosure", value.protectiveDisclosure],
      ["taxBenefits", value.taxBenefits],
      ["otherTaxBenefit", other ? value.otherTaxBenefit : true],
      ["totalTaxBenefits", value.totalTaxBenefits],
      ["benefitYears", value.benefitYears],
      ["totalInvestment", value.totalInvestment],
      ["description", value.description],
    ]),
    ...missingInLists(value),
  ];
}

/* Every reportable transaction fact, in the order recorded: the order of the Forms 8886. */
export function getReportableTransactionFacts(
  facts: ReadonlyArray<FactRow>,
): ReportableTransactionFact[] {
  return facts
    .filter(
      (row) =>
        row.category === REPORTABLE_TRANSACTION_CATEGORY && isReportableTransactionFactKey(row.key),
    )
    .map((row) => {
      const value = answersOf(isRecord(row.value) ? row.value : {});
      return { key: row.key, value, missing: missingReportableTransactionAnswers(value) };
    });
}
