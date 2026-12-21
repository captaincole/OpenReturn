import { PLACEHOLDER_RE, type PlaceholderKind } from "@openreturn/engine";
import {
  accountAfterRouting,
  accountsNamedAfter,
  labeledValues,
  repliedAccounts,
} from "./idAccounts";
import {
  addressBefore,
  attached,
  bankNamedAfter,
  evidenceBefore,
  hashBefore,
  type Hit,
  introduces,
  isTax,
  type LabelClass,
  labelHits,
  negativeBefore,
  otherFieldBefore,
  shapeAttached,
  type TaxClass,
  taxNamedAfter,
} from "./idEvidence";
import { type Found, structuredIds } from "./idFields";
import { compact, type KnownId, knownSpans, type Span } from "./idKnown";
import {
  abaChecksumValid,
  Claims,
  filenameAt,
  type Gap,
  read,
  type Reading,
  ssaShapeValid,
  ssnFamilyKind,
  type Value,
  writtenAsAmount,
} from "./idText";
export { isIdField, labelFromKey } from "./idFields";
export { findKnownValues } from "./idKnown";
export { abaChecksumValid, normalizeSeparators, ssnFamilyKind } from "./idText";

/*
 * Finds ID numbers in text: SSNs, ITINs, ATINs, EINs, other TINs, bank routing
 * and account numbers, and labeled identifiers such as a W-2 control number.
 * Pure: the vault (db/idVault.ts) turns each match into a token, keyed by the
 * number exactly as it was written.
 *
 * The order of decisions is the one in an earlier redaction tool:
 *
 * 1. A written ID shape is trusted wherever it stands: 666-12-3456 (also with
 *    dots, slashes, underscores or single spaces) and 12-3456789. Only a label
 *    right before it that says it is something else ("Order #", "TXN-") skips
 *    it, and only when no tax-ID label is near.
 * 2. For nine bare digits, a tax label of their own decides the kind, whatever
 *    else surrounds them. An SSN or EIN grouping with odd spacing counts only
 *    with such a label, and nine digits in any other grouping ("666 123 456",
 *    "66612-3456") only when the label introduces them: near a label and no
 *    more, they are a row of amounts or a ZIP+4.
 * 3. Only nine bare digits with no label and no word such as "spouse" near can
 *    be something else: an amount, a ZIP+4 in an address, a phone or box
 *    number, a reference.
 * 4. What is left is taken for an SSN. It errs toward covering.
 *
 * Bank account numbers and labeled identifiers have no shape of their own;
 * their labels decide (idAccounts.ts). Numbers the vault already holds are
 * swept up separately, without judgment (idKnown.ts). A token already in the
 * text is a number that is dealt with (idText.ts), so tokenizing a text again
 * changes nothing: every request runs over the tokens of the ones before it.
 */

export type IdKind = PlaceholderKind;

export interface IdMatch {
  kind: IdKind;
  start: number;
  end: number;
  /* The number exactly as written, separators and all. */
  value: string;
  /*
   * Whether the kind was said or assumed. Said: a kind word next to the number,
   * the question a bare reply answers, a written form (3-2-4, 2-7), an ID field.
   * Assumed: nine bare digits taken for an SSN, or for a routing number by
   * their checksum. An assumed kind must not keep the number out of a field
   * its digits fit (the vault decides that).
   */
  explicit: boolean;
}

type Shape = "ssn" | "ein" | "nine" | "loose";

interface Candidate {
  start: number;
  end: number;
  digits: string;
  shape: Shape;
  /* Its first run of digits, as an index into the reading's runs. */
  first: number;
  /* The digits in each group: "3-2-4". */
  grouping: string;
}

/* The surest shapes claim their text first. */
const TIERS: Shape[][] = [["ssn", "ein"], ["nine"], ["loose"]];
const isLetter = (char: string | undefined) => !!char && /[A-Za-z]/.test(char);
const isStrongGap = (gap: Gap) => gap === "-" || gap === "p" || gap === " ";

