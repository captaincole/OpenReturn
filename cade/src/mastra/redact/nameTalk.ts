import type { Found } from "./idFields";
import { isBusiness, isWrap, looksNamed, type Person, personAt } from "./people";
import {
  fold,
  hasCapital,
  isEveryday,
  isEverydayText,
  isGiven,
  isOwnWord,
  PLACE_BEFORE,
  VERBS,
} from "./words";

/*
 * Names in sentences: what people type in chat ("I'm Dana", "our kids are Theo and
 * Mia"), what they answer when Cade asks for a name, and the prose of a statement
 * ("was issued to Dana Rosario Whitfield (SSN …)").
 *
 * Words such as "my wife" are followed by a name or by anything else ("my wife
 * works"), so here a word must look like a name too: a capital and no everyday
 * word, or a common given name.
 */

type Span = Pick<Found, "start" | "end">;
const spansOf = ({ words }: Person): Span[] => words.map(({ start, end }) => ({ start, end }));
/* "MY SON WILL TURN 17" */
const isVerb = ({ words: [first, second] }: Person) =>
  VERBS.has(first.key) && !/\p{Ll}/u.test(first.text) && !!second && isEverydayText(second.text);

const named = (src: string, start: number, person: Person) =>
  looksNamed(person) && !isVerb(person) && !isBusiness(src.slice(start, person.end));

const KIN =
  "wife|husband|spouse|son|daughter|kid|child|children|mother|father|mom|dad|mum|brother|sister|stepson|stepdaughter|stepchild|grandson|granddaughter|grandmother|grandfather|niece|nephew|aunt|uncle|cousin|nanny|sitter|babysitter|partner|girlfriend|boyfriend|fianc[e\u00E9]e?|ex|twin|baby|roommate|caregiver";
const NAMED =
  "(?:['\u2019]s?)?(?: (?:full |first |last |legal |middle )?names?)?(?: (?:is|are|was|were)| named| called|,|:)?";
const RELATIVE = `(?<![\\w-])(?:ex-|half-|step-)?(?:${KIN})s?(?:-in-laws?)?`;
const AFTER_KIN = new RegExp(`${RELATIVE}${NAMED} (?=[\\p{L}])`, "giu");
const ME =
  /(?<![\w-])(?:i['\u2019]?m|i am|(?:full |legal |first |last |maiden |middle )?name(?:['\u2019]?s| is)|call me) (?=\p{L})/giu;
/* These stand before much else, so what follows must be a common given name. */
const PERHAPS = /(?<![\w-])(?:this is|it['\u2019]?s|here['\u2019]?s) (?=\p{L})/giu;

/* From one name of a list to the next: "Theo (7), Mia, 4, and Lee". */
const NEXT =
  /^(?: ?\([^)\n]{0,40}\)|,? (?:(?:age|aged|born) )?\d[\d/.-]*(?: ?(?:yo|y\/o|(?:years?|months?)(?: old)?))?)?(?:,? (?:and|&) |, ?|; ?)(?=\p{L})/iu;

/* A name in small letters after such a word: a given name, or a word nobody knows that ends there. */
const GOES_ON = /^(?:$|[.,;:!?)\n]| (?:and|&|is|was|has|works?|who|does|did|doesn|isn|had) )/;
function smallAt(src: string, from: number, unknown: boolean): Person | undefined {
  const person = personAt(src, from, { small: true });
  const [first, second] = person.words;
  if (!first || first.start !== from || isEverydayText(first.text)) return undefined;
  const last = second?.start === first.end + 1 && !isEverydayText(second.text);
  if (last && isGiven(first.key)) return { words: [first, second], end: second.end };
  const whole =
    GOES_ON.test(src.slice(first.end, first.end + 8)) && !/(?:ed|ing|ly)$/.test(first.key);
  return isGiven(first.key) || (unknown && whole) ? { words: [first], end: first.end } : undefined;
}

/* "CEO", "HOH": a short word in capitals is a name only if it is a common one. */
const isAcronym = ({ words: [first] }: Person) =>
  /^\p{Lu}{1,4}$/u.test(first.text) && !isGiven(first.key);

/* The names from `from` on, as many as the list has. */
function listAt(src: string, from: number, unknown: boolean): Span[] {
  const found: Span[] = [];
  let start = from;
  for (let count = 0; count < 8; count += 1) {
    const written = personAt(src, start, { list: true });
    const usable = named(src, start, written) && !isAcronym(written);
    const person = usable ? written : smallAt(src, start, unknown);
    /* "Wife: Lee, Husband: Dana": the next label. */
    if (!person || src[person.end] === ":") break;
    found.push(...spansOf(person));
    const next = NEXT.exec(src.slice(person.end, person.end + 64));
    if (!next) break;
    start = person.end + next[0].length;
  }
  return found;
}

