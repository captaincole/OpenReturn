import { type Found, labelFromPrint } from "../redact/idFields";
import { FORM_WORDS, nameLabel, NO_NAME, PARTIES } from "../redact/nameLabels";
import { isBusiness, personAt } from "../redact/people";
import { ALSO_SUFFIX, SUFFIX } from "../redact/placeWords";
import { fold, isEverydayText, isGiven } from "../redact/words";
import { type Box, boxesOf } from "./boxes";
import type { Layout, Phrase } from "./layout";
import { ALIKE } from "./slipPlaces";
import type { Edit } from "./slips";
import { isAmount, isDate } from "./slipShapes";

/*
 * Names that OCR misread. A name is known by the capital of each of its words, and "linnea A,
 * Vandermeer", "L1nnea" or "Lin nea" is none. No list of words tells what it was, but the page
 * says where names stand: under a label that asks for one, over a street, and in a row with a
 * person's SSN or birth date.
 * What stands there and holds no word of the form is hidden as it was read.
 */

/* The period of an initial, read as a comma: the name would end there. */
const INITIAL = /^\p{Lu},$/u;
const NUMBER = /(?<![\w-])(?:\d{3}|[xX*]{3})([- ])(?:\d\d|[xX*]{2})\1\d{4}(?![\w-])/;
const PERSONS = /^(?:SSN|ITIN|ATIN|TIN)$/;
/* What OCR leaves of an SSN: "52l-33.4182". */
const NEARLY = /^[^-.\s]{2,4}[-.\s]+[^-.\s]{1,3}[-.\s]+[^-.\s]{3,5}$/;
const STREET = new RegExp(`^\\d[\\w-]* .*\\b(?:${SUFFIX}|(?:${ALSO_SUFFIX})$)\\b`, "i");
/* "Okonedo A. vandermeer": no form prints that, so it is a name wherever it stands. */
const SMALL_LAST = /^\p{Lu}\p{Ll}+ \p{Lu}[.,] [cklopsuvwxz]\p{Ll}{2,}/u;
/* Letters, with what OCR takes for one: "S0fia", "Vi|lanueva", and any mark beside them: "\u201cSofia". Two digits are more than a slip. */
const WORD =
  /^(?!(?:\D*\d){2}|.*\p{L}\.\p{L}{2})[^\p{L}\d]*[\p{L}\d|!/$'\u2019.,&()-]+[^\p{L}\d]*$/u;
const MARKS = /^[^\p{L}\d$|!/]+|[^\p{L}\d]+$/gu;

/*
 * A driver's license has its labels as small numbers, "1" for the last name, that no OCR reads
 * well. Every line of so few words may be the name.
 */
const isLicense = ({ text }: Layout) =>
  /\b(?:driver\S{0,2} licen[cs]e|identification card)\b/i.test(text) &&
  text.trim().split(/\s+/).length < 100;
/* What it prints of its own beside a date or a number. */
const ON_LICENSE = /^(?:iss|exp|hgt|wgt|rstr|dd)$/i;

function isName(text: string): boolean {
  const cores = text.split(" ").map((word) => word.replace(MARKS, ""));
  const isKnown = (core: string) => FORM_WORDS.has(fold(core)) || ON_LICENSE.test(core);
  /* "Grace" is a word too, and "Grace Li" is not. */
  const isOwn = (core: string) =>
    core.length > 2 &&
    /\p{L}{2}/u.test(core) &&
    (!isEverydayText(core) || (cores.length > 1 && isGiven(fold(core))));
  return (
    cores.length < 7 &&
    text.split(" ").every((word) => WORD.test(word)) &&
    !cores.some((core) => core.length > 2 && isKnown(core)) &&
    cores.some(isOwn) &&
    !isBusiness(text)
  );
}

/* "Vu" in a box of its own, or "An Vu", when it was read well: dirt has two letters as often. */
const SHORT = /^(?!(?:Mr|Ms|Dr|St|Jr|Sr|Co)$)\p{Lu}\p{L}$/u;
const isShort = ({ words }: Phrase) =>
  words.length < 3 &&
  words.every(({ text, unsure }) => {
    const core = text.replace(MARKS, "");
    const isWord = FORM_WORDS.has(fold(core)) || NO_NAME.has(fold(core));
    return !unsure && SHORT.test(core) && !isWord && (/\p{Ll}/u.test(core) || words.length > 1);
  });

/* "to", "of": in small letters a word that everyone uses is none of a name. */
const isPlain = (text: string) =>
  /^\p{Ll}{2,}$/u.test(text) && isEverydayText(text) && !isGiven(text);

/* No word that is used for anything else: over a street, "Harbor Dental" is no person. */
const isNamesOnly = (text: string) =>
  text.split(/[\s-]+/).every((word) => {
    const letters = word.replace(/[^\p{L}]/gu, "");
    return letters.length < 3 || !isEverydayText(letters) || isGiven(fold(letters));
  });

/* Each word of a name by itself, as people.ts parts them, and what it can make nothing of. */
function wordsOf(text: string, { start, end, words }: Phrase): Found[] {
  const from = start + /^[^\p{L}\d]*/u.exec(text.slice(start, end))![0].length;
  const person = personAt(text.slice(0, end), from, { small: "field" });
  const left = words.flatMap((word) => {
    const core = word.text.replace(MARKS, "");
    const at = word.start + word.text.indexOf(core);
    return at < person.end || !/\p{L}.*\p{L}/u.test(core)
      ? []
      : [{ start: at, end: at + core.length, text: core }];
  });
  return [...person.words, ...left].flatMap((word) =>
    isPlain(word.text) ? [] : [{ kind: "NAME", start: word.start, end: word.end, explicit: false }],
  );
}

/* "and Paloma Iturbide 06/21/2024": the name by itself, and the date in a cell of its own. */
function partsOf(phrase: Phrase): Phrase[] {
  const { words } = phrase;
  const part = (from: number, to: number): Phrase[] => {
    const own = words.slice(from, to);
    return own.length > 0
      ? [{ ...phrase, words: own, start: own[0].start, end: own.at(-1)!.end }]
      : [];
  };
  const from = words.length > 1 && /^(?:and|&)$/i.test(words[0].text) ? 1 : 0;
  const to = words.length - (isDate(words.at(-1)!.text) ? 1 : 0);
  return [...part(from, to), ...part(to, words.length)];
}

/* "Daughter: Zuri Nwosu" without its label, and none where that is all. "Zuri Nwosu:" is no label. */
function pastLabel(phrase: Phrase): Phrase[] {
  const { words } = phrase;
  const colon = words.findIndex(({ text }) => /[:;]$/.test(text));
  const isLabel = words.slice(0, colon + 1).every(({ text }) => {
    const core = fold(text.replace(MARKS, ""));
    return (isEverydayText(core) || PARTIES.includes(core)) && !isGiven(core);
  });
  if (colon < 0 || !isLabel) return [phrase];
  const own = words.slice(colon + 1);
  return own.length > 0 ? [{ ...phrase, words: own, start: own[0].start }] : [];
}

/* What stands in the row of a person's number, or before a date: a birth date, or the day someone signed. */
function besideNumbers(
  { text, lines }: Layout,
  numbers: ReadonlyArray<Found>,
  boxes: Box[],
): Phrase[] {
  const own = ({ start, end }: Phrase) => text.slice(start, end);
  const births = new Set(
    boxes.flatMap(({ label, starts }) => (/\b(?:birth|dob|born)\b/i.test(label) ? starts : [])),
  );
  const persons = numbers.filter(
    ({ kind, start, end }) => PERSONS.test(kind) || NEARLY.test(text.slice(start, end)),
  );
  const rows = lines.map((line) => {
    const cells = line.map(own);
    const isNumbered =
      cells.some((cell) => NUMBER.test(cell)) ||
      persons.some(({ start }) => start >= line[0].start && start < line.at(-1)!.end);
    const dates = line.filter((each) => isDate(own(each)));
    return { line, isNumbered, dates, isPaid: cells.some(isAmount) };
  });
  /* "AAPL  912-47-2018  06/14/2019  03/22/2024  18,420.00": a sale, and the number is its lot's. */
  const numbered = rows
    .filter(({ isNumbered, dates, isPaid }) => isNumbered && !(dates.length > 1 && isPaid))
    .flatMap(({ line }) => line);
  /* A child with no SSN has the next row of the table. */
  const isNext = ({ x0, y0, y1 }: Phrase) =>
    numbered.some(
      (each) =>
        Math.abs(each.x0 - x0) < 3 && Math.abs(each.y0 - y0) < 4 * (y1 - y0) && isName(own(each)),
    );
  const dated = rows.flatMap(({ line, dates, isPaid }) => {
    /* "Toyota Tacoma  01/15/2023": under no label a given name has to say it, or an initial. */
    const isNamed = ({ words }: Phrase) =>
      words.some(({ text: word }) => isGiven(fold(word))) ||
      words.slice(1, -1).some(({ text: word }) => /^\p{Lu}[.,]?$/u.test(word));
    const isPerson = (each: Phrase) =>
      dates.length === 1 &&
      !isPaid &&
      isNamesOnly(own(each)) &&
      (births.has(dates[0].start) || (each.words.length > 1 && isNamed(each)));
    const before = line.slice(0, dates[0] ? line.indexOf(dates[0]) : 0);
    return before.filter((each) => isPerson(each) || isNext(each));
  });
  return [...numbered, ...dated];
}

/* The names of a scanned page where only their place tells them. `numbers` are those that OCR misread. */
export function namesByPlace(
  read: Layout,
  numbers: ReadonlyArray<Found>,
): { edits: Edit[]; hidden: Found[] } {
  const { text } = read;
  const own = ({ start, end }: Phrase) => text.slice(start, end);
  const layout = { text, lines: read.lines.map((line) => line.flatMap(partsOf)) };
  const boxes = boxesOf(layout);
  const all = layout.lines.flat();
  const inRows = new Set(isLicense(layout) ? all : besideNumbers(layout, numbers, boxes));
  const labeled = boxes.flatMap(({ label, starts }) => {
    const says = nameLabel(labelFromPrint(label));
    return says?.said && says.who === "person" ? starts : [];
  });
  /* A label may stand far above a line of prose: "Paid to Dana Whitfield". */
  const isLabeled = ({ start, end, words }: Phrase) =>
    labeled.some((at) => at >= start && at < end) && !words.some((word) => isPlain(word.text));
  const streets = all.filter((phrase) => STREET.test(own(phrase)));
  const isOverStreet = ({ x0, y0, y1 }: Phrase) =>
    streets.some((street) => {
      const gap = street.y0 - y1;
      return Math.abs(street.x0 - x0) < 3 && street.y0 > y0 && gap < street.y1 - street.y0;
    });
  const isHidden = (each: Phrase) => {
    if (!each.words.some(({ ocr }) => ocr)) return false;
    if (inRows.has(each) || isLabeled(each)) return isName(own(each)) || isShort(each);
    const isPlaced = isOverStreet(each) || SMALL_LAST.test(own(each));
    return isPlaced && isName(own(each)) && isNamesOnly(own(each));
  };
  const names = all.filter(isHidden).flatMap(pastLabel);
  return {
    edits: names.flatMap(({ words }) =>
      words.flatMap(({ start, end, text: word }): Edit[] => {
        if (INITIAL.test(word)) return [{ start, end, text: word.replace(",", "."), sure: true }];
        if (!ALIKE.test(word) || isPlain(word)) return [];
        return [{ start, end, text: word[0].toUpperCase() + word.slice(1) }];
      }),
    ),
    hidden: names.flatMap((phrase) => wordsOf(text, phrase)),
  };
}