/*
 * "666-123456" is an SSN with one dash left out and reads like nine bare
 * digits. Other groupings ("94606-1234", "666 123 456", wide spacing) are also
 * how a ZIP+4 or a row of amounts is written.
 */
function shapeOf(grouping: string, gaps: Gap[]): Shape {
  if (grouping === "3-2-4" && gaps.every(isStrongGap)) return "ssn";
  if (grouping === "2-7" && gaps[0] === "-") return "ein";
  if (grouping === "9" || (grouping === "3-6" && gaps[0] === "-")) return "nine";
  return "loose";
}

/* Every one to three neighbouring runs of digits that make nine digits together. */
function nineDigitCandidates({ src, from, runs }: Reading): Candidate[] {
  const found: Candidate[] = [];
  for (let last = 0; last < runs.length; last += 1) {
    if (runs[last].token) continue;
    let total = 0;
    for (let first = last; first >= 0 && last - first < 3; first -= 1) {
      if (first < last && runs[first + 1].gap === "") break;
      total += runs[first].end - runs[first].start;
      if (total < 9) continue;
      if (total > 9 || runs[first].start < from) break;
      const group = runs.slice(first, last + 1);
      const grouping = group.map((run) => run.end - run.start).join("-");
      const shape = shapeOf(
        grouping,
        group.slice(1).map((run) => run.gap),
      );
      const [{ start }, { end }] = [runs[first], runs[last]];
      const digits = src.slice(start, end).replace(/\D/g, "");
      found.push({ start, end, digits, shape, first, grouping });
    }
  }
  return found;
}

interface Scene {
  reading: Reading;
  hits: Hit[];
  /* The account numbers of a reply to a question that asks for one. */
  replies: Value[];
}

type Id = Pick<IdMatch, "kind" | "explicit">;
const said = (kind: IdKind): Id => ({ kind, explicit: true });

/* What a tax label makes of nine digits: an EIN, a TIN, or the SSN family their digits belong to. */
function byLabel(label: TaxClass, digits: string, pair: boolean): Id | undefined {
  if (label === "ein" || (label === "tin" && pair)) return said("EIN");
  if (label === "tin") return said("TIN");
  return ssaShapeValid(digits) ? said(ssnFamilyKind(digits)) : undefined;
}

interface Seen {
  /* The class of the label that is this number's own. */
  own: LabelClass | undefined;
  /* A bank phrase names it afterwards ("… is my routing number"). */
  bank: "routing" | "account" | undefined;
  /* A tax label names it, before or after. */
  named: boolean;
  /* A tax label or a word such as "spouse" is near. */
  positive: boolean;
  /* Its own label is an identifier label ("control number") and no tax label says otherwise. */
  labeledId: boolean;
}

/*
 * Nine bare digits with no tax label of their own: a bank number or a labeled
 * identifier by its label; an amount, a ZIP+4, a phone, a box or a reference by
 * what surrounds them; otherwise taken for an SSN, or a routing number if only
 * that checksum fits.
 */
function bareNine(src: string, candidate: Candidate, replies: Value[], seen: Seen): Id | undefined {
  const { start, end, digits } = candidate;
  const { own, bank } = seen;
  const ssa = ssaShapeValid(digits);
  const aba = abaChecksumValid(digits);
  if ((own === "rtn" || bank === "routing") && (aba || !ssa)) return said("RTN");
  /* "Direct deposit to 011000015 4455667788": the first of the pair is the routing number. */
  if (own === "acct" && aba && accountAfterRouting(src, end)) return said("RTN");
  const asked = replies.some((reply) => reply.start === start && reply.end === end);
  if (own === "acct" || bank === "account" || asked) return said("ACCT");
  if (seen.labeledId) return said("ID");
  if (!own && !seen.named) {
    if (writtenAsAmount(src, start, end)) return undefined;
    const other =
      otherFieldBefore(src.slice(Math.max(0, start - 48), start)) ||
      addressBefore(src, start) ||
      negativeBefore(src, start) ||
      attached(src, start, end) ||
      hashBefore(src, start);
    if (other && !seen.positive) return undefined;
  }
  if (ssa) return { kind: ssnFamilyKind(digits), explicit: false };
  return aba ? { kind: "RTN", explicit: false } : undefined;
}

