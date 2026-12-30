/* A citation: a button that opens the law at the quoted passage, or plain text for the other texts. */
import type { ReactNode } from "react";
import { isLawBlockId } from "../viewModels/lawCitation";

export function LawCitation(props: {
  blockId: string;
  children: ReactNode;
  onOpen: (blockId: string) => void;
}) {
  const { blockId, children, onOpen } = props;
  if (!isLawBlockId(blockId)) return children;
  return (
    <button
      onClick={() => onOpen(blockId)}
      title="Read it in the law"
      className="text-left underline decoration-dotted underline-offset-3 hover:decoration-solid"
    >
      {children}
    </button>
  );
}
