/*
 * What a label, a tool's field or Cade's question says of the text after it: that
 * it is an address, a city or a ZIP code. It is needed for a value with no form of
 * its own: "The Old Mill" is a street only in a field for one, and "80212" is an
 * amount everywhere but after "ZIP code".
 */

export type Said = "address" | "unit" | "city" | "zip";

/* The last: a label with a number of its own is an address that stands above another line. */
const NOT_A_PLACE =
  /\b(?:e ?mail|web|url|ip|same as|change of|changed?|if (?:the )?address)\b|(?<!form.{0,3})\d{3}/;
/* A tax zone or an IRS center is a rule's place, not a person's. */
const RULES_PLACE = /(?:^| )(?:zone|area|center|county)(?: name)?$/;
const ZIP = /(?:^| )(?:zip|postal|post)(?: or foreign postal)?(?: ?codes?)?$/;
const CITY =
  /\b(?:city|town)\b(?:.* )?(?:city|town|post office|zip(?: code)?|postal code|country|province|state)$|(?:^| )(?:city|town)$/;
/* "Line 2" printed on a page is a form's own. */
const UNIT = /(?:^| )(?:apt|apartment|suite)(?: (?:no|number))?$|^line2$|address line ?2$/;
/* A field's name ends in it; a form goes on: "street address including apt no", "address city state and zip code". */
const ADDRESS =
  /(?:^| )(?:address(?:es)?|street|residence)$|^line1$|address line ?1$|\b(?:street )?address (?:number|street|including|incl|city|and|of|or|optional|no|line|with|in)\b|\b(?:number|no) (?:and )?street\b/;

/* Form 1040: "City, town, or post office. If you have a foreign address, also complete spaces below." */
const ADVICE = / (?:if you have|see|leave blank|do not|enter) .*$/;

/* `label` is label text: "employers name address and zip code", "identity address city". */
export function saidBy(printed: string): Said | undefined {
  const label = printed.replace(ADVICE, "");
  if (label.length > 200 || NOT_A_PLACE.test(label)) return undefined;
  if (UNIT.test(label)) return "unit";
  if (ADDRESS.test(label)) return "address";
  if (CITY.test(label)) return "city";
  return ZIP.test(label) ? "zip" : undefined;
}

/* Whether a field holds a place that a rule names: hiding it would hide the rule. */
export const isRulesPlace = (label: string) => RULES_PLACE.test(label);

/* What Cade's last question or request asks for; an answer has no label of its own. */
export function asked(message: string): Set<Said> {
  const sentence = message
    .slice(-600)
    .split(/(?<=[.?!])\s+|\n+/)
    .filter((each) => /\p{L}/u.test(each))
    .slice(-2)
    .join(" ")
    .toLowerCase();
  const found = new Set<Said>();
  if (/\be-?mail address\b/.test(sentence)) return found;
  if (
    /\b(?:address|street|mailing)\b|\bwhere\b.{0,40}\b(?:live|living|located|resid)/.test(sentence)
  ) {
    found.add("address");
  }
  if (/\b(?:city|town)\b|\bwhere\b.{0,40}\b(?:live|living|resid)/.test(sentence)) found.add("city");
  if (/\bzip\b|\bpostal code\b/.test(sentence)) found.add("zip");
  return found;
}
