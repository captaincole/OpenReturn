/* The work in progress on the shelf, and the analysis of files one after another. */
import { useEffect, useState } from "react";
import { analyzeDocument } from "../../core/documentAnalysis";
import type { DocumentShelf, ShelfDocument } from "../../core/documentShelf";
import type { ModelConfig } from "../../core/llm";
import type { DesktopKernel } from "../../kernel/types";
import { modelErrorText } from "../format";

/* Seconds since the current analysis began, so a long model call does not look stuck. */
function useElapsed(startedAt: number | null): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (startedAt === null) {
      setElapsed(0);
      return;
    }
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);
  return elapsed;
}

export function useAnalysis(args: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  model: ModelConfig;
  refresh: () => Promise<void>;
  setNotice: (words: string) => void;
  onChanged: () => void;
}) {
  const { kernel, shelf, model, refresh, onChanged } = args;
  /* Words for the work that goes on now: adding, analyzing or recording. Null when idle. */
  const [working, setWorking] = useState<string | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const elapsed = useElapsed(startedAt);

  async function analyzeAll(targets: ShelfDocument[]) {
    try {
      for (const [index, document] of targets.entries()) {
        setWorking(`Analyzing ${index + 1} of ${targets.length}: ${document.filename}`);
        setSteps([]);
        setStartedAt(Date.now());
        await analyzeDocument({
          kernel,
          shelf,
          model,
          document,
          onStage: (stage) => {
            setSteps((prev) => [...prev, stage]);
            /* The first step clears the row's earlier result. */
            void refresh();
          },
        });
        await refresh();
      }
    } catch (err) {
      args.setNotice(`The analysis stopped: ${modelErrorText(err)}`);
    } finally {
      setWorking(null);
      setSteps([]);
      setStartedAt(null);
    }
    onChanged();
  }

  return { working, setWorking, steps, startedAt, elapsed, analyzeAll };
}
