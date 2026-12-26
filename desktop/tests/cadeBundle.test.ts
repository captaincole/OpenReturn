/*
 * The files that the desktop puts in place of Cade's and Canon's, with the paths of this
 * system and with those of Windows. Vite's ids have forward slashes on both.
 */
import path, { posix, win32 } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

type Resolve = (source: string, importer?: string) => Promise<string | null>;

async function resolverOn(system: typeof path): Promise<Resolve> {
  vi.resetModules();
  vi.doMock("node:path", () => ({ ...system, default: system }));
  const { cadeBundlePlugin } = await import("../cadeBundle");
  const context = {
    resolve: (source: string, importer: string) =>
      Promise.resolve({ id: `${posix.join(posix.dirname(importer), source)}.ts` }),
  };
  const { resolveId } = cadeBundlePlugin();
  return (source, importer) =>
    (resolveId as unknown as Function).call(context, source, importer, {});
}

afterEach(() => vi.doUnmock("node:path"));

const systems: [string, typeof path][] = [["this system", path]];
if (path.sep === posix.sep) systems.push(["Windows", win32]);

describe.each(systems)("the desktop's bundle, on %s", (_, system) => {
  it("replaces Cade's file store, a Node module and the agent", async () => {
    const resolveId = await resolverOn(system);
    const repo = system.resolve(__dirname, "../..").replaceAll("\\", "/");
    const cade = `${repo}/cade/src/mastra`;
    expect(await resolveId("./blobStore", `${cade}/db/filings.ts`)).toBe(
      `${repo}/desktop/src/cadeHost/blobStore.ts`,
    );
    expect(await resolveId("node:fs", `${cade}/db/appDb.ts`)).toBe(
      `${repo}/desktop/src/shims/nodeFsStub.ts`,
    );
    expect(await resolveId("@mastra/core/agent", `${cade}/agents/cade.ts`)).toBe(
      `${repo}/desktop/src/shims/mastra/agent.ts`,
    );
    expect(await resolveId("./taxFacts", `${cade}/db/filings.ts`)).toBeNull();
    expect(await resolveId("node:fs", `${repo}/desktop/vite.config.ts`)).toBeNull();
  });
});
