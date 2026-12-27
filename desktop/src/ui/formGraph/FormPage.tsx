/* One form of the graph: the forms it reads and feeds, and the state of each of its lines. */
import { useState } from "react";
import {
  STATE_LABELS,
  type ScreenField,
  type ScreenForm,
  type ScreenGraph,
} from "../../core/formGraph";
import { StateBar, StateCountsLine, StateDot } from "./states";

const HEADING = "text-[12.5px] font-semibold uppercase tracking-wider";
const TERTIARY = { color: "var(--text-tertiary)" };

function FormChips(props: {
  title: string;
  graph: ScreenGraph;
  chips: [formId: string, fields: number][];
  onOpenForm: (formId: string) => void;
}) {
  const nameOf = new Map(props.graph.forms.map((form) => [form.formId, form.displayName]));
  return (
    <div>
      <h2 className={HEADING} style={TERTIARY}>
        {props.title}
      </h2>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {props.chips.length === 0 && (
          <span className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
            No form
          </span>
        )}
        {props.chips.map(([formId, fields]) => (
          <button
            key={formId}
            onClick={() => props.onOpenForm(formId)}
            className="inline-flex items-baseline gap-1.5 rounded-lg border px-2.5 py-1 text-[13px] hover:bg-[var(--bg-hover)]"
          >
            {nameOf.get(formId) ?? formId}
            {fields > 0 && (
              <span className="text-[11.5px] tabular-nums" style={TERTIARY}>
                {fields}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function FieldTable({ fields }: { fields: ScreenField[] }) {
  return (
    <table className="w-full text-left text-[13.5px]">
      <thead className="text-[12px]" style={TERTIARY}>
        <tr className="border-b">
          <th className="px-4 py-2 font-medium">Line</th>
          <th className="px-4 py-2 font-medium">State</th>
          <th className="px-4 py-2 text-right font-medium whitespace-nowrap">Lines it feeds</th>
        </tr>
      </thead>
      <tbody>
        {fields.map(([id, label, state, feeds, reason]) => (
          <tr key={id} className="border-b align-top last:border-b-0">
            <td className="px-4 py-2">
              {label}
              <div className="font-mono text-[11.5px]" style={TERTIARY}>
                {id}
              </div>
              {reason && <div style={{ color: "var(--text-secondary)" }}>{reason}</div>}
            </td>
            <td className="px-4 py-2 whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5">
                <StateDot state={state} />
                {STATE_LABELS[state]}
              </span>
            </td>
            <td className="px-4 py-2 text-right tabular-nums">{feeds}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FormPage(props: {
  graph: ScreenGraph;
  form: ScreenForm;
  onBack: () => void;
  onOpenForm: (formId: string) => void;
}) {
  const { graph, form, onOpenForm } = props;
  const [showVerified, setShowVerified] = useState(false);
  const byFeeds = [...graph.fields[form.formId]].sort((left, right) => right[3] - left[3]);
  const open = byFeeds.filter(([, , state]) => state !== "verified");
  const shown = showVerified ? byFeeds : open;
  const reads = graph.links.flatMap(([source, reader, fields]): [string, number][] =>
    reader === form.formId ? [[source, fields]] : [],
  );
  const feeds = graph.links.flatMap(([source, reader, fields]): [string, number][] =>
    source === form.formId ? [[reader, fields]] : [],
  );
  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="mx-auto max-w-[900px] space-y-7">
        <div>
          <button
            onClick={props.onBack}
            className="text-[13.5px] hover:underline"
            style={{ color: "var(--text-secondary)" }}
          >
            ← All forms
          </button>
          <h1 className="mt-2 text-[24px] font-semibold tracking-tight">{form.displayName}</h1>
          <div className="mt-0.5 text-[13px]" style={TERTIARY}>
            {form.jurisdiction} · {form.fieldCount} lines · in {form.scenarios} test returns
          </div>
        </div>
        <div className="space-y-2.5 text-[13.5px]">
          <StateBar states={form.states} />
          <StateCountsLine states={form.states} />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <FormChips title="Reads" graph={graph} chips={reads} onOpenForm={onOpenForm} />
          <FormChips title="Feeds" graph={graph} chips={feeds} onOpenForm={onOpenForm} />
        </div>
        <section>
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <h2 className={HEADING} style={TERTIARY}>
              {showVerified ? "All lines" : "Lines not verified yet"} · {shown.length}
            </h2>
            <button
              onClick={() => setShowVerified(!showVerified)}
              className="text-[13px] font-medium hover:underline"
              style={{ color: "var(--accent-fg)" }}
            >
              {showVerified ? "Only the lines not verified" : `Show all ${form.fieldCount} lines`}
            </button>
          </div>
          <div className="overflow-hidden rounded-xl border">
            {shown.length > 0 ? (
              <FieldTable fields={shown} />
            ) : (
              <div className="px-4 py-5 text-[14px]">Every line of this form is verified.</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
