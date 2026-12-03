/*
 * A line that reads a gap is blank behind it (gapsOnRead.ts): the accessor gives
 * the binding undefined for the gap, so without the check sum() would count it
 * as 0. The gap is named once, at its root.
 */

import { describe, expect, it } from "vitest";
import { buildCatalogFromFixtures } from "../../src/catalog.js";
import { defineForm, readPastGap, valueOrGap } from "../../src/defineForm.js";
import { evaluateAllForms } from "../../src/engine.js";
import { numberOrBlank, sum } from "../../src/money.js";
import { gapIn, lastBalance } from "../../src/state/ca/schedule-p/gaps.js";
import { assumedNone, unsupported, type DerivationContext } from "../../src/types.js";

const SOURCE = "form-test-gap-source";
const READER = "form-test-gap-reader";
const NOT_FILED = "form-test-gap-not-filed";
const GAP = "No fact gives this case.";
const NO_INPUT = "No input says this line applies.";

type Lines = Record<string, number | undefined>;

defineForm<Lines, never>(SOURCE, {
  bindings: {
    "0.line.1": () => unsupported(GAP),
    "0.line.2": () => assumedNone(NO_INPUT),
    "0.line.3": () => 5,
  },
});

defineForm<Lines, never>(NOT_FILED, {
  bindings: { "0.line.1": () => unsupported(GAP) },
});

const source = (line: string) => `${SOURCE}.0.line.${line}`;

defineForm<Lines, never>(READER, {
  bindings: {
    // A sum that reads the gap.
    "0.line.1": (form) => sum(form[source("1")], form[source("3")]),
    // A blank that reads the gap.
    "0.line.2": (form) => (form[source("1")] === undefined ? undefined : 1),
    // A gap that no input says applies counts as nothing.
    "0.line.3": (form) => sum(form[source("2")], form[source("3")]),
    // A comparison decided without the gapped line.
    "0.line.4": (form) => {
      readPastGap(form, source("1"), "the test reads it and does not use it");
      return 9;
    },
    // The binding's own gap keeps its own reason.
    "0.line.5": (form) => (form[source("1")] === undefined ? unsupported("Own reason.") : 0),
    // A gap read through another line names where it starts.
    "0.line.6": (form) => sum(form["0.line.1"]),
    // A line read with valueOrGap: the binding sees the gap and decides.
    "0.line.8": (form) => (typeof valueOrGap(form, source("1")) === "object" ? 3 : 4),
    // A line of a form that does not file is not a gap.
    "0.line.7": (form) => sum(form[`${NOT_FILED}.0.line.1`], 2),
    // valueOrGap on a line blank behind a gap: a blank, counted as 0 here.
    "0.line.9": (form) => {
      const read = valueOrGap(form, `${READER}.0.line.1`);
      return typeof read === "object" ? unsupported("Own reason.") : sum(numberOrBlank(read), 1);
    },
    // Schedule P (540)'s gap helpers (gaps.ts) on a line blank behind a gap.
    "0.line.10": (form) => {
      const gap = gapIn(form, `${READER}.0.line.1`);
      if (gap) return gap;
      return lastBalance(form, [`${READER}.0.line.1`, source("3")]);
    },
  },
});

const LINES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];

const catalog = buildCatalogFromFixtures(
  [SOURCE, READER, NOT_FILED].map((formId) => ({
    form: { formId, taxYear: 2025, jurisdiction: "federal" as const, title: formId },
    fields: (formId === READER ? LINES : ["1", "2", "3"])
      .filter((line) => formId !== NOT_FILED || line === "1")
      .map((line) => ({
        fieldId: `${formId}.0.line.${line}`,
        label: line,
        category: "other" as const,
        valueType: "numeric" as const,
      })),
  })),
);

const filed = (value: boolean) => ({ decisionKey: "test", value });
const ctx = {
  taxYear: 2025,
  filingInfo: {
    mustFile: { [SOURCE]: filed(true), [READER]: filed(true), [NOT_FILED]: filed(false) },
  },
} as unknown as DerivationContext;

const { forms } = evaluateAllForms([SOURCE, READER, NOT_FILED], ctx, catalog);
const result = (line: string) =>
  forms.get(READER)?.fields.find((field) => field.fieldId === `${READER}.0.line.${line}`)?.result;

