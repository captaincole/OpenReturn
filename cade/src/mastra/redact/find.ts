import { PLACEHOLDER_RE } from "@openreturn/engine";
import { amountsIn } from "./amounts";
import { findBirthDates, knownBirthDates } from "./birthDates";
import { findContacts, knownContacts } from "./contacts";
import type { Cell } from "./grid";
import type { Found } from "./idFields";
import { type KnownId, knownNumbers, type Span } from "./idKnown";
import { findNumbers } from "./idMatcher";
import { read, type Reading } from "./idText";
import { type Kind, KINDS } from "./kinds";
import { knownNames } from "./knownNames";
import { knownOrgs } from "./knownOrgs";
import { knownPlaces } from "./knownPlaces";
import { findNames } from "./names";
import { findOrgs } from "./orgs";
import { findPlaces } from "./places";
import { isState } from "./placeWords";
import { type Held, Names } from "./tokens";
import { isEverydayText } from "./words";

/*
 * Finds what a model must not see in a text, and says what each value is. Two
 * lists do the work, and a family of kinds adds one function to each:
 *
 * - a finder judges a value nobody has seen yet, by its form and its labels;
 * - a sweeper finds the values the filing already holds, with little judgment.
 *
 * Both read the same `Reading`: the text made plain, tokens blanked, with the
 * label text (`context`) in front of it. Pure: the vault (db/idVault.ts) turns
 * each match into a token, keyed by the value exactly as it was written.
 */

/* What a page says of its text beyond the words (documents/forModel.ts). */
export interface OnPage {
  /* Values that its boxes give away, as spans of the text. */
  boxed: ReadonlyArray<Found>;
  /* Whether what stands in the text as one value is one on the page, and not two columns. */
  whole(value: string): boolean;
  /* Its lines, by the places on the page. One that was saved as text has lost its places. */
  rows?: Cell[][];
  /* Whether OCR read any of it. */
  scanned?: boolean;
  /* How many values it may hold. With more, TooManyValues is thrown and none is put on file. */
  most?: number;
}
export class TooManyValues extends Error {}

/* Spans of `reading.src`, none of them before `reading.from`. `context` is the label text alone. */
export type Finder = (reading: Reading, context: string, page?: OnPage) => Found[];
export type Sweeper = (
  reading: Reading,
  known: ReadonlyArray<KnownId>,
  context: string,
  page?: OnPage,
) => Span[];

/*
 * Of two finds that are as sure and as long, the later one gives the kind. A place is
 * told by more than its own words: a town by the state after it, a street by the town.
 */
const FINDERS: Finder[] = [
  findNumbers,
  findContacts,
  findBirthDates,
  findNames,
  findOrgs,
  findPlaces,
];
const SWEEPERS: Sweeper[] = [
  knownNumbers,
  knownContacts,
  knownBirthDates,
  knownNames,
  knownOrgs,
  knownPlaces,
];

export interface IdMatch {
  kind: Kind;
  start: number;
  end: number;
  /* The value exactly as written, separators and all. */
  value: string;
  /*
   * Whether the kind was said or assumed. Said: a kind word next to the number,
   * the question a bare reply answers, a written form (3-2-4, 2-7), an ID field.
   * Assumed: nine bare digits taken for an SSN, or for a routing number by
   * their checksum. An assumed kind must not keep the number out of a field
   * its digits fit (the vault decides that).
   */
  explicit: boolean;
  /*
   * A second kind it was called: an account number written like an SSN is both,
   * so that neither field refuses it.
   */
  also?: Kind;
}

const freshIn = (reading: Reading, context: string, page?: OnPage) =>
  FINDERS.flatMap((find) => find(reading, context, page));
const knownIn = (
  reading: Reading,
  known: ReadonlyArray<KnownId>,
  context: string,
  page?: OnPage,
) => (known.length > 0 ? SWEEPERS.flatMap((sweep) => sweep(reading, known, context, page)) : []);

/*
 * Where values already in the vault appear in `text`, with the kind they were
 * kept as. `context` is the field the text came from.
 */
export function findKnownValues(text: string, known: ReadonlyArray<KnownId>, context = ""): Span[] {
  if (known.length === 0) return [];
  const reading = read(text);
  return knownIn(reading, known, context)
    .map(({ start, end, kind }) => ({ ...reading.span(start, end), kind }))
    .sort((left, right) => left.start - right.start);
}

/* A match of any finder, or a known value. */
interface Claim extends Found {
  known: boolean;
}

/*
 * Two claims on the same text become one value, since a part left out of it would
 * be sent. Its kind is that of the better claim:
 *
 * - a kind that was said beats the one the vault kept, and that one beats a guess;
 * - what stands inside a longer value is a part of it, whatever it is by itself (the
 *   town in a company's name), unless the longer one is only a guess;
 * - of two that are as good, the later one counts: a page's boxes come after its
 *   lines, where the label before a value may be its neighbor's.
 */
