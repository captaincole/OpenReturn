import { COMPANY_AFTER, CORPORATE } from "./orgEndings";
import { isEnd, type PlaceWord } from "./placeLines";
import {
  ALSO_SUFFIX,
  CITY_FIRST,
  DIRECTION,
  isCounted,
  isFormWord,
  isInStreets,
  isMonth,
  isState,
  LINE_FIRST,
  SMALL_WORDS,
  STREET_FIRST,
  SUFFIX,
  SURE_SUFFIX,
  UNIT_WORD,
} from "./placeWords";

/*
 * The forms of an address's parts, each as a question about the words from one
 * place on: how many of them are a unit, a street, a state? 0 when they are none.
 */

const whole = (source: string) => new RegExp(`^(?:${source})$`, "iu");
const here = (source: string) => new RegExp(source, "iuy");

const IS_SUFFIX = whole(SUFFIX);
const IS_DIRECTION = whole(DIRECTION);
const IS_COMPANY = whole(COMPANY_AFTER);
const IS_STREET_FIRST = whole(STREET_FIRST);
const IS_LINE_FIRST = whole(`${LINE_FIRST}|${STREET_FIRST}`);
/* Streets that need no other word: "1675 Broadway". */
const IS_STREET_NAME = whole("broadway|embarcadero");
const IS_ROAD = whole("fm|rm|cr|sr|highway|hwy|route|rte|road");
const HOUSE = /^#?\d{1,6}(?:-\d{1,5})?[a-z]?$/i;
const HOUSE_WORD = /^(?:One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)$/;
const NAME = /^(?:[\p{L}\d][\p{L}\d'\u2019.-]*|\d\/\d)$/u;
/* "17th" and "49" may name a street; a longer number is an amount. */
const isLongNumber = (text: string, house: string) => /^\d{4,}$/.test(text) && text !== house;
const LETTERS = /^\p{L}[\p{L}'\u2019.-]*$/u;
const CAPITAL = /^(?:d['\u2019])?[\p{Lu}\d#]/u;
const CONNECTOR = /^(?:of|the|and|de|del|la|las|los|el|y|du|des|da|das|do|dos|van|der|d'\p{L}+)$/u;

/* "Suite 400", "Apt. 3B", "#12", "19th Floor", "Building C, Floor 2". */
const NUMERAL = String.raw`(?:[a-z]?-?\d{1,5}(?:-?[a-z\d]{1,4})?|[a-z])`;
const ONE_UNIT =
  `(?:(?:${UNIT_WORD})\\b\\.? {0,3}(?:no\\.? ?|# ?)?${NUMERAL}|# ?${NUMERAL}|\\d{1,3}(?:st|nd|rd|th) (?:floor|fl)\\b` +
  `|(?:ground|lower|upper|main) (?:floor|level)|penthouse)(?![\\p{L}\\d])`;
const UNIT = here(`${ONE_UNIT}(?:,? ${ONE_UNIT})*`);

/* Streets with no name, or with their kind in front of it. */
const ROAD =
  "(?:(?:county|state|us|u\\.s\\.|ranch|farm|old|private) )?(?:farm to market |farm-to-market )?(?:road|rd|highway|hwy|route|rte|loop|fm|rm|cr|sr)\\.?";
/* "County Road 312", and by a letter as in Wisconsin and Missouri: "County Road B", "State Highway FF". */
const NUMBERED_ROAD =
  `(?:${ROAD} \\d{1,4}[a-z]?|(?:county|state) (?:trunk )?(?:road|rd|highway|hwy|route|rte)\\.? (?<road>[a-z])\\k<road>?)` +
  `(?: (?:${DIRECTION})\\.?(?=[,\\n]|$))?`;
/* It has no house number, or one like "W1234" or "N6W23001", so only an address says that it is one. */
const IS_NUMBERED_ROAD = whole(`(?:(?:[nsew]\\d{1,5}){1,2} )?${NUMBERED_ROAD}`);
export const isNumberedRoad = (words: PlaceWord[]) =>
  IS_NUMBERED_ROAD.test(words.map(({ text }) => text).join(" "));
const FIXED = here(
  [
    /* "150 East 7800 South": a street of a grid. */
    `\\d{1,6} (?:${DIRECTION})\\.? \\d{1,5} (?:${DIRECTION})`,
    /* "77 County Road 410", "2210 FM 1058", "123 Avenue B", "1250 Avenue of the Americas". */
    `\\d{1,6} (?:(?:${DIRECTION})\\.? )?(?:${NUMBERED_ROAD}|avenue [a-z]|avenue of (?:the )?\\p{L}+)`,
    String.raw`(?:(?:p\.? ?o\.?|post office) ?(?:box|drawer|bin)\.?|p\.?o\.?b\.?) ?(?:no\.? ?|# ?)?(?:\d[\d-]{0,9}[a-z]?|[a-z])`,
    "general delivery",
    /* A rural route, and military mail ("PSC 3 Box 4120", "Unit 2050 Box 4190"). */
    String.raw`(?:rural route|r\.? ?[rd]\.?|hcr?|highway contract(?: route)?|star route|psc|cmr|unit|route|rt\.?)[- ]?#? ?\d{1,5},? {0,2}box ?#? ?\d{1,6}[a-z]?`,
    String.raw`rural route #? ?\d{1,3}`,
  ]
    .map((form) => `${form}(?![\\p{L}\\d])`)
    .join("|"),
);
/* "Havenstraat 18", "Bahnhofstrasse 52": the street word is the end of the name, and the number follows. */
const JOINED =
  /^\p{Lu}\p{L}*(?:stra(?:\u00df|ss)e|straat|gasse|platz|weg|allee|gatan|gaten|vej|laan)$/iu;
export const isJoined = (words: PlaceWord[], at: number) =>
  JOINED.test(words[at].text) &&
  !isEnd(words[at]) &&
  /^\d{1,4}[a-z]?$/i.test(words[at + 1]?.text ?? "");
/* Canada's "B3J 1P2" and Britain's "SW1A 1AA": no amount is written so. */
const POST_CODE = here(
  String.raw`(?:[A-Z]\d[A-Z] ?\d[A-Z]\d|[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2})(?![\p{L}\d])`,
);

function covers(src: string, words: PlaceWord[], at: number, pattern: RegExp): number {
  if (at >= words.length) return 0;
  pattern.lastIndex = words[at].start;
  const end = words[at].start + (pattern.exec(src)?.[0].length ?? 0);
  let count = 0;
  while (at + count < words.length && words[at + count].end <= end) count += 1;
  return count;
}
export const unitWords = (src: string, words: PlaceWord[], at: number) =>
  covers(src, words, at, UNIT);
const IS_UNIT = whole(`${ONE_UNIT}(?:,? ${ONE_UNIT})*`);
/* Whether a value is a unit and nothing more: it stands in many addresses. */
export const isUnit = (value: string) => IS_UNIT.test(value);
export const postCodeWords = (src: string, words: PlaceWord[], at: number) =>
  /^[A-Z]{1,2}\d/i.test(words[at]?.text ?? "") ? covers(src, words, at, POST_CODE) : 0;

export const isHouse = (word: PlaceWord) =>
  (HOUSE.test(word.text) || HOUSE_WORD.test(word.text)) && !isEnd(word);
export const isSmall = ({ text }: PlaceWord) => SMALL_WORDS.has(text.toLowerCase());
export const isCapital = ({ text }: PlaceWord) => CAPITAL.test(text);
export const isLetters = ({ text }: PlaceWord) => LETTERS.test(text);
/* "Street" or "Crescent" alone, which says nothing of where. */
export const isKindOfStreet = (words: PlaceWord[]) =>
  words.length === 1 && IS_SUFFIX.test(words[0].text);
/* Each with a capital, or a small word that names have: "Camino del Monte Sol". */
export const inCapitals = (words: PlaceWord[]) =>
  isCapital(words[0]) && words.every((word) => isCapital(word) || CONNECTOR.test(word.text));
const namesStreet = (word: PlaceWord) => isCapital(word) && isInStreets(word.text);
const isPlain = (words: PlaceWord[]) =>
  words.every(
    (word) =>
      NAME.test(word.text) &&
      (IS_SUFFIX.test(word.text) ||
        namesStreet(word) ||
        !(isFormWord(word.text) || isMonth(word.text))),
  );

/* What stands before a street said in small letters: "I live at 12 elm court". */
const AT =
  /(?:\b(?:at|on|address(?: is)?|moved to|live in|home|house|condo|duplex|property|rental)|address:|street:)\s*$/i;

/*
 * "1408 Skyliner Summit", "14 Birch Hill": a street word that is a common one too
 * counts only where the part ends with it, after a number of two digits or more.
 */
const IS_ALSO_SUFFIX = whole(ALSO_SUFFIX);
const isLast = (words: PlaceWord[], at: number, next: number) =>
  IS_ALSO_SUFFIX.test(words[next].text) &&
  /^\d{2,5}[a-z]?$/i.test(words[at].text) &&
  next - at < 4 &&
  (next === words.length - 1 || isEnd(words[next])) &&
  isPlain(words.slice(at + 1, next)) &&
  inCapitals(words.slice(at + 1, next + 1));
const BENCH = /^(?:supreme|circuit|district|superior|appeals|municipal|probate|family)$/i;

/* The words of a street that ends in a street word: "2847 Stuart Street", "2200 Westlake Avenue North". */
function bySuffix(src: string, words: PlaceWord[], at: number): number {
  let end = 0;
  let counted = false;
  for (let next = at + 1; next < words.length && next <= at + 7; next += 1) {
    const { text } = words[next];
    const suffix = IS_SUFFIX.test(text);
    if (
      !NAME.test(text) ||
      (isCounted(text) && (end > 0 || !isInStreets(text))) ||
      isLongNumber(text, words[at].text) ||
      (end && next > end + 1)
    )
      break;
    counted ||= isCounted(text);
    const named = next > at + 1 || IS_STREET_NAME.test(text);
    if (named && !end && isLast(words, at, next)) return next + 1 - at;
    /* "Greenwood Plaza Boulevard": the last street word ends it, unless a state stands right after. */
    const last = !end || (isCapital(words[next]) && !isState(words[next + 1]?.text ?? ""));
    if (suffix && named && last) end = next;
    if (isEnd(words[next])) break;
  }
  if (!end) return 0;
  const names = words.slice(at + 1, Math.max(end, at + 2));
  const vouched = AT.test(src.slice(0, words[at].start).slice(-20));
  const sure = SURE_SUFFIX.test(words[end].text);
  const street = isCapital(words[end]) && inCapitals(names);
  if (!street && !((sure || vouched) && !names.some(isSmall))) return 0;
  /* "9 Mile Road", but not "4 Wheel Drive" or "a 12 page court order". */
  if (counted && !(sure && (street || vouched))) return 0;
  const after = isEnd(words[end]) ? undefined : words[end + 1];
  /* "Form CT 1040", "2025 Colorado DR 0104": a form's name, not a court or a drive. */
  if (after && /^[A-Z]{2}$/.test(words[end].text) && /^\d{3,4}\w*$/.test(after.text)) return 0;
  /* "Place of business", "Street address"; "Main Street Capital" is a company. */
  if (after && /^(?:of|address)$/i.test(after.text)) return 0;
  /* "2024 Supreme Court decision". */
  if (/^court$/i.test(words[end].text) && BENCH.test(names.at(-1)!.text)) return 0;
  if (after && [after, words[end + 2]].some((word) => word && IS_COMPANY.test(word.text))) return 0;
  const direction = after && IS_DIRECTION.test(after.text) && !leadsCity(words, end + 1);
  return end + 1 - at + (direction ? 1 : 0);
}

/* "123 Main Street West Palm Beach, FL": this direction belongs to the city. */
const leadsCity = (words: PlaceWord[], at: number) =>
  words[at].text.length > 2 && !isEnd(words[at]) && !!words[at + 1] && isCapital(words[at + 1]);

/* "418 Camino del Monte Sol", "12 Rue Cler": the words up to a comma, less those of the city before a state. */
function byFirst(words: PlaceWord[], at: number): number {
  if (!words[at + 1] || !IS_STREET_FIRST.test(words[at + 1].text)) return 0;
  let end = at + 1;
  while (end < words.length && end <= at + 7 && !isEnd(words[end - 1])) {
    const word = words[end];
    if (!NAME.test(word.text)) break;
    /* "de" and "la" are also state codes. */
    const last = isEnd(word) || !words[end + 1] || /^\d{5}/.test(words[end + 1].text);
    if (isState(word.text) && (last || !CONNECTOR.test(word.text.toLowerCase()))) break;
    if (isSmall(word) && !isCapital(word) && !CONNECTOR.test(word.text)) break;
    end += 1;
  }
  const city =
    isState(words[end]?.text ?? "") && !isEnd(words[end - 1]) ? cityWords(words, end) : 0;
  return end - city - at > 2 ? end - city - at : 0;
}

/* Where no comma parts a city from its street: its last word, or two when the first is "San" or "New". */
export const cityWords = (words: PlaceWord[], end: number) =>
  CITY_FIRST.has(words[end - 2]?.text.toLowerCase()) ? 2 : 1;

/* How many words from `at` on are a street by its form alone. */
export function streetWords(src: string, words: PlaceWord[], at: number): number {
  if (isJoined(words, at)) return 2;
  if (!/^[\dprhsucog#]/i.test(words[at].text))
    return isHouse(words[at]) ? bySuffix(src, words, at) : 0;
  /* "in July 2025 Delphi Road": a day or a year. */
  if (at > 0 && isMonth(words[at - 1].text) && !isEnd(words[at - 1])) return 0;
  const fixed = covers(src, words, at, FIXED);
  if (fixed || !isHouse(words[at])) return fixed;
  return bySuffix(src, words, at) || byFirst(words, at);
}

/*
 * How many of the last words before `end`, back to `from`, are a street next to a
 * city, which vouches for it: a number and a name ("1675 Main"), or a street word at
 * the end ("Old Mill Road", "One Financial Center" with its number spelled).
 */
export function streetBefore(words: PlaceWord[], from: number, end: number): number {
  for (let at = Math.max(from, end - 9); at < end - 1; at += 1) {
    const names = words.slice(at + 1, end);
    if (!isHouse(words[at]) || !isPlain(names) || !names.some(isLetters)) continue;
    /* "FM 1626 Tract 4". */
    const road = at > from && IS_ROAD.test(words[at - 1].text) ? 1 : 0;
    /* Typed in small letters it is a street too; "6 Investment expenses" is a box. */
    const typed = !names.some((word) => isSmall(word) || /^\p{Lu}/u.test(word.text));
    if (inCapitals(names) || typed) return end - at + road;
  }
  for (let at = Math.max(from, end - 6); at < end - 1; at += 1) {
    if (isNumberedRoad(words.slice(at, end))) return end - at;
  }
  const all = words.slice(from, end);
  const last = IS_DIRECTION.test(all.at(-1)?.text ?? "") ? all.at(-2) : all.at(-1);
  const company = all.some(({ text }) => IS_COMPANY.test(text));
  const named = all.length > 1 && all.length <= 6 && !company && isPlain(all) && inCapitals(all);
  const suffix = named && !!last && IS_SUFFIX.test(last.text);
  return suffix || lineFirst(words, from, end) ? all.length : 0;
}
/* "Urb. Las Gladiolas", "USS Nimitz", "RR 3": a part that its first word gives away. */
export const lineFirst = (words: PlaceWord[], from: number, end: number) =>
  end - from > 1 &&
  (IS_LINE_FIRST.test(words[from].text) ||
    (end - from === 2 &&
      /^(?:box|rr|hcr?)$/i.test(words[from].text) &&
      HOUSE.test(words[from + 1].text)));

/* ---- The city before a state ---- */
const SAINTS =
  /^(?:louis|paul|petersburg|charles|augustine|george|joseph|cloud|johns?|helena|albans|clair|marys?|peters?|simons|james|francis|robert|bernard)$/i;
const COUNTY = /^(?:county|parish|borough|township)$/i;
/* The first word of the county that ends before `at` ("Tampa, Hillsborough County, FL"), or `at`. It stays readable: rules turn on it. */
export const isCounty = (words: PlaceWord[]) => COUNTY.test(words.at(-1)?.text ?? "");
export const countyStart = (words: PlaceWord[], at: number, from: number): number =>
  at > from && COUNTY.test(words[at - 1].text) ? partStart(words, at, from) : at;
/* Where the part between commas starts that ends before `end`. */
export function partStart(words: PlaceWord[], end: number, from: number): number {
  let start = end - 1;
  while (start > from && !isEnd(words[start - 1])) start -= 1;
  return start;
}

/*
 * Where the city that ends before `at` starts, no further back than `from`; `at`
 * itself when there is none.
 */
export function cityStart(words: PlaceWord[], at: number, from: number): number {
  let start = at;
  while (start > from && at - start < 4) {
    const word = words[start - 1];
    const first = start === at;
    if (!isLetters(word) || (!first && isEnd(word))) break;
    const joined = joins(words, start - 1, from);
    if (
      first
        ? COUNTY.test(word.text) || CORPORATE.test(word.text)
        : isCapital(word) !== isCapital(words[at - 1]) && !joined
    )
      break;
    const saint = /^st$/i.test(word.text) && !first && SAINTS.test(words[start].text);
    if (!first && IS_SUFFIX.test(word.text) && !saint) break;
    const starts = start - 1 === from || isEnd(words[start - 2]);
    const article = /^the$/i.test(word.text) && isCapital(word) && starts && !first;
    if (isSmall(word) && !article && !joined) break;
    if (isFormWord(word.text) && !article && !/^city$/i.test(word.text)) break;
    start -= 1;
  }
  return start;
}

/* The "of" of "King of Prussia", but not of "the city of Denver". */
function joins(words: PlaceWord[], at: number, from: number): boolean {
  const before = words[at - 1];
  if (at <= from || !before || !CONNECTOR.test(words[at].text) || isEnd(before)) return false;
  return isCapital(before) && isLetters(before) && !isSmall(before) && !isFormWord(before.text);
}
