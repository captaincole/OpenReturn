/*
 * The desktop runs Cade's own code (cade/src/mastra) in the WebView. A few of
 * Cade's modules reach Node (files, the Canon MCP client); the bundler swaps
 * each for a file in this folder with the same exports (see vite.config.ts),
 * and those files reach the kernel through here.
 */
import type { DesktopKernel } from "../kernel/types";

let kernel: DesktopKernel | null = null;

export function setHostKernel(next: DesktopKernel): void {
  kernel = next;
}

export function hostKernel(): DesktopKernel {
  if (!kernel) throw new Error("The desktop kernel is not ready: call setHostKernel() at startup.");
  return kernel;
}
