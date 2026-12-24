import { type Reading, TOKEN_CHAR } from "./idText";
import { OWN_WORDS } from "./ownWords";
import { ALSO_WORDS, STATE_CODES } from "./placeWords";
import { EVERYDAY_WORDS, GIVEN_NAMES } from "./wordLists";

/*
 * What a word is, for the rules that find names (names.ts) and the sweep that finds
 * them again (knownNames.ts): a word of our own text, an everyday word, a common given
 * name, a part of a place's name.
 */

/* Letters that have no accent to take off. */
const PLAIN: Record<string, string> = { ø: "o", ł: "l", đ: "d", ð: "d", ı: "i", æ: "ae", œ: "oe" };
const PLAIN_RE = /[øłđðıæœ]/g;
export const isAscii = (text: string) => !/[^\0-\x7f]/.test(text);

/* A name for comparing: its letters alone, small, with no accents. */
export function fold(text: string): string {
  if (isAscii(text)) return text.toLowerCase().replace(/[^a-z]+/g, "");
  const bare = text
    .normalize("NFD")
    .replace(/\P{L}+/gu, "")
    .toLowerCase();
  return bare.replace(PLAIN_RE, (letter) => PLAIN[letter]);
}

/* As the tools write a name into a fact key: "José" becomes "jos", "Muñoz" becomes "mu-oz". */
export const slugOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/* What a word may be a form of: "grants" of "grant", "filing" of "file", "unpaid" of "paid". */
const ENDINGS: Array<[RegExp, string[]]> = [
  [/ies$/, ["y"]],
  [/es$/, [""]],
  [/s$/, [""]],
  [/(?:ed|ing)$/, ["", "e"]],
  [/([a-z])\1(?:ed|ing)$/, ["$1"]],
  [/ly$/, ["", "le"]],
  [/^(?:un|non)(?=[a-z]{4})/, [""]],
];
const formsOf = (word: string) =>
  ENDINGS.flatMap(([ending, instead]) =>
    ending.test(word) ? instead.map((each) => word.replace(ending, each)) : [],
  ).filter((form) => form.length >= 3);
const NOUN = /(?:[ts]ions?|ility|ically|ously)$/;

/* A script with no capitals (Chinese, Arabic) has no small letters to tell a name from. */
export const isCaseless = (word: string) => /^\p{Lo}/u.test(word);

/* Whether our own text uses the word. A given name is a form of nothing: "Carly" is not "car". */
export function isOwnWord(word: string): boolean {
  if (isCaseless(word)) return false;
  if (OWN_WORDS.has(word) || word.length < 3) return true;
  if (GIVEN_NAMES.has(word)) return false;
  if (NOUN.test(word)) return true;
  return formsOf(word).some(
    (form) => OWN_WORDS.has(form) || formsOf(form).some((base) => OWN_WORDS.has(base)),
  );
}
export const isEveryday = (word: string) => EVERYDAY_WORDS.has(word) || isOwnWord(word);
export const isGiven = (word: string) => GIVEN_NAMES.has(word);
/* The same for a word as written, which may be two joined: "Self-employed", "Halvorsen-Ng". */
const every = (text: string, test: (word: string) => boolean) =>
  text.split(/[- ]+/).every((part) => test(fold(part)));
export const isOwnText = (text: string) => every(text, isOwnWord);
export const isEverydayText = (text: string) => every(text, isEveryday);

/*
 * One word or key alone, as most strings of a tool's output are: "completed",
 * "w2.acme.wages". No label and no sentence stands in it, so few rules need to look.
 */
export const isOneWord = (text: string) => !/[\s:=]/.test(text);

/* "al-Farouq" is written so. */
export const hasCapital = (text: string) => /^(?:[ae]l-)?[\p{Lu}\p{Lt}\p{Lo}]/u.test(text);

const isUpper = (text: string) => !/\p{Ll}/u.test(text);
/* Both in capitals, or neither: "PRICE, WILL", and not "Roth IRA". */
export const sameCase = (left: string, right: string) => isUpper(left) === isUpper(right);

/* The small words of a last name, which are no name alone: "de la Cruz", "van der Berg", "St. John". */
export const PARTICLES =
  "de la|de las|de los|de|del|della|di|da|do|dos|das|du|des|van der|van den|van de|van|von der|von|ter|ten|bin|ibn|st\\.?|saint";

