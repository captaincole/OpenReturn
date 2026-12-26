/*
 * Pure: the forms' field lists, what each scenario run computed and read, and the
 * reads found in the form code in; the form graph out. A node is a form and an
 * edge is "this form reads that form". render.ts writes it as text, and screen.ts
 * as the data that the desktop app draws.
 */

import { formNamesIn, namesForm } from "./missingForms.js";
import { summarizePrivateRuns, type PrivateVerifiedSummary } from "./privateVerified.js";

export { summarizePrivateRuns, type PrivateVerifiedSummary };

export type FieldState =
  /* A scenario with an answer key gives the field a value. */
  | "verified"
  /* Only scenarios with no answer key give the field a value. */
  | "locked"
  /* The field has a rule, and no scenario gives it a value. */
  | "not_run"
  /* The engine leaves the field blank. */
  | "unsupported";

export interface FormInput {
  formId: string;
  displayName: string;
  /* For example "Federal 2025". */
  jurisdiction: string;
  /* The part of the return that the form belongs to, and its place in that part. */
  section: string;
  rank: number;
  /* A form that our target user needs (scripts/formLists). */
  tier1: boolean;
  fields: Array<{
    fieldId: string;
    label: string;
    kind: "binding" | "unsupported" | undefined;
  }>;
}

export interface ScenarioRun {
  name: string;
  hasAnswerKey: boolean;
  formIds: string[];
  fields: Array<{
    fieldId: string;
    hasValue: boolean;
    reads: string[];
    unsupportedReason?: string;
  }>;
}

/* A field id that form code reads, found by static analysis of bindings and resolvers. */
export interface CodeRead {
  readerFormId: string;
  /* Specific binding field on the reader form, when traceable to a binding entry. */
  readerFieldId?: string;
  fieldId: string;
}

/* A cross-form dependency mediated by FilingInfo slots, domain helpers, or filesOnlyWith. */
export interface FormLink {
  readerFormId: string;
  sourceFormId: string;
  /* Binding fields on the reader form that depend on sourceFormId (empty if resolver-only). */
  readerFieldIds?: string[];
}

/* A form that the engine lacks, with every way a field names it. */
export interface MissingFormInput {
  formId: string;
  displayName: string;
  about: string;
  jurisdiction: string;
  section: string;
  tier1: boolean;
  names: string[];
}

export interface GraphInput {
  forms: FormInput[];
  runs: ScenarioRun[];
  /* Aggregated verified coverage from gitignored private scenarios (no names or return values). */
  privateVerified?: PrivateVerifiedSummary;
  codeReads: CodeRead[];
  /* Cross-form links not tied to a single source field id (FilingInfo slots, domain helpers). */
  formLinks?: FormLink[];
  missingForms: MissingFormInput[];
  /* Names that a field uses and that are not a missing form: a document, another filer's return. */
  otherNames: string[];
}

export type StateCounts = Record<FieldState, number>;

export interface FormNode {
  formId: string;
  displayName: string;
  jurisdiction: string;
  /* The part of the return that the form belongs to, and its place in that part. */
  section: string;
  rank: number;
  tier1: boolean;
  scenarios: string[];
  /* Count of private verified scenarios that file this form (omitted when 0). */
  privateScenarios?: number;
  fieldCount: number;
  states: StateCounts;
  reads: string[];
  feeds: string[];
}

export interface EdgeField {
  /* The field that is read. */
  fieldId: string;
  /* The reader's fields that read it in a scenario run. Empty: seen in the code only. */
  readBy: string[];
  inCode: boolean;
}

export interface FormEdge {
  reader: string;
  source: string;
  fields: EdgeField[];
  /* Reader fields depending on source via FilingInfo or a domain helper (set when fields is empty). */
  readerFields?: string[];
}

export interface FieldNode {
  fieldId: string;
  formId: string;
  label: string;
  state: FieldState;
  scenarios: number;
  reason?: string;
  /* The fields that it read in a scenario run. */
  reads: string[];
  /* The count of fields that read it in a scenario run, directly or through other fields. */
  feeds: number;
  /* The other forms that read it, in a run or in the code. */
  feedsForms: string[];
  /* The forms the engine lacks that this blank field names. */
  needsForms?: string[];
}

/*
 * A form that the engine lacks: one that a blank field names, or a tier 1 form.
 * Its weight is the fields that wait for it and the fields they feed.
 */
