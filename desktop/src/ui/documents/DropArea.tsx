/* The whole Documents screen takes dropped files and folders. */
import type { ReactNode } from "react";
import { droppedFiles } from "./droppedFiles";

export function DropArea(props: {
  /** True while something is held over the screen. */
  onDragOver: (over: boolean) => void;
  onFiles: (files: File[]) => Promise<void>;
  children: ReactNode;
}) {
  return (
    <div
      className="h-full overflow-y-auto px-8 py-6"
      onDragOver={(event) => {
        event.preventDefault();
        props.onDragOver(true);
      }}
      onDragLeave={() => props.onDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        props.onDragOver(false);
        void droppedFiles(event.dataTransfer).then((files) => props.onFiles(files));
      }}
    >
      {props.children}
    </div>
  );
}