/* A month as a text writes it, "Jan", "sept", "September". */
export const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";

/*
 * "Yu", "Xu", "Ng": two letters that are no word and no short form. For every other rule
 * two letters are a word, since they are most often a part of one.
 */
const TWO_LETTERS = new Set(
  `am an as at be by do go he hi if in is it me my no of oh ok on or so to up us we st dr mr ms
  co rd ct ln ft mt jr sr nt ex pt lb oz hr pl sq rm fl yr mo wk cl pd rx tx id vs re na cd ck cr
  db ea ed et gr lp ll md pc pm qy sd tn us va wv ss`.split(/\s+/),
);
export const isShortName = (text: string) =>
  /^\p{Lu}\p{L}$/u.test(text) && !TWO_LETTERS.has(fold(text)) && !STATES.has(text.toUpperCase());
const STATES = new Set(STATE_CODES);

/* Verbs of every second sentence: in small letters never a name. */
export const VERBS = new Set(["will", "may"]);

/* "San Diego", "Santa Rosa", "Fort Wayne": a place that is called after a person. */
export const PLACE_BEFORE =
  /(?<!\p{L})(?:San|Santa|Santo|Los|Las|El|Fort|Port|Mount|Lake|Saint|St\.|UC|CSU|SUNY|(?:University|College|City|County|Town) of) $/iu;
/* "Carson Street", "Jackson Heights", "Dallas, TX": what follows says that a place is meant. */
const PLACE_AFTER =
  /^,? (?:street|st|ave|avenue|blvd|boulevard|rd|road|dr|drive|ln|lane|way|hwy|highway|pkwy|parkway|freeway|fwy|expressway|turnpike|trail|circle|terrace|crossing|court|place|plaza|city|county|heights|beach|springs|valley|hills|falls|island|creek|river|bay|village|township)(?!\p{L})/iu;
const STATE_AFTER = new RegExp(`^(,?) (${STATE_CODES.join("|")})(?![\\p{L}\\d])( +\\d{5})?`, "u");
export function isPlaceNext(src: string, end: number): boolean {
  const next = src.slice(end, end + 14);
  if (PLACE_AFTER.test(next)) return true;
  const [state, comma, code, zip] = STATE_AFTER.exec(next) ?? [];
  if (!state) return false;
  return !!comma || !!zip || !ALSO_WORDS.has(code) || /\p{Ll}/u.test(src[end - 1]);
}

/* No word goes on here from the one before: "Brien" in "O'Brien" does. A name in quotes starts so too. */
export const WORD_START = "(?<![\\p{L}\\p{M}\\d-]|[\\p{L}\\p{M}]['\u2019])";

/* A run of letters with its place, and the same small and with no accents. */
export interface Atom {
  start: number;
  end: number;
  text: string;
  key: string;
}
const atomAt = (start: number, text: string): Atom => ({
  start,
  end: start + text.length,
  text,
  key: isAscii(text) ? text.toLowerCase() : fold(text),
});

const RUN = /[\p{L}\p{M}]+/gu;
const RUNS = new WeakMap<Reading, Atom[]>();
/* Every run of letters in a text, kept while the text is read: more than one sweep asks for them. */
export function runsOf(reading: Reading): Atom[] {
  let runs = RUNS.get(reading);
  if (!runs) {
    runs = [...reading.src.matchAll(RUN)]
      .filter(({ index, 0: text }) => index >= reading.from && text[0] !== TOKEN_CHAR)
      .map(({ index, 0: text }) => atomAt(index, text));
    RUNS.set(reading, runs);
  }
  return runs;
}

/* The same with each part that starts with a capital by itself: "Dana" and "Whitfield" in "DanaWhitfield". */
const HUMP = /\p{Ll}\p{Lu}|\p{Lu}{2}\p{Ll}/u;
const PARTS = /\p{Lu}+(?![\p{Ll}\p{M}])|[\p{Lu}]?[^\p{Lu}]+/gu;
export const atomsOf = (reading: Reading): Atom[] =>
  runsOf(reading).flatMap((run) =>
    HUMP.test(run.text)
      ? [...run.text.matchAll(PARTS)].map(({ index, 0: part }) => atomAt(run.start + index, part))
      : [run],
  );
