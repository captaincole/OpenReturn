export function NoModelNotice(props: { onOpenSettings: () => void }) {
  return (
    <div
      className="flex items-center justify-between gap-4 border-b px-6 py-2.5 text-[13.5px]"
      style={{ background: "var(--warning-bg)" }}
    >
      <span>
        No model is connected, so Cade cannot answer. Everything recorded for this return is still
        here.
      </span>
      <button
        onClick={props.onOpenSettings}
        className="desktop-btn h-8 shrink-0 px-3 text-[12.5px]"
      >
        Connect a model
      </button>
    </div>
  );
}
