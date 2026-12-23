import { type Found, labelFromPrint } from "../redact/idFields";
import { FORM_WORDS, nameLabel } from "../redact/nameLabels";
import { isBusiness, personAt } from "../redact/people";
import { fold, isEverydayText, isGiven } from "../redact/words";
import { boxesOf } from "./boxes";
import type { Layout, Phrase } from "./layout";
import type { Edit } from "./slips";
import { isDate } from "./slipShapes";

/*
 * Names that OCR misread. A name is known by the capital of each of its words, and "linnea A,
 * Vandermeer", "L1nnea" or "Lin nea" is none. No list of words tells what it was, but the page
 * says where names stand: under a label that asks for one, and in a row with a person's SSN.
 * What stands there and holds no word of the form is hidden as it was read.
 */

/* Letters that look the same small and large, but for their size. */
const ALIKE = /^[cklopsuvwxz](?=\p{Ll}{2})/u;
/* The period of an initial, read as a comma: the name would end there. */
const INITIAL = /^\p{Lu},$/u;
const NUMBER = /(?<![\w-])(?:\d{3}|[xX*]{3})([- ])(?:\d\d|[xX*]{2})\1\d{4}(?![\w-])/;
const PERSONS = /^(?:SSN|ITIN|ATIN|TIN)$/;
/* Letters, with what OCR takes for one: "S0fia", "Vi|lanueva". Two digits are more than a slip. */
const WORD = /^(?!(?:\D*\d){2})[\p{L}\d|!'\u2019.,&()-]+$/u;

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
  const words = text.split(" ");
  const cores = words.map((word) => word.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ""));
  return (
    words.length < 7 &&
    words.every((word) => WORD.test(word)) &&
    !cores.some(
      (core) => core.length > 2 && (FORM_WORDS.has(fold(core)) || ON_LICENSE.test(core)),
    ) &&
    cores.some((core) => /\p{L}.*\p{L}/u.test(core) && core.length > 2 && !isEverydayText(core)) &&
    !isBusiness(text)
  );
}

/* "to", "of": in small letters a word that everyone uses is none of a name. */
const isPlain = (text: string) =>
  /^\p{Ll}{2,}$/u.test(text) && isEverydayText(text) && !isGiven(text);

/* Each word of a name by itself, as people.ts parts them, and what it can make nothing of. */
function wordsOf(text: string, { start, end, words }: Phrase): Found[] {
  const person = personAt(text.slice(0, end), start, { small: "field" });
  const left = words.filter((word) => word.start >= person.end && /\p{L}.*\p{L}/u.test(word.text));
  return [...person.words, ...left].flatMap((word) =>
    isPlain(word.text) ? [] : [{ kind: "NAME", start: word.start, end: word.end, explicit: false }],
  );
}

/* The names of a scanned page where only their place tells them. `numbers` are those that OCR misread. */
export function namesByPlace(
  layout: Layout,
  numbers: ReadonlyArray<Found>,
): { edits: Edit[]; hidden: Found[] } {
  const { text, lines } = layout;
  const own = ({ start, end }: Phrase) => text.slice(start, end);
  const persons = numbers.filter(({ kind }) => PERSONS.test(kind));
  const isAll = isLicense(layout);
  const rows = lines.filter(
    (line) =>
      isAll ||
      line.some((phrase) => NUMBER.test(own(phrase))) ||
      persons.some(({ start }) => start >= line[0].start && start < line.at(-1)!.end),
  );
  const labeled = boxesOf(layout).flatMap(({ label, starts }) => {
    const says = nameLabel(labelFromPrint(label));
    return says?.said && says.who === "person" ? starts : [];
  });
  const isOne = (phrase: Phrase) => phrase.words.some(({ ocr }) => ocr) && isName(own(phrase));
  const inRows = rows.flat().filter(isOne);
  /* A child with no SSN has the next row of the table, with a birth date. */
  const isNext = ({ x0, y0, y1 }: Phrase) =>
    inRows.some((each) => Math.abs(each.x0 - x0) < 3 && Math.abs(each.y0 - y0) < 4 * (y1 - y0));
  const listed = lines.filter((line) => line.some((phrase) => isDate(own(phrase)))).flat();
  const inTable = new Set([...rows.flat(), ...listed.filter(isNext)]);
  /* A label may stand far above a line of prose: "Paid to Dana Whitfield". */
  const isLabeled = ({ start, words }: Phrase) =>
    labeled.includes(start) && !words.some((word) => isPlain(word.text));
  const names = lines
    .flat()
    .filter((each) => (inTable.has(each) || isLabeled(each)) && isOne(each));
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