/*
 * Where each match of `cue` ends. A cue goes on over a line break only in prose, and
 * not where a box of a form ends with "For Recipient".
 */
const afterEach = (src: string, cue: RegExp) =>
  [...src.matchAll(cue)].flatMap((match) => {
    const end = match.index + match[0].length;
    const broken = match.index + match[0].lastIndexOf("\n");
    return broken < match.index || isWrap(src, broken) ? [end] : [];
  });

/* "Will Price here." at the start of a message. */
const HERE =
  /^(?:(?:hi|hello|hey|yes|yep|ok|okay|sure)\b[,.! ]*(?:cade\b[,.! ]*)?)?((?:\p{Lu}[\p{L}'\u2019-]+ ){1,3})(?:here|speaking)(?=[.,!?;\n]|$| (?:again|and|from)(?!\p{L}))/iu;
function atStart(src: string): Span[] {
  const match = HERE.exec(src);
  if (!match) return [];
  const start = match[0].indexOf(match[1]);
  const { words } = personAt(src, start, { small: true });
  return words.some(({ key }) => isGiven(key) || !isEveryday(key))
    ? spansOf({ words, end: start }).filter(({ end }) => end < start + match[1].length)
    : [];
}

/* "Dana is my wife", "Lee and I". */
const BEFORE_KIN = new RegExp(
  `(?<![\\p{L}\\d'\u2019-])(\\p{Lu}[\\p{L}'\u2019-]+)(?:(?: is|,| \\() ?(?:my|our) (?:${KIN})\\b| and (?:I|me)\\b)`,
  "gu",
);

function inChat(src: string): Span[] {
  const perhaps = afterEach(src, PERHAPS).filter((start) => {
    const [first] = personAt(src, start, { small: true }).words;
    return first && isGiven(first.key) && !isEveryday(first.key);
  });
  const before = [...src.matchAll(BEFORE_KIN)].flatMap((match) => {
    const person = personAt(match[1], 0);
    return looksNamed(person) ? [{ start: match.index, end: match.index + match[1].length }] : [];
  });
  return [
    ...atStart(src),
    ...afterEach(src, AFTER_KIN).flatMap((start) => listAt(src, start, true)),
    ...afterEach(src, ME).flatMap((start) => listAt(src, start, false)),
    ...perhaps.flatMap((start) => listAt(src, start, false)),
    ...before,
  ];
}

/* Who a statement speaks of. */
const ROLE =
  "borrower|student|participant|recipient|payee|partner|claimant|beneficiary|customer|representative|executive|advisor|adviser|preparer|executor|applicant|agent|attorney|owner|holder|taxpayer|insured|annuitant|debtor|employee|individual|seller|buyer|spouse|daughter|son|child|client|patient|donor|manager|officer";
/* One space, or the end of a line where prose wraps. Never a gap between columns. */
const WS = "(?: |\\n *)";
const spaced = (words: string) => words.replaceAll(" ", WS);
const IS = "(?:(?: on (?:file|record)| of record)?(?: (?:is|was|named|identified as)|:|,)?)";
const AFTER_ROLE = new RegExp(spaced(`(?<![\\w-])(?:${ROLE})s?${IS} (?=\\p{L})`), "giu");
const TOWARDS = new RegExp(
  spaced(
    "(?<![\\w-])(?:(?:issued|furnished|provided|prepared|paid|allocated|sent|addressed|payable|reported|belongs?|given|awarded|distributed|payments?|notice|letter) (?:to|for)" +
      `|identified as|on behalf of|estate of|signed by|record is|/s/) (?:the )?(?:(?:${ROLE}) )?(?=\\p{L})`,
  ),
  "giu",
);
const DEAR =
  /(?<![\w-])(?:dear|c\/o|attn:?|attention:?|(?:ssn|itin|social security number) (?:of|for)) (?=\p{L})/giu;
/* A sentence gives a person's whole name: two words, or a word and an initial. */
const isWhole = (src: string, start: number, { words, end }: Person) =>
  words.length > 1 || (words.length === 1 && /^[^]*\s\p{Lu}\.?$/u.test(src.slice(start, end)));

/* The name right before "(SSN …)" or ", date of birth". Words before it that are no name are left off. */
const ID_NEXT =
  /(?<!\s)\s*[(,]\s*(?:SSN|TIN|ITIN|Social\s+Security|Tax(?:payer)?\s+I[Dd]|[Tt]axpayer\s+[Ii]dentification|date\s+of\s+birth|DOB|born\b)/g;
const CAPITALS = /(?:\p{Lu}[\p{L}\p{M}'\u2019-]*\.?,?\s+){0,5}\p{Lu}[\p{L}\p{M}'\u2019-]*\.?$/u;
const beforeIds = (src: string): Span[] =>
  [...src.matchAll(ID_NEXT)].flatMap((id) => {
    const from = Math.max(0, id.index - 80);
    const phrase = CAPITALS.exec(src.slice(from, id.index));
    if (!phrase) return [];
    let start = from + phrase.index;
    for (const word of phrase[0].matchAll(/\S+\s*/g)) {
      const key = fold(word[0]);
      if (key.length > 1 && !(isOwnWord(key) && !isGiven(key))) break;
      start += word[0].length;
    }
    const person = personAt(src, start);
    return named(src, start, person) && person.end <= id.index ? spansOf(person) : [];
  });

function inProse(src: string): Span[] {
  const whole = [...afterEach(src, AFTER_ROLE), ...afterEach(src, TOWARDS)].flatMap((start) => {
    if (!hasCapital(src[start])) return [];
    const person = personAt(src, start);
    return named(src, start, person) && isWhole(src, start, person) ? spansOf(person) : [];
  });
  return [
    ...whole,
    ...afterEach(src, DEAR).flatMap((start) => listAt(src, start, false)),
    ...beforeIds(src),
  ];
}

export const namesInText = (src: string): Span[] => [...inChat(src), ...inProse(src)];

/* Whether Cade's message asks for a person's name. */
const REQUEST = /\b(?:tell|give|share|type|enter|provide|confirm|need|send|spell)\b/i;
const ASKS_NAME = /\bnames?\b|\bwho(?:['\u2019]s| is| are| was)\b|\bwhat should i call you\b/i;
const THING =
  "(?:employer|company|business|bank|payer|lender|firm|school|college|university|form|file|fund|plan|street|county|city|provider|daycare|preschool|broker|brokerage|account|property|activity)";
const OF_THING = new RegExp(
  `\\b${THING}(?:['\u2019]s?)?\\b[^.?!]*\\bnames?\\b|\\bnames? of (?:the|your|this|that|each|any) (?:\\w+ )?${THING}\\b|\\bwho (?:is|was|are|were) (?:the|your) (?:\\w+ )?${THING}\\b`,
  "i",
);
const asksForName = (message: string) =>
  (message.slice(-4000).match(/[^.?!\n]+[.?!]*/g) ?? []).some(
    (each) =>
      ASKS_NAME.test(each) && !OF_THING.test(each) && (each.includes("?") || REQUEST.test(each)),
  );

/* A given name that is also a word, when it is all that is said: "will", "it's grant, yes". */
const ALONE = /^(?:$|[.,;!\n]| (?:and|&|here)(?!\w))/;
const LEADS_IN =
  /^(?:(?:hi|hello|hey|yes|yep|ok|okay|sure|oh|its?|s|it['\u2019]s|i|i['\u2019]?m|am|this|is|my|the|first|full|name|name['\u2019]?s|call|me|just)[,.!: ]+)*$/i;
/*
 * The names in a reply to such a question. Every word with a capital that is no
 * everyday word is one. In small letters it is a common given name with what
 * follows it, or the whole of a short answer.
 */
export function namesInReply(src: string, from: number, context: string): Span[] {
  if (!asksForName(context)) return [];
  const found: Span[] = [];
  const starts = [
    ...src.slice(from).matchAll(/(?<![\p{L}\p{M}\d'\u2019-])\p{L}[\p{L}\p{M}'\u2019-]*/gu),
  ];
  const short = starts.length <= 3;
  let done = 0;
  for (const [index, word] of starts.entries()) {
    const start = from + word.index;
    if (start < done || PLACE_BEFORE.test(src.slice(Math.max(from, start - 14), start))) continue;
    const key = fold(word[0]);
    const alone = isGiven(key) && ALONE.test(src.slice(start + word[0].length));
    const said = alone && index < 6 && LEADS_IN.test(src.slice(from, start));
    const skipped = isEveryday(key) && !(isGiven(key) && (hasCapital(word[0]) || said));
    if (skipped || key.length < 2) continue;
    const written = personAt(src, start, { list: true });
    const person = named(src, start, written) ? written : smallAt(src, start, short);
    const only = alone
      ? { words: [{ start, end: start + word[0].length, text: word[0], key }], end: start }
      : undefined;
    const name = person ?? only;
    if (!name) continue;
    found.push(...spansOf(name));
    done = name.words.at(-1)!.end;
  }
  return found;
}