const rank = ({ explicit, known }: Claim) => (explicit ? 2 : known ? 1 : 0);
function isBetter(item: Claim, last: Claim): boolean {
  const inside = item.end <= last.end && item.end - item.start < last.end - last.start;
  return inside ? rank(last) === 0 && rank(item) > 0 : rank(item) >= rank(last);
}

/* The state after a town stays readable, whoever else is called Georgia: it decides the return. */
function withoutStates(claims: Claim[], src: string): Claim[] {
  const towns = claims.filter(({ kind }) => kind === "CITY");
  const isAfterTown = ({ start }: Claim) =>
    towns.some(({ end }) => start > end && start < end + 3 && /^,? $/.test(src.slice(end, start)));
  return claims.filter(
    (claim) =>
      claim.kind !== "NAME" || !isState(src.slice(claim.start, claim.end)) || !isAfterTown(claim),
  );
}

/* What is left of a claim without the parts of it in `cuts`, which are in order. */
function outside(claim: Claim, cuts: ReadonlyArray<{ start: number; end: number }>, src: string) {
  const starts = [claim.start, ...cuts.map(({ end }) => end)];
  const ends = [...cuts.map(({ start }) => start), claim.end];
  return starts.flatMap((start, index) => {
    const words = /[\p{L}\d]{2}.*[\p{L}\d.]|[\p{L}\d]{2}/su.exec(src.slice(start, ends[index]));
    const from = start + (words?.index ?? 0);
    return words ? [{ ...claim, start: from, end: from + words[0].length }] : [];
  });
}
const overlaps = (claim: Claim) => (other: { start: number; end: number }) =>
  other.start < claim.end && other.end > claim.start;

/*
 * No amount is touched, whatever a rule found around it: "Fidelity 38,214.55" is Fidelity. Only
 * what is on file and is more than the amount in it stays whole, or outboundCheck.ts would stop
 * the request: "666 $12 3456", "$2847 Stuart Street".
 */
function besideAmounts(claims: Claim[], src: string): Claim[] {
  const amounts = amountsIn(src);
  let next = 0;
  return claims
    .sort((left, right) => left.start - right.start)
    .flatMap((claim) => {
      while (amounts[next]?.end <= claim.start) next += 1;
      const cuts = [];
      for (let at = next; amounts[at]?.start < claim.end; at += 1) cuts.push(amounts[at]);
      if (cuts.length === 0) return [claim];
      const isWords =
        KINDS[claim.kind].family === "word" && !(claim.known && claim.kind === "ADDR");
      const isInside = cuts[0].start <= claim.start && cuts[0].end >= claim.end;
      if (!(isWords || isInside || !claim.known)) return [claim];
      /* "$1,234.56 2024" has the digits of an SSN behind its comma, and the year is no rest of one. */
      const isRest = ({ start, end }: Claim) => src.slice(start, end).replace(/\D/g, "").length > 4;
      return outside(claim, cuts, src).filter((rest) => isWords || isRest(rest));
    });
}

/*
 * A guess at words is a line that must be hidden and that no rule can name, such as
 * the one over an address. What another rule names in it stands by itself, and the
 * guess is for the words that are left. A guess at a company gives way to one at a person.
 */
function parted(claims: Claim[], src: string): Claim[] {
  const isLoose = (claim: Claim) => rank(claim) === 0 && KINDS[claim.kind].family === "word";
  const isFirm = ({ kind }: Claim) => kind === "ORG";
  const sure = claims.filter((claim) => !isLoose(claim));
  const left = claims.filter(isLoose).flatMap((guess) => {
    const inside = claims
      .filter((claim) => !isLoose(claim) || (isFirm(guess) && !isFirm(claim)))
      .filter(overlaps(guess))
      .sort((one, other) => one.start - other.start);
    if (inside.length === 0) return [guess];
    return outside(guess, inside, src).filter(({ start, end }) => {
      const words = src.slice(start, end);
      /* "Jordan" of "a 1099 from Jordan Lee" is no word of the sentence. */
      return !isEverydayText(words) || (isFirm(guess) && /^\p{Lu}\p{Ll}+$/u.test(words));
    });
  });
  return [...sure, ...left];
}

/* "00-0000000", "(000) 000-0000": a form's blank. On file, it would be found in every row of 0.00. */
const isBlank = (value: string) => /^(?=.*0)[^\p{L}1-9]+$/su.test(value);

