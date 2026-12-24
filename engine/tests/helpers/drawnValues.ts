/*
 * Checks a made document against the values it was made from: every value is on
 * the page and recorded, every recorded text is one of the values, no two
 * values overlap, and none leaves the page.
 */

import { PDFPage } from "@cantoo/pdf-lib";
import { PAGE_H, PAGE_W, widthOf, type DrawnValue } from "../scenarios/documents/draw.js";
import type { DocumentParties } from "../scenarios/documents/layout.js";

export type Leaf = string | number | boolean;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Each value of an object with its path: ["box12.0.amount", 714.36]. A blank and a false are left out. */
function leavesOf(value: unknown, path = ""): Array<[path: string, leaf: Leaf]> {
  if (isObject(value))
    return Object.entries(value).flatMap(([key, item]) =>
      leavesOf(item, path === "" ? key : `${path}.${key}`),
    );
  if (value === undefined || value === null || value === "" || value === false) return [];
  return [[path, value as Leaf]];
}

/* What a value object calls the two parties. A page records them under one name. */
const PARTY_NAMES: Array<[RegExp, string]> = [
  [
    /^((employer|payer|lender|filer|entity|broker|issuer)Name|name|institution\.name)$/,
    "issuer.name",
  ],
  [/^((employer|payer|lender|filer|entity)(Tin|Ein)|tin)$/, "issuer.tin"],
  [/^phone$/, "issuer.phone"],
  [/^studentName$/, "recipient.name"],
  [/^(studentTin|recipient\.ssn)$/, "recipient.tin"],
  [/^address\.street$/, "recipient.street"],
];

/* A name and an address that a value holds in parts and a document prints whole. */
function wholeParties(value: Record<string, unknown>): Record<string, unknown> {
  const join = (...parts: unknown[]) => parts.filter(Boolean).join(" ");
  const address = (party: string, parts: unknown) =>
    isObject(parts) && {
      [`${party}.street`]: join(parts.line1, parts.line2),
      [`${party}.cityStateZip`]: join(parts.city, parts.state, parts.zip),
    };
  const { employee, employerAddress, filerAddress, careAddress, address: own, ...rest } = value;
  const person = isObject(employee) && {
    "recipient.name": join(
      employee.firstName,
      employee.middleInitial,
      employee.lastName,
      employee.suffix,
    ),
    "recipient.tin": employee.ssn,
    ...address("recipient", employee.address),
  };
  /* A care provider's own address has lines; Form 1095-A prints the parts of the recipient's. */
  const isProvider = isObject(own) && "line1" in own;
  return {
    ...rest,
    ...address("issuer", employerAddress ?? filerAddress ?? (isProvider && own)),
    ...address("careAddress", careAddress),
    ...(!isProvider && { address: own }),
    ...person,
  };
}

/*
 * Values that a page shows in words, in a heading, or not at all: what the filer
 * or the app adds to a fact, the number of a K-1 box, a sale's Form 8949 box.
 */
const MAY_BE_ABSENT = [
  ...["owner", "form", "foreignCurrency", "boxes.box", "coveredIndividuals.dob"],
  ...["businessId", "farmId", "farmRentalId", "rentalPropertyId", "personalPropertyRental"],
  ...["providerType", "householdEmployee", "employerProvided", "barredRelative", "taxExempt"],
  ...["sales.box", "sales.stockPlan", "sales.trade.tradeId", "sales.trade.kind"],
  ...["sales.trade.adjustmentCode", "sales.trade.adjustmentAmount", "sales.trade.noShareCount"],
  ...["dividendPayments.kind", "interestPayments.kind", "institution.address"],
  ...["earnings.less.boxes", "earnings.plus.boxes", "interestInDollars", "interest.date"],
  "onRecordOf",
];

/* A mark stands beside one of several choices, whose names the form prints itself. */
const CHOICES = ["partnerType", "filerType", "transactionType", "box5"];

