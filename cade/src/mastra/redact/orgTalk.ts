import type { Found } from "./idFields";
import { type Answer, answersTo } from "./idQuestion";
import { FIRM, NO_NAME } from "./nameLabels";
import { isLabelText, isPersonName, isPublicBody, NO_ANSWER, startsPublic } from "./orgWords";
import { isState } from "./placeWords";
import { fold, hasCapital, isEverydayText, isOwnText, isOwnWord, MONTH } from "./words";

/*
 * The names of employers, payers, banks and schools in what people type: "I have a W-2
 * from Acme", "I bank with Capitol", and what they answer when Cade asks for one. With
 * capitals a name can be any word, "Target". In small letters it is one that nobody
 * knows, unless it is all of an answer.
 */

/* `explicit: false`: it may as well be a person, whom names.ts knows better. */
export type Span = Pick<Found, "start" | "end"> & { explicit?: boolean; kind?: "NAME" | "CITY" };

/* "a W-2 from Acme", "I work at Best Buy", "1099s from Schwab and Fidelity". */
const FORMS =
  "w-?2(?:g|c)?s?|1099s?(?:-\\p{L}+)?|1098s?(?:-\\p{L}+)?|k-?1s?|pay ?stubs?|pay ?checks?";
const PAPERS = `${FORMS}|statements?|one|another|refunds?`;
const WORK =
  "works?|worked|working|employed|hired|jobs?|consult(?:ed|ing)?|contract(?:ed|ing)|interned|laid off|let go|retired";
const MONEY =
  "bank|banks|banked|banking|mortgages?|loans?|notes?|accounts?|hsa|ira|401\\(?k\\)?|checking|savings|brokerage|policy|insurance|pension|rsus?";
const CUE = new RegExp(
  `(?<![\\p{L}\\d-])(?:(?:${PAPERS})(?: (?:is|was|are|were|came|i got))? (?:from|by|to)` +
    `|(?:${WORK})(?: \\p{Ll}+)? (?:at|for|by|with|from)` +
    `|(?:${MONEY})(?: (?:is|are|was|were))? (?:at|with|through|from)` +
    `|(?:${FIRM})s? (?:is|are|was)) (?:my (?:job|employer|bank|broker) )?(?:at )?(?=[\\p{L}\\d])`,
  "giu",
);
/*
 * These say less, so a name counts here only with a word that is none of our own: "at
 * Baylor", "rolled it into Vanguard". Letters alone are too often a rule's: "a PTEP account".
 */
const HINT = new RegExp(
  `(?<![\\p{L}\\d-])(?:at|(?:dr(?:ives?|ove|iving)|freelanc(?:e|ed|ing)) for|(?:interest|dividends?) from|gigs? (?:on|with)|joined|quit|attends?|go(?:es)? to|roll(?:ed|ing)?(?: \\p{Ll}+){0,4} (?:in)?to` +
    `|(?:paid|pay|donated|gave|donations?(?: went)?)(?: \\$?[\\d,.]+)?(?: to)?|and \\$?[\\d,.]+ to|(?:${FORMS}):|(?:${FIRM})(?::| called)?) (?=\\p{Lu})`,
  "giu",
);
const LETTERS = /^\p{Lu}+s?$|[._]\p{L}/u;
/* "Chase-4455667788" is a bank and an account number. */
const NAME_WORD =
  "\\p{Lu}(?:[\\p{L}\\p{M}\\d'\u2019&]|-(?=\\p{L})|\\.(?=\\S)|(?<=(?<!\\p{L})(?:St|Mt|Mr|Mrs|Dr))\\.)*";
/* What stands after the "and" of one name: "Smith and Sons", "Barnes and Noble". */
const PARTNERS =
  "Sons?|Daughters?|Brothers|Associates|Partners|Co|Company|Noble|Barrel|Beyond|Girls|Gamble|Young|Johnson";
