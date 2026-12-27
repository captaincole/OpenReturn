/*
 * The words the ID matcher reads, as data. A label says what the number after
 * it is. Most lists merge those of an earlier redaction tool for tax forms (its
 * account, ID and SSN-negative label files) with the phrasings people type in
 * chat. All are lower case and match whole words: "ref" does not hit "refund".
 */

/* A kind word. The nearest one before a nine-digit number names its kind. */
export const KIND_LABELS = {
  ssn: ["ssn", "ssns", "ss#", "ss no", "social security", "ssa number", "soc sec", "social"],
  itin: ["itin", "itins"],
  atin: ["atin"],
  ein: ["ein", "eins", "fein", "employer identification", "employer id"],
  tin: [
    "tin",
    "tax id",
    "taxpayer identification",
    "identifying number",
    "identification number",
    "identification no",
  ],
  rtn: ["routing", "rtn", "aba", "transit", "direct deposit"],
} as const;

/*
 * A bank account label. With a number word after it ("account number",
 * "acct #") a short value counts; alone, only a long one (idAccounts.ts).
 */
export const ACCOUNT_LABELS = [
  "account",
  "accounts",
  "acct",
  "a/c",
  "checking",
  "savings",
  "direct deposit to",
];

/* What turns "account" into "account number", and "policy" into a label at all. */
export const NUMBER_WORDS = ["number", "numbers", "no.", "no", "num", "#", "id"];

/*
 * Identifiers that are neither a tax ID nor a bank number: the value after one
 * becomes an [ID-n] token. The first list needs a number word ("control
 * number", "member ID", "state ID no."); the second stands alone.
 */
export const ID_LABELS = {
  numbered: [
    "control",
    "policy",
    "card",
    "claim",
    "medical record",
    "loan",
    "member",
    "participant",
    "state id",
    "state tax",
    "state tax id",
    "state identification",
    "vehicle identification",
    "vehicle or other identification",
    "building identification",
    "personal identification",
  ],
  alone: [
    "marketplace identifier",
    "efin",
    "nmls",
    "vin",
    "pin",
    "mrn",
    "dln",
    "dl",
    ...["driver's", "driver\u2019s", "drivers", "driver"].flatMap((whose) => [
      `${whose} license`,
      `${whose} licence`,
    ]),
  ],
};

/*
 * On a page, "… number", "… no." and "… ID" name an identifier, except after one
 * of these: a public number, a place on the form or in a text, a count, or what
 * another kind covers (redact/idPrinted.ts).
 */
export const NOT_IDENTIFIERS = [
  "omb",
  "cat",
  "catalog",
  "cusip",
  "isin",
  "symbol",
  "form",
  "schedule",
  "attachment",
  "sequence",
  "box",
  "line",
  "item",
  "part",
  "page",
  "copy",
  "question",
  "section",
  "sec",
  "publication",
  "pub",
  "notice",
  "law",
  "proc",
  "procedure",
  "ruling",
  "regulation",
  "code",
  "codes",
  "version",
  "revision",
  "rev",
  "year",
  "check",
  "invoice",
  "order",
  "receipt",
  "transaction",
  "phone",
  "telephone",
  "tel",
  "mobile",
  "cell",
  "fax",
  "toll free",
  "contact",
  "zip",
  "postal",
  "street",
  "house",
  "apt",
  "apartment",
  "suite",
  "ste",
  "room",
  "unit",
  "floor",
  "route",
];

/* Any of these before an SSN-shaped number keeps it, whatever else is there. */
export const POSITIVE_WORDS = [
  "taxpayer",
  "identification",
  "spouse",
  "wife",
  "husband",
  "dependent",
  "child",
  "son",
  "daughter",
  "recipient",
  "employee",
  "beneficiary",
];

/*
 * Marks an SSN-shaped number as something else, but only right before it
 * ("Order #666-12-3456", "Ref: …"). Words that are also verbs count only with
 * a number word, so "Can I check 666-12-3456?" is still covered.
 */
export const NEGATIVE_LABELS = {
  adjacent: [
    "order",
    "ref",
    "txn",
    "transaction",
    "cheque",
    "cusip",
    "invoice",
    "confirmation",
    "tracking",
    "receipt",
    "ticket",
  ],
  numbered: ["check", "case", "document"],
};

/* A bare nine-digit number after one of these is that field's, not an ID. */
export const OTHER_FIELD_LABELS = [
  "control",
  "phone",
  "telephone",
  "mobile",
  "fax",
  "zip code",
  "zip",
];

/*
 * Near an account label these make the sentence about money, not about the
 * account's number: "85000 is my checking balance", "the interest from savings
 * was 123456".
 */
export const MONEY_WORDS = [
  "balance",
  "worth",
  "total",
  "amount",
  "value",
  "interest",
  "dividend",
  "dividends",
  "earnings",
  "earned",
  "income",
  "wages",
  "proceeds",
  "contribution",
  "contributions",
  "limit",
  "paid",
  "owed",
  "cost",
];
