/* A dropped folder arrives as a tree of entries; this walks it to its files. */
interface DroppedEntry {
  isFile: boolean;
  isDirectory: boolean;
  file?: (done: (file: File) => void, failed: (err: unknown) => void) => void;
  createReader?: () => {
    readEntries: (done: (entries: DroppedEntry[]) => void, failed: (err: unknown) => void) => void;
  };
}

async function filesUnder(entry: DroppedEntry): Promise<File[]> {
  if (entry.isFile && entry.file) {
    const read = entry.file.bind(entry);
    return [await new Promise<File>((done, failed) => read(done, failed))];
  }
  if (!entry.isDirectory || !entry.createReader) return [];
  const reader = entry.createReader();
  const found: File[] = [];
  /* A folder reader gives its entries in batches; an empty batch ends it. */
  for (;;) {
    const batch = await new Promise<DroppedEntry[]>((done, failed) =>
      reader.readEntries(done, failed),
    );
    if (batch.length === 0) return found;
    for (const child of batch) found.push(...(await filesUnder(child)));
  }
}

export async function droppedFiles(transfer: DataTransfer): Promise<File[]> {
  const entries = Array.from(transfer.items)
    .map((item) => item.webkitGetAsEntry() as unknown as DroppedEntry | null)
    .filter((entry): entry is DroppedEntry => entry !== null);
  if (entries.length === 0) return Array.from(transfer.files);
  const groups = await Promise.all(entries.map(filesUnder));
  return groups.flat();
}