const JOINED = `(?:&|of|the|and(?= (?:${PARTNERS})(?!\\p{L})))`;
const NAME_WORDS = `(?:${NAME_WORD}|\\d+\\p{Lu}\\p{L}*)(?: (?:${JOINED} )?${NAME_WORD})*`;
const PHRASE = new RegExp(NAME_WORDS, "uy");
const PHRASES = new RegExp(`(?<![\\p{L}\\p{M}\\d'\u2019&.-])${NAME_WORDS}`, "gu");
/* What is said after a name: "my Wells Fargo 1099", "Zentrix sent me", "Edward Jones is my broker". */
const SAID = new RegExp(
  `(?<![\\p{L}\\p{M}\\d'\u2019&.-])${NAME_WORD}(?: (?:(?:&|of|the) )?${NAME_WORD}){0,4}?(?=(?:['\u2019]s)?(?: (?:Roth|Traditional|Form|Schedule|\\d{4}))*` +
    ` (?:(?:[Ff]orm )?(?:[Ww]-?2|1099s?(?:-\\p{L}+)?|1098s?(?:-\\p{L}+)?|[Kk]-?1|pay ?stub|pay ?check)(?![\\p{L}\\d])|IRA|HSA|401k|statements?(?!\\p{L})|accounts?(?!\\p{L})|mortgage|loan|one (?:is|was|has|says)` +
    `|(?:just |already |never )?(?:sent|mailed|emailed|paid|laid|hired|fired|gave|issued|owes) (?:me|us|him|her|my|our|out)(?!\\p{L})|withheld|let (?:me|us) go` +
    `|(?:is|was) (?:my|our|his|her) (?:\\p{Ll}+ )?(?:${FIRM})))`,
  "gu",
);
const BEFORE =
  /^(?:The|My|Our|His|Her|Their|Is|Was|Does|Did|Has|Got|And|But|Also|Both|If|When|Since|An?) /;
/* In small letters only what ends there: "a w2 from kaiser, and". */
const SMALL =
  /\p{Ll}{3,}(?: \p{Ll}{3,})?(?= (?:and|&|or|but|in|since|too|also|for|with|is|was|has|says|said|shows?|showed|that|which|now)(?!\p{L})|\.(?!\p{L})|[,;!?\n]|$)/uy;