export interface MissingFormNode {
  formId: string;
  displayName: string;
  about: string;
  jurisdiction: string;
  section: string;
  tier1: boolean;
  /* The blank fields that name it, by their form. */
  waiting: Array<{ formId: string; fieldIds: string[] }>;
  waitingCount: number;
  /* The count of other fields that read the waiting fields, directly or through other fields. */
  feeds: number;
}

export interface FormGraph {
  scenarios: number;
  forms: FormNode[];
  edges: FormEdge[];
  fields: FieldNode[];
  /* The forms the engine lacks, the most waited-for first. */
  missing: MissingFormNode[];
  /* Form names in blank fields that no list has, with the count of fields that use each. */
  unclassified: Array<{ name: string; fields: number }>;
  /* Fields that read themselves through other fields in one scenario run. Each entry is one loop. */
  loops: string[][];
}

const NO_CODE_REASON = "The form has a field list and no code yet.";

export const formIdOf = (fieldId: string): string => fieldId.split(".")[0];

const sorted = (values: Iterable<string>): string[] => [...new Set(values)].sort();

function addTo(map: Map<string, Set<string>>, key: string, value: string): void {
  const values = map.get(key) ?? new Set<string>();
  values.add(value);
  map.set(key, values);
}

interface RunFacts {
  /* field id → the scenarios that give it a value */
  valuedIn: Map<string, Set<string>>;
  /* field id → the fields it read */
  reads: Map<string, Set<string>>;
  /* field id → the fields that read it */
  readers: Map<string, Set<string>>;
  reasons: Map<string, string>;
  withAnswerKey: Set<string>;
}

function recordRead(facts: RunFacts, reader: string, read: string): void {
  if (read === reader) return;
  addTo(facts.reads, reader, read);
  addTo(facts.readers, read, reader);
}

function collectRunFacts(
  runs: ScenarioRun[],
  privateVerified?: PrivateVerifiedSummary,
  codeReads: CodeRead[] = [],
): RunFacts {
  const facts: RunFacts = {
    valuedIn: new Map(),
    reads: new Map(),
    readers: new Map(),
    reasons: new Map(),
    withAnswerKey: new Set(runs.filter((run) => run.hasAnswerKey).map((run) => run.name)),
  };
  for (const run of runs) {
    for (const field of run.fields) {
      if (field.hasValue) addTo(facts.valuedIn, field.fieldId, run.name);
      if (field.unsupportedReason) facts.reasons.set(field.fieldId, field.unsupportedReason);
      for (const read of field.reads) recordRead(facts, field.fieldId, read);
    }
  }
  for (const [readerField, readList] of Object.entries(privateVerified?.reads ?? {})) {
    for (const read of readList) recordRead(facts, readerField, read);
  }
  for (const read of codeReads) {
    if (read.readerFieldId) recordRead(facts, read.readerFieldId, read.fieldId);
  }
  return facts;
}

function stateOf(
  kind: FormInput["fields"][number]["kind"],
  scenarios: string[],
  privateCount: number,
  facts: RunFacts,
) {
  if (kind !== "binding") return "unsupported" as const;
  if (privateCount > 0 || scenarios.some((name) => facts.withAnswerKey.has(name))) {
    return "verified" as const;
  }
  if (scenarios.length === 0) return "not_run" as const;
  return "locked" as const;
}

/* Every field that reads the start field, directly or through other fields. */
function downstreamOf(start: string, readers: Map<string, Set<string>>): Set<string> {
  const seen = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const current = queue.pop() as string;
    for (const reader of readers.get(current) ?? []) {
      if (reader === start || seen.has(reader)) continue;
      seen.add(reader);
      queue.push(reader);
    }
  }
  return seen;
}

function formatEdge(
  key: string,
  fields: Map<string, Set<string>>,
  inCode: Set<string>,
  readerFieldsByPair: Map<string, Set<string>>,
): FormEdge {
  const [reader, source] = key.split("|");
  const fieldList = sorted(fields.keys()).map((fieldId) => ({
    fieldId,
    readBy: sorted(fields.get(fieldId) ?? []),
    inCode: inCode.has(`${reader}|${fieldId}`),
  }));
  const readerFields = sorted(readerFieldsByPair.get(key) ?? []);
  return {
    reader,
    source,
    fields: fieldList,
    ...(fieldList.length === 0 && readerFields.length > 0 ? { readerFields } : {}),
  };
}

