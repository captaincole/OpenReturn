import { addressLines } from "./columns";
import type { Found } from "./idFields";
import { labelFromKey, labelFromPrint } from "./idFields";
import { type Reading, TOKEN_CHAR } from "./idText";
import { fieldKind } from "./kinds";
import { namesInColumns } from "./nameColumns";
import { nameLabel } from "./nameLabels";
import { namesByShape } from "./nameShapes";
import { namesInReply, namesInText } from "./nameTalk";
import { hasFormWord, isBusiness, isPerson, looksNamed, type Person, personAt } from "./people";
import { isEverydayText, isGiven, isOneWord, isOwnText } from "./words";

/*
 * Finds the names of people. There is no language model on this computer to tell a
 * name from a word, so a name is found where something says that one stands there:
 *
 * - a field of a tool or a box of a form ("firstName", "Employee's first name and
 *   initial", "Your signature"), or a label and a colon in a line;
 * - what is written around it: "my wife Lee", "(SSN …)" right after it, "Dear";
 * - Cade's question, when the taxpayer answers it;
 * - its form, only when that is no other thing: "Heather K. Whitcomb".
 *
 * The surer the sign, the less a value must look like a name. Under "Last name" the
 * word "Long" is one. Once found it is swept everywhere else (knownNames.ts).
 */

type Span = Pick<Found, "start" | "end">;
const spansOf = ({ words }: Person): Span[] => words.map(({ start, end }) => ({ start, end }));

/* What may follow a name on its line: an aside, a number, another column. Prose goes on with a word. */
const ENDS = new RegExp(`^(?:$|\\n|  |\\t|,? ?[(|;:\\u2013\\u2014\\d${TOKEN_CHAR}-]|\\.(?:\\s|$))`);
/* "Additional information", "Class of stock": under a label that was left blank stands the next one. */
const isPrint = ({ words }: Person) =>
  words.length > 1 && words.every(({ text, key }) => isEverydayText(text) && !isGiven(key));
/* "SKIP R CHURCH": no label has an initial between capitals. */
const HAS_INITIAL = /^\s*\p{Lu}+ \p{Lu}\.? \p{Lu}+/u;
/* "Same", "None", "Individual": one word that is a form's own is an answer, not a name. */
const isAnswer = ({ words }: Person) =>
  words.length === 1 && isOwnText(words[0].text) && !isGiven(words[0].key);

/*
 * The names in the lines under a label, or in the rest of its line. The first line
 * is the one the label is about. A line after it is a second name only if it looks
 * like one: most often it is the address. Some forms print the address first, and
 * then the name is the line right after it.
 */
const CITY_LINE = /\p{L},? +[A-Z]{2},? +\d{5}/u;
function underLabel(src: string, from: number, label: string, small: boolean): Span[] {
  const says = nameLabel(label);
  if (!says) return [];
  const found: Span[] = [];
  const surname = /\b(?:first|last|family|sur) ?name/.test(label);
  const lines = src.slice(from).split("\n");
  const address = says.said ? lines.splice(0, addressLines(lines)) : [];
  let start = from + address.reduce((length, line) => length + line.length + 1, 0);
  for (const line of lines) {
    const lead = line.length - line.trimStart().length;
    const first = start === from;
    if (CITY_LINE.test(line)) break;
    const person = personAt(src.slice(0, start + line.length), start + lead, {
      small: small && says.said && first,
      wide: /\bfirst name\b.* last name\b/.test(label),
    });
    const rest = src.slice(person.end, start + line.length);
    start += line.length + 1;
    const usable = person.words.length > 0 && ENDS.test(rest) && !hasFormWord(person);
    const isName = looksNamed(person) || HAS_INITIAL.test(line);
    /* "Rose" and under it "Young": a first and a last name in lines of their own. */
    const isLast = found.length === 1 && person.words.length === 1 && !surname;
    const isFirst = first && !isPrint(person) && (surname || !isAnswer(person));
    const isSaid = says.said && (isFirst || isLast);
    const fits = says.who === "person" || (says.who === "either" ? isName : isPerson(person));
    if (!usable || isBusiness(line) || !(isName || isSaid) || !fits) break;
    found.push(...spansOf(person));
  }
  return found;
}

