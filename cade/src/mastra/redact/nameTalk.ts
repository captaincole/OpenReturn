import { valueEnd } from "./columns";
import { OPENING } from "./grid";
import type { Found } from "./idFields";
import { answersTo, asksYes } from "./idQuestion";
import { FIRM, NO_NAME } from "./nameLabels";
import { isPublicAt, startsPublic } from "./orgWords";
import {
  inSlot,
  isBusiness,
  isSomeone,
  isWrap,
  looksNamed,
  type Person,
  personAt,
  type Piece,
} from "./people";
import {
  fold,
  hasCapital,
  isEveryday,
  isEverydayText,
  isGiven,
  isOwnWord,
  isShortName,
  PLACE_BEFORE,
  VERBS,
  WORD_START,
} from "./words";

/*
 * Names in sentences: what people type in chat ("I'm Dana", "our kids are Theo and
 * Mia"), what they answer when Cade asks for a name, and the prose of a statement
 * ("was issued to Dana Rosario Whitfield (SSN …)"). CUES lists the words that a name
 * follows, and BEFORE the ones that follow a name.
 */

type Span = Pick<Found, "start" | "end">;
const spansOf = ({ words }: Person): Span[] => words.map(({ start, end }) => ({ start, end }));
/* "MY SON WILL TURN 17" */
const isVerb = ({ words: [first, second] }: Person) =>
  VERBS.has(first.key) && !/\p{Ll}/u.test(first.text) && !!second && isEverydayText(second.text);

const named = (src: string, start: number, person: Person) =>
  looksNamed(person) &&
  !isVerb(person) &&
  !isBusiness(src.slice(start, person.end)) &&
  !isPublicAt(src, person);

const KIN =
  "wife|husband|spouse|son|daughter|kid|child|children|mother|father|mom|dad|mum|brother|sister|stepson|stepdaughter|stepchild|grandson|granddaughter|grandmother|grandfather|niece|nephew|aunt|uncle|cousin|nanny|sitter|babysitter|partner|girlfriend|boyfriend|fianc[e\u00E9]e?|ex|twin|baby|oldest|youngest|roommate|caregiver";
/* Whom else a taxpayer speaks of. */
const KNOWN_TO =
  "landlord|landlady|tenant|accountant|lawyer|doctor|dentist|teacher|neighbou?r|boss|coworker|friend|contractor|manager|preparer";
/* Who a statement speaks of. */
const ROLE = `borrower|student|participant|recipient|payee|partner|claimant|beneficiary|customer|representative|executive|advisor|adviser|executor|applicant|agent|attorney|owner|holder|taxpayer|insured|annuitant|debtor|employee|individual|seller|buyer|spouse|daughter|son|child|client|patient|donor|officer|${KNOWN_TO}`;

/* What has a name and is no one. */
const THING = `(?:${FIRM}|form|file|fund|plan|street|county|city|insurer|insurance|trust|agency|account|property|activity)`;

const RELATIVE = `(?<![\\w-])(?:ex-|half-|step-)?(?:${KIN})s?(?:-in-laws?)?`;
const WHICH = "(?:full|first|last|legal|middle|maiden|given|family)";
const NAME_OF = `(?:(?:${WHICH}|and) )*names?`;
const IS = "(?:(?: on (?:file|record)| of record)?(?: (?:is|was|named|identified as)|:|,)?)";
/*
 * A space here is one space, or the end of a line where prose wraps. Never a gap between
 * columns. A quote or a bracket may stand before the name: "my wife (Dana)".
 */
const cue = (words: string) =>
  new RegExp(
    `(?<![\\w-])(?:${words}) ${OPENING}{0,2}(?=\\p{L})`.replaceAll(" ", "(?: |\\n *)"),
    "giu",
  );

/*
 * How sure a cue makes what follows it, from the surest on. Much else than a name may
 * follow most of them ("my wife works"), so there it must look like one too.
 */
type Takes =
  /* Whatever word it is. */
  | "any"
  /* Capitals and no everyday word, or a common given name. In small letters also a word nobody knows. */
  | "unknown"
  /* The same, but in small letters only a common given name. */
  | "common"
  /* The whole name, as a statement gives it: two words with capitals, or one and an initial. */
  | "whole"
  /* A whole name with no everyday word in it, or a common given name first. */
  | "someone";