/* Amounts above zero that a page prints as taken away. */
const TAKEN_AWAY = ["capitalAccount.withdrawalsAndDistributions", "interest.taxWithheld"];

const withoutPositions = (path: string): string => path.replace(/\.\d+(?=\.|$)/g, "");

/* "$ (1,204.50)" and "-1,204.50" are below zero, "12.5 %" is 12.5, "NONE" is 0. */
function amountIn(text: string): number {
  const digits = text.replace(/[$%(),\s-]/g, "").replace(/^NONE$/, "0");
  const amount = digits === "" ? NaN : Number(digits);
  return /^\W*[(-]/.test(text) ? -amount : amount;
}

const plain = (text: string): string =>
  text
    .replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$2/$3/$1")
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Whether a text is the value as a document prints it: "$1,688.41", "XXX-XX-9101", "X". */
export function prints(text: string, value: Leaf, path = ""): boolean {
  if (value === true) return /^\[?X\]?$|^YES$|CORRECTED|^TAX-EXEMPT|\bEXECUTOR$/i.test(text);
  if (typeof value === "number") {
    return amountIn(text) === (TAKEN_AWAY.includes(path) ? -value : value);
  }
  if (text === "X") return CHOICES.includes(path);
  const [printed, wanted] = [plain(text), plain(String(value))];
  /* The claim number on a Form SSA-1099 is the beneficiary's number and a letter. */
  if (printed === wanted || (path === "recipient.tin" && printed === `${wanted}a`)) return true;
  const isMasked = /^[x•*]{2,3}-?[x•*]{2,3}-?\d{4}$/.test(printed);
  return isMasked && printed.slice(-4) === wanted.slice(-4);
}

/* A long value is recorded in parts, in reading order: a name on two lines or in two cells. */
function wrongTexts(texts: string[], value: Leaf, path: string): string[] {
  let open: string[] = [];
  for (const text of texts) {
    open.push(text);
    if (prints(open.join(" "), value, path)) open = [];
  }
  return open;
}

/* Capitals only touch when lines are set too tight, so half a point is an overlap. */
function overlap(left: DrawnValue, right: DrawnValue): boolean {
  if (left.page !== right.page) return false;
  const shared = (axis: 0 | 1) =>
    Math.min(left.box[axis] + left.box[axis + 2]!, right.box[axis] + right.box[axis + 2]!) -
    Math.max(left.box[axis], right.box[axis]);
  return shared(0) > 0.5 && shared(1) > 0.5;
}

/* 12 points at the sides and the top, and the test-data line at the bottom. */
const isOffPage = ({ box: [xPos, yPos, width, height] }: DrawnValue): boolean =>
  xPos < 12 || yPos < 12 || xPos + width > PAGE_W - 12 || yPos + height > PAGE_H - 15;

function placeProblems(drawn: DrawnValue[]): string[] {
  return drawn.flatMap((left, index) => [
    ...(isOffPage(left) ? [`off the page: ${left.field} at ${left.box.join(", ")}`] : []),
    ...drawn
      .slice(index + 1)
      .filter((right) => overlap(left, right))
      .map((right) => `overlap on page ${left.page}: ${left.field} and ${right.field}`),
  ]);
}

/**
 * What is wrong, one line each. Empty when the document is right. A "printed."
 * is the layout's own: the test of that layout checks its sums.
 */
export function drawnProblems(
  drawn: DrawnValue[],
  value: object,
  parties: DocumentParties,
  /** Value paths, without list positions, that this layout leaves out. */
  notPrinted: string[] = [],
): string[] {
  const own = leavesOf(wholeParties(value as Record<string, unknown>)).map(
    ([path, leaf]): [string, Leaf] => [
      PARTY_NAMES.find(([name]) => name.test(path))?.[1] ?? path,
      leaf,
    ],
  );
  const expected = new Map<string, Leaf>([...leavesOf(parties), ...own]);
  const texts = new Map<string, string[]>();
  for (const { field, text } of drawn.filter(({ field }) => !field.startsWith("printed.")))
    texts.set(field, [...(texts.get(field) ?? []), text]);

  const mayBeAbsent = (path: string) => {
    const general = `${withoutPositions(path)}.`;
    return [...MAY_BE_ABSENT, ...notPrinted].some((name) => general.startsWith(`${name}.`));
  };
  /* An empty box is a zero. */
  const missing = [...expected].filter(
    ([path, leaf]) => leaf !== 0 && !texts.has(path) && !mayBeAbsent(path),
  );
  /* A "No" that is printed or marked is the value false, which leavesOf() leaves out. */
  const isFalse = (path: string) =>
    path.split(".").reduce<unknown>((at, key) => (isObject(at) ? at[key] : at), value) === false;
  const saysNo = (field: string, found: string[]) =>
    isFalse(field) && found.every((text) => /^(NO|X)$|\bTRUSTEE$/i.test(text));
  const wrong = [...texts].flatMap(([field, found]) => {
    if (saysNo(field, found)) return [];
    const leaf = expected.get(field);
    const texts = leaf === undefined ? found : wrongTexts(found, leaf, withoutPositions(field));
    return texts.length > 0
      ? [`not the value: ${field} = ${leaf}, drawn ${texts.join(" | ")}`]
      : [];
  });
  return [
    ...missing.map(([path, leaf]) => `not drawn: ${path} = ${leaf}`),
    ...wrong,
    ...placeProblems(drawn),
  ];
}

/* An amount, a date, a phone or an ID. After a dash, "to" and "before" a date is the form's own. */
const LOOKS_LIKE_A_VALUE =
  /(?<![\d.])[\d,]*\d\.\d\d(?![\d.])|(?<!—)\b\d\d\/\d\d\/\d{4}|(?<!to |before )\b[A-Z][a-z]{2,8} \d{1,2}, \d{4}|\b\d{3}-\d\d-\d{4}\b|\b\d\d-\d{7}\b|\b\d{3}-\d{3}-\d{4}\b/g;

/**
 * What a layout prints and does not record: each amount, date, number and party
 * on its pages that lies in no recorded place.
 */
export async function notRecorded(
  draw: () => Promise<{ drawn: DrawnValue[] }>,
  { issuer, recipient }: DocumentParties,
): Promise<string[]> {
  const parties = [recipient.name, recipient.street, issuer.street].map((text) =>
    text.toUpperCase(),
  );
  const found: Array<{ text: string; page: PDFPage; x: number; y: number; width: number }> = [];
  const { drawText } = PDFPage.prototype;
  PDFPage.prototype.drawText = function (whole, options) {
    const { x: left = 0, y: base = 0, size = 0, font } = options ?? {};
    const values = [...whole.matchAll(LOOKS_LIKE_A_VALUE)].map(([text]) => text);
    const names = parties.filter((name) => whole.toUpperCase().includes(name));
    for (const text of [...values, ...names]) {
      const start = whole.toUpperCase().indexOf(text.toUpperCase());
      const before = widthOf(font!, whole.slice(0, start), size);
      const width = widthOf(font!, whole.slice(start, start + text.length), size);
      found.push({ text, page: this, x: left + before, y: PAGE_H - base, width });
    }
    drawText.call(this, whole, options);
  };
  try {
    const { drawn } = await draw();
    const isRecorded = ({ page, x, y, width }: (typeof found)[number]) =>
      drawn.some(
        ({ page: number, box: [left, top, wide, high] }) =>
          page.doc.getPages()[number - 1] === page &&
          Math.abs(top + high - y) < 1 &&
          left < x + 1 &&
          left + wide > x + width - 1,
      );
    return found.filter((text) => !isRecorded(text)).map(({ text }) => text);
  } finally {
    PDFPage.prototype.drawText = drawText;
  }
}
