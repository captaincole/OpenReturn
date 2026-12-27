/*
 * Every model transport used by the page. Adding a sender needs a decision about
 * local reading and a test at that sender, even if it uses no tax data.
 */
import { expect, it } from "vitest";

it("accounts for streamed calls, structured calls, embeddings and the empty model-list request", () => {
  const sources = import.meta.glob<string>(["../src/**/*.{ts,tsx}", "../evals/**/*.ts"], {
    query: "?raw",
    import: "default",
    eager: true,
  });
  const senders = Object.entries(sources).flatMap(([file, source]) =>
    Array.from(
      source.matchAll(/\.(streamRequest|jsonRequest)\s*\(/g),
      ([, call]) => file + " " + call,
    ),
  );
  expect(senders.sort()).toEqual([
    "../src/canonHost/index.ts jsonRequest",
    "../src/core/askStructured.ts jsonRequest",
    "../src/core/llmClaude.ts streamRequest",
    "../src/core/llmOpenAi.ts streamRequest",
    "../src/core/trace.ts jsonRequest",
    "../src/core/trace.ts streamRequest",
    "../src/ui/modelSettings/useServerTest.ts jsonRequest",
  ]);
  const list = sources["../src/ui/modelSettings/useServerTest.ts"]
    .split("kernel.llm.jsonRequest(")[1]
    .split("});")[0];
  expect(list).toContain("/models");
  expect(list).toContain('method: "GET"');
  expect(list).toContain('body: ""');
});
