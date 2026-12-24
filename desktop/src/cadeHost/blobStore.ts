/*
 * Replaces cade/src/mastra/db/blobStore.ts in the desktop bundle: the same
 * exports, over the kernel's document folder instead of node:fs.
 * cadeHost.test.ts checks that the exports match Cade's.
 */
import { hostKernel } from "./host";

export function documentsRoot(): string {
  return "documents";
}

export async function writeBlob(storagePath: string, bytes: Uint8Array): Promise<void> {
  await hostKernel().blobs.saveBlob(storagePath, bytes);
}

export async function readBlob(storagePath: string): Promise<Uint8Array> {
  return hostKernel().blobs.readBlob(storagePath);
}

export async function deleteBlob(storagePath: string): Promise<void> {
  await hostKernel()
    .blobs.deleteBlob(storagePath)
    .catch(() => {});
}

export async function deleteFilingBlobs(filingId: string): Promise<void> {
  await hostKernel().blobs.deleteBlob(filingId);
}
