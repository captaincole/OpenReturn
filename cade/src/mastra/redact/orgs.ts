import { afterColonsIn, isStreetLine, type Labeled, labeledIn, overAddressesIn } from "./columns";
import type { OnPage } from "./find";
import { type Cell, rowsOf } from "./grid";
import type { Found } from "./idFields";
import { labelFromPrint } from "./idFields";
import { inSales, type Reading, TOKEN_CHAR } from "./idText";
import { fieldKind } from "./kinds";
import { FIRM, FORM_WORDS, nameLabel } from "./nameLabels";
import { COMPANY, ENDING_WORDS, hasEnding, isSure, MAY_END, OF_PLACE } from "./orgEndings";
import { orgsInReply, orgsInTalk, type Span } from "./orgTalk";
import {
  isCompany,
  isHeading,
  isKindOnly,
  isLabelText,
  isLabelWords,
  isPersonName,
  isPublicBody,
  NO_ANSWER,
  saysLabel,
  startsPublic,
} from "./orgWords";
import { isBusiness, isSomeone, isWrap, personAt } from "./people";
import { fold, isEverydayText, isOneWord, isOwnWord } from "./words";

/*
 * Finds the names of employers, payers, banks and schools: whose W-2 it is says who
 * the taxpayer is, or nearly so. One token for the whole name, "[ORG-1]", since no
 * tool wants a part of it. As with people (names.ts), something must say that one
 * stands there:
 *
 * - a field, a box ("PAYER'S name"), the head of a page, or the place over an address;
 * - an ending that a company has (orgEndings.ts): "Cottonwood Mineral Partners LP";
 * - what is written before or after it: "a W-2 from", "sent me a 1099" (orgTalk.ts);
 * - Cade's question, when the taxpayer answers it.
 *
 * What stays readable, because the return turns on it: public bodies (orgWords.ts),
 * and the securities in a table of trades or dividends.
 */