/* Fresh matches and known spans as one list in text order; overlapping ones become one span. */
function merged(text: string, reading: Reading, fresh: Found[], known: Span[]): IdMatch[] {
  const claims: Claim[] = [
    ...known.map((span) => ({ ...span, explicit: false, known: true })),
    ...fresh.map((id) => ({ ...id, known: false })),
  ].filter(({ start, end }) => !isBlank(reading.src.slice(start, end)));
  const { src } = reading;
  const all = parted(withoutStates(besideAmounts(claims, src), src), src).sort(
    (left, right) => left.start - right.start || right.end - left.end,
  );
  const groups: Claim[] = [];
  for (const item of all) {
    const last = groups.at(-1);
    if (!last || item.start >= last.end) {
      groups.push({ ...item });
      continue;
    }
    if (isBetter(item, last)) last.kind = item.kind;
    last.end = Math.max(last.end, item.end);
    last.explicit ||= item.explicit;
    last.also ??= item.also;
  }
  return groups.map(({ kind, explicit, also, ...at }) => {
    const { start, end } = reading.span(at.start, at.end);
    return { kind, start, end, value: text.slice(start, end), explicit, also };
  });
}

/*
 * The ID numbers in `text`, in order. `context` is label text that stands before
 * it but is not part of it: the name of the field a value came from ("routing
 * number"), or the question a bare reply answers ("What are your routing and
 * account numbers?"), so a number with no label of its own still gets one.
 */
export function findIds(text: string, context = ""): IdMatch[] {
  return findAllIds(text, [], context);
}

/*
 * The same, plus every value in `known` (the vault's entries) wherever it appears. Pass that
 * list itself: what is made of it is kept with it, and a copy would have it made again.
 */
export function findAllIds(
  text: string,
  known: ReadonlyArray<KnownId>,
  context = "",
  page?: OnPage,
): IdMatch[] {
  const reading = read(text, context);
  const fresh = freshIn(reading, context, page);
  const held = knownIn(reading, known, context, page);
  if (!page) return merged(text, reading, fresh, held);
  const whole = ({ start, end }: Span) => {
    const at = reading.span(start, end);
    return page.whole(text.slice(at.start, at.end));
  };
  const boxed = page.boxed.map((found) => ({
    ...found,
    start: reading.at(found.start),
    end: reading.at(found.end),
  }));
  /* Not the known ones: the same nine digits do not meet by chance, in columns or not. */
  const all = merged(text, reading, [...fresh.filter(whole), ...boxed], held);
  if (page.most && all.length > page.most) throw new TooManyValues();
  return all;
}

/* `text` with a token in place of each span. The spans are in order and do not overlap. */
export function withTokens(
  text: string,
  spans: ReadonlyArray<{ start: number; end: number; token: string }>,
): string {
  let out = "";
  let at = 0;
  for (const { start, end, token } of spans) {
    out += text.slice(at, start) + token;
    at = end;
  }
  return out + text.slice(at);
}

/*
 * How often texts are read while each reading finds something new. A name found on one
 * pass may give away another on the next, but such a chain is short.
 */
export const MOST_PASSES = 5;

export interface Masked {
  texts: string[];
  /* Puts this call's tokens back into a later text, such as the answer to these texts. */
  restore(text: string): string;
}

/*
 * Each value in `texts` as a token numbered within this call, the same value the
 * same number: for text sent to a model that no tool reads back, so it needs no
 * vault's tokens (the Ask path, workflows/askTurn). `onFile` has the values that are
 * known already.
 */
export function maskIds(
  texts: string[],
  contexts: string[] = [],
  onFile: ReadonlyArray<KnownId> = [],
): Masked {
  const readings = texts.map((text, index) => read(text, contexts[index]));
  const fresh = readings.map((reading, index) => freshIn(reading, contexts[index] ?? ""));
  const known: KnownId[] = onFile.map(({ kind, value }) => ({ kind, value }));
  const values = new Set(known.map(({ value }) => value));
  /* A text may give away what another one says (db/idVault.ts, settled). */
  let matches: IdMatch[][] = [];
  for (let pass = 0, size = -1; pass < MOST_PASSES && known.length > size; pass += 1) {
    size = known.length;
    matches = texts.map((text, index) => {
      const spans = knownIn(readings[index], known, contexts[index] ?? "");
      return merged(text, readings[index], fresh[index], spans);
    });
    for (const { kind, value } of matches.flat()) {
      if (!values.has(value)) known.push({ kind, value });
      values.add(value);
    }
  }
  /* A token that someone typed stands for no value here: it stays, and its number is taken. */
  const held: Held[] = texts.flatMap((text) =>
    [...text.matchAll(PLACEHOLDER_RE)].map(([token, kind]) => ({
      kind: kind as Kind,
      token,
      value: token,
    })),
  );
  const names = new Names(held);
  const tokenOf = ({ kind, value }: IdMatch) => {
    let entry = held.find((each) => each.value === value);
    if (!entry) {
      entry = { value, ...names.give(kind, value) };
      held.push(entry);
    }
    return entry.token;
  };
  const masked = texts.map((text, index) =>
    withTokens(
      text,
      matches[index].map((match) => ({ ...match, token: tokenOf(match) })),
    ),
  );
  const byToken = new Map(held.map(({ token, value }) => [token, value]));
  return {
    texts: masked,
    restore: (text) => text.replace(PLACEHOLDER_RE, (token) => byToken.get(token) ?? token),
  };
}
