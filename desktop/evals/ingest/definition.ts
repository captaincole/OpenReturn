/* "How well Cade reads documents": W-2s, 1099s and other forms of made-up taxpayers. */
import type { EvalCase, EvalDefinition, EvalRow } from "../types";
import { evalFile } from "../types";
import { loadIngestCases, type IngestCase } from "./cases";
import { readDocument } from "./readDocument";
import type { IngestDetail } from "./reading";
import { scoreDoc } from "./score";

function rowOf(detail: IngestDetail): EvalRow {
  const { doc, type, run, score, error, replyText, toolCalls, latencyMs } = detail;
  const read = !error && toolCalls.length > 0;
  return {
    id: `${doc} ${run}`,
    name: `${type} · ${doc}${run > 1 ? ` · time ${run}` : ""}`,
    share: read ? score.score : null,
    seconds: latencyMs / 1000,
    wrong: read ? score.facts.flatMap((fact) => fact.fields.filter((field) => !field.ok)) : [],
    note: error ?? (read ? undefined : `He recorded nothing. He said: ${replyText}`),
    detail,
  };
}

const caseOf = (one: IngestCase, run: number): EvalCase => ({
  id: `${one.doc} ${run}`,
  name: `${one.type} · ${one.doc}`,
  async run({ kernel, model }) {
    const bytes = await evalFile(`scenarios/${one.path}`);
    if (!bytes) throw new Error(`${one.doc} is not in this checkout.`);
    const filename = one.doc.split("/").at(-1)!;
    const { facts, ...reading } = await readDocument({ kernel, model, filename, bytes });
    const score = scoreDoc(one.expected, facts);
    return rowOf({ ...reading, doc: one.doc, type: one.type, run, score });
  },
});

export const ingestEval: EvalDefinition = {
  id: "ingest",
  title: "Reading documents",
  about:
    "Cade gets a W-2, a 1099 or another form of a made-up taxpayer, and records what is on it. The score is the share of the printed values that he records correctly.",
  scopes: {
    short: "One document of each type: 23 documents, about 3 minutes",
    full: "Every document: 61 documents, about 8 minutes",
  },
  async load({ scope, filter, repeat }) {
    const cases = await loadIngestCases(scope, filter);
    return cases.flatMap((one) =>
      Array.from({ length: repeat }, (_, index) => caseOf(one, index + 1)),
    );
  },
};
