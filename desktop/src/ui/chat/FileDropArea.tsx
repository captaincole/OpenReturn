/* The whole conversation takes a dropped file, and says so while one is over it. */
import { useState, type ReactNode } from "react";

function DropHint() {
  return (
    <div
      className="pointer-events-none absolute inset-4 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed"
      style={{
        borderColor: "var(--accent)",
        background: "color-mix(in srgb, var(--bg-canvas) 92%, transparent)",
      }}
    >
      <div className="text-[16px] font-medium" style={{ color: "var(--accent-fg)" }}>
        Drop W-2, 1099, or Form 1098 PDF to attach &amp; vault locally
      </div>
    </div>
  );
}

export function FileDropArea(props: { onFile: (file: File) => void; children: ReactNode }) {
  const [dragOver, setDragOver] = useState(false);
  return (
    <div
      className="relative flex h-full flex-col overflow-hidden"
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        const file = event.dataTransfer.files?.[0];
        if (file) props.onFile(file);
      }}
    >
      {dragOver && <DropHint />}
      {props.children}
    </div>
  );
}