function buildEdges(
  facts: RunFacts,
  codeReads: CodeRead[],
  formLinks: FormLink[] = [],
): FormEdge[] {
  /* "reader|source" → read field id → the reader's fields */
  const pairs = new Map<string, Map<string, Set<string>>>();
  const readerFieldsByPair = new Map<string, Set<string>>();
  const inCode = new Set<string>();
  const fieldsOf = (reader: string, source: string): Map<string, Set<string>> => {
    const key = `${reader}|${source}`;
    const fields = pairs.get(key) ?? new Map<string, Set<string>>();
    pairs.set(key, fields);
    return fields;
  };
  for (const [readerField, reads] of facts.reads) {
    for (const read of reads) {
      const [reader, source] = [formIdOf(readerField), formIdOf(read)];
      if (reader !== source) addTo(fieldsOf(reader, source), read, readerField);
    }
  }
  for (const { readerFormId, readerFieldId, fieldId } of codeReads) {
    const source = formIdOf(fieldId);
    if (readerFormId === source) continue;
    const fields = fieldsOf(readerFormId, source);
    if (!fields.has(fieldId)) fields.set(fieldId, new Set());
    if (readerFieldId) addTo(fields, fieldId, readerFieldId);
    inCode.add(`${readerFormId}|${fieldId}`);
  }
  for (const link of formLinks) {
    if (link.readerFormId === link.sourceFormId) continue;
    fieldsOf(link.readerFormId, link.sourceFormId);
    const key = `${link.readerFormId}|${link.sourceFormId}`;
    for (const readerFieldId of link.readerFieldIds ?? [])
      addTo(readerFieldsByPair, key, readerFieldId);
  }
  return sorted(pairs.keys()).map((key) =>
    formatEdge(key, pairs.get(key) as Map<string, Set<string>>, inCode, readerFieldsByPair),
  );
}

function buildFields(
  forms: FormInput[],
  facts: RunFacts,
  edges: FormEdge[],
  privateVerified?: PrivateVerifiedSummary,
): FieldNode[] {
  const feedsForms = new Map<string, Set<string>>();
  for (const edge of edges) {
    for (const field of edge.fields) addTo(feedsForms, field.fieldId, edge.reader);
  }
  return forms.flatMap((form) =>
    form.fields.map((field) => {
      const scenarios = sorted(facts.valuedIn.get(field.fieldId) ?? []);
      const privateCount = privateVerified?.fields[field.fieldId] ?? 0;
      const state = stateOf(field.kind, scenarios, privateCount, facts);
      const reason = field.kind === undefined ? NO_CODE_REASON : facts.reasons.get(field.fieldId);
      return {
        fieldId: field.fieldId,
        formId: form.formId,
        label: field.label,
        state,
        scenarios: scenarios.length + privateCount,
        ...(state === "unsupported" && reason ? { reason } : {}),
        reads: sorted(facts.reads.get(field.fieldId) ?? []),
        feeds: downstreamOf(field.fieldId, facts.readers).size,
        feedsForms: sorted(feedsForms.get(field.fieldId) ?? []),
      };
    }),
  );
}

/* A blank field names the form it waits for in its label or its reason. */
const blankText = (field: FieldNode): string => `${field.label} . ${field.reason ?? ""}`;

function withNeeds(fields: FieldNode[], missingForms: MissingFormInput[]): FieldNode[] {
  return fields.map((field) => {
    if (field.state !== "unsupported") return field;
    const text = blankText(field);
    const needsForms = missingForms
      .filter((form) => form.names.some((name) => namesForm(text, name)))
      .map((form) => form.formId);
    return needsForms.length === 0 ? field : { ...field, needsForms };
  });
}

