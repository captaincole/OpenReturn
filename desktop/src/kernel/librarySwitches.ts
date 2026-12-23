/*
 * The law libraries are optional, and a person can switch one off without
 * deleting its file. Every search goes through the kernel, so the switch is
 * here: a search of a library that is off finds nothing.
 */
import type { CorpusLibrary, DesktopKernel } from "./types";

export interface LibrarySwitches {
  off: Set<CorpusLibrary>;
}

export function withLibrarySwitches(
  kernel: DesktopKernel,
  switches: LibrarySwitches,
): DesktopKernel {
  return {
    ...kernel,
    corpus: {
      ...kernel.corpus,
      async search(args) {
        const library = args.library ?? "corpus";
        if (!switches.off.has(library)) return kernel.corpus.search(args);
        return {
          hits: [],
          elapsedMs: 0,
          ftsElapsedMs: 0,
          vectorElapsedMs: 0,
          scannedVectors: 0,
          library,
        };
      },
    },
  };
}
