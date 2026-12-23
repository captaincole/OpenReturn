import type { Found } from "./idFields";
import { isLabelText, isPersonName, isPublicBody, NO_ANSWER } from "./orgWords";
import { isState } from "./placeWords";
import { fold, isEverydayText, isOwnWord } from "./words";

/*
 * The names of employers, payers, banks and schools in what people type: "I have a W-2
 * from Acme", "I bank with Capitol", and what they answer when Cade asks for one. With
 * capitals a name can be any word, "Target". In small letters it is one that nobody
 * knows, unless it is all of an answer.
 */

type Span = Pick<Found, "start" | "end">;

/* "a W-2 from Acme", "I work at Best Buy", "1099s from Schwab and Fidelity". */
const PAPERS =
  "w-?2(?:g|c)?s?|1099s?(?:-\\p{L}+)?|1098s?(?:-\\p{L}+)?|k-?1s?|pay ?stubs?|pay ?checks?|statements?|one|another|refunds?";
const WORK =
  "works?|worked|working|employed|hired|jobs?|consult(?:ed|ing)?|contract(?:ed|ing)|interned|laid off|let go|retired";
const MONEY =
  "bank|banks|banking|mortgages?|loans?|accounts?|hsa|ira|401\\(?k\\)?|checking|savings|brokerage|policy|insurance";
const CUE = new RegExp(
  `(?<![\\p{L}\\d-])(?:(?:${PAPERS})(?: (?:is|was|are|were|came|i got))? (?:from|by|to)` +
    `|(?:${WORK})(?: \\p{Ll}+)? (?:at|for|by|with|from)` +
    `|(?:${MONEY})(?: (?:is|are|was|were))? (?:at|with|through|from)` +
    `|employers? (?:is|are|was)) (?:my (?:job|employer|bank|broker) )?(?:at )?(?=[\\p{L}\\d])`,
  "giu",
);
/* "Chase-4455667788" is a bank and an account number. */
const NAME_WORD = "\\p{Lu}(?:[\\p{L}\\p{M}\\d'\u2019&]|-(?=\\p{L})|\\.(?=\\S))*";
const NAME_WORDS = `(?:${NAME_WORD}|\\d+\\p{Lu}\\p{L}*)(?: (?:(?:&|of|the) )?${NAME_WORD})*`;
const PHRASE = new RegExp(NAME_WORDS, "uy");
const PHRASES = new RegExp(`(?<![\\p{L}\\p{M}\\d'\u2019&.-])${NAME_WORDS}`, "gu");
/* In small letters only what ends there: "a w2 from kaiser, and". */
const SMALL =
  /\p{Ll}{3,}(?: \p{Ll}{3,})?(?= (?:and|&|or|but|in|since|too|also|for|with|is|was|has|says|said|shows?|showed|that|which|now)(?!\p{L})|\.(?!\p{L})|[,;!?\n]|$)/uy;
