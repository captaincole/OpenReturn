/* Puts chosen files on the shelf, from a picker or from a drop on the screen. */
import { useEffect, useRef } from "react";
import {
  isReadableFile,
  READABLE_EXTENSIONS,
  type DocumentShelf,
  type ShelfDocument,
  type ShelfProfile,
} from "../../core/documentShelf";
import type { DesktopKernel } from "../../kernel/types";

async function storeFiles(args: {
  shelf: DocumentShelf;
  profile: ShelfProfile;
  files: File[];
  onFile: (words: string) => void;
}): Promise<{ added: ShelfDocument[]; duplicates: number }> {
  const { shelf, profile, files } = args;
  const added: ShelfDocument[] = [];
  let duplicates = 0;
  for (const [index, file] of files.entries()) {
    args.onFile(`Adding ${index + 1} of ${files.length}: ${file.name}`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await shelf.addFile({ profile, filename: file.name, bytes });
    if (result.duplicate) duplicates += 1;
    else added.push(result.document);
  }
  return { added, duplicates };
}

function resultText(added: number, duplicates: number, skipped: number): string {
  const parts = [`${added} added`];
  if (duplicates > 0) parts.push(`${duplicates} already here`);
  if (skipped > 0) parts.push(`${skipped} skipped (not a PDF or a picture)`);
  return parts.join(" · ");
}

export function useAddFiles(args: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  profile: ShelfProfile;
  setWorking: (words: string | null) => void;
  setNotice: (words: string) => void;
  /** After the files are on the shelf. */
  onAdded: (added: ShelfDocument[]) => Promise<void>;
}) {
  const { kernel, shelf, profile, setWorking, setNotice } = args;
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  /* A folder picker is a file input with this attribute; React has no prop for it. */
  useEffect(() => {
    folderInput.current?.setAttribute("webkitdirectory", "");
  }, []);

  async function addFiles(files: File[], alreadySkipped = 0) {
    const readable = files.filter((file) => isReadableFile(file.name));
    const skipped = alreadySkipped + files.length - readable.length;
    const { added, duplicates } = await storeFiles({
      shelf,
      profile,
      files: readable,
      onFile: setWorking,
    });
    setWorking(null);
    setNotice(resultText(added.length, duplicates, skipped));
    await args.onAdded(added);
  }

  /*
   * The computer's own file dialog, where the kernel has one. A file input needs the web
   * view to open the dialog, and the e2e test plugin takes that handler away.
   */
  async function pick(folder: boolean) {
    const pickFiles = kernel.blobs.pickFiles;
    if (!pickFiles) {
      (folder ? folderInput : fileInput).current?.click();
      return;
    }
    try {
      const picked = await pickFiles({ folder, extensions: READABLE_EXTENSIONS });
      if (picked === null) return;
      const files = picked.files.map((file) => new File([file.bytes as BlobPart], file.name));
      await addFiles(files, picked.skipped);
    } catch (err) {
      setWorking(null);
      setNotice(`The files were not added: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { fileInput, folderInput, addFiles, pick };
}
