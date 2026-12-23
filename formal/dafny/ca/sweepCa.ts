/*
 * Runs each California (FTB) Dafny sweep in `sweeps/` across the TY 2025 OpenReturn
 * scenarios, a few at a time. All sweeps run, also after a failure, and each one's
 * output is printed whole, in order. The exit code is 1 when one fails.
 * SWEEP_WORKERS sets how many run at a time.
 */

import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const workers = Number(process.env.SWEEP_WORKERS) || 4;
const sweepsDir = join(dirname(fileURLToPath(import.meta.url)), "sweeps");
const scripts = readdirSync(sweepsDir)
  .filter((name) => /^sweep.*\.ts$/.test(name))
  .sort();

interface Result {
  passed: boolean;
  output: string;
}

function runSweep(name: string): Promise<Result> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    const child = spawn("npx", ["tsx", join(sweepsDir, name)]);
    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.on("error", (error) => resolve({ passed: false, output: String(error) }));
    child.on("close", (code) =>
      resolve({ passed: code === 0, output: Buffer.concat(chunks).toString("utf8") }),
    );
  });
}

const results = new Map<string, Result>();
const queue = [...scripts];

async function worker(): Promise<void> {
  for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
    results.set(name, await runSweep(name));
  }
}

async function main(): Promise<void> {
  await Promise.all(Array.from({ length: workers }, worker));
  for (const name of scripts) {
    process.stdout.write(`\n=== ${name} ===\n${results.get(name)?.output ?? "did not run"}\n`);
  }
  const failed = scripts.filter((name) => results.get(name)?.passed !== true);
  console.log(`\n${scripts.length - failed.length} of ${scripts.length} sweeps passed.`);
  if (failed.length > 0) {
    console.error(`Failed: ${failed.join(", ")}`);
    process.exitCode = 1;
  }
}

void main();
