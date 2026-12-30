/* The form graph: the data that `npm run form-graph` wrote, and the part of it that is drawn. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  jurisdictionGraph,
  jurisdictionsOf,
  OUTSIDE_ID,
  totalStates,
  type ScreenForm,
  type ScreenGraph,
} from "../../../src/core/formGraph";

const form = (formId: string, jurisdiction: string, tier1 = true): ScreenForm => ({
  formId,
  displayName: formId,
  jurisdiction,
  section: "income",
  rank: 0,
  tier1,
  fieldCount: 0,
  states: { verified: 1, locked: 0, not_run: 2, unsupported: 0 },
  scenarios: 0,
});

describe("the graph of one jurisdiction", () => {
  const graph: Pick<ScreenGraph, "forms" | "links"> = {
    forms: [
      form("540", "California 2025"),
      form("schedule-ca", "California 2025"),
      form("1040", "Federal 2025"),
      form("schedule-1", "Federal 2025", false),
    ],
    links: [
      ["schedule-1", "1040", 3],
      ["1040", "540", 1],
      ["1040", "schedule-ca", 1],
      ["schedule-ca", "540", 2],
    ],
  };

  it("puts the federal one first", () => {
    expect(jurisdictionsOf(graph)).toEqual(["Federal 2025", "California 2025"]);
  });

  it("has one box for all the forms of the other return, and one arrow to it", () => {
    const federal = jurisdictionGraph(graph, "Federal 2025");
    expect(federal.forms.map((one) => one.formId)).toEqual(["1040", "schedule-1"]);
    expect(federal.links).toEqual([
      { source: "schedule-1", reader: "1040" },
      { source: "1040", reader: OUTSIDE_ID },
    ]);
    expect(federal.outside).toMatchObject({ displayName: "State return", formCount: 2 });
    expect(jurisdictionGraph(graph, "California 2025").links).toContainEqual({
      source: OUTSIDE_ID,
      reader: "schedule-ca",
    });
  });

  it("leaves out the less needed forms and their arrows when asked", () => {
    const needed = jurisdictionGraph(graph, "Federal 2025", true);
    expect(needed.forms.map((one) => one.formId)).toEqual(["1040"]);
    expect(needed.links).toEqual([{ source: "1040", reader: OUTSIDE_ID }]);
  });

  it("adds up the lines by state", () => {
    expect(totalStates(graph.forms)).toEqual({
      verified: 4,
      locked: 0,
      not_run: 8,
      unsupported: 0,
    });
  });
});

describe("the data of the graph", () => {
  const file = new URL("../../../src/data/form-graph.json", import.meta.url);
  const graph = JSON.parse(readFileSync(file, "utf8")) as ScreenGraph;

  it("has every form with all of its lines, and only links between forms that are there", () => {
    expect(graph.forms.length).toBeGreaterThan(250);
    const ids = new Set(graph.forms.map((one) => one.formId));
    for (const one of graph.forms) expect(graph.fields[one.formId]).toHaveLength(one.fieldCount);
    expect(graph.links.filter(([source, reader]) => !ids.has(source) || !ids.has(reader))).toEqual(
      [],
    );
  });
});
