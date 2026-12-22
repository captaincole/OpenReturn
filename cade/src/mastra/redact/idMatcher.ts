import { PLACEHOLDER_RE, type PlaceholderKind } from "@openreturn/engine";
import {
  type Account,
  accountAfterRouting,
  accountsNamedAfter,
  labeledValues,
  repliedNumbers,
  sureAccounts,
} from "./idAccounts";
import {
  addressBefore,
  attached,
  bankNamedAfter,
  type Evidence,
  evidenceBefore,
  hashBefore,
  type Hit,
  introduces,
  isTax,
  type LabelClass,
  labelHits,
  namesBox,
  negativeBefore,
  otherFieldBefore,
  saidAfter,
  shapeAttached,
  stateBefore,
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
  writtenAsAmount,
} from "./idText";
export { isIdField, labelFromKey } from "./idFields";
export { findKnownValues } from "./idKnown";

/*
 * Finds ID numbers in text: SSNs, ITINs, ATINs, EINs, other TINs, bank routing
 * and account numbers, and labeled identifiers such as a W-2 control number.
 * Pure: the vault (db/idVault.ts) turns each match into a token, keyed by the
 * number exactly as it was written.
 *
 * The order of decisions is that of an earlier redaction tool for tax forms:
 *
 * 1. A written ID shape is trusted wherever it stands: 666-12-3456 (also with
 *    dots, slashes, underscores or single spaces) and 12-3456789. Only a label
 *    right before it that says it is something else ("Order #", "TXN-") skips
 *    it, and only when no tax-ID label is near.
 * 2. For nine bare digits, a tax label of their own decides the kind, whatever
 *    else surrounds them. Nine digits in an odd grouping ("666 123 456") count
 *    only with such a label, and a grouping that two amounts or a ZIP+4 also
 *    have ("85000 9000") only when the label introduces them.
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
  /*
   * A second kind it was called: an account number written like an SSN is both,
   * so that neither field refuses it.
   */
  also?: IdKind;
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
  /* The account numbers in a reply to a question that asks for one: where each starts and ends. */
  replies: Map<number, number>;
  /* That question also asks for a routing number, or the reply gives a second number. */
  mayRoute: boolean;
}