const AND_ANOTHER = /^,? (?:and|&|or) (?=\p{L})|^, (?=\p{Lu})/u;
/* "from Mom", "one from Texas", "the job at Schedule C", "from March", "at Costco and I'm". */
const NO_FIRM =
  /^(?:(?:my |our )?(?:mom|dad|mother|father|parents?|grandma|grandpa|aunt|uncle)|(?:i|he|she|they)(?:['\u2019]\p{L}+)?|congress|form|schedule|box|line|part|page|prior|last)(?!\p{L})/iu;
const DATES = new RegExp(`^(?:${MONTH}|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\\b`, "i");

/* "Bridge and Tunnel Authority" is one body, and not two. */
const BOTH_PUBLIC =
  /^ (?:and|&) \p{Lu}\p{L}+ (?:Authority|District|Agency|Commission|Board)(?!\p{L})/u;

/* A phrase in capitals, unless it is something else. `strict`: no cue says for sure that it is a name. */
function named(src: string, start: number, phrase: string, strict: boolean): Span | undefined {
  const [first, second] = phrase.split(" ");
  /* "IRA", "HSA", "Form": what we say ourselves, unless it is written as a name: "Target". */
  const ours = strict
    ? isOwnText(phrase)
    : !second && isOwnWord(fold(first)) && (first === first.toUpperCase() || first.length < 3);
  const isPublic =
    isPublicBody(phrase) ||
    startsPublic(phrase) ||
    BOTH_PUBLIC.test(src.slice(start + phrase.length));
  /* A first name alone, "Nancy sent me", is for names.ts. "Sage & Clay" is a shop. */
  const isOne = isPersonName(phrase) && !/^\S+ & \S+$/.test(phrase);
  if (strict && (LETTERS.test(phrase) || (isOne && !/\p{L}{2}.* \p{L}{2}/u.test(phrase))))
    return undefined;
  const no = ours || isPublic || isLabelText(phrase) || NO_FIRM.test(phrase) || DATES.test(phrase);
  if (no) return undefined;
  return { start, end: start + phrase.length, explicit: !strict && !isOne };
}
/* What stands after such words: capitals, or in small letters a word nobody knows. */
function phraseAt(src: string, start: number, strict = false): Span | undefined {
  PHRASE.lastIndex = start;
  const phrase = PHRASE.exec(src)?.[0].replace(/(?:'s|\u2019s)?[.,;:!?]*$/, "");
  if (phrase || strict) return phrase ? named(src, start, phrase, strict) : undefined;
  SMALL.lastIndex = start;
  const words = SMALL.exec(src)?.[0].split(" ") ?? [];
  if (
    !words[0] ||
    isPublicBody(words[0]) ||
    isEverydayText(words[0]) ||
    /(?:ed|ing|ly)$/.test(words[0])
  )
    return undefined;
  const both = words[1] && !isEverydayText(words[1]);
  return { start, end: start + (both ? words.join(" ") : words[0]).length };
}

/*
 * "Amazon, Seattle WA": after a firm and a comma stands where it is. The town ends the list,
 * and the state stays, since it decides the return.
 */
const TOWN = new RegExp(
  `(${NAME_WORD}(?: ${NAME_WORD}){0,2}?),? (\\p{Lu}\\p{L}+(?: \\p{Lu}\\p{L}+)?)`,
  "uy",
);
function townAt(src: string, start: number): Span | undefined {
  TOWN.lastIndex = start;
  const [, town, state] = TOWN.exec(src) ?? [];
  const isTown = town && (isState(state) || isState(state.split(" ")[0]));
  return isTown ? { start, end: start + town.length, kind: "CITY" } : undefined;
}

/* The names from `start` on: "Kroger, Target and Meijer". */
function listAt(src: string, start: number, strict = false): Span[] {
  const found: Span[] = [];
  for (let at = start; found.length < 6;) {
    const span = phraseAt(src, at, strict);
    if (!span) break;
    found.push(span);
    const next = AND_ANOTHER.exec(src.slice(span.end, span.end + 8));
    if (!next) break;
    at = span.end + next[0].length;
    const town = next[0] === ", " ? townAt(src, at) : undefined;
    if (town) return [...found, town];
  }
  return found;
}
export const orgsInTalk = (src: string): Span[] => [
  ...[...src.matchAll(CUE)].flatMap(({ index, 0: cue }) => listAt(src, index + cue.length)),
  ...[...src.matchAll(HINT)].flatMap(({ index, 0: cue }) => listAt(src, index + cue.length, true)),
  ...[...src.matchAll(SAID)].flatMap(({ index, 0: phrase }) => {
    const start = index + (BEFORE.exec(phrase)?.[0].length ?? 0);
    const [name] = src.slice(start, index + phrase.length).split(/['\u2019]s$/);
    const span = named(src, start, name, true);
    /* "Erian's W-2" is a person's. */
    const isPerson = /^['\u2019]s/.test(src.slice(start + name.length)) && !name.includes(" ");
    return span ? [{ ...span, ...(isPerson && { kind: "NAME" as const }) }] : [];
  }),
];

/* Whether Cade asks what a company, a bank or a school is called, or whose a form is. */
const ASKS = new RegExp(
  `\\b(?:names? of (?:the|your|this|that|each|any|his|her|their) (?:\\w+ ){0,2}(?:${FIRM})|(?:${FIRM})(?:['\u2019]s?)? (?:\\w+ )?names?|(?:which|what) (?:\\w+ )?(?:${FIRM}|compan(?:y|ies)|charit(?:y|ies))s?|who(?:['\u2019]s| (?:is|was|are|else is)) (?:the|your) (?:\\w+ )?(?:${FIRM})|where (?:else )?(?:do|did|does) (?:\\w+ ){1,2}(?:work|bank)|who (?:else )?(?:do|did|does) (?:\\w+ ){1,2}(?:work for|bank with)|who (?:paid|pays|sent|issued|services|holds)|(?:who|where) (?:is|was|are|were) (?:it|this|that|they|the [\\w-]+) from|another (?:${FORMS}|job|employer))(?!\\p{L})`,
  "iu",
);
const LEADS_IN = new RegExp(
  `^\\s*(?:(?:hi|hello|yes|yep|sure|ok|okay|oh|its?|it['\u2019]s|i|work|worked|for|from|at|with|this|is|was|my|the name is|name is|employer is|called|just|(?:${FIRM})(?=:))[,.: ]+)*`,
  "i",
);
/* In small letters these make a sentence, or are said of a person: "why do you need it", "my uncle". */
const SENTENCE =
  /(?<!\p{L})(?:i|you|he|she|we|they|it|me|one|didn['\u2019]t|this|that|there|who|what|which|why|how|when|where|is|are|am|do|does|did|have|has|had|can|could|will|would|should|see|skip|later|maybe|ok|okay|sure|yes|thanks?|please|let|wait|just|two|three|several|many|mother|father|mom|dad|sister|brother|aunt|uncle|cousin|friend|neighbor|nanny|sitter|babysitter|wife|husband)(?!\p{L})/iu;
/* What else stands there, and before an amount: "Around 300", "Savings 412.18", "Mine 41,000". */
const NO_PAYER =
  /^(?:around|roughly|approximately|almost|nearly|savings|checking|dividends?|bonus(?:es)?|rents?|fees?|refunds?|gross|net|balance)$/i;
const isNoPayer = (word: string) => NO_PAYER.test(word) || NO_NAME.has(fold(word));
function isWholeAnswer(answer: string): boolean {
  const words = answer.split(/\s+/);
  if (words.length > 6 || NO_ANSWER.test(answer) || !/\p{L}{2}/u.test(answer)) return false;
  /* "Chase 4455667788": the number is no part of it. */
  if (/\d{4}/.test(answer)) return false;
  if (isPublicBody(answer) || isPersonName(answer) || isNoPayer(answer)) return false;
  if (words.length === 1 && isLabelText(answer)) return false;
  const small = words.filter((word) => /^\p{Ll}/u.test(word)).length;
  if (small < words.length / 2) return !/^(?:ok|okay|yes|sure|thanks)$/i.test(answer);
  return !SENTENCE.test(answer) && (words.length < 3 || !isEverydayText(answer));
}
/*
 * Where the name in an answer ends: at a mark, a dash or a number, "Ally 412.18", and at what
 * is said of when, where and how one works there. "Pier 1 Imports", "Habitat for Humanity" and
 * "Smith and Sons" go on.
 */
const NAME_ENDS = new RegExp(
  "[.!?](?:\\s|$)|[,;:\\n(]| [-\u2013\u2014] | (?=\\p{Sc}|\\d(?!\\d? \\p{Lu}))" +
    `| and (?!(?:${PARTNERS})(?!\\p{L}))| (?:but|since|from|till?|until|then|full|part|mostly|also)(?=[ -])` +
    "| (?:in(?! the \\p{Lu})|(?:for|with|on|at)(?= [\\p{Ll}\\d])) ",
  "u",
);
/* "Ally 412.18 and Chase 20" */
const LISTED = /^\s*$|\d(?:,| and| &|\n)\s*$/;
const AMOUNT = /^(?: [-\u2013\u2014]|:)? \p{Sc}?\d/u;
/* The answer as a whole, "best buy", or the names a sentence has: "I have two: Kroger and Lowe's". */
export function orgsInReply(src: string, from: number, context: string): Span[] {
  const text = src.slice(from);
  const answers = answersTo(context, text, (asked) => ASKS.test(asked));
  if (!answers) return [];
  const startOf = ({ start }: Answer) => from + start + LEADS_IN.exec(text.slice(start))![0].length;
  const found: Span[] = answers.flatMap((answer) => {
    const start = startOf(answer);
    const phrase = src.slice(start).split(NAME_ENDS)[0].trimEnd();
    const fits = !answer.isMore || (hasCapital(phrase) && phraseAt(src, start));
    return fits && isWholeAnswer(phrase) ? { start, end: start + phrase.length } : [];
  });
  /* The names in the rest of it, "Target till August, then Sysco": in a list whatever words they are. */
  const more = answers.filter(({ isMore }) => isMore).map(startOf);
  const isNext = (end: number) => found.some((each) => each.end === end);
  for (const { index } of text.matchAll(PHRASES)) {
    const start = from + index;
    const before = src.slice(Math.max(from, start - 16), start);
    const span = phraseAt(src, start);
    if (!span || found.some((each) => each.start < span.end && each.end > start)) continue;
    const words = src.slice(start, span.end);
    const isListed =
      more.includes(start) ||
      (LISTED.test(before) && AMOUNT.test(src.slice(span.end))) ||
      isNext(start - (/ (?:and|&) $/.exec(before)?.[0].length ?? 0));
    if (!isNoPayer(words) && (isListed || !isEverydayText(words)))
      found.push(/ in $/.test(before) ? { ...span, kind: "CITY" } : span);
  }
  return found;
}
