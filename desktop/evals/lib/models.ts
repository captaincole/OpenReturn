/*
 * The models that the eval commands can run, and how often. Local models vary from run to run, so a full
 * run reads each document five times. A cloud model runs twice there: a document it fails both times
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

/* The runs of each document in a full run. A short run reads each document once. */
const LOCAL_RUNS = 5;
const CLOUD_RUNS = 2;

/*
 * Each local model gets the same reasoning effort, so a score does not depend on a server's
 * default. Medium, not low: on a tax return accuracy counts more than speed.
 */
export const EVAL_REASONING = "medium";
export const REASONING_NOTE = `Local models run with reasoning effort \`${EVAL_REASONING}\`.`;

const GEMINI = "google/gemini-helium";
const HAIKU = "anthropic/claude-haiku-5-5";
/* What a short run uses when no model is named. */
const SHORT = new Set([GEMINI, "ollama/gemma4:31b"]);

// MLX-only tags (-mlx, -nvfp4) do not run on a CUDA machine; use the GGUF tags.
const ALL_MODELS: Omit<EvalModel, "runs" | "url">[] = [
  { label: "Gemini Helium", id: GEMINI },
  { label: "Haiku 5.5", id: HAIKU },
  /* On CUDA the plain tag `gemma4:31b` resolves to Q4_K_M. */
  { label: "Gemma 4 26b QAT (4090)", id: "ollama/gemma4:26b-a4b-it-qat" },
  { label: "Gemma 4 31b Q4_K_M (4090)", id: "ollama/gemma4:31b" },
  /* 37 GB: larger than the 4090's memory, so part of it runs from system memory. */
  { label: "Qwen 4 35b-a3b 128k (4090)", id: "ollama/qwen4:35b-a3b-128k" },
];

const isLocal = (id: string) => id.startsWith("ollama/");

/** The models to run: the named ones, or the usual ones. `ollamaUrl` is where the local ones are. */
export function modelsToRun(args: {
  full: boolean;
  ids: string[];
  runs?: number;
  ollamaUrl?: string;
}): EvalModel[] {
  const { full, ids, runs, ollamaUrl } = args;
  const unknown = ids.filter((id) => !ALL_MODELS.some((model) => model.id === id));
  if (unknown.length > 0) {
    const known = ALL_MODELS.map((model) => `  ${model.id}`).join("\n");
    throw new Error(`Unknown model: ${unknown.join(", ")}. Use one of:\n${known}`);
  }
  if (!ollamaUrl && ids.some(isLocal))
    throw new Error("Set EVAL_PC_OLLAMA_URL to the address of the Ollama server (…/v1).");
  return ALL_MODELS.filter((model) => {
    if (ids.length > 0) return ids.includes(model.id);
    return (full || SHORT.has(model.id)) && (!isLocal(model.id) || Boolean(ollamaUrl));
  }).map((model) =>
    isLocal(model.id)
      ? { ...model, url: ollamaUrl, runs: runs ?? (full ? LOCAL_RUNS : 1) }
      : { ...model, runs: runs ?? (full ? CLOUD_RUNS : 1) },
  );
}

const shortLabel = (label: string) => label.replace(/ \(4090\)$/, "");

export function forDisplay<R extends { model: string }>(models: EvalModel[], results: R[]) {
  return {
    models: models.map((model) => ({ ...model, label: shortLabel(model.label) })),
    results: results.map((result) => ({ ...result, model: shortLabel(result.model) })),
  };
}
