/* Adds a file to the studied returns and reads it with the model, with words for each step. */
import { useState } from "react";
import { analyzeAsFiledReturn } from "../../core/documentAnalysis";
import type { DocumentShelf, ShelfDocument } from "../../core/documentShelf";
import type { ModelConfig } from "../../core/llm";
import type { DesktopKernel } from "../../kernel/types";
import { modelErrorText } from "../format";

export function useReturnReader(options: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  model: ModelConfig;
  refresh: () => Promise<void>;
  onAdded: (documentId: string) => void;
}) {
  const { kernel, shelf, model, refresh, onAdded } = options;
  const [working, setWorking] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const notAdded = (err: unknown) => setNotice(`The return was not added: ${modelErrorText(err)}`);

  async function read(document: ShelfDocument) {
    try {
      await analyzeAsFiledReturn({
        kernel,
        shelf,
        model,
        document,
        onStage: (stage) => setWorking(`Reading ${document.filename}: ${stage}`),
      });
    } catch (err) {
      setNotice(`${document.filename} was not read: ${modelErrorText(err)}`);
    } finally {
      setWorking(null);
    }
    await refresh();
  }

  async function addFile(filename: string, bytes: Uint8Array) {
    setNotice(null);
    try {
      setWorking(`Adding ${filename}`);
      const added = await shelf.addFile({ profile: "study", filename, bytes });
      await refresh();
      onAdded(added.document.id);
      if (added.duplicate) setWorking(null);
      else await read(added.document);
    } catch (err) {
      setWorking(null);
      notAdded(err);
    }
  }

  return { working, notice, read, addFile, notAdded };
}