function buildMissing(
  fields: FieldNode[],
  missingForms: MissingFormInput[],
  readers: Map<string, Set<string>>,
): MissingFormNode[] {
  const nodes = missingForms.map((form) => {
    const waiting = fields.filter((field) => field.needsForms?.includes(form.formId));
    const waitingIds = new Set(waiting.map((field) => field.fieldId));
    const fed = new Set(waiting.flatMap((field) => [...downstreamOf(field.fieldId, readers)]));
    return {
      formId: form.formId,
      displayName: form.displayName,
      about: form.about,
      jurisdiction: form.jurisdiction,
      section: form.section,
      tier1: form.tier1,
      waiting: sorted(waiting.map((field) => field.formId)).map((formId) => ({
        formId,
        fieldIds: waiting.filter((field) => field.formId === formId).map((field) => field.fieldId),
      })),
      waitingCount: waiting.length,
      feeds: [...fed].filter((fieldId) => !waitingIds.has(fieldId)).length,
    };
  });
  /* A tier 1 form stays in the graph when no blank field names it yet. */
  return nodes
    .filter((node) => node.waitingCount > 0 || node.tier1)
    .sort((left, right) => right.feeds - left.feeds || right.waitingCount - left.waitingCount);
}

/* "Schedule CA" is known when the engine has "Schedule CA (540)". */
function unclassifiedNames(fields: FieldNode[], input: GraphInput): FormGraph["unclassified"] {
  const known = [
    ...input.forms.map((form) => form.displayName),
    ...input.missingForms.flatMap((form) => form.names),
    ...input.otherNames,
  ];
  const isKnown = (name: string): boolean =>
    known.some((other) => other === name || other.startsWith(`${name} `));
  const counts = new Map<string, number>();
  for (const field of fields.filter((one) => one.state === "unsupported")) {
    for (const name of formNamesIn(blankText(field)).filter((one) => !isKnown(one))) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return sorted(counts.keys()).map((name) => ({ name, fields: counts.get(name) ?? 0 }));
}

function countStates(fields: FieldNode[]): StateCounts {
  const counts: StateCounts = { verified: 0, locked: 0, not_run: 0, unsupported: 0 };
  for (const field of fields) counts[field.state] += 1;
  return counts;
}

function buildForms(input: GraphInput, fields: FieldNode[], edges: FormEdge[]): FormNode[] {
  return input.forms.map((form) => {
    const own = fields.filter((field) => field.formId === form.formId);
    const privateScenarios = input.privateVerified?.forms[form.formId] ?? 0;
    return {
      formId: form.formId,
      displayName: form.displayName,
      jurisdiction: form.jurisdiction,
      section: form.section,
      rank: form.rank,
      tier1: form.tier1,
      scenarios: input.runs
        .filter((run) => run.formIds.includes(form.formId))
        .map((run) => run.name)
        .sort(),
      ...(privateScenarios > 0 ? { privateScenarios } : {}),
      fieldCount: own.length,
      states: countStates(own),
      reads: edges.filter((edge) => edge.reader === form.formId).map((edge) => edge.source),
      feeds: edges.filter((edge) => edge.source === form.formId).map((edge) => edge.reader),
    };
  });
}

/* A field in a loop reads itself through its own readers. Each loop is listed once. */
function findLoops(facts: RunFacts): string[][] {
  const loops = new Map<string, string[]>();
  for (const fieldId of facts.readers.keys()) {
    const downstream = downstreamOf(fieldId, facts.readers);
    if (![...(facts.reads.get(fieldId) ?? [])].some((read) => downstream.has(read))) continue;
    const all = sorted([
      fieldId,
      ...[...downstream].filter((other) => downstreamOf(other, facts.readers).has(fieldId)),
    ]);
    loops.set(all.join("|"), all);
  }
  return sorted(loops.keys()).map((key) => loops.get(key) as string[]);
}

/* One run at a time: two scenarios that take different paths do not make a loop together. */
function loopsOf(runs: ScenarioRun[]): string[][] {
  const loops = new Map<string, string[]>();
  for (const run of runs) {
    for (const loop of findLoops(collectRunFacts([run]))) loops.set(loop.join("|"), loop);
  }
  return sorted(loops.keys()).map((key) => loops.get(key) as string[]);
}

export function buildFormGraph(input: GraphInput): FormGraph {
  const facts = collectRunFacts(input.runs, input.privateVerified, input.codeReads);
  const edges = buildEdges(facts, input.codeReads, input.formLinks);
  const fields = withNeeds(
    buildFields(input.forms, facts, edges, input.privateVerified),
    input.missingForms,
  );
  return {
    scenarios: input.runs.length + (input.privateVerified?.scenarios ?? 0),
    forms: buildForms(input, fields, edges),
    edges,
    fields,
    missing: buildMissing(fields, input.missingForms, facts.readers),
    unclassified: unclassifiedNames(fields, input),
    loops: loopsOf(input.runs),
  };
}
