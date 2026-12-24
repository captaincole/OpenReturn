import { walk } from "./grid";
import { labelFromPrint } from "./idFields";
import { TOKEN_CHAR } from "./idText";
import {
  cityStart,
  cityWords,
  countyStart,
  inCapitals,
  isCapital,
  isCounty,
  isHouse,
  isLetters,
  isSmall,
  lineFirst,
  partStart,
  postCodeWords,
  streetBefore,
  streetWords,
  unitWords,
} from "./placeForms";
import { saidBy } from "./placeLabels";
import { isEnd, type PlaceCell, type PlaceWord } from "./placeLines";
import { addAbove, IS_ZIP, ROUND, type Scan, stateWords, textOf } from "./placeScan";
import {
  ALSO_NAMES,
  ALSO_WORDS,
  CITY_FIRST,
  codeOf,
  isCountry,
  isFormWord,
  isMonth,
  isProvince,
  isState,
  zipFits,
} from "./placeWords";

/*
 * Reads a text for addresses by their form alone, line by line. Each part found
 * vouches for the ones beside it: a state and its ZIP code for the city before them,
 * a city for the street before it or on the lines above.
 */

/*
 * After "Denver, CO": a ZIP code that OCR misread past mending, or a slip of the
 * keyboard. Not a year, and not a form's name ("1099R").
 */
const NEARLY_ZIP = /^(?!(?:19|20)\d\d$|1[01]\d\d)(?=(?:.*\d){3})[a-z\d]{4,6}$/i;
/* How many words on each side of a line's end are read across it. */
const REACH = 9;
/* Where somebody lives or a property stands: "I live in Denver, CO", but not "the Denver, CO sales tax". */
const LIVED = /^(?:live[sd]?|living|reside[sd]?|residing|mov(?:ed|ing|e)|relocated|born|raised)$/i;
const LIVES =
  /\b(?:liv(?:e[sd]?|ing)|resid\w+|mov(?:ed?|ing)|relocat\w+|homes?|house|condo|apartment|propert(?:y|ies)|rentals?|office|based|located|born|address(?: is)?)\b[^.;:!?]{0,40}$|\b(?:in|near) $/i;

interface Anchor {
  city: number;
  /* One past the city's last word: the state, or a county between them. */
  past: number;
  /* The first word after the address. */
  end: number;
  zip: number;
}

/*
 * "Denver, CO 80212" around the state at `at`. A comma, a capital and a ZIP code
 * of that state each vouch for it; a name in small letters needs more of them.
 * Without a ZIP code it counts where it stands alone, after a street, or where
 * the words before it speak of living there.
 */
function anchorAt(scan: Scan, words: PlaceWord[], at: number, from: number): Anchor | undefined {
  const count = stateWords(words, at);
  if (!count) return undefined;
  const end = at + count;
  /* "New York, NY": the first is the city. "CA, CA 94500" has none. */
  if (
    stateWords(words, end) ||
    (/^[A-Z]{2}$/.test(words[at - 1]?.text ?? "") && isState(words[at - 1].text))
  )
    return undefined;
  const state = textOf(words.slice(at, end));
  const code = codeOf(state);
  const past = countyStart(words, at, from);
  const city = cityFrom(words, past, from);
  /* "12 Elm Street, CO 80212", "…, Tampa, Hillsborough County, FL 33606": the part before is in already. */
  const follows = from > 0 && from === past;
  if (city === past && !follows) return undefined;
  const comma = words[at - 1].after.includes(",");
  const proper = state.length > 2 ? isCapital(words[at]) : /^[A-Z.]+$/.test(state);
  const capital = city === past || inCapitals(words.slice(city, past));
  const last = isEnd(words[end - 1]) ? "" : (words[end]?.text ?? "");
  const fits = zipFits(state, last);
  /* "Oakland, CA 946061234": all nine digits, with no dash. */
  const nearly = (fits && /^\d{9}$/.test(last)) || (proper && capital && NEARLY_ZIP.test(last));
  const amount = ROUND.test(last) && from === 0 && city > 0;
  const zip = !amount && (IS_ZIP.test(last) || (comma && nearly)) ? end : 0;
  if (zip) {
    const plain = proper || comma || from > 0 || !ALSO_WORDS.has(code);
    return (comma && proper && capital) || (fits && plain)
      ? { city, past, end: zip + 1, zip }
      : undefined;
  }
  /* "12 Elm Street, Tampa FL", "12 Elm, Tampa FL": the street before it does what the comma would. */
  const part = city > from ? partStart(words, city, from) : city;
  const street = part < city && isHouse(words[part]) && streetBefore(words, part, city) > 0;
  const next = street || (from > 0 && city === from && city < past);
  const before = scan.src.slice(words[0].start, words[city].start);
  /* In small letters: "a home in tampa, fl", "12 elm street tampa fl". */
  if (!proper && !ALSO_WORDS.has(code) && ((comma && LIVES.test(before)) || next))
    return { city, past, end, zip };
  if (!(comma || next) || !proper || !capital) return undefined;
  /* "in American Samoa, Guam" are two states, and "New York, NY" is a city. */
  const other = textOf(words.slice(city, past));
  if (isState(other) && codeOf(other) !== code && code !== "DC") return undefined;
  const alone = city === 0 && past === at && end === words.length && !ALSO_NAMES.has(code);
  return follows || next || alone || LIVES.test(before) ? { city, past, end, zip } : undefined;
}