function classify(candidate: Candidate, { reading, hits, replies }: Scene): Id | undefined {
  const { src } = reading;
  const { start, end, digits, shape } = candidate;
  const evidence = evidenceBefore(reading, hits, candidate.first);
  const own = evidence.own?.cls;
  const after = taxNamedAfter(src, end);
  const named = evidence.tax || !!after || filenameAt(src, end);
  const positive = named || evidence.positive;
  const labeledId = own === "id" && !evidence.tax && !after;
  const label = isTax(own) ? own : after;
  const labeled = label && byLabel(label, digits, candidate.grouping === "2-7");
  const bank = bankNamedAfter(src, end);
  const introduced = !!evidence.own && introduces(reading, evidence.own, start);

  if (shape === "ssn" || shape === "ein") {
    /*
     * A number of another kind can have this form: an account number, or an EIN
     * typed 3-2-4. The label that names this very number says what it is; a
     * bank label only if no tax label is near.
     */
    if (!evidence.tax && !after) {
      const routing = bank === "routing" || (own === "rtn" && introduced);
      if (routing && abaChecksumValid(digits)) return said("RTN");
      const asked = replies.some((reply) => reply.start === start && reply.end === end);
      if (own === "acct" || bank === "account" || asked) return said("ACCT");
    }
    if (own === "acct" && evidence.own?.numbered) return said("ACCT");
    if (shape === "ssn" && !ssaShapeValid(digits)) return undefined;
    if (labeledId) return said("ID");
    /* A word such as "recipient" somewhere before does not make a policy number's middle an SSN. */
    if (!named && shapeAttached(src, start, end)) return undefined;
    if (!positive && negativeBefore(src, start)) return undefined;
    if (labeled && introduced && own !== "tin") return labeled;
    return said(shape === "ssn" ? ssnFamilyKind(digits) : "EIN");
  }
  if (shape === "loose") {
    const usual = candidate.grouping === "3-2-4" || candidate.grouping === "2-7";
    if (!usual && !introduced && !after && !bank) return undefined;
    /* A tax label, or a routing label and the checksum. */
    const routing = (own === "rtn" || bank === "routing") && abaChecksumValid(digits);
    return labeled || (routing ? said("RTN") : undefined);
  }
  const glued = evidence.own?.end === start;
  if ((isLetter(src[start - 1]) && !glued) || isLetter(src[end])) return undefined;
  const seen = { own, bank, named: !!label, positive, labeledId };
  return labeled || bareNine(src, candidate, replies, seen);
}

/* The IDs in a reading that the vault does not need to know already, in no particular order. */
function freshIds(reading: Reading, context: string): Found[] {
  const { src, from } = reading;
  const claims = new Claims(src.length);
  const found = structuredIds(reading, context, claims);
  const add = (kind: IdKind, { start, end }: { start: number; end: number }, explicit = true) => {
    if (start >= from && claims.take(start, end)) found.push({ kind, start, end, explicit });
  };
  const hits = labelHits(reading, context);
  for (const value of labeledValues(reading, hits)) add(value.kind, value);
  const replies = repliedAccounts(reading, context);
  const scene: Scene = { reading, hits, replies };
  const candidates = nineDigitCandidates(reading);
  for (const tier of TIERS) {
    for (const candidate of candidates) {
      if (!tier.includes(candidate.shape) || !claims.free(candidate.start, candidate.end)) continue;
      const id = classify(candidate, scene);
      if (!id) continue;
      add(id.kind, candidate, id.explicit);
      const account = id.kind === "RTN" && accountAfterRouting(src, candidate.end);
      if (account) add("ACCT", account, id.explicit);
    }
  }
  for (const account of [...replies, ...accountsNamedAfter(reading)]) add("ACCT", account);
  return found;
}

