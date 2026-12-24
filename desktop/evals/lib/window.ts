/* What an eval does with the test window: a model of its own, and work that takes minutes. */
import { browser } from "@wdio/globals";
import { invoke } from "../../e2e/support/app.ts";
import { EVAL_REASONING, type EvalModel } from "./models.ts";

const write = (sql: string, params: string[]) => invoke("db_execute", { sql, params });
const saveServer = (url: string) =>
  write("INSERT OR REPLACE INTO desktop_settings (key, value) VALUES ('ollamaUrl', ?)", [url]);

/** The model as the app's model client takes it. */
export function configOf(model: EvalModel) {
  const [provider, ...name] = model.id.split("/");
  const shared = { provider, model: name.join("/") };
  return model.url ? { ...shared, baseUrl: model.url, reasoningEffort: EVAL_REASONING } : shared;
}

/** Makes sure the window can reach the model. Gives a function that puts the settings back. */
export async function connect(model: EvalModel): Promise<() => Promise<void>> {
  if (!model.url) {
    const provider = model.id.split("/")[0];
    if ((await invoke<string>("keychain_key_source", { provider })) === "none")
      throw new Error(
        `No ${provider} key. Start the window with one (see desktop/evals/README.md).`,
      );
    return async () => undefined;
  }
  /* The Rust side sends a model request only to an address that Settings holds. */
  const [saved] = await invoke<{ value: string }[]>("db_query", {
    sql: "SELECT value FROM desktop_settings WHERE key = 'ollamaUrl'",
    params: [],
  });
  await saveServer(model.url);
  return async () => {
    if (saved) await saveServer(saved.value);
  };
}

type State = { result?: unknown; broken?: string };

/** Runs a function of a module in the page. The page works on its own; the test only asks. */
export async function runInPage<Result>(args: {
  /** The module's path from desktop/, as the dev server serves it. */
  module: string;
  name: string;
  input: unknown;
  /** Names the work in an error. */
  what: string;
  timeoutMs: number;
}): Promise<Result> {
  await browser.execute(
    (modulePath, name, input) => {
      const state: { result?: unknown; broken?: string } = {};
      Object.assign(window, { evalState: state });
      void (async () => {
        const found = (await import(modulePath)) as Record<string, (one: unknown) => unknown>;
        state.result = await found[name](input);
      })().catch((err: unknown) => {
        state.broken = String(err);
      });
    },
    args.module,
    args.name,
    args.input,
  );
  let state: State = {};
  await browser.waitUntil(
    async () => {
      state = await browser.execute(() => (window as unknown as { evalState: State }).evalState);
      return state?.result !== undefined || state?.broken !== undefined;
    },
    {
      timeout: args.timeoutMs,
      interval: 500,
      timeoutMsg: `${args.what}: no answer in time`,
    },
  );
  if (state.broken !== undefined) throw new Error(`${args.what}: ${state.broken}`);
  return state.result as Result;
}
