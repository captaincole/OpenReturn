import { FORM_WORDS, NO_NAME } from "./nameLabels";
import {
  fold,
  hasCapital,
  isEveryday,
  isEverydayText,
  isGiven,
  PARTICLES,
  sameCase,
} from "./words";

/*
 * Reads a person's name off a text: "Magnus E. Halvorsen-Ng", "WHITFIELD, DANA R",
 * "Dana & Lee Whitfield", "Maria de la Cruz Jr." It gives each word of the name by
 * itself, since a form asks for first and last names apart, documents put them in
 * either order, and a family shares one. An initial, a suffix and what joins two
 * names stay as they are: they say little, and the model needs them.
 */

export interface Piece {
  start: number;
  end: number;
  text: string;
  key: string;
}
export interface Person {
  words: Piece[];
  /* Where the name ends, its suffix included. */
  end: number;
}

const LETTERS = "[\\p{L}\\p{M}]";
/* Not the "'s" after a name, and no part of a word with a digit in it: "Child1". */
const joined = (part: string) =>
  `${part}+(?:['\u2019](?![sS](?!\\p{L}))${part}+|-(?:[Vv]an de[rn] |[Dd]e l(?:a|as|os) )?${part}+)*(?![\\p{L}\\p{M}\\d])`;
/* Two letters at least, where a script has capitals: the "W" of "W-2" is none. */
const NAME = new RegExp(
  `(?=(?:[ae]l-)?(?:[\\p{Lu}\\p{Lt}]['\u2019-]?${LETTERS}|\\p{Lo}))${joined(LETTERS)}`,
  "uy",
);
/* In a name's own field a digit belongs to it: a scan reads "Whitfie1d". */
const ANY_CASE = new RegExp(
  `(?=\\p{L}['\u2019]?[\\p{L}\\p{M}])${joined("[\\p{L}\\p{M}\\d]")}`,
  "uy",
);
const PARTICLE = new RegExp(`(?:${PARTICLES}) (?=\\S)`, "iy");
const INITIAL = /(?![ai] )\p{L}\.?(?![\p{L}\p{M}\d'\u2019-])/uy;
/* What may stand by a name and is no word of it: "Jr.", "MD", "TTEE". Titles too. */
const NO_LETTER = "(?![\\p{L}\\p{M}\\d'\u2019-])\\.?";
const SUFFIX = new RegExp(
  `(?:jr|sr|ii|iii|iv|md|m\\.d|cpas?|esq|ph\\.?d|dds|dvm|ea|rn|jd|mba|pe|deceased|jt ?wros|jt ?ten|ttees?|tod)${NO_LETTER}`,
  "iuy",
);
const TITLE = new RegExp(`(?:mrs?|ms|miss|dr|prof|rev|hon|mx|messrs)${NO_LETTER}`, "iuy");
/* What begins the next sentence: "PRICE, DANA S. As of the date". Where nothing follows it is a name: "JIAN HE". */
const STARTS =
  /(?:an|as|do|so|the|this|these|that|if|it|in|on|at|for|from|to|by|with|we|you|your|our|he|she|they|is|was|please|see|when|all|any)(?= \S|['\u2019]s\b)/iuy;
/* "I'm", "didn't", "she'll": no word of a name, whatever says that one stands there. */
const SHORT_FORM = /['\u2019](?:m|ve|ll|d|re)$|n['\u2019]t$/iu;
/* A kind of account: "DANA WHITFIELD IRA". The first name stands elsewhere: "WEISS, IRA", "BETH & IRA WEISS". */
const ACCOUNTS = new Set(["IRA", "HSA", "SEP", "FSA", "ESA"]);
const JOINT = /(?:&|\/|(?:and|or)\b)/iy;
const SPACE = / |\n */y;
const MOST_WORDS = 8;

/*
 * Whether the line break at `place` is where prose wraps: at the end of a long line
 * with no columns in it. Any other line break ends a name, or the box it stands in.
 */
const LONG_LINE = /(?:^|\n| {2,})(?!.* {2})[^\n]{40,}$/;
export const isWrap = (text: string, place: number) =>
  LONG_LINE.test(text.slice(Math.max(0, place - 200), place));

const at = (pattern: RegExp, text: string, place: number) => {
  pattern.lastIndex = place;
  return pattern.exec(text)?.[0] ?? "";
};

/*
 * What a name may be read as. `small`: small letters count too, for a value that is
 * a name whatever its case ("field": also a word that is none in talk, "child").
 * `list`: names after a comma belong to it, "Theo, Mia and Lee". Else only a first name
 * after a last one does, "WHITFIELD, DANA R". `wide`: a box for a first and a last
 * name, with a gap between them: "MEI     LU".
 */
export interface Reads {
  small?: boolean | "field";
  list?: boolean;
  wide?: boolean;
}

/* `turned`: one word stands before the comma. */
type Order = Reads & { turned: boolean };

/* "May 3", "April 12, 1982", "Jan-May 2025": a date. */
const DATE = /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:-[a-z]+)?\.? \d/iy;

/*
 * One word of a name with the particle that belongs to it: "de la Cruz". The one place
 * that says what no word of a name is. In small letters that is also every word that
 * makes a sentence, or an answer with no name in it.
 */
function wordAt(text: string, place: number, small: Reads["small"] = false): string {
  const read = (from: number) => {
    const word = at(small ? ANY_CASE : NAME, text, from);
    const isTalk =
      small !== "field" &&
      !hasCapital(word) &&
      (NO_NAME.has(fold(word)) || at(STARTS, text, from) !== "");
    return isTalk || SHORT_FORM.test(word) ? "" : word;
  };
  const particle = at(PARTICLE, text, place);
  const word = particle && read(place + particle.length);
  return word ? particle + word : read(place);
}

/*
 * Whether a name goes on after the comma at `place`: before "Jr.", in a list, and
 * after a last name that stands first. "Donna, Mayor of Reno" is Donna alone.
 */
function goesOver(text: string, place: number, words: Piece[], { list, small, turned }: Order) {
  if (list || at(SUFFIX, text, place + 2)) return true;
  if (!turned) return false;
  const next = wordAt(text, text[place + 1] === " " ? place + 2 : place + 1, small);
  return isGiven(fold(next)) || (hasCapital(next) && !isGiven(words.at(-1)!.key));
}

/*
 * A scan, or a line set wide, parts the words of a name as if they stood in two
 * columns. Half a name goes on there: "MARCUS J    THORNFIELD". Not a whole one, and
 * not with a word that is another thing: "Dana    Engineer".
 */
const WIDE = / {2,12}(?=\S)/y;
/* An initial that a scan took for a digit or a line: "Catherine 1 Thornfield". */
const MISREAD = / +[1|!\]] +(?=\p{L})/uy;
function acrossGap(text: string, place: number, words: Piece[], wide = false): number {
  if (words.length !== 1) return 0;
  const misread = isGiven(words[0].key) ? at(MISREAD, text, place).length : 0;
  const gap = misread || at(WIDE, text, place).length;
  if (gap === 0) return 0;
  if (!misread && at(INITIAL, text, place + gap)) return gap;
  const word = at(NAME, text, place + gap);
  const fits = wide ? !FORM_WORDS.has(fold(word)) : !isEverydayText(word);
  return word && fits && sameCase(word, words[0].text) ? gap : 0;
}

/*
 * Whether a name goes on in the next line of prose. A whole one does not with a word
 * that anything may begin with: "Holder: Dana R. Whitfield / Trade Date".
 */
function goesUnder(text: string, place: number, next: number, words: Piece[]): boolean {
  const word = words.length > 1 ? at(NAME, text, next) : "";
  return isWrap(text, place) && !(word && isEverydayText(word));
}

/* Whether a word right after a name is none of it: "As of", "IRA", or "Income" after "PRICE, DANA J". */
function isNextThing(text: string, place: number, word: string, [first]: Piece[]): boolean {
  const before = text.slice(Math.max(0, place - 4), place);
  /* "Peter Do before the wedding": with no period before it, it is his name. */
  const isName = /^(?:An|Do|He|So)$/.test(word) && !/(?:\.|and) $/.test(before);
  if (at(STARTS, text, place) && !isName) return true;
  if (ACCOUNTS.has(word) && !/(?:[,&]|and|or) ?$/i.test(before)) return true;
  if (NO_NAME.has(fold(word)) && /, ?$/.test(before)) return true;
  return !/\p{Ll}/u.test(first.text) && /\p{Ll}/u.test(word) && isEverydayText(word);
}

/* The name that starts at `from`, up to the first thing that is no part of one. */
export function personAt(text: string, from: number, { small, list, wide }: Reads = {}): Person {
  const words: Piece[] = [];
  let place = from;
  let end = from;
  /* Words since the last name began: a comma after the first one turns the order around. */
  let own = 0;
  let titled = false;
  /* A title or an initial is no word. "Mr. Mr. Mr. …" would be read to its end from each of them. */
  for (let part = 0; words.length < MOST_WORDS && part < 3 * MOST_WORDS; part += 1) {
    if (at(DATE, text, place)) break;
    const title = at(TITLE, text, place);
    const extra = title || at(SUFFIX, text, place) || at(INITIAL, text, place);
    const joint = extra || (words.length === 0 && !titled) ? "" : at(JOINT, text, place);
    titled ||= title !== "";
    const word = extra || joint ? "" : wordAt(text, place, small);
    if (!extra && !joint && !word) break;
    if (word && words.length > 0 && isNextThing(text, place, word, words)) break;
    if (word) words.push({ start: place, end: place + word.length, text: word, key: fold(word) });
    own = joint ? 0 : own + (word ? 1 : 0);
    place += (extra || joint || word).length;
    /* "KEVIN NG OR" at the end of a line: the other owner stands in the next one. */
    if (words.length > 0 && (!joint || /^(?:$|\n| {2})/.test(text.slice(place, place + 2))))
      end = place;
    if (text[place] === "," && goesOver(text, place, words, { list, small, turned: own === 1 }))
      place += 1;
    const gap = acrossGap(text, place, words, wide);
    if (gap > 0) {
      place += gap;
      continue;
    }
    const space = at(SPACE, text, place);
    if (!space && !at(JOINT, text, place) && !joint) break;
    if (space.startsWith("\n") && !goesUnder(text, place, place + space.length, words)) break;
    place += space.length;
  }
  return { words, end };
}

/*
 * The name in a place that asks for one: "my last name is", or the answer to "What's
 * your last name?". There any word is a name, "Brown" or "ng", unless it is one that
 * people say instead (NO_NAME), or a sentence goes on from it: "different from the one
 * on my card", "Do I have to?"
 */
const SLOT_ENDS =
  /^(?:$|\s*[.,;:!?)\n"'\u201d\u2019]| ?[(\d\u2013\u2014-]| (?:and|&|but|or|is|was|here|I)(?!\p{L}))/u;
export function inSlot(src: string, from: number): Person | undefined {
  /* A capital in the middle of a sentence leaves no doubt. */
  const isSure =
    hasCapital(src[from]) &&
    /\p{Ll}['\u2019]?[,:]? $/u.test(src.slice(Math.max(0, from - 4), from));
  const person = personAt(src, from, { small: !isSure });
  const [first, second] = person.words;
  if (!first || hasFormWord(person)) return undefined;
  /* "Skip Church" and "So Young", but not "Not married" and "So far". */
  const isTwo = !!second && hasCapital(second.text);
  if ((NO_NAME.has(first.key) && !(isSure && isTwo)) || (at(STARTS, src, first.start) && !isTwo))
    return undefined;
  if (isSure) return person;
  /* "pending", "changing" */
  const isVerb = /^\p{Ll}{3,}(?:ed|ing|ly)$/u.test(first.text) && isEveryday(first.key);
  if (person.words.length > 4 || (isVerb && !second && !isGiven(first.key))) return undefined;
  return SLOT_ENDS.test(src.slice(person.end)) ? person : undefined;
}

/* Whether a label's words are among them ("First-Year" is two): then it is the next label, and not a name. */
export const hasFormWord = ({ words }: Person) =>
  words.some(({ text }) => text.split("-").every((part) => FORM_WORDS.has(fold(part))));

/*
 * Whether the words look like a name when no label says so: one of them is a word
 * nobody uses for anything else, or a common given name.
 */
export const looksNamed = (person: Person) =>
  !hasFormWord(person) &&
  person.words.some(
    ({ key, text }) =>
      (isGiven(key) && !ACCOUNTS.has(text)) || (!isEverydayText(text) && !NO_NAME.has(key)),
  ) &&
  person.words.every(({ text }) => hasCapital(text) || text.includes(" "));

/* A payer or a landlord may be a person: "Dana Whitfield", not "Capitol Brokerage". */
export const isPerson = (person: Person) =>
  looksNamed(person) && person.words.length < 5 && isGiven(person.words[0].key);

/*
 * With no label at all, over an address: "Okonedo Adeyemi" is a person, "Starbucks" and
 * "Valley Comfort" are none.
 */
export const isSomeone = (person: Person) =>
  looksNamed(person) &&
  (isGiven(person.words[0].key) ||
    person.words.some(({ key }, index) => index > 0 && isGiven(key) && !isEveryday(key)) ||
    (person.words.length > 1 &&
      person.words.length < 4 &&
      /* "Bao Le": of two letters there is no telling. */
      !person.words.some(({ text }) => isEverydayText(text) && !/^\p{Lu}\p{Ll}$/u.test(text))));

/* What a business calls itself. A name that ends in one of these, or holds one, is no person's. */
const BUSINESS_WORDS =
  /(?<![\p{L}])(?:llc|l\.l\.c|llp|lllp|pllc|lp|l\.p|inc|incorporated|corp|corporation|ltd|limited|co|company|n\.a|bank|banking|trust|union|fund|funds|partners|partnership|holdings|group|associates|services|service|systems|solutions|technologies|technology|industries|enterprises|ventures|capital|securities|investments|advisors|advisers|markets|insurance|mortgage|lending|loans|title|escrow|realty|properties|management|consulting|consultants|university|college|academy|school|preschool|daycare|institute|hospital|clinic|health|medical|center|centre|foundation|church|society|association|agency|department|office|commission|authority|district|bureau|board|city|county|state|store|stores|restaurant|cafe|studio|studios|labs|laboratories|logistics|manufacturing|engineering|construction|energy|minerals|foods|airlines|motors|pharmacy|research|payroll|program|plan|agency|international|global|national|federal|american|united)(?![\p{L}])/iu;
export const isBusiness = (text: string) => BUSINESS_WORDS.test(text);