type Id = Pick<IdMatch, "kind" | "explicit" | "also">;
const said = (kind: IdKind, also?: IdKind): Id => ({
  kind,
  explicit: true,
  ...(also && also !== kind ? { also } : {}),
});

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
function bareNine(candidate: Candidate, scene: Scene, seen: Seen): Id | undefined {
  const { src } = scene.reading;
  const { start, end, digits } = candidate;
  const { own, bank } = seen;
  const ssa = ssaShapeValid(digits);
  const aba = abaChecksumValid(digits);
  const routing = own === "rtn" || bank === "routing";
  if (routing && aba) return said("RTN");
  /* "Direct deposit to 011000015 4455667788": the first of the pair is the routing number. */
  if (own === "acct" && aba && accountAfterRouting(src, end)) return said("RTN");
  if (own === "acct" || bank === "account") return said("ACCT");
  /* "4455667788, 021000021": the checksum tells the routing number, and either field takes it. */
  if (scene.replies.has(start)) {
    if (!aba) return said("ACCT");
    return scene.mayRoute ? said("RTN", "ACCT") : said("ACCT", "RTN");
  }
  if (routing && !ssa) return said("RTN");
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

/*
 * What the label that names a written shape makes of it. An account number can
 * be written 3-2-4 or 2-7, and an EIN 3-2-4. A bank label counts unless a tax
 * label is near; a tax label only if this number is the one it introduces.
 */
function calledByLabel(candidate: Candidate, scene: Scene, evidence: Evidence): Id | undefined {
  const { reading, replies } = scene;
  const { start, end, digits, grouping } = candidate;
  const { own, tax } = evidence;
  const introduced = !!own && start >= reading.from && own.start >= reading.from;
  const direct = introduced && introduces(reading, own, start);
  const bank = tax ? undefined : bankNamedAfter(reading.src, end);
  const routing = bank === "routing" || (!tax && own?.cls === "rtn" && direct);
  if (routing && abaChecksumValid(digits)) return said("RTN");
  if (own?.cls === "acct" && (own.numbered || !tax)) return said("ACCT");
  if (bank === "account" || (!tax && replies.has(start))) return said("ACCT");
  if (own?.cls === "id" && !tax) return said("ID");
  const named = direct && !own.shared && isTax(own.cls) && own.cls !== "tin";
  return named ? byLabel(own.cls as TaxClass, digits, grouping === "2-7") : undefined;
}

/*
 * Groupings that are nine digits with a separator missing or misplaced, and not
 * two amounts. "66612-3456" is one too, where it is no ZIP+4.
 */
const ODD_SSN = new Set(["3-3-3", "3-6", "6-3"]);

function classify(candidate: Candidate, scene: Scene): Id | undefined {
  const { reading, hits } = scene;
  const { src } = reading;
  const { start, end, digits, shape, grouping } = candidate;
  const evidence = evidenceBefore(reading, hits, candidate.first);
  const own = evidence.own?.cls;
  const after = taxNamedAfter(src, end);
  const named = evidence.tax || !!after || filenameAt(src, end);
  const positive = named || evidence.positive;
  const label = isTax(own) ? own : after;
  const labeled = label && byLabel(label, digits, grouping === "2-7");

  if (shape === "ssn" || shape === "ein") {
    const ssa = ssaShapeValid(digits);
    const form = shape === "ein" ? "EIN" : ssa ? ssnFamilyKind(digits) : undefined;
    const called = after ? undefined : calledByLabel(candidate, scene, evidence);
    if (called) return said(called.kind, form);
    if (!form) return undefined;
    /* A word such as "recipient" somewhere before does not make a policy number's middle an SSN. */
    if (!named && shapeAttached(src, start, end)) return undefined;
    if (!positive && negativeBefore(src, start)) return undefined;
    return said(form);
  }
  const bank = bankNamedAfter(src, end);
  if (shape === "loose") {
    const usual = grouping === "3-2-4" || grouping === "2-7";
    const zipLike = grouping === "5-4" && src[end - 5] === "-";
    const odd = ODD_SSN.has(grouping) || (zipLike && !stateBefore(src, start));
    const person = !!label && label !== "ein" && odd;
    const { own: hit } = evidence;
    const introduced = !!hit && !namesBox(src, hit) && introduces(reading, hit, start);
    if (!usual && !person && !introduced && !saidAfter(src, end) && !bank) return undefined;
    /* A tax label, or a routing label and the checksum. */
    const routing = (own === "rtn" || bank === "routing") && abaChecksumValid(digits);
    return labeled || (routing ? said("RTN") : undefined);
  }
  const glued = evidence.own?.end === start;
  if ((isLetter(src[start - 1]) && !glued) || isLetter(src[end])) return undefined;
  /* "SSN and EIN: 666123456, …": covered, but which of the two it is was not said. */
  if (labeled && evidence.own?.shared && !after) return { ...labeled, explicit: false };
  const labeledId = own === "id" && !evidence.tax && !after;
  const seen = { own, bank, named: !!label, positive, labeledId };
  return labeled || bareNine(candidate, scene, seen);
}

/* "-01", "-A". A longer rest is a number of its own: "021000021-4455667788". */
const SUFFIX = 4;

/* The IDs in a reading that the vault does not need to know already, in no particular order. */
function freshIds(reading: Reading, context: string): Found[] {
  const { src, from } = reading;
  const claims = new Claims(src.length);
  const found = structuredIds(reading, context, claims);
  const add = ({ kind, explicit, also }: Id, { start, end }: { start: number; end: number }) => {
    if (start >= from && claims.take(start, end)) found.push({ kind, start, end, explicit, also });
  };
  const hits = labelHits(reading, context);
  for (const value of labeledValues(reading, hits)) add(said(value.kind), value);
  const replies = repliedNumbers(reading, context);
  const scene: Scene = {
    reading,
    hits,
    replies: new Map(
      replies.flatMap(({ kind, start, end }) => (kind === "ACCT" ? [[start, end]] : [])),
    ),
    mayRoute:
      /\brouting\b/i.test(context) ||
      reading.runs.filter(({ start, end }) => start >= from && end - start >= 4).length > 1,
  };
  const candidates = nineDigitCandidates(reading);
  for (const tier of TIERS) {
    for (const candidate of candidates) {
      if (!tier.includes(candidate.shape) || !claims.free(candidate.start, candidate.end)) continue;
      /* "12-3456789-01" for the account number: the whole of it, not its first nine digits. */
      const suffix = (scene.replies.get(candidate.start) ?? 0) - candidate.end;
      if (suffix > 0 && suffix <= SUFFIX) continue;
      const id = classify(candidate, scene);
      if (!id) continue;
      add(id, candidate);
      const account = id.kind === "RTN" && accountAfterRouting(src, candidate.end);
      if (account) add({ kind: "ACCT", explicit: id.explicit }, account);
    }
  }
  for (const reply of replies) if (!reply.unsure) add(said(reply.kind), reply);
  const accounts: Account[] = [...accountsNamedAfter(reading), ...sureAccounts(reading, context)];
  for (const account of accounts) if (!account.unsure) add(said("ACCT"), account);
  /* "Dana 01152015, account 4455667788": what could be a date is the account only where nothing else is, a token included. */
  const held =
    found.some(({ kind }) => kind === "ACCT") ||
    reading.runs.some(({ token, start }) => token && start >= from);
  for (const last of held ? [] : [...replies, ...accounts])
    if (last.unsure) add(said("ACCT"), last);
  return found;
}

/* Full-width digits count: they are made plain before matching. */
const hasDigit = (text: string) => /[\d\uFF10-\uFF19]/.test(text);

/* Fresh matches and known spans as one list in text order; overlapping ones become one span. */
function merged(text: string, reading: Reading, fresh: Found[], known: Span[]): IdMatch[] {
  const all = [
    ...known.map((span) => ({ ...span, explicit: false, also: undefined, known: true })),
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