/* Full-width digits count: they are made plain before matching. */
const hasDigit = (text: string) => /[\d\uFF10-\uFF19]/.test(text);

/* Fresh matches and known spans as one list in text order; overlapping ones become one span. */
function merged(text: string, reading: Reading, fresh: Found[], known: Span[]): IdMatch[] {
  const all = [
    ...known.map((span) => ({ ...span, explicit: false, known: true })),
    ...fresh.map((id) => ({ ...id, known: false })),
  ].sort((left, right) => left.start - right.start || right.end - left.end);
  const groups: Array<Found & { known: boolean }> = [];
  for (const item of all) {
    const last = groups.at(-1);
    if (!last || item.start >= last.end) {
      groups.push({ ...item });
      continue;
    }
    last.end = Math.max(last.end, item.end);
    /* A kind that was said beats the kind the vault kept; that one beats a guess. */
    if (item.explicit || (item.known && !last.explicit)) last.kind = item.kind;
    last.explicit ||= item.explicit;
  }
  return groups.map(({ kind, explicit, ...at }) => {
    const { start, end } = reading.span(at.start, at.end);
    return { kind, start, end, value: text.slice(start, end), explicit };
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

/* The same, plus every number in `known` (the vault's entries) wherever it appears. */
export function findAllIds(text: string, known: ReadonlyArray<KnownId>, context = ""): IdMatch[] {
  if (!hasDigit(text)) return [];
  const reading = read(text, context);
  const spans = known.length > 0 ? knownSpans(reading, known, context) : [];
  return merged(text, reading, freshIds(reading, context), spans);
}

export interface Masked {
  texts: string[];
  /* Puts this call's tokens back into a later text, such as the answer to these texts. */
  restore(text: string): string;
}

/*
 * Each ID number in `texts` as a token numbered within this call, the same number
 * the same token: for text sent to a model that no tool reads back, so no vault
 * is needed (the Ask path, workflows/askTurn).
 */
export function maskIds(texts: string[], contexts: string[] = []): Masked {
  const readings = texts.map((text, index) => read(text, contexts[index]));
  const fresh = readings.map((reading, index) =>
    hasDigit(texts[index]) ? freshIds(reading, contexts[index] ?? "") : [],
  );
  const known: KnownId[] = fresh.flatMap((ids, index) =>
    ids.map((id) => {
      const { start, end } = readings[index].span(id.start, id.end);
      return { kind: id.kind, value: texts[index].slice(start, end) };
    }),
  );
  const tokens = new Map<string, string>();
  const values = new Map<string, string>();
  const counts = new Map<IdKind, number>();
  const tokenOf = (match: IdMatch) => {
    const key = compact(match.value);
    let token = tokens.get(key);
    if (!token) {
      /* Not a token the texts already hold: someone typed it, and it stands for no number here. */
      let count = counts.get(match.kind) ?? 0;
      do token = `[${match.kind}-${(count += 1)}]`;
      while (texts.some((text) => text.includes(`[${match.kind}-${count}]`)));
      counts.set(match.kind, count);
      tokens.set(key, token);
      values.set(token, match.value);
    }
    return token;
  };
  const masked = texts.map((text, index) => {
    const spans = knownSpans(readings[index], known, contexts[index]);
    let out = "";
    let at = 0;
    for (const match of merged(text, readings[index], fresh[index], spans)) {
      out += text.slice(at, match.start) + tokenOf(match);
      at = match.end;
    }
    return out + text.slice(at);
  });
  return {
    texts: masked,
    restore: (text) => text.replace(PLACEHOLDER_RE, (token) => values.get(token) ?? token),
  };
}
