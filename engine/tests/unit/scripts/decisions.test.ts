import { describe, expect, it } from "vitest";
import { replaceBetween } from "../../../scripts/coverage/readme.js";
import {
  commentIdsIn,
  DECISION_MARKERS,
  groupOf,
  HEADER_ROW,
  parseDecisionFile,
  renderDecisions,
  SEPARATOR_ROW,
  unmatchedIds,
} from "../../../scripts/decisions/decisions.js";

const FORM_DIRS = new Set([
  "federal/8990",
  "federal/schedule-lep",
  "federal/1040",
  "state/ca/3504",
  "state/ca/540",
]);

const row = (id: string, form = "Form 8990") =>
  `| ${id} | 2026-11-29 | ${form} | A question? | "Text A" | "Text B" | Text A. | None. | \`lines.ts\` | Silent. |`;

const table = (...rows: string[]) =>
  [
    "# Decisions: Form 8990",
    "",
    HEADER_ROW,
    SEPARATOR_ROW,
    ...rows,
    "",
    "A note after the table.",
  ].join("\n");

describe("parseDecisionFile", () => {
  it("reads each row of the table, with its id and number", () => {
    const rows = parseDecisionFile({
      folder: "federal/8990",
      text: table(row("8990-1"), row("8990-2")),
    });
    expect(rows.map((parsed) => [parsed.id, parsed.number])).toEqual([
      ["8990-1", 1],
      ["8990-2", 2],
    ]);
  });

  it("takes the id prefix from the folder name, for a form and for shared code", () => {
    expect(() =>
      parseDecisionFile({ folder: "state/ca/schedule-ca", text: table(row("schedule-ca-3")) }),
    ).not.toThrow();
    expect(() => parseDecisionFile({ folder: "facts", text: table(row("facts-1")) })).not.toThrow();
  });

  it("refuses an id of another folder, a number that is not whole, or an id used twice", () => {
    const parse =
      (folder: string, ...rows: string[]) =>
      () =>
        parseDecisionFile({ folder, text: table(...rows) });
    expect(parse("federal/8990", row("A185"))).toThrow(/8990-<n>/);
    expect(parse("federal/8990", row("1040-1"))).toThrow(/8990-<n>/);
    expect(parse("federal/8990", row("8990-0"))).toThrow(/8990-<n>/);
    expect(parse("federal/8990", row("8990-1.5"))).toThrow(/8990-<n>/);
    expect(parse("federal/8990", row("8990-1"), row("8990-1"))).toThrow(/used twice/);
  });

  it("refuses a table whose columns are not the log's", () => {
    const text = table(row("8990-1")).replace("| Dollars |", "| Amount |");
    expect(() => parseDecisionFile({ folder: "federal/8990", text })).toThrow(/columns/);
  });

  it("accepts Prettier-padded column headers and rows", () => {
    const paddedHeader = `| #      | Date       | Form      | Question    | Text A   | Text B   | Decision | Dollars | Where      | What the statute says (26 U.S.C.) |`;
    const paddedSep = `| ------ | ---------- | --------- | ----------- | -------- | -------- | -------- | ------- | ---------- | --------------------------------- |`;
    const paddedRow = `| 8990-1 | 2026-11-29 | Form 8990 | A question? | "Text A" | "Text B" | Text A.  | None.   | \`lines.ts\` | Silent.                           |`;
    const text = ["# Decisions: Form 8990", "", paddedHeader, paddedSep, paddedRow].join("\n");
    const rows = parseDecisionFile({ folder: "federal/8990", text });
    expect(rows.map((parsed) => [parsed.id, parsed.number, parsed.line])).toEqual([
      ["8990-1", 1, row("8990-1")],
    ]);
  });
});

describe("renderDecisions", () => {
  it("makes one table for each group, by folder and then by number", () => {
    const body = renderDecisions(
      [
        { folder: "state/ca/3504", text: table(row("3504-1", "FTB 3504")) },
        { folder: "federal/schedule-lep", text: table(row("schedule-lep-2", "Schedule LEP")) },
        { folder: "federal/8990", text: table(row("8990-10"), row("8990-2")) },
        { folder: "federal/passThrough", text: table(row("passThrough-1", "K-1 items")) },
      ],
      FORM_DIRS,
    );
    const ids = body
      .split("\n")
      .filter(
        (line) => line.startsWith("| ") && !line.startsWith("| #") && !line.startsWith("| ---"),
      )
      .map((line) => line.split(" | ")[0]!.slice(2));
    expect(ids).toEqual(["8990-2", "8990-10", "schedule-lep-2", "3504-1", "passThrough-1"]);
    expect(body).toContain("### Federal forms");
    expect(body).toContain("### California forms");
    expect(body).toContain("### Shared code");
  });

  it("says so when no form has a decision", () => {
    expect(renderDecisions([], FORM_DIRS)).toBe("No form has a decision in its DECISIONS.md yet.");
  });

  it("gives the same document when it runs twice, so the check finds nothing stale", () => {
    const document = `# Log\n\n${DECISION_MARKERS.start}\n${DECISION_MARKERS.end}\n`;
    const body = renderDecisions(
      [{ folder: "federal/8990", text: table(row("8990-1")) }],
      FORM_DIRS,
    );
    const once = replaceBetween(document, DECISION_MARKERS, body);
    expect(replaceBetween(once, DECISION_MARKERS, body)).toBe(once);
    expect(once.startsWith("# Log\n\n")).toBe(true);
  });
});

describe("groupOf", () => {
  it("tells a federal form, a California form and shared code apart", () => {
    expect(groupOf("federal/1040", FORM_DIRS)).toBe("federal");
    expect(groupOf("state/ca/540", FORM_DIRS)).toBe("california");
    expect(groupOf("federal/passThrough", FORM_DIRS)).toBe("shared");
    expect(groupOf("facts", FORM_DIRS)).toBe("shared");
  });
});

describe("DECISION comments and rows", () => {
  it("reads the id after the last comma, and none from an older comment", () => {
    const source = [
      "/* DECISION (2026-11-29, by the author, 8990-1): the order. */",
      "// DECISION (2026-11-29, by the author, schedule-lep-2): the box.",
      "/* DECISION (2026-11-24, by the author): an older one. */",
      "/* DECISION (2026-11-24): a person's. */",
    ].join("\n");
    expect(commentIdsIn(source)).toEqual(["8990-1", "schedule-lep-2"]);
  });

  it("names a row with no comment and a comment with no row", () => {
    const rows = parseDecisionFile({
      folder: "federal/8990",
      text: table(row("8990-1"), row("8990-2")),
    });
    expect(unmatchedIds(rows, new Set(["8990-1", "8990-3"]))).toEqual([
      "A DECISION comment names 8990-3, and no DECISIONS.md has that row.",
      "The row 8990-2 has no DECISION comment in engine/src that names it.",
    ]);
  });
});
