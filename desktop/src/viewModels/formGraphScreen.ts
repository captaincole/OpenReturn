/* The form graph: how the forms connect, and how many of their lines a test return has checked. */
import {
  FIELD_STATES,
  jurisdictionGraph,
  jurisdictionsOf,
  totalStates,
  type JurisdictionGraph,
  type ScreenField,
  type ScreenForm,
  type ScreenGraph,
  type StateCounts,
} from "../core/formGraph";
import type { AppModel } from "../core/state/appModel";
import { derived, StateCell } from "../core/state/readable";
import type { ViewModel } from "./viewModel";

export { FIELD_STATES };

/** A form that the open one reads or feeds, and through how many of its lines. */
export interface ConnectedForm {
  formId: string;
  name: string;
  lines: number;
}

export interface OpenForm {
  form: ScreenForm;
  reads: ConnectedForm[];
  feeds: ConnectedForm[];
  /** Its lines, the ones that feed the most others first. */
  fields: ScreenField[];
}

export interface GraphState {
  totals: { forms: number; lines: number; scenarios: number; states: StateCounts };
  jurisdictions: string[];
  /** The jurisdiction in view, with the forms and the arrows to draw. */
  part: JurisdictionGraph;
  mostNeededOnly: boolean;
}

export interface FormGraphScreenState {
  /** Null until the graph is read. */
  graph: GraphState | null;
  open: OpenForm | null;
  problem: string | null;
}

export interface FormGraphScreenActions {
  showJurisdiction(name: string): void;
  showMostNeededOnly(only: boolean): void;
  openForm(formId: string): void;
  closeForm(): void;
}

interface Choices {
  jurisdiction: string | null;
  mostNeededOnly: boolean;
}

function openFormOf(graph: ScreenGraph, formId: string | null): OpenForm | null {
  const form = graph.forms.find((one) => one.formId === formId);
  if (!form) return null;
  const names = new Map(graph.forms.map((one) => [one.formId, one.displayName]));
  const connected = (id: string, lines: number) => ({
    formId: id,
    name: names.get(id) ?? id,
    lines,
  });
  return {
    form,
    reads: graph.links
      .filter(([, reader]) => reader === formId)
      .map(([source, , lines]) => connected(source, lines)),
    feeds: graph.links
      .filter(([source]) => source === formId)
      .map(([, reader, lines]) => connected(reader, lines)),
    fields: [...graph.fields[form.formId]].sort(([, , , left], [, , , right]) => right - left),
  };
}

function graphState(graph: ScreenGraph, { jurisdiction, mostNeededOnly }: Choices): GraphState {
  const { forms, scenarios } = graph;
  const jurisdictions = jurisdictionsOf(graph);
  return {
    totals: {
      forms: forms.length,
      lines: forms.reduce((sum, form) => sum + form.fieldCount, 0),
      scenarios,
      states: totalStates(forms),
    },
    jurisdictions,
    part: jurisdictionGraph(graph, jurisdiction ?? jurisdictions[0], mostNeededOnly),
    mostNeededOnly,
  };
}

export function formGraphScreen({
  library,
}: AppModel): ViewModel<FormGraphScreenState, FormGraphScreenActions> {
  const choices = new StateCell<Choices>({ jurisdiction: null, mostNeededOnly: false });
  const openId = new StateCell<string | null>(null);
  const loaded = library.formGraph();
  /* Apart from the open form: the drawing stays as it is behind the page of a form. */
  const graph = derived(
    [loaded, choices],
    ({ value }, chosen) => value && graphState(value, chosen),
  );
  const open = derived([loaded, openId], ({ value }, formId) => value && openFormOf(value, formId));
  return {
    state: derived([graph, open, loaded], (drawn, form, { problem }) => ({
      graph: drawn,
      open: form,
      problem,
    })),
    actions: {
      showJurisdiction: (jurisdiction) => choices.update((now) => ({ ...now, jurisdiction })),
      showMostNeededOnly: (mostNeededOnly) => choices.update((now) => ({ ...now, mostNeededOnly })),
      openForm: openId.set,
      closeForm: () => openId.set(null),
    },
  };
}
