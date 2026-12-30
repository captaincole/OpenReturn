/*
 * Runs each registered Federal (IRS) statute sweep (`<id>/sweep.ts` from
 * `irs/statutes.json`) across the TY 2025 OpenReturn scenarios, a few at a time.
 * All sweeps run, also after a failure, and each one's output is printed whole,
 * in order. The exit code is 1 when one fails.
 *
 * Flags:
 *   --statute=<id>  Run a single registered statute sweep (e.g. --statute=irc-164).
 *
 * SWEEP_WORKERS sets how many sweeps run in parallel (default: 4).
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { relative } from "node:path";
import { DEFAULT_DAFNY_ROOT, listStatutes } from "../scripts/statutes.mjs";

const workers = Number(process.env.SWEEP_WORKERS) || 4;
const statuteArg = process.argv.find((arg) => arg.startsWith("--statute="))?.split("=")[1] ?? null;
const statutes = listStatutes("irs", statuteArg, DEFAULT_DAFNY_ROOT);

interface Result {
  passed: boolean;
  output: string;
}

function runSweep(sweepFile: string): Promise<Result> {
  if (!existsSync(sweepFile)) {
    return Promise.resolve({
      passed: false,
      output: `Missing sweep file: ${relative(DEFAULT_DAFNY_ROOT, sweepFile)}`,
    });
  }
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    const child = spawn("npx", ["tsx", sweepFile]);
    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.on("error", (error) => resolve({ passed: false, output: String(error) }));
    child.on("close", (code) =>
      resolve({ passed: code === 0, output: Buffer.concat(chunks).toString("utf8") }),
    );
  });
}

const results = new Map<string, Result>();
const queue = [...statutes];

async function worker(): Promise<void> {
  for (let entry = queue.shift(); entry !== undefined; entry = queue.shift()) {
    results.set(entry.id, await runSweep(entry.sweepFile));
  }
}

async function main(): Promise<void> {
  if (statutes.length === 0) {
    console.error("No IRS statutes registered in formal/dafny/irs/statutes.json.");
    process.exit(1);
  }
  await Promise.all(Array.from({ length: Math.min(workers, statutes.length) }, worker));
  for (const entry of statutes) {
    process.stdout.write(
      `\n=== ${entry.id} (${entry.moduleName}) ===\n${results.get(entry.id)?.output ?? "did not run"}\n`,
    );
  }
  const failed = statutes.filter((entry) => results.get(entry.id)?.passed !== true);
  console.log(`\n${statutes.length - failed.length} of ${statutes.length} sweeps passed.`);
  if (failed.length > 0) {
    console.error(`Failed: ${failed.map((entry) => entry.id).join(", ")}`);
    process.exitCode = 1;
  }
}

void main();