const AND_ANOTHER = /^,? (?:and|&|or) (?=\p{L})|^, (?=\p{Lu})/u;
/* "from Mom", "one from Texas", "the job at Schedule C", "from March", "at Costco and I'm". */
const NO_FIRM =
  /^(?:(?:my |our )?(?:mom|dad|mother|father|parents?|grandma|grandpa|aunt|uncle)|(?:i|he|she|they)(?:['\u2019]\p{L}+)?|form|schedule|box|line|part|page|prior|last)(?!\p{L})/iu;
const DATES =
  /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|^(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/i;

/* "Bridge and Tunnel Authority" is one body, and not two. */
const BOTH_PUBLIC =
  /^ (?:and|&) \p{Lu}\p{L}+ (?:Authority|District|Agency|Commission|Board)(?!\p{L})/u;

/* What stands after such words: capitals, or in small letters a word nobody knows. */
function phraseAt(src: string, start: number): Span | undefined {
  PHRASE.lastIndex = start;
  const phrase = PHRASE.exec(src)?.[0].replace(/(?:'s|\u2019s)?[.,;:!?]*$/, "");
  if (phrase) {
    const [first, second] = phrase.split(" ");
    /* "IRA", "HSA", "Form": what we say ourselves, unless it is written as a name: "Target". */
    const ours =
      !second && isOwnWord(fold(first)) && (first === first.toUpperCase() || first.length < 3);
    const isPublic = isPublicBody(phrase) || BOTH_PUBLIC.test(src.slice(start + phrase.length));
    const no =
      ours || isPublic || isLabelText(phrase) || NO_FIRM.test(phrase) || DATES.test(phrase);
    return no || isState(phrase) || isPersonName(phrase)
      ? undefined
      : { start, end: start + phrase.length };
  }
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

export function orgsInTalk(src: string): Span[] {
  return [...src.matchAll(CUE)].flatMap(({ index, 0: cue }) => {
    const found: Span[] = [];
    let start = index + cue.length;
    for (let count = 0; count < 6; count += 1) {
      const span = phraseAt(src, start);
      if (!span) break;
      found.push(span);
      const next = AND_ANOTHER.exec(src.slice(span.end, span.end + 8));
      if (!next) break;
      start = span.end + next[0].length;
    }
    return found;
  });
}

/* Whether Cade asks what a company, a bank or a school is called. */
const FIRM =
  "(?:employer|company|business|bank|payer|lender|firm|school|college|university|provider|daycare|preschool|broker|brokerage|charity|organization|institution|servicer|landlord)";
const ASKS = new RegExp(
  `\\b(?:names? of (?:the|your|this|that|each|any|his|her|their) (?:\\w+ ){0,2}${FIRM}|${FIRM}(?:['\u2019]s?)? (?:\\w+ )?names?|(?:which|what) ${FIRM}|who (?:is|was|are) (?:the|your) (?:\\w+ )?${FIRM}|where (?:do|did) you work|who (?:do|did) you work for)\\b[^?]*\\?`,
  "i",
);
const LEADS_IN =
  /^(?:(?:hi|hello|yes|yep|sure|ok|okay|oh|its?|it['\u2019]s|i|work|worked|for|at|with|this|is|was|my|the name is|name is|employer is|called|just)[,.: ]+)+/i;
/* In small letters these make a sentence, or are said of a person: "why do you need it", "my uncle". */
const SENTENCE =
  /(?<!\p{L})(?:i|you|he|she|we|they|it|me|this|that|there|who|what|which|why|how|when|where|is|are|am|do|does|did|have|has|had|can|could|will|would|should|see|skip|later|maybe|ok|okay|sure|yes|thanks?|please|let|wait|just|two|three|several|many|mother|father|mom|dad|sister|brother|aunt|uncle|cousin|friend|neighbor|nanny|sitter|babysitter|wife|husband)(?!\p{L})/iu;
function isWholeAnswer(answer: string): boolean {
  const words = answer.split(/\s+/);
  if (words.length > 6 || NO_ANSWER.test(answer) || !/\p{L}{2}/u.test(answer)) return false;
  /* "Chase 4455667788": the number is no part of it. */
  if (/\d{4}/.test(answer)) return false;
  if (isPublicBody(answer) || isPersonName(answer)) return false;
  const small = words.filter((word) => /^\p{Ll}/u.test(word)).length;
  if (small < words.length / 2) return !/^(?:ok|okay|yes|sure|thanks)$/i.test(answer);
  return !SENTENCE.test(answer) && (words.length < 3 || !isEverydayText(answer));
}
/* The answer as a whole, "best buy", or the names a sentence has: "I have two: Kroger and Lowe's". */
export function orgsInReply(src: string, from: number, context: string): Span[] {
  if (!ASKS.test(context)) return [];
  const text = src.slice(from);
  const start = from + (LEADS_IN.exec(text)?.[0].length ?? 0);
  const [phrase] = src
    .slice(start)
    .split(/[.!?](?:\s|$)|[,;:\n(]| (?:and|but|since|from|in) (?=\p{Ll}|\d)/u);
  if (isWholeAnswer(phrase.trim())) return [{ start, end: start + phrase.trimEnd().length }];
  return [...text.matchAll(PHRASES)].flatMap(({ index }) => {
    const span = phraseAt(src, from + index);
    return span && !isEverydayText(src.slice(span.start, span.end)) ? [span] : [];
  });
}
