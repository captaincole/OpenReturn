/*
 * The models an eval can run, and how often. Local models vary from run to run, so the full
 * tier runs them five times. A cloud model runs twice there: a document it fails both times
 * points at the system (a label, a tool, a prompt), not at chance.
 */
export interface EvalModel {
  /** The stored label keeps the machine tag: it keys merged runs. */
  label: string;
  /** provider/model, as the app's Settings name them. */
  id: string;
  /** The address of an Ollama server. */
  url?: string;
  runs: number;
}

/*
 * lite: one run of Haiku, and of the 31b when a second machine is set; the check after a
 *       change. full: every model; it takes hours, so its local models run on a second machine.
 */
export type Tier = "lite" | "full";

const LOCAL_RUNS: Record<Tier, number> = { lite: 1, full: 5 };
const CLOUD_RUNS: Record<Tier, number> = { lite: 1, full: 2 };

/*
 * Each local model gets the same reasoning effort, so a score does not depend on a server's
 * default. Medium, not low: on a tax return accuracy counts more than speed.
 */
export const EVAL_REASONING = "medium";
export const REASONING_NOTE = `Local models run with reasoning effort \`${EVAL_REASONING}\`.`;

const HAIKU = "anthropic/claude-haiku-5-5";
const LITE = new Set([HAIKU, "ollama/gemma4:31b"]);

// MLX-only tags (-mlx, -nvfp4) do not run on a CUDA machine; use the GGUF tags.
const ALL_MODELS: Omit<EvalModel, "runs" | "url">[] = [
  { label: "Haiku 5.5", id: HAIKU },
  /* On CUDA the plain tag `gemma4:31b` resolves to Q4_K_M. */
  { label: "Gemma 4 26b QAT (4090)", id: "ollama/gemma4:26b-a4b-it-qat" },
  { label: "Gemma 4 31b Q4_K_M (4090)", id: "ollama/gemma4:31b" },
  /* 37 GB: larger than the 4090's memory, so part of it runs from system memory. */
  { label: "Qwen 4 35b-a3b 128k (4090)", id: "ollama/qwen4:35b-a3b-128k" },
];

const isLocal = (id: string) => id.startsWith("ollama/");

/** The models to run: the named ones, or the tier's. `ollamaUrl` is where the local ones are. */
export function modelsToRun(args: {
  tier: Tier;
  ids: string[];
  runs?: number;
  ollamaUrl?: string;
}): EvalModel[] {
  const { tier, ids, runs, ollamaUrl } = args;
  const unknown = ids.filter((id) => !ALL_MODELS.some((model) => model.id === id));
  if (unknown.length > 0) {
    const known = ALL_MODELS.map((model) => `  ${model.id}`).join("\n");
    throw new Error(`Unknown model: ${unknown.join(", ")}. Use one of:\n${known}`);
  }
  if (!ollamaUrl && ids.some(isLocal))
    throw new Error("Set EVAL_PC_OLLAMA_URL to the address of the Ollama server (…/v1).");
  return ALL_MODELS.filter((model) => {
    if (ids.length > 0) return ids.includes(model.id);
    return (tier === "full" || LITE.has(model.id)) && (!isLocal(model.id) || Boolean(ollamaUrl));
  }).map((model) =>
    isLocal(model.id)
      ? { ...model, url: ollamaUrl, runs: runs ?? LOCAL_RUNS[tier] }
      : { ...model, runs: runs ?? CLOUD_RUNS[tier] },
  );
}

const shortLabel = (label: string) => label.replace(/ \(4090\)$/, "");

export function forDisplay<R extends { model: string }>(models: EvalModel[], results: R[]) {
  return {
    models: models.map((model) => ({ ...model, label: shortLabel(model.label) })),
    results: results.map((result) => ({ ...result, model: shortLabel(result.model) })),
  };
}