/* The value of a field that holds a name, whatever its case: "firstName": "dana". */
const NO_VALUE =
  /^(?:unknown|none|n\/?a|null|taxpayer|spouse|joint|self(?:[- ]employed)?|same|tbd|not \w+.*)$/i;
function inField(src: string, from: number): Span[] {
  const value = src.slice(from).trim();
  if (!value || NO_VALUE.test(value) || value.length > 80 || /[:;=\n]|\d{3}/.test(value)) return [];
  if (isBusiness(value)) return [];
  const person = personAt(src, src.indexOf(value, from), { small: "field", list: true });
  const whole = person.end >= from + value.length - 1;
  /* A box may be called as a field is. "Long Page" is a name there, "Class of stock" the next label. */
  const isLabel = isPrint(person) && / \p{Ll}/u.test(value) && hasUpper(value);
  return whole && !hasFormWord(person) && !isLabel ? spansOf(person) : [];
}

/* A field inside text: a rejected tool call quotes its own arguments. */
const SERIALIZED = /\b([a-z][\w.]{0,64})\\?["']?\s*[:=]\s*\\?["']([^"'\\\n]{1,80})\\?["']/gi;
function inSerialized(src: string): Span[] {
  return [...src.matchAll(SERIALIZED)].flatMap((field) => {
    if (fieldKind(labelFromKey(field[1])) !== "NAME") return [];
    const start = field.index + field[0].lastIndexOf(field[2]);
    return inField(src.slice(0, start + field[2].length), start);
  });
}

/* "Your signature: Magnus E. …   Your occupation: …": a label, a colon and a value in one line. */
const COLON = /:[ \t]*(?=[\p{L}])/gu;
const BEFORE_COLON = /(?:^|\n|  +|\t|[|;.,] ?|\) ?)([^\n|;:.,]{2,60})$/;
function afterColons(src: string): Span[] {
  return [...src.matchAll(COLON)].flatMap((colon) => {
    const before = BEFORE_COLON.exec(src.slice(Math.max(0, colon.index - 64), colon.index));
    const label = before && labelFromPrint(before[1]);
    if (!label || !nameLabel(label)) return [];
    const start = colon.index + colon[0].length;
    const stop = src.slice(start).search(/[\n\t|]/);
    const line = src.slice(0, stop < 0 ? src.length : start + stop);
    return underLabel(line, start, label, false);
  });
}

/* "Preparer's name Amanda Chen, CPA": the label and the value run on in one line of print. */
const RUNS_ON = /\b(\p{L}+['\u2019]s) name (?=\p{Lu})/gu;
const runningOn = (src: string): Span[] =>
  [...src.matchAll(RUNS_ON)].flatMap((label) => {
    const person = personAt(src, label.index + label[0].length);
    const named = nameLabel(labelFromPrint(`${label[1]} name`)) && looksNamed(person);
    return named && !isBusiness(src.slice(label.index, person.end)) ? spansOf(person) : [];
  });

/* The rules that need no label from outside, over the text alone. */
function inText(text: string): Span[] {
  if (isOneWord(text)) return hasUpper(text) ? namesByShape(text) : [];
  return [
    ...inSerialized(text),
    ...afterColons(text),
    ...runningOn(text),
    ...namesInColumns(text).flatMap(spansOf),
    ...namesInText(text),
    ...namesByShape(text),
  ];
}
const hasUpper = (text: string) => /\p{Lu}/u.test(text);

export function findNames({ src, from }: Reading, context: string): Found[] {
  const text = src.slice(from);
  if (!/\p{L}{2}/u.test(text)) return [];
  /* A label is small letters and digits (idFields.ts). Anything else is what Cade asked. */
  const asked = /[^a-z\d ]/.test(context);
  /* The context is no part of the text's first line. */
  const own = "\n".repeat(from) + text;
  const spans = [
    ...(fieldKind(context) === "NAME" ? inField(own, from) : []),
    ...(context && !asked ? underLabel(own, from, context, true) : []),
    ...(asked ? namesInReply(own, from, context) : []),
    ...inText(text).map(({ start, end }) => ({ start: start + from, end: end + from })),
  ];
  const seen = new Set<number>();
  return spans
    .filter(({ start }) => !seen.has(start) && seen.add(start))
    .map((span) => ({ ...span, kind: "NAME", explicit: true }));
}
