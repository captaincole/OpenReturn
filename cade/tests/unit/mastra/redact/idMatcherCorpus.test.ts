import { describe, expect, it } from "vitest";
import { maskIds } from "../../../../src/mastra/redact/find";
import pages from "../../../fixtures/halvorsen_ng_2024/pages.json";
import rubric from "../../../fixtures/halvorsen_ng_2024/rubric.json";
import traps from "../../../fixtures/halvorsen_ng_2024/traps.json";

/*
 * The matcher on the corpus built to grade ID redaction: the text of 18
 * synthetic tax forms (tests/fixtures/halvorsen_ng_2024, see its README), read
 * two ways, with a rubric of what must and must not be covered. With
 * attachments withheld, pasting a form's text is how its values reach Cade,
 * so this is the input that matters. Each document is masked as one paste: a
 * number found on one page is known on the others.
 *
 * Only ID numbers are graded. The other kinds are graded on the PDFs themselves
 * (documents/corpus.test.ts), where a box has its label.
 */

type Extraction = keyof typeof pages;
const EXTRACTIONS = Object.keys(pages) as Extraction[];

const maskedPages = (extraction: Extraction): Record<string, string[]> =>
  Object.fromEntries(
    Object.entries(pages[extraction]).map(([pdf, texts]) => [pdf, maskIds(texts).texts]),
  );

/* How often a value stands in a text as a whole word ("CO", not the "CO" of "CO-EMP-748392-15"). */
function occurrences(text: string, value: string): number {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [...text.matchAll(new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, "g"))].length;
}

/* Every row of each ID type is covered: its value is on the page before masking and gone after. */
const MUST_COVER = {
  ssn: 31,
  ein: 14,
  account_num: 16,
  ptin: 1,
  efin: 1,
  nmls: 1,
  policy_num: 1,
  state_id: 1,
};

/*
 * SSN- and EIN-shaped strings that are not PII. These stay as they are: a
 * transaction ID, a lot number, an account reference, a CUSIP, a product code,
 * a policy number and a plan number.
 */
const SURVIVE = ["nmt_002", "nmt_003", "nmt_004", "nmt_005", "nmt_007", "nmt_009", "nmt_010"];
/* These are covered on purpose: the matcher errs toward covering. */
const COVERED_ON_PURPOSE = {
  nmt_001: "an order reference in a table row: SSN-shaped, no label right before it",
  nmt_006:
    "a check number with the digits of the taxpayer's SSN: a number on file is covered wherever it stands",
  nmt_008: '"Case" before an SSN shape: "case" is also an ordinary word',
};

describe.each(EXTRACTIONS)("the synthetic corpus, %s text", (extraction) => {
  const before = pages[extraction] as Record<string, string[]>;
  const after = maskedPages(extraction);
  const whole = (texts: Record<string, string[]>) => Object.values(texts).flat().join("\n");

  it.each(Object.entries(MUST_COVER))("covers every %s row (%i)", (type, total) => {
    const rows = rubric.filter((row) => row.bucket === "MUST_REDACT" && row.type === type);
    const missed = rows
      .filter((row) => {
        const page = row.page - 1;
        return (
          !before[row.pdf][page].includes(row.value) || after[row.pdf][page].includes(row.value)
        );
      })
      .map((row) => `${row.id} ${row.value}`);
    expect(missed).toEqual([]);
    expect(rows).toHaveLength(total);
  });

  it("covers a masked SSN as one token", () => {
    expect(whole(before)).toMatch(/(?:XXX-XX|\*{3}-\*{2})-\d{4}/);
    expect(whole(after)).not.toMatch(/(?:XXX-XX|\*{3}-\*{2})-\d{4}/);
  });

  it("leaves every amount and other value the return needs", () => {
    const rows = rubric.filter(
      (row) => row.bucket === "MUST_NOT_REDACT" && row.type !== "near_miss_trap",
    );
    const changed = rows
      .filter((row) => {
        const page = row.page - 1;
        const was = occurrences(before[row.pdf][page], row.value);
        return was === 0 || occurrences(after[row.pdf][page], row.value) !== was;
      })
      .map((row) => `${row.id} ${row.value}`);
    expect(changed).toEqual([]);
    expect(rows).toHaveLength(77);
  });

  it("leaves the 22 real public numbers (IRS and SSA phones, OMB and catalog numbers)", () => {
    const changed = traps.publicNumbers.filter(
      ({ value }) => occurrences(whole(after), value) !== occurrences(whole(before), value),
    );
    expect(changed).toEqual([]);
    expect(traps.publicNumbers).toHaveLength(22);
  });

  it.each(SURVIVE)("leaves the near miss %s", (id) => {
    const trap = traps.nearMisses.find((each) => each.id === id);
    const count = (text: string) => text.split(trap!.core).length - 1;
    expect(count(whole(before))).toBeGreaterThan(0);
    expect(count(whole(after))).toBe(count(whole(before)));
  });

  it.each(Object.entries(COVERED_ON_PURPOSE))("covers the near miss %s: %s", (id) => {
    const trap = traps.nearMisses.find((each) => each.id === id);
    expect(whole(before)).toContain(trap!.core);
    expect(whole(after)).not.toContain(trap!.core);
  });

  it("names every near miss", () => {
    const named = [...SURVIVE, ...Object.keys(COVERED_ON_PURPOSE)].sort();
    expect(named).toEqual(traps.nearMisses.map((trap) => trap.id).sort());
  });
});
