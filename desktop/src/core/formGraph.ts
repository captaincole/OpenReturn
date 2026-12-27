/*
 * The form graph of the Reference Library: which form reads which form, and the state of each
 * field. `npm run form-graph` writes the data; formGraphLayout.ts places the forms.
 */
import type {
  ScreenField,
  ScreenForm,
  ScreenGraph,
} from "../../../engine/scripts/formGraph/screen";
import graphUrl from "../data/form-graph.json?url";

export type { ScreenField, ScreenForm, ScreenGraph };
export type StateCounts = ScreenForm["states"];
export type FieldState = keyof StateCounts;

export const FIELD_STATES: FieldState[] = ["verified", "locked", "not_run", "unsupported"];

export const STATE_LABELS: Record<FieldState, string> = {
  verified: "Verified",
  locked: "Locked",
  not_run: "Not run",
  unsupported: "Unsupported",
};

export const STATE_MEANINGS: Record<FieldState, string> = {
  verified: "A test return with an answer key gives the line a value.",
  locked: "Only a test return with no answer key gives it a value.",
  not_run: "The line has a rule, and no test return gives it a value.",
  unsupported: "The engine leaves the line blank.",
};

let loaded: Promise<ScreenGraph> | null = null;
/** The data is a few megabytes, so it is loaded when the graph is opened. */
export function loadFormGraph(): Promise<ScreenGraph> {
  loaded ??= fetch(graphUrl).then((response) => response.json() as Promise<ScreenGraph>);
  return loaded;
}

export const totalStates = (forms: readonly ScreenForm[]): StateCounts =>
  Object.fromEntries(
    FIELD_STATES.map((state) => [state, forms.reduce((sum, form) => sum + form.states[state], 0)]),
  ) as StateCounts;

/** Values go from the source form to the reader form. */
export interface Link {
  source: string;
  reader: string;
}

/*
 * The one box that stands for the forms of the other returns: federal forms in a state's
 * graph, state forms in the federal graph.
 */
export const OUTSIDE_ID = "other-return";

export interface OutsideForms {
  formId: typeof OUTSIDE_ID;
  displayName: string;
  /** The jurisdiction whose graph the box opens. */
  jurisdiction: string;
  formCount: number;
}

/** One jurisdiction's part of the graph. */
export interface JurisdictionGraph {
  jurisdiction: string;
  forms: ScreenForm[];
  links: Link[];
  /** Given when a form here reads, or feeds, a form of another return. */
  outside?: OutsideForms;
}

const isFederal = (jurisdiction: string): boolean => jurisdiction.startsWith("Federal");

/* The federal graph first. */
export function jurisdictionsOf(graph: Pick<ScreenGraph, "forms">): string[] {
  const names = [...new Set(graph.forms.map((form) => form.jurisdiction))];
  return [...names.filter(isFederal), ...names.filter((name) => !isFederal(name))];
}

/**
 * The forms to draw: those of one jurisdiction, and with `tier1` only those that our target
 * user needs. The federal graph has one "State return" box for every state form, and a state's
 * graph has one "Federal return" box. A read between two states is in neither graph.
 */
export function jurisdictionGraph(
  graph: Pick<ScreenGraph, "forms" | "links">,
  jurisdiction: string,
  tier1 = false,
): JurisdictionGraph {
  const forms = graph.forms.filter(
    (form) => form.jurisdiction === jurisdiction && (form.tier1 || !tier1),
  );
  const others = graph.forms.filter(
    (form) => isFederal(form.jurisdiction) !== isFederal(jurisdiction),
  );
  const place = new Map([
    ...others.map((form) => [form.formId, OUTSIDE_ID] as const),
    ...forms.map((form) => [form.formId, form.formId] as const),
  ]);
  const links = new Map<string, Link>();
  for (const [from, to] of graph.links) {
    const [source, reader] = [place.get(from), place.get(to)];
    if (source && reader && source !== reader) links.set(`${source} ${reader}`, { source, reader });
  }
  const drawn = [...links.values()];
  const crosses = drawn.some((link) => [link.source, link.reader].includes(OUTSIDE_ID));
  return {
    jurisdiction,
    forms,
    links: drawn,
    outside: crosses
      ? {
          formId: OUTSIDE_ID,
          displayName: isFederal(jurisdiction) ? "State return" : "Federal return",
          jurisdiction: others[0].jurisdiction,
          formCount: others.length,
        }
      : undefined,
  };
}