/* Where the city before the state at `at` starts, less the words of a street that no comma parts from it. */
function cityFrom(words: PlaceWord[], at: number, from: number): number {
  const start = cityStart(words, at, from);
  for (let house = start - 1; house >= Math.max(from, at - 8) && !isEnd(words[house]); house -= 1) {
    if (isHouse(words[house])) return at - house > 2 ? at - cityWords(words, at) : start;
  }
  return start;
}

/* The street and the unit before a city on its own line, from the city back to `from`. */
function addBefore(scan: Scan, words: PlaceWord[], from: number, city: number, has = false) {
  let end = city;
  let street = has;
  while (end > from) {
    const start = partStart(words, end, from);
    const more = unitWords(scan.src, words, start) === end - start || lineFirst(words, start, end);
    const count = more ? end - start : street ? 0 : streetBefore(words, start, end);
    if (!count) break;
    scan.add("ADDR", words, end - count, end);
    street ||= !more;
    end = start;
  }
  return street;
}

/*
 * After a street: its unit, and a city with no state ("12 Elm Street, Denver.").
 * Returns the first word past them.
 */
function addAfter(scan: Scan, words: PlaceWord[], end: number, answer: boolean): number {
  const unit = unitWords(scan.src, words, end);
  scan.add("ADDR", words, end, end + unit);
  const from = end + unit;
  if (!words[from] || !(answer || isEnd(words[from - 1]))) return from;
  let city = from;
  while (
    city < words.length &&
    city - from < 4 &&
    isLetters(words[city]) &&
    !stateWords(words, city)
  ) {
    if (isFormWord(words[city].text) && !/^city$/i.test(words[city].text)) break;
    if (isSmall(words[city])) break;
    city += 1;
    if (isEnd(words[city - 1])) break;
  }
  if (city === from || stateWords(words, city)) return from;
  const zip = IS_ZIP.test(words[city]?.text ?? "") ? 1 : 0;
  const after = words[city];
  const stops =
    zip > 0 || !after || isEnd(words[city - 1]) || /^(?!and$|or$)\p{Ll}/u.test(after.text);
  if (!stops || !(inCapitals(words.slice(from, city)) || zip || answer)) return from;
  scan.add("CITY", words, from, city);
  scan.add("ZIP", words, city, city + zip);
  return city + zip;
}

/*
 * "I lived in San Diego until May": the words after "in", when they are a city's
 * name and no state's or county's. "Lived in Fresno, then Oakland" says two.
 */
const TO = /^(?:in|to|from|near|then)$/i;
function addHome(scan: Scan, words: PlaceWord[], at: number, moved: boolean): number {
  if (!moved && !LIVED.test(words[at].text)) return 0;
  let from = moved ? at : at + 1;
  if (!TO.test(words[from]?.text ?? "")) return 0;
  while (TO.test(words[from]?.text ?? "")) from += 1;
  let city = from;
  while (
    city < words.length &&
    city - from < 4 &&
    isLetters(words[city]) &&
    isCapital(words[city])
  ) {
    const { text } = words[city];
    const inName = city > from && /^city$/i.test(text);
    if (stateWords(words, city) || (isFormWord(text) && !inName) || isMonth(text)) break;
    city += 1;
    if (isEnd(words[city - 1])) break;
  }
  const next = words.slice(city, city + 1);
  const other =
    stateWords(words, city) > 0 || isCountry(textOf(words.slice(from, city))) || isCounty(next);
  if (city === from || other) return 0;
  return scan.add("CITY", words, from, city) ? city : 0;
}

/* "c/o Jane Roe": a person or a firm, whom the name rules may know better. */
function addCareOf(scan: Scan, words: PlaceWord[], at: number): number {
  let end = at + 1;
  while (end < words.length && end < at + 8 && !isEnd(words[end - 1])) end += 1;
  scan.add("ADDR", words, at + 1, end, false);
  return end;
}

/* "Halifax NS B3J 1P2", "London SW1A 1AA": the city stands before a post code no amount looks like. */
function addAbroad(scan: Scan, words: PlaceWord[], at: number, from: number): number {
  const count = postCodeWords(scan.src, words, at);
  if (!count) return 0;
  const province = at > from && isProvince(words[at - 1].text) ? 1 : 0;
  const city = cityStart(words, at - province, from);
  if (city === at - province && (from === 0 || city > from)) return 0;
  scan.add("ZIP", words, at, at + count);
  scan.add("CITY", words, city, at - province);
  return city + 1;
}