export const CUES = {
  /*
   * "my last name is", "my kids' names are", "the last name on my card is", "her maiden
   * name, it's", "I go by", "first name is Hung and last is Do".
   */
  name: {
    after: cue(
      `(?:(?:my|our|his|her|their|${RELATIVE}(?:['\u2019]?s?['\u2019]?)) ${NAME_OF}|(?:${WHICH} )+names?)(?: (?:on|as|in) (?:\\p{L}+ ){1,3}(?:is|was)|, it['\u2019]?s|['\u2019]s|(?: is| are| was| were)(?: spelled)?)|go(?:es)? by|(?<=names? is \\p{L}+,? and (?:my )?)${WHICH}(?: name)? is|chang(?:e|ed|ing) (?:(?:my|our|his|her|their|${RELATIVE}['\u2019]?s) )+${NAME_OF} (?:from|to)`,
    ),
    takes: "any",
  },
  /* "my wife Lee", "our kids are", "my wife's name Lee". What is only the wife's is no name: "my wife's IRA". */
  kin: {
    after: cue(
      `${RELATIVE}(?:(?:['\u2019]s?)? ${NAME_OF})?(?: (?:is|are|was|were)| named| called|,|:)?`,
    ),
    takes: "unknown",
  },
  /* "my son Chance Long": with a capital nothing else stands there. */
  kinNamed: {
    after: new RegExp(
      `(?<![\\w-])(?:[Mm]y|[Oo]ur|his|her|their) (?:ex-)?(?:${KIN}|boy|girl) (?=\\p{Lu}\\p{Ll})`,
      "gu",
    ),
    takes: "any",
  },
  me: {
    after: cue(
      `i['\u2019]?m|i am|we['\u2019]re|we are|call me|names?(?:['\u2019]?s| is| are)|(?:${WHICH} )+names?`,
    ),
    takes: "common",
  },
  /* These stand before much else. */
  perhaps: {
    after: cue(
      "this is|it['\u2019]?s|here['\u2019]?s|thank you,|thanks,|regards,|sincerely,|signed,",
    ),
    takes: "someone",
  },
  quoted: {
    after:
      /(?<![\w-])(?:names?|says?|reads?|shows?|spelled|listed as)(?: is| as|:)? ["'\u201c\u2018](?=\p{L})/giu,
    takes: "someone",
  },
  met: {
    after: cue(
      "hired|married(?: to)?|divorced(?: from)?|adopted|lent|rent(?:ed|ing)? from|(?:sell|sold|give|gave|send|lent) (?:\\p{L}+ ){1,3}to" +
        "|names? changed from|(?:returns?|w-?2|k-?1|1099(?:-\\p{L}+)?|executor|guardian|custody|care) (?:for|of)|(?:paid|received|prepared)(?: [\\d/]+)? (?:by|from)|confirms? that",
    ),
    takes: "someone",
  },
  role: { after: cue(`(?:${ROLE}|(?<!${THING} )name)s?${IS}`), takes: "whole" },
  /* In a line of its own under a letter. */
  closing: {
    after:
      /(?=\p{Lu})(?<=\b(?:thanks|thank you|regards|sincerely|yours|truly|best|cheers|gratitude|respectfully|cordially)(?: so much| again)?[,.!]?[ \t]*\n\s*)/giu,
    takes: "whole",
  },
  towards: {
    after: cue(
      "(?:(?:issued|furnished|provided|prepared|paid|allocated|sent|written|addressed|titled|payable|reported|belongs?|given|awarded|distributed|payments?|notice|letter) (?:to|for)" +
        `|identified as|in the name of|on behalf of|estate of|signed by|record is|/s/)(?: the)?(?: (?:${ROLE}))?`,
    ),
    takes: "whole",
  },
  dear: {
    after: cue("dear|c/o:?|attn:?|attention:?|(?:ssn|itin|social security number) (?:of|for)"),
    takes: "common",
  },
} satisfies Record<string, { after: RegExp; takes: Takes }>;

/* From one name of a list to the next: "Theo (7), Mia, 4, and Lee". */
const NEXT =
  /^(?: ?\([^)\n]{0,40}\)|,? (?:(?:age|aged|born) )?\d[\d/.-]*(?: ?(?:yo|y\/o|(?:years?|months?)(?: old)?))?)?(?:,? (?:and|&) |, ?|; ?)(?=\p{L})/iu;

