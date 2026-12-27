import type { ReactNode } from "react";

export function Notice(props: { children: ReactNode }) {
  return (
    <div
      className="rounded-xl border px-4 py-3 text-[13.5px] leading-relaxed"
      style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
    >
      {props.children}
    </div>
  );
}
