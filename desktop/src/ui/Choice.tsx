/* A row of choices, one of them picked: the tabs of a screen, or a switch on it. */
export function Choice<T extends string>(props: {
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
          type="button"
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