const LONGEST = 120;
/* A name goes to its first note, number or gap: "Acme Corp (the Company)", "Acme Corp    Page 1". */
const NOTE =
  /^[^\n\t(|]*?(?=\s*(?:$|[\n\t(|]| {2,}| #?[\d/-]*\d{4}|; | - |, (?:as|a|an|its|c\/o|dba|d\/b\/a|checking|savings) ))/;
/*
 * The name that stands at `start`, on one line, unless it is no company's. Over an address,
 * where no label says that it is one, two words nobody knows are a person (names.ts). At
 * the head of a document they may be either.
 */
function firmAt(src: string, start: number, by: "label" | "address" | "head" = "label"): Span[] {
  const text =
    NOTE.exec(src.slice(start, start + LONGEST))?.[0].replace(
      /[\s,;:\u2013\u2014\u201d"*\]-]+$/,
      "",
    ) ?? "";
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  /* "Reno, NV 89501" with its ZIP code, which no name goes over. */
  const [cell] = src.slice(start, start + LONGEST).split(/\n|\t| {2}/);
  if (
    letters < 2 ||
    isKindOnly(text) ||
    isLabelText(text) ||
    isPublicBody(text) ||
    (startsPublic(text) && !hasEnding(text)) ||
    isStreetLine(cell.trim())
  )
    return [];
  /* "To: Dana Whitfield", "Direct: 555-0184" */
  if (/: /.test(text) || src[start + text.length] === ":" || isMostlySmall(text)) return [];
  /* In small letters it is prose, but a scan may read "vanguard Retirement Services". */
  if (!/^(?:\p{Lu}|\d|\p{Lo}|\p{Ll}\p{Lu}|\p{Ll}+ \p{Lu}.*\p{Lu})/u.test(text)) return [];
  const isOne =
    by !== "head" && (isPersonName(text) || (by === "address" && isSomeone(personAt(text, 0))));
  if (isOne && !isBusiness(text)) return [];
  const end = start + text.length;
  return [{ start, end }, ...(hasEnding(text) ? [] : restAcross(src, end))];
}

/* "For questions regarding this K-1, contact" */
function isMostlySmall(text: string): boolean {
  const words = text.split(/\s+/);
  return words.filter((word) => /^\p{Ll}/u.test(word)).length > words.length / 2;
}

/*
 * A scan parts a name as if it stood in two columns or more: "Alamo    Title Company".
 * The pieces up to one with an ending are parts of it.
 */
const MOST_PARTS = 4;
function restAcross(src: string, end: number): Span[] {
  const parts: Span[] = [];
  let at = end;
  while (parts.length < MOST_PARTS) {
    const next = /^( {2,12})(\S+(?: \S+)*)/.exec(src.slice(at, at + 90));
    if (!next || (saysLabel(next[2]) && !ENDING_WORDS.has(fold(next[2])))) return [];
    const start = at + next[1].length;
    at = start + next[2].length;
    parts.push({ start, end: at });
    if (hasEnding(next[2])) return parts;
  }
  return [];
}
/* With no label it may be a person, whom names.ts knows better. */
const guess = (span: Span): Span => ({ ...span, explicit: false });

/* A box, a label and a colon, or a label in the line above, by what the label says. */
function byLabel(src: string, start: number, label: string, colon = false): Span[] {
  const says = nameLabel(label);
  if (!says) return [];
  const [line] = src.slice(start, start + LONGEST).split("\n");
  if (colon && NO_ANSWER.test(line)) return [];
  /* "PAYER" may head a column. "Employer: Best Buy" gives the name, whatever words it has. */
  const sure = says.said || (colon && PARTY.test(label)) || isBusiness(line) || !isOwnLine(line);
  if (says.who === "business" && sure) return firmAt(src, start);
  return isBusiness(line) && hasEnding(line) ? firmAt(src, start) : [];
}
const PARTY = new RegExp(`^(?:${FIRM})$`);
const isOwnLine = (line: string) => line.split(/\s+/).every((word) => isOwnWord(fold(word)));

/*
 * A name on two lines or three goes on until its address begins: "THE LELAND STANFORD /
 * JUNIOR UNIVERSITY / 450 Serra Mall". With no address below, only the first line is one.
 */
const MOST_LINES = 3;
function underLabel(src: string, { label: printed, values }: Labeled): Span[] {
  const cells: Cell[] = [];
  for (const { cell } of values()) if (cells.push(cell) > MOST_LINES) break;
  const [first] = cells;
  if (!first) return [];
  const label = labelFromPrint(printed);
  const found = byLabel(src, first.start, label);
  const street = cells.findIndex(({ text }) => isStreetLine(text));
  if (found.length === 0 || street < 0) return found;
  return [...found, ...cells.slice(1, street).flatMap(({ start }) => firmAt(src, start))];
}

function inColumns(src: string, isPage: boolean): Span[] {
  const rows = rowsOf(src);
  return [
    ...labeledIn(rows).flatMap((labeled) => underLabel(src, labeled)),
    ...overAddressesIn(rows).flatMap((cells) =>
      cells.flatMap(({ start }) => firmAt(src, start, "address").map(guess)),
    ),
    ...(isPage ? inHead(src, rows) : []),
  ];
}

/*
 * The head of a document's page: the first line, when what comes next says how to reach who
 * wrote it, or what the document is: "Okonedo Dental    INVOICE", "Little Acorns / (512) 555-0101".
 */
const HEADED =
  /^(?:(?:phone|tel|fax|call|office|cell)\b.{0,3})?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}|^\S+@\S+\.\w|^(?:https?:\/\/)?(?:www\.)?[\w-]+\.(?:[\w-]+\.)*[a-z]{2,}\b|\b(?:ein|tax id|license|invoice|receipt|statements?|summary|1099|1098|k-1|w-2|letter|bill|report)\b/i;
function inHead(src: string, rows: Cell[][]): Span[] {
  const [first = [], second = []] = rows.filter((cells) => cells.length > 0);
  const next = [...first.slice(1), ...second];
  return first.flatMap(({ start, text }) =>
    next.some((cell) => cell.text !== text && HEADED.test(cell.text)) && !isHeading(text)
      ? firmAt(src, start, "head").map(guess)
      : [],
  );
}
/*
 * "NVIDIA CORP" in a list of trades or holdings, or as what someone sold, is a security
 * that is held, and nobody's employer: the return names it. What says so stands right at
 * the name, or in the columns after it: what kind of paper it is, how many at what price, two dates.
 */
const HOLDING =
  /^ ?@ ?\$?\d|^ {2,}\d{1,2}\/\d{1,2}\/\d{2,4} {2,}\d{1,2}\/\d{1,2}\/\d{2,4} {2,}.*\d\.\d{2}|^,? ?(?:(?:com(?:mon)?|cl(?:ass)? [a-c]|adr|etf|shs?|shares?|stock|notes?|bonds?|preferred|options?)(?![\p{L}'\u2019])|[-\d, ]+(?:shs?|shares?)\b|\d[\d.]*%)|\b(?:cusip|symbol|ticker)\b| {2,}(?!(?:19|20)\d\d )\d[\d,]*(?:\.\d{3,})? {2,}.*\d\.\d{2}|^ +[SL]T +\$/iu;
const OWNED =
  /(?:\b(?:shares?|stock|units?|options?|rsus?|sold|bought|buy|sell|sale|purchased?|invested|holdings?) (?:(?:\d[\d,.]*|my|our|all|some|the|of|in|shares?|units?|stock) )*|\d shs?\.? +|\.\d{3,} +)$/i;
function isHolding(src: string, { start, end }: Span): boolean {
  const lines = src.slice(end, end + 240).split("\n");
  const next = lines.slice(1).find((line) => line.trim()) ?? "";
  return (
    HOLDING.test(lines[0]) ||
    /^\s*(?:cusip|symbol|ticker)\b/i.test(next) ||
    OWNED.test(src.slice(Math.max(0, start - 60), start)) ||
    (/\d\.\d{2}(?!\d)/.test(`${lines[0]}\n${next}`) && inSales(src, start))
  );
}

/*
 * A role, a trade, a number or a small word before the name is no part of it: "Member of Acme
 * LLC", "28 A  Acme LP", "BUY 50 ABC Corp". That "84 Lumber" is shown its 84 gives nothing away.
 */
const LEAD =
  /^(?:(?:(?:part|line|box|item|column) (?:[ivx]{1,4}|\d{1,2}[a-z]?)|\d{1,2} ?[a-d]|\d{1,3}(?= \p{Lu})|bought|sold|buy|sell|shs?\.?|the (?:partnership|company|corporation|bank|lender|employer|payer),|member|manager|partner|owner|trustee|agent|employer|payer|lender|filer|issuer|attn|dear|this|that|if|does|did|has|have|can|could|would|should|since|when|because|but|also|both|then|yes|no|hi|hello|thanks|got|a|an|from|to|by|with|at|my|our|your|and|or|for|of|in|is|was|re|dba|copy|form) )+(?=\p{Lu}|\d)/iu;
/* "Director of Giving, Alder Rescue": only a firm of partners has a comma in it, "Baker, Lee & Roy LLP". */
const beforeComma = (phrase: string) =>
  isSure(phrase) || phrase.includes("&") ? 0 : (/^.*, /.exec(phrase)?.[0].length ?? 0);
function companiesIn(line: string): Span[] {
  return [...line.matchAll(COMPANY)].flatMap(({ index, 0: phrase }) => {
    const lead = Math.max(LEAD.exec(phrase)?.[0].length ?? 0, beforeComma(phrase));
    const text = phrase.slice(lead);
    /* "Los Angeles Unified School District": the ending closes nothing. */
    const goesOn = /^(?: \p{Lu}\p{L}+){0,2}/u.exec(line.slice(index + phrase.length))![0];
    const names = isCompany(text) && !isPublicBody(text + goesOn);
    return names ? [{ start: index + lead, end: index + phrase.length }] : [];
  });
}

/* "Bank of America", up to what a form says next: "Bank of America Account Summary". */
const ofPlaces = (src: string): Span[] =>
  [...src.matchAll(OF_PLACE)].flatMap(({ index, 0: phrase }) => {
    const words = [...phrase.matchAll(/\S+/g)];
    const isNext = (word: string) =>
      /^\p{Lu}/u.test(word) && (saysLabel(word) || FORM_WORDS.has(fold(word)));
    const next = words.slice(3).find(({ 0: word }) => isNext(word));
    const text = phrase.slice(0, next?.index).trimEnd();
    return isPublicBody(text) ? [] : [{ start: index, end: index + text.length }];
  });

/* The same where prose breaks a line inside the name. A value stands on one line, so it is two. */
function acrossWraps(src: string): Span[] {
  return [...src.matchAll(/\n */g)].flatMap(({ index, 0: gap }) => {
    if (!isWrap(src, index)) return [];
    const from = Math.max(src.lastIndexOf("\n", index - 1) + 1, index - 80);
    const next = index + gap.length;
    const head = src.slice(from, index);
    const joined = `${head} ${src.slice(next, next + 80).split("\n")[0]}`;
    /* "Daughter" at the end of one line is no part of "Acme LLC" in the next. */
    const over = companiesIn(joined).find(
      ({ start, end }) =>
        start < head.length && end > head.length && !isEverydayText(head.slice(start)),
    );
    return over
      ? [
          { start: from + over.start, end: index },
          { start: next, end: next + over.end - head.length - 1 },
        ]
      : [];
  });
}
const byEnding = (src: string): Span[] =>
  MAY_END.test(src)
    ? [...companiesIn(src), ...ofPlaces(src), ...acrossWraps(src)].filter(
        (span) => !isHolding(src, span),
      )
    : [];

/* The value of a field that holds such a name: "payerName". */
function inField(src: string, from: number): Span[] {
  const value = src.slice(from).trim();
  if (
    !value ||
    value.length > 120 ||
    /[\n=]|:(?:\s|$)|^(?:[A-Z]\d{1,2}|\([a-z]\)) /.test(value) ||
    !/\p{L}{2}/u.test(value)
  )
    return [];
  if (isKindOnly(value) || isLabelWords(value) || isPublicBody(value)) return [];
  if (isPersonName(value)) return [];
  if (/^(?:unknown|none|n\/?a|null|same|employer|payer|various|multiple)$/i.test(value)) return [];
  const start = src.indexOf(value, from);
  return [{ start, end: start + value.length }];
}

/* What is a token already holds no new name: "[NAME-1] Consulting LLC". */
const touchesToken = (src: string, { start, end }: Span) =>
  src.slice(Math.max(0, start - 2), end + 2).includes(TOKEN_CHAR);

export function findOrgs({ src, from }: Reading, context: string, page?: OnPage): Found[] {
  const text = src.slice(from);
  if (!/\p{L}{2}/u.test(text)) return [];
  const asked = /[^a-z\d ]/.test(context);
  const own = "\n".repeat(from) + text;
  const inText =
    (context && !asked) || isOneWord(text)
      ? []
      : [
          ...inColumns(text, page !== undefined),
          ...afterColonsIn(text).flatMap(({ label, start, end }) =>
            byLabel(text.slice(0, end), start, label, true),
          ),
          ...byEnding(text),
          ...orgsInTalk(text),
        ];
  const spans = [
    ...(fieldKind(context) === "ORG" ? inField(own, from) : []),
    ...(context && !asked ? byLabel(own, from, context) : []),
    ...(asked ? orgsInReply(own, from, context) : []),
    ...inText.map((span) => ({ ...span, start: span.start + from, end: span.end + from })),
  ];
  return spans
    .filter((span) => !touchesToken(src, span))
    .map((span) => ({ explicit: true, kind: "ORG", ...span }));
}
