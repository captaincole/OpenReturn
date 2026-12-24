import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

/*
 * The process that reads files loads readerProcess.ts and what this imports. A bundler puts a
 * module that both sides import into the server's own file, and the process would then load the
 * server: listen on its port and open its databases.
 */

const SOURCE = path.resolve(__dirname, "../../../../src/mastra");

/* The modules that one loads at its start: not what it names in an import() or as a type. */
function loadedBy(module: string, all = new Set<string>()): Set<string> {
  if (all.has(module)) return all;
  all.add(module);
  const text = readFileSync(module, "utf8");
  for (const [, clause, from] of text.matchAll(
    /^(?:import|export)\s([^;]*?)from "(\.[^"]+)";/gms,
  )) {
    const names = /\{([^}]*)\}/
      .exec(clause)?.[1]
      .split(",")
      .map((name) => name.trim());
    if (/^type\b/.test(clause) || names?.every((name) => !name || name.startsWith("type ")))
      continue;
    const file = path.resolve(path.dirname(module), from);
    loadedBy([`${file}.ts`, path.join(file, "index.ts")].find(existsSync)!, all);
  }
  return all;
}

it("shares no module with the server", () => {
  const [server, reader] = ["index.ts", "documents/readerProcess.ts"].map((file) =>
    loadedBy(path.join(SOURCE, file)),
  );
  expect(server).toContain(path.join(SOURCE, "documents/reader.ts"));
  expect(reader).toContain(path.join(SOURCE, "documents/pdf.ts"));
  expect([...reader].filter((module) => server.has(module))).toEqual([]);
});
