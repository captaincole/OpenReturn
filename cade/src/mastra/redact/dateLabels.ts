import { TOKEN_CHAR } from "./idText";

/*
 * The words that say what a date is: a birth date, some other date, or only that
 * it is one. birthDates.ts and dateColumns.ts look for them around a date.
 */

/* Also in a field's name: "dateOfBirth", "taxpayerDob", "birth_date". */
export const BIRTH =
  "(?<![a-z])d\\.?o\\.?b\\.?s?(?![a-z])|dob(?=\\\\?[\"']?\\s*[:=])|dates?[ _-]*of[ _-]*birth|(?<![a-z])births?[ _-]*dates?|birthdate|(?<![a-z])b(?:irth|-)?[ -]?days?(?![a-z])|(?<![a-z])born(?![a-z])|fechas? de nacimiento|" +
  /* "We had our first child, Emma, on" the date, but no "had a child care provider since". */
  "(?<![a-z])had (?:(?:an?|our|my) (?:[a-z]+ ){0,2}(?:baby|child|boy|girl|son|daughter)|twins)(?![a-z])" +
  "(?=,? ?(?:\\w+,? )?(?:on )?\\(?$)|(?<![a-z])baby (?:boy |girl )?(?:came|arrived)(?![a-z])";
const OTHER =
  "before|after|since|until|through|exp(?:ir\\w*)?|iss(?:ue[ds]?)?|sign(?:ed|ature)?|died|dea(?:th|d)|deceased|passed|sold|sale|bought|purchased?|acquired|clos(?:ed|ing)|opened|start(?:s|ed|ing)?|beg(?:ins?|an|inning)|end(?:s|ed|ing)?|terminat\\w*|effective|coverage|placed|service|hired|employed|married|wedding|divorced?|separated|moved|adopt\\w*|graduated|enrolled|retired|filed|paid|due|received|conver(?:ted|sion)|contribut\\w*|rollovers?|withdr\\w*|transfer\\w*|payments?|gift(?:ed|s)?|exercised?|granted|vest(?:ed|ing|s)|entered|arriv\\w*|left|naturali[sz]\\w*|citizenship|inherit\\w*|install\\w*|refinanc\\w*|disab\\w*|rev(?:ised)?|printed|trade|settle\\w*|distribut\\w*";
/* Alone it names some other date. Beside a birth label, or in the answer to a question for one, it says nothing. */
const ANY = "dates?|dated";
const LABEL = new RegExp(`(${BIRTH})|(?<![a-z])(?:(${OTHER})|(?:${ANY}))(?![a-z])`, "gi");

export type Called = "birth" | "other" | "date" | undefined;

/* What the last label of a text calls the date after it, and where that label ends. */
export function labelOf(text: string): { called: Called; end: number } {
  let called: Called;
  let end = 0;
  for (const { 0: label, 1: birth, 2: other, index } of text.matchAll(LABEL)) {
    if (!birth && !other && called) continue;
    called = birth ? "birth" : other ? "other" : "date";
    end = index + label.length;
  }
  return { called, end };
}

/*
 * What the head of a table with one space between its columns calls its dates, in
 * order: "SSN C DOB D Coverage start E Coverage end" has a birth date and two
 * others. Words side by side name one column, until one comes again or a column
 * has both its words ("Date acquired Date sold").
 */
export function labelsIn(head: string): Called[] {
  const columns: Array<{ called: Called; words: Set<string>; end: number }> = [];
  for (const { 0: label, 1: birth, 2: other, index } of head.matchAll(LABEL)) {
    const word = label.toLowerCase();
    const called: Called = birth ? "birth" : other ? "other" : "date";
    const last = columns.at(-1);
    const apart = !last || /\S/.test(head.slice(last.end, index)) || last.words.has(word);
    const full = last?.called === "birth" || (last?.called === "other" && last.words.has("date"));
    if (apart || full || called === "birth")
      columns.push({ called, words: new Set([word]), end: 0 });
    else {
      last.words.add(word);
      if (called === "other") last.called = called;
    }
    columns.at(-1)!.end = index + label.length;
  }
  return columns.map(({ called }) => called);
}

/* Between a label and a date that is its own: "is", a colon, the pattern to write it in, "on". */
export const TIGHT =
  /^(?:[\s:=#"'(\\*_•|./-]|\([^)\d]*\)|(?:is|was|on|the|of|at|mm|dd|yy|yyyy|month|day|year)(?![a-z]))*$/i;

/*
 * Between two birth dates of one list, or a label and the name of its person:
 * "4/12/1982 and my wife 5/6/1984", "Emma 5/6/2015, Liam 7/8/2018". A name has a
 * capital; a verb starts another subject ("4/12/1982, graduated 5/20/2004"). A
 * token stands for a date or a name.
 */
export const NAME = `(?:\\p{Lu}\\p{L}*(?!\\p{L})|${TOKEN_CHAR})(?:['’]\\p{L}+(?!\\p{L}))?`;
const BESIDE = `[\\s,;:&/()"•*.-]|${NAME}|(?:and|or|is|was|on|in|for|of|at|the|me|mine|my|his|hers?|our|their|wife|husband|spouse|son|daughter|kids?|child|children|baby|partner|twins?)(?!\\p{L})`;
export const LISTED = new RegExp(`^(?:${BESIDE})*$`, "u");
/* In a row of a table numbers stand beside a name too. */
export const ROW = new RegExp(`^(?:${BESIDE}|[\\d*$]|(?:de|la|del|van|von|der)(?!\\p{L}))*$`, "u");