/* A name in small letters after such a word: a given name, or a word nobody knows that ends there. */
const GOES_ON =
  /^(?:$|[.,;:!?)\n]| (?:and|&|works?|who|(?:is|was|has|had|does|did)(?:n['\u2019]t)?) )/;
function smallAt(src: string, from: number, unknown: boolean): Person | undefined {
  const person = personAt(src, from, { small: true });
  const [first, second] = person.words;
  if (!first || first.start !== from || NO_NAME.has(first.key) || isEverydayText(first.text))
    return undefined;
  const last =
    second?.start === first.end + 1 && (!isEverydayText(second.text) || isShortName(second.text));
  const ends = ({ end, key }: Piece) =>
    GOES_ON.test(src.slice(end, end + 9)) && !/(?:ed|ing|ly)$/.test(key);
  if (last && (isGiven(first.key) || (unknown && ends(second))))
    return { words: [first, second], end: second.end };
  const whole = ends(first);
  return isGiven(first.key) || (unknown && whole) ? { words: [first], end: first.end } : undefined;
}

/* "CEO", "HOH", "COFL, CSLL": short words in capitals are a name only with one that no doubt is. */
const isAcronym = ({ words }: Person) =>
  words.every(({ key, text }) => /^\p{Lu}{1,4}$/u.test(text) && !isGiven(key));

/*
 * The names from `from` on, as many as the list has. Where any word is a name that
 * holds for the first, and for the next ones when more than one was asked for.
 */
function listAt(src: string, from: number, takes: Takes, all = false): Span[] {
  const found: Span[] = [];
  let start = from;
  for (let count = 0; count < 8; count += 1) {
    const slot = takes === "any" && (count === 0 || all) ? inSlot(src, start) : undefined;
    const written = personAt(src, start, { list: true });
    const usable = named(src, start, written) && !isAcronym(written);
    const looks = usable ? written : smallAt(src, start, takes === "any" || takes === "unknown");
    const person = slot ?? looks;
    /* "Wife: Lee, Husband: Dana": the next label. */
    if (!person || (takes === "unknown" && src[person.end] === ":")) break;
    found.push(...spansOf(person));
    const next = NEXT.exec(src.slice(person.end, person.end + 64));
    if (!next) break;
    start = person.end + next[0].length;
  }
  return found;
}

/* A sentence gives a person's whole name: two words ("Bin Yu" is read as one), or a word and an initial. */
const isWhole = (src: string, start: number, { words, end }: Person) =>
  words.length > 1 ||
  !!words[0]?.text.includes(" ") ||
  (words.length === 1 && /^\p{Lu}\. |\s\p{Lu}\.?$/u.test(src.slice(start, end)));

function wholeAt(text: string, start: number, takes: Takes): Span[] {
  if (startsPublic(text.slice(start, start + 60))) return [];
  const src = text.slice(0, valueEnd(text, start, text[start - 2] === ":"));
  const person = personAt(src, start);
  const [first] = personAt(src, start, { small: true }).words;
  /* "it's dana" */
  if (takes === "someone" && first && isGiven(first.key) && !isEveryday(first.key))
    return listAt(src, start, "common");
  if (!hasCapital(src[start]) || !named(src, start, person) || isAcronym(person)) return [];
  const fits = isWhole(src, start, person);
  return fits && (takes === "whole" || isSomeone(person)) ? spansOf(person) : [];
}

/*
 * Where each match of `after` ends. A cue goes on over a line break only in prose, and
 * not where a box of a form ends with "For Recipient".
 */
const afterEach = (src: string, after: RegExp) =>
  [...src.matchAll(after)].flatMap((match) => {
    const end = match.index + match[0].length;
    const broken = match.index + match[0].lastIndexOf("\n");
    return broken < match.index || isWrap(src, broken) ? [end] : [];
  });

const afterCues = (src: string): Span[] =>
  Object.values(CUES).flatMap(({ after, takes }) =>
    afterEach(src, after).flatMap((start) =>
      takes === "whole" || takes === "someone"
        ? wholeAt(src, start, takes)
        : listAt(src, start, takes),
    ),
  );

/* The words with capitals that end where a text does: with "WHITFIELD, DANA R" in them, or not. */
const RUN = "\\p{Lu}[\\p{L}\\p{M}'\u2019-]*";
const CAPITALS = new RegExp(`${WORD_START}(?:${RUN}\\.? ){0,3}${RUN}$`, "u");
const TURNED = new RegExp(`${WORD_START}(?:${RUN}\\.?,?\\s+){0,5}${RUN}\\.?$`, "u");
/* Where a sentence or a part of one starts: who stands there does what comes next. */
const SUBJECT =
  /(?:^|[.!?;:,(\n]|(?<![\p{L}'\u2019])(?:so|because|that|since|if|when|while|where|and|but|both|between|hope|think|believe|guess|know|say|said|also|(?<!(?:i|we|you|he|she|they) )(?:did|do|are|can|could|should|will|would)))\s*$/iu;
/* A given name that is no other word, or any name that no verb and no article has before it. */
function isSubject(src: string, start: number, person: Person): boolean {
  if (person.words.some(({ key }) => isGiven(key) && !isEveryday(key))) return true;
  return SUBJECT.test(src.slice(Math.max(0, start - 20), start)) && !isAcronym(person);
}
type Fits = (src: string, start: number, person: Person) => boolean;
/* What says that a name stands right before it. */
export const BEFORE = {
  /* "Dana Whitfield (SSN …)", "…, date of birth", '… ("Landlord")', "…, Tenant" */
  id: {
    next: /(?<!\s)\s*[(,]\s*(?:(?:the )?["\u201c]?(?:Land(?:lord|lady)|Tenant|Less(?:or|ee)|Borrower|Seller|Buyer|Treasurer|Notary Public|CPA)\b|SSN|TIN|ITIN|Social\s+Security|Tax(?:payer)?\s+I[Dd]|[Tt]axpayer\s+[Ii]dentification|date\s+of\s+birth|DOB|born\b)/g,
    run: TURNED,
    fits: () => true,
  },
  /* "Dana is my wife", "add Dana as my dependent", "Okonedo is my last name" */
  kin: {
    next: new RegExp(
      `,? (?:is|that['\u2019]s) my (?:${WHICH} |sur)*name\\b|(?: is(?:n['\u2019]t)?| be|,| \\() ?(?:my|our) (?:${KIN}|dependent)\\b| (?:is )?an? qualifying (?:child|relative)|['\u2019]s (?:birthday|SSN|wife|husband|mom|dad|mother|father|kids?|school)\\b| as (?:my|our|an?|his|her) (?:${KIN}|dependent|beneficiary|qualifying)\\b`,
      "g",
    ),
    run: CAPITALS,
    fits: () => true,
  },
  /* "Lee and I file jointly", and not "I took an RMD and I gave it away". */
  andI: { next: / and (?:I|me)\b/g, run: CAPITALS, fits: isSubject },
  /* "Dana Whitfield is our landlord", "… 's W-2", "… works nights", "… can claim the kids" */
  whole: {
    next: new RegExp(
      ` is (?:my|our) (?:\\w+ )?(?:${KNOWN_TO})\\b|(?:['\u2019]s)? (?:W-?2|K-?1|SSN)(?![\\p{L}\\d])| (?:(?:can|could|should|will) claim|claims|(?:work|live|retire|graduate)(?:s|d|ed)?|watche[sd]|told|died|turned)\\b`,
      "gu",
    ),
    run: CAPITALS,
    fits: (src, start, person) => isWhole(src, start, person) && isSomeone(person),
  },
} satisfies Record<string, { next: RegExp; run: RegExp; fits: Fits }>;
/* Words before the name that are none are left off: "Did Dana and I". */
const beforeCues = (src: string): Span[] =>
  Object.values(BEFORE).flatMap(({ next, run, fits }) =>
    [...src.matchAll(next)].flatMap(({ index }) => {
      const from = Math.max(0, index - 80);
      const phrase = run.exec(src.slice(from, index));
      if (!phrase) return [];
      let start = from + phrase.index;
      for (const word of phrase[0].matchAll(/\S+\s*/g)) {
        const key = fold(word[0]);
        if (key.length > 1 && (!isOwnWord(key) || isGiven(key) || isShortName(word[0].trim())))
          break;
        start += word[0].length;
      }
      const person = personAt(src.slice(0, index), start);
      return named(src, start, person) && fits(src, start, person) ? spansOf(person) : [];
    }),
  );

/* "Will Price here." at the start of a message. */
const HERE =
  /^(?:(?:hi|hello|hey|good \p{L}+|yes|yep|ok|okay|sure)\b[,.! ]*(?:cade\b[,.! ]*)?)?((?:\p{Lu}[\p{L}'\u2019-]+ ){1,3})(?:here|speaking)(?=[.,!?;\n]|$| (?:(?:again|and|from)(?!\p{L})|[:;]))/iu;
function atStart(src: string): Span[] {
  const match = HERE.exec(src);
  if (!match) return [];
  const start = match[0].indexOf(match[1]);
  const { words } = personAt(src, start, { small: true });
  return words.some(({ key }) => isGiven(key) || !isEveryday(key))
    ? spansOf({ words, end: start }).filter(({ end }) => end < start + match[1].length)
    : [];
}

export const namesInText = (src: string): Span[] => [
  ...atStart(src),
  ...afterCues(src),
  ...beforeCues(src),
];

/* Whether a question asks for a person's name. */
const ASKS_NAME =
  /\b(?:sur)?names?\b|\bwho(?:['\u2019]s| is| are| was| am i)\b|\bwhose\b|\bwhich (?:one )?of you\b|\bwhat should i call you\b/i;
const OF_THING = new RegExp(
  `\\b${THING}(?:['\u2019]s?)?\\b[^.?!]*\\bnames?\\b|\\bnames? of (?:the|your|this|that|each|any) (?:\\w+ )?${THING}\\b|\\bwho(?:['\u2019]s| (?:is|was|are|were)) (?:the|your) (?:\\w+ )?${THING}\\b`,
  "i",
);
const asksName = (asked: string) => ASKS_NAME.test(asked) && !OF_THING.test(asked);
/*
 * "Which county?" "Harris": what answers a question for a place or a job in a word or two
 * is no person, whoever else has that name. Not where a person may be the answer: "Who had the
 * second job?", "Which of them had it?", "From which job, yours or your spouse's?", or where a
 * name was asked for as well.
 */
const PLACE_OR_JOB = "(?:county|parish|state|occupation|profession|job)s?\\b";
const ASKS_OTHER = new RegExp(
  `^(?!.*\\b(?:who(?:m|se)?|yours|or (?:your|his|her)|which (?!(?:(?:is|was|of|these|those|the|your|other|new|current|us) )*${PLACE_OR_JOB}))\\b).*(?:\\b(?:${PLACE_OR_JOB}|work as\\b|for a living\\b)|\\bwhat do(?:es)? .* do\\b)`,
  "i",
);
const SHORT = /^(?:(?:i|we|it|(?:i|it|that)['\u2019][ms]|live|in|the) )*[^\s:(]+(?: [^\s(]+)?$/i;
export function otherAnswers(reply: string, context: string): Span[] {
  const names = answersTo(context, reply, asksName);
  const isOther = (asked: string) => ASKS_OTHER.test(asked) && !asksYes(asked);
  return (answersTo(context, reply, isOther) ?? []).filter(
    ({ start, end, isEven }) =>
      (!names || (isEven && names.every((name) => name.start !== start))) &&
      SHORT.test(reply.slice(start, end).trim()),
  );
}

/* What stands before the name in an answer. */
const LEADS_IN =
  /^\s*(?:(?:hi|hello|hey|yes|yep|no|nope|ok|okay|sure|oh|its?|it['\u2019]s|i|i['\u2019]?m|am|this|is|was|my|his|her|their|the(?= (?:first|last|full|legal|name))|first|last|full|legal|maiden|name|name['\u2019]?s|names|are|call|me|just)[,.!: ]+)*/i;
const PART = /(?<![\w-])(?:first|last|middle|maiden)(?: is|['\u2019]s|:) (?=\p{L})/giu;
const WORD = new RegExp(`${WORD_START}\\p{L}[\\p{L}\\p{M}'\u2019-]*`, "gu");
/*
 * The names in a reply to such a question: what the part that answers it begins with,
 * whatever word that is, and then every word with a capital that is no everyday word. In
 * small letters that is a common given name with what follows it, or the whole of a short answer.
 */
export function namesInReply(src: string, from: number, context: string): Span[] {
  const reply = src.slice(from);
  const answers = answersTo(context, reply, asksName);
  if (!answers) return [];
  const found = answers.flatMap(({ asked, start, isMore }) => {
    if (isMore || asksYes(asked)) return [];
    const at = from + start + LEADS_IN.exec(reply.slice(start))![0].length;
    return listAt(src, at, "any", /\b(?:names|kids|children|dependents)\b/i.test(asked));
  });
  for (const { index, 0: part } of reply.matchAll(PART))
    found.push(...listAt(src, from + index + part.length, "any"));
  const words = [...reply.matchAll(WORD)];
  let done = 0;
  for (const word of words) {
    const start = from + word.index;
    if (start < done || found.some((span) => span.start === start)) continue;
    if (PLACE_BEFORE.test(src.slice(Math.max(from, start - 14), start))) continue;
    const key = fold(word[0]);
    if (key.length < 2 || (isEveryday(key) && !(isGiven(key) && hasCapital(word[0])))) continue;
    const written = personAt(src, start, { list: true });
    const person = named(src, start, written) ? written : smallAt(src, start, words.length <= 3);
    if (!person) continue;
    found.push(...spansOf(person));
    done = person.words.at(-1)!.end;
  }
  return found;
}
