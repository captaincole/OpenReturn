/*
 * The form graph of the Reference Library: how the forms connect, and how many of their lines a
 * test return has checked. `npm run form-graph` makes the data.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  FIELD_STATES,
  jurisdictionGraph,
  jurisdictionsOf,
  loadFormGraph,
  STATE_LABELS,
  STATE_MEANINGS,
  totalStates,
  type ScreenForm,
  type ScreenGraph,
} from "../../core/formGraph";
import { MAX_WIDTH } from "../../core/formGraphLayout";
import { Drawing } from "./Drawing";
import { FormPage } from "./FormPage";
import { StateBar, StateDot } from "./states";

function Choice<T extends string>(props: {
  options: readonly (readonly [T, string])[];
  value: T;
  onPick: (value: T) => void;
}) {
  return (
    <div
      className="inline-flex rounded-lg border p-1 text-[13px]"
      style={{ background: "var(--bg-subtle)" }}
    >
      {props.options.map(([id, label]) => (
        <button
          key={id}
          onClick={() => props.onPick(id)}
          aria-pressed={props.value === id}
          className="rounded-md px-3 py-1 font-medium"
          style={{
            background: props.value === id ? "var(--bg-canvas)" : "transparent",
            color: props.value === id ? "var(--text-primary)" : "var(--text-secondary)",
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Totals({ forms, scenarios }: { forms: ScreenForm[]; scenarios: number }) {
  const states = totalStates(forms);
  const lines = forms.reduce((sum, form) => sum + form.fieldCount, 0);
  return (
    <div className="space-y-4 rounded-2xl border p-5" style={{ background: "var(--bg-panel)" }}>
      <div className="text-[14.5px]">
        <span className="font-semibold">{forms.length} forms</span> with{" "}
        <span className="font-semibold">{lines.toLocaleString("en-US")} lines and boxes</span>,
        checked with {scenarios} test returns
      </div>
      <StateBar states={states} />
      <div className="grid grid-cols-4 gap-4">
        {FIELD_STATES.map((state) => (
          <div key={state}>
            <div
              className="flex items-center gap-1.5 text-[12.5px]"
              style={{ color: "var(--text-secondary)" }}
            >
              <StateDot state={state} />
              {STATE_LABELS[state]}
            </div>
            <div className="mt-1 text-[22px] font-semibold tabular-nums">
              {states[state].toLocaleString("en-US")}
            </div>
            <div className="mt-0.5 text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
              {STATE_MEANINGS[state]}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* The width that the drawing may use: the lanes get more rows in a narrow window. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(MAX_WIDTH);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    /* Behind the page of a form the graph is hidden and has no width: it keeps the last one. */
    const measure = () => {
      if (element.clientWidth > 0) setWidth(element.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

function Graph(props: { graph: ScreenGraph; tabs: ReactNode; onOpenForm: (id: string) => void }) {
  const { graph } = props;
  const names = jurisdictionsOf(graph);
  const [jurisdiction, setJurisdiction] = useState(names[0]);
  const [forms, setForms] = useState<"all" | "tier1">("all");
  const { ref, width } = useWidth();
  const part = useMemo(
    () => jurisdictionGraph(graph, jurisdiction, forms === "tier1"),
    [graph, jurisdiction, forms],
  );
  return (
    <div className="mx-auto max-w-[1240px] space-y-5">
      {props.tabs}
      <Totals forms={graph.forms} scenarios={graph.scenarios} />
      <div className="flex flex-wrap items-center gap-3">
        <Choice
          options={names.map((name) => [name, name] as const)}
          value={jurisdiction}
          onPick={setJurisdiction}
        />
        <Choice
          options={
            [
              ["all", "All forms"],
              ["tier1", "Most needed forms"],
            ] as const
          }
          value={forms}
          onPick={setForms}
        />
        <span className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
          {part.forms.length} forms
        </span>
      </div>
      <div ref={ref}>
        <Drawing
          part={part}
          width={width}
          onOpenForm={props.onOpenForm}
          onOpenJurisdiction={setJurisdiction}
        />
      </div>
    </div>
  );
}

export function FormGraphView({ tabs }: { tabs: ReactNode }) {
  const [graph, setGraph] = useState<ScreenGraph | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openForm, setOpenForm] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const place = useRef(0);

  useEffect(() => {
    loadFormGraph().then(setGraph, (err: unknown) => setError(String(err)));
  }, []);
  /* Back from a form, the graph is where the person left it. */
  useLayoutEffect(() => {
    if (openForm === null && scroller.current) scroller.current.scrollTop = place.current;
  }, [openForm]);

  const form = graph?.forms.find((one) => one.formId === openForm);
  return (
    <>
      {graph && form && (
        <FormPage
          key={form.formId}
          graph={graph}
          form={form}
          onBack={() => setOpenForm(null)}
          onOpenForm={setOpenForm}
        />
      )}
      <div
        ref={scroller}
        className="h-full overflow-y-auto px-8 py-6"
        style={{ display: form ? "none" : undefined }}
      >
        {graph ? (
          <Graph
            graph={graph}
            tabs={tabs}
            onOpenForm={(formId) => {
              place.current = scroller.current?.scrollTop ?? 0;
              setOpenForm(formId);
            }}
          />
        ) : (
          <div className="mx-auto max-w-[1240px] space-y-5">
            {tabs}
            {error && <div style={{ color: "var(--danger-fg)" }}>{error}</div>}
          </div>
        )}
      </div>
    </>
  );
}