const ROOT = { fieldId: source("1"), reason: GAP };

describe("a line that reads a gap", () => {
  it("is blank behind the gap, not a sum that counts the gap as 0", () => {
    expect(result("1")).toMatchObject({
      ok: false,
      reason: `Behind a gap: reads ${source("1")}, which is not computed: ${GAP}`,
      behindGap: ROOT,
    });
    expect(result("1")).not.toHaveProperty("unsupported");
  });

  it("is blank behind the gap when it returned a blank", () => {
    expect(result("2")).toMatchObject({ ok: false, behindGap: ROOT });
  });

  it("keeps its value when the gap is assumedNone()", () => {
    expect(result("3")).toMatchObject({ ok: true, value: 5 });
  });

  it("keeps its value when it read the line with readPastGap()", () => {
    expect(result("4")).toMatchObject({ ok: true, value: 9 });
  });

  it("keeps its own gap and reason", () => {
    expect(result("5")).toEqual({ ok: false, unsupported: true, reason: "Own reason." });
  });

  it("passes the root down a chain: a line that reads a blank behind a gap is blank behind it too", () => {
    expect(result("6")).toMatchObject({
      ok: false,
      reason: `Behind a gap: reads ${READER}.0.line.1, which is blank behind ${source("1")}: ${GAP}`,
      behindGap: ROOT,
    });
    expect(result("6")).not.toHaveProperty("unsupported");
  });

  it("keeps its value when it read the line with valueOrGap() and handled the gap", () => {
    expect(result("8")).toMatchObject({ ok: true, value: 3 });
  });

  it("does not print a number from a line read with valueOrGap() that is blank behind a gap", () => {
    expect(result("9")).toMatchObject({ ok: false, behindGap: ROOT });
  });

  it("Schedule P (540)'s gap helpers do not print a balance from a row blank behind a gap", () => {
    expect(result("10")).toMatchObject({ ok: false, behindGap: ROOT });
  });

  it("does not see a gap on a form that does not file", () => {
    expect(result("7")).toMatchObject({ ok: true, value: 2 });
  });
});

describe("readPastGap outside the engine", () => {
  it("reads a plain object by key", () => {
    expect(readPastGap({ "0.line.1": 4 }, "0.line.1", "a plain object has no gaps")).toBe(4);
  });
});

/*
 * A form that filesOnlyWithAmountOn takes off the return after the pass: its
 * lines are not on the return, so a line that read one of its gaps is figured
 * again without it.
 */
const DROPPED = "form-test-gap-dropped";
const DROP_READER = "form-test-gap-drop-reader";

defineForm<Lines, never>(DROPPED, {
  bindings: {
    "0.line.1": () => 0,
    "0.line.2": () => unsupported(GAP),
  },
  filesOnlyWithAmountOn: `${DROPPED}.0.line.1`,
});

defineForm<Lines, never>(DROP_READER, {
  bindings: { "0.line.1": (form) => sum(form[`${DROPPED}.0.line.2`], 5) },
});

const dropCatalog = buildCatalogFromFixtures(
  [DROPPED, DROP_READER].map((formId) => ({
    form: { formId, taxYear: 2025, jurisdiction: "federal" as const, title: formId },
    fields: (formId === DROPPED ? ["1", "2"] : ["1"]).map((line) => ({
      fieldId: `${formId}.0.line.${line}`,
      label: line,
      category: "other" as const,
      valueType: "numeric" as const,
    })),
  })),
);

describe("a line that read a form taken off the return", () => {
  const dropCtx = {
    taxYear: 2025,
    filingInfo: { mustFile: { [DROPPED]: filed(true), [DROP_READER]: filed(true) } },
  } as unknown as DerivationContext;
  const run = evaluateAllForms([DROPPED, DROP_READER], dropCtx, dropCatalog);

  it("takes the form off: no amount on its line", () => {
    expect(run.forms.get(DROPPED)?.mustFile).toMatchObject({ ok: true, value: false });
  });

  it("is not left a gap by the form that does not file", () => {
    const reader = run.forms.get(DROP_READER)?.fields[0]?.result;
    expect(reader).toMatchObject({ ok: true, value: 5 });
  });
});
