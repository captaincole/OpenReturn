/*
 * Pure: the form graph as the desktop app's Reference Library draws it. It has what the screen
 * shows and no more, because the app loads the whole file: docs/form-graph.md has the rest.
 */
import type { FieldState, FormGraph, FormNode } from "./graph.js";

export type ScreenField = [
  /* The part of the field id after the form: "line.11b". */
  id: string,
  label: string,
  state: FieldState,
  /* How many fields read it, directly or through other fields. */
  feeds: number,
  /* Why the engine leaves it blank. */
  reason?: string,
];

export interface ScreenForm extends Pick<
  FormNode,
  "formId" | "displayName" | "jurisdiction" | "section" | "rank" | "tier1" | "fieldCount" | "states"
> {
  /* The test returns that file the form. */
  scenarios: number;
}

/* Values go from the source form to the reader form, through this count of fields. */
export type ScreenLink = [source: string, reader: string, fields: number];

export interface ScreenGraph {
  scenarios: number;
  forms: ScreenForm[];
  links: ScreenLink[];
  fields: Record<string, ScreenField[]>;
}

export function screenGraph(graph: FormGraph): ScreenGraph {
  const fieldsOf = new Map<string, ScreenField[]>(graph.forms.map((form) => [form.formId, []]));
  for (const field of graph.fields) {
    const id = field.fieldId.slice(field.formId.length + 1);
    const reason: [string?] = field.reason ? [field.reason] : [];
    fieldsOf.get(field.formId)?.push([id, field.label, field.state, field.feeds, ...reason]);
  }
  return {
    scenarios: graph.scenarios,
    forms: graph.forms.map((form) => ({
      formId: form.formId,
      displayName: form.displayName,
      jurisdiction: form.jurisdiction,
      section: form.section,
      rank: form.rank,
      tier1: form.tier1,
      fieldCount: form.fieldCount,
      states: form.states,
      scenarios: form.scenarios.length + (form.privateScenarios ?? 0),
    })),
    links: graph.edges.map((edge) => [
      edge.source,
      edge.reader,
      edge.fields.length || (edge.readerFields?.length ?? 0),
    ]),
    fields: Object.fromEntries(fieldsOf),
  };
}

/* One form, link or field on each line, so a change shows as a short diff. */
export function screenJson(graph: ScreenGraph): string {
  const rows = (items: unknown[]): string =>
    items.length === 0 ? "[]" : `[\n${items.map((item) => JSON.stringify(item)).join(",\n")}\n]`;
  const fields = Object.entries(graph.fields).map(
    ([formId, items]) => `${JSON.stringify(formId)}:${rows(items)}`,
  );
  return [
    `{"scenarios":${graph.scenarios}`,
    `"forms":${rows(graph.forms)}`,
    `"links":${rows(graph.links)}`,
    `"fields":{\n${fields.join(",\n")}\n}}\n`,
  ].join(",\n");
}