/* "Santa" at the end of a line, and "Fe, NM 87505" on the next. The "St" of "88 Oak St" is its street's. */
function addFirstWord(scan: Scan, cell: PlaceCell): void {
  const words = scan.rows[cell.line - 1]?.at(-1)?.words;
  const last = words?.at(-1);
  if (!words || !last || isEnd(last) || !isCapital(last)) return;
  const isStreet = streetBefore(words, partStart(words, words.length, 0), words.length) > 0;
  if (!isStreet && CITY_FIRST.has(last.text.toLowerCase()))
    scan.add("CITY", words, words.length - 1, words.length);
}

/*
 * "Walmart  TX  75210", each word by itself: a row of a table, and a town only after its street
 * or under a label for one. "RENO  NV 89501" is a town, with a slip or a form's own gap in it.
 */
function isRow(scan: Scan, cell: PlaceCell, { city, zip }: Anchor, at: number): boolean {
  const { words } = cell;
  const isApart = (next: number) =>
    /^ {2,}$/.test(scan.src.slice(words[next - 1].end, words[next].start));
  if (city > 0 || !isApart(at) || (zip && !isApart(zip)) || addAbove(scan, cell)) return false;
  for (const { cell: over, isEmpty } of walk(scan.rows, cell.line, cell, -1))
    if (!isEmpty) return !over || !saidBy(labelFromPrint(textOf(over.words)));
  return true;
}

/* Every address or part of one that a cell holds. */
export function readCell(scan: Scan, cell: PlaceCell, answer = false): void {
  const { words } = cell;
  /* Where the last part of an address on this line ended; 0 before the first. */
  let from = 0;
  /* Where the last city that somebody lived in ended. */
  let moved = -1;
  let street = false;
  for (let at = 0; at < words.length;) {
    if (words[at].text.includes(TOKEN_CHAR)) {
      at += 1;
      from = at;
      continue;
    }
    if (/^c\/o$/i.test(words[at].text) || /^attn$/i.test(words[at].text)) {
      at = addCareOf(scan, words, at);
      continue;
    }
    const count = streetWords(scan.src, words, at);
    if (count) {
      addBefore(scan, words, from, at, true);
      scan.add("ADDR", words, at, at + count);
      at = addAfter(scan, words, at + count, answer);
      from = at;
      street = true;
      continue;
    }
    const home = addHome(scan, words, at, answer || at === moved);
    if (home) {
      at = home;
      from = at;
      moved = at;
      continue;
    }
    const anchor = anchorAt(scan, words, at, from);
    const abroad = anchor ? 0 : addAbroad(scan, words, at, from);
    if (anchor ? !street && isRow(scan, cell, anchor, at) : !abroad) {
      at += 1;
      continue;
    }
    const city = anchor ? anchor.city : abroad - 1;
    if (anchor) scan.add("CITY", words, city, anchor.past);
    if (city === 0) addFirstWord(scan, cell);
    if (anchor?.zip) scan.add("ZIP", words, anchor.zip, anchor.zip + 1);
    const here = addBefore(scan, words, from, city, street);
    if (!here && city === from) addAbove(scan, cell);
    at = anchor ? anchor.end : at + postCodeWords(scan.src, words, at);
    from = at;
    street = false;
  }
}

/* ---- An address that a line's end or a column breaks ---- */

/*
 * The end of a line and the start of the next, read as one: "… Madison, WI" and
 * "53711. Pub. 590-B …". A part that lies across is one value on each line.
 */
export function readBreak(scan: Scan, index: number): void {
  const upper = scan.rows[index].at(-1);
  const lower = scan.rows[index + 1].find((each) => upper && each.from < upper.to);
  if (!upper || !lower) return;
  const head = upper.words.slice(-REACH);
  readCell(scan, { ...upper, words: [...head, ...lower.words.slice(0, REACH)] });
}

/* Two cells that a wide space parts in the middle of an address: "Denver," and "CO 80212", "Denver, CO" and "80212". */
const NEAR = 6;
function isParted(left: PlaceCell, right: PlaceCell): boolean {
  if (stateWords(right.words, 0)) return left.words.at(-1)!.after.includes(",");
  const state = left.words.at(-1)!;
  const zip = right.words[0].text;
  const comma = left.words.at(-2)?.after.includes(",");
  return !!comma && right.from - left.to <= NEAR && IS_ZIP.test(zip) && zipFits(state.text, zip);
}

/* "DENVER", "CO" and "80212" in three columns, under a street in the first one's. */
export function readColumns(scan: Scan, cells: PlaceCell[]): void {
  cells.forEach((cell, index) => {
    const { words } = cell;
    const [city, zip] = [cells[index - 1], cells[index + 1]];
    if (city && isParted(city, cell)) {
      readCell(scan, { ...city, words: [...city.words.slice(-REACH), ...words.slice(0, 4)] });
    }
    if (!city || !zip || stateWords(words, 0) !== words.length) return;
    const [{ text }] = zip.words;
    if (!IS_ZIP.test(text) || !zipFits(textOf(words), text)) return;
    if (cityStart(city.words, city.words.length, 0) !== 0) return;
    /* No amount starts with a zero. */
    if (!addAbove(scan, city) && !text.startsWith("0")) return;
    scan.add("CITY", city.words, 0, city.words.length);
    scan.add("ZIP", zip.words, 0, 1);
  });
}
