/*
 * The page that every tab of the library is drawn in. The tabs stay in one place when the open tab
 * changes: each has the same width, and the room of the scrollbar is kept when a page is short.
 */
import type { ReactNode, Ref } from "react";

export function LibraryFrame(props: {
  tabs: ReactNode;
  /** What stands at the right of the tabs. */
  beside?: ReactNode;
  scroller?: Ref<HTMLDivElement>;
  hidden?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      ref={props.scroller}
      className="h-full overflow-y-auto px-8 py-6"
      style={{ scrollbarGutter: "stable", display: props.hidden ? "none" : undefined }}
    >
      <div className="mx-auto max-w-[1240px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {props.tabs}
          {props.beside}
        </div>
        {props.children}
      </div>
    </div>
  );
}
