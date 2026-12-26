/*
 * "Analyze a Return": add a filed 2024 or 2025 return, of anybody, see its picture and
 * ask Cade about it. A studied return is kept apart from the person's own taxes until
 * they say it is their own.
 */
import { useRef, useState } from "react";
import type { DocumentShelf, ShelfDocument, ShelfProfile } from "../core/documentShelf";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";
import { ReturnScreen } from "./analyze/ReturnScreen";
import { StartScreen } from "./analyze/StartScreen";
import { useReturnReader } from "./analyze/useReturnReader";
import { useStudiedReturns } from "./analyze/useStudiedReturns";
import { useStudyChat } from "./analyze/useStudyChat";

export function AnalyzeView(props: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  model: ModelConfig;
  modelReady: boolean;
  /** Where a return goes when the person says it is their own. */
  ownProfile: ShelfProfile;
  onOpenSettings: () => void;
  /** A return moved to the person's own documents. */
  onMovedToOwn: () => void;
}) {
  const { kernel, shelf, model, modelReady } = props;
  const [openId, setOpenId] = useState<string | null>(null);
  const { documents, stateOf, refresh } = useStudiedReturns(shelf);
  const chat = useStudyChat(kernel, model, openId);
  const reader = useReturnReader({ kernel, shelf, model, refresh, onAdded: setOpenId });
  const fileInput = useRef<HTMLInputElement>(null);
  const open = documents.find((document) => document.id === openId) ?? null;

  const addFromPage = (file: File) =>
    void file.arrayBuffer().then((buffer) => reader.addFile(file.name, new Uint8Array(buffer)));

  async function pick() {
    const pickFiles = kernel.blobs.pickFiles;
    if (!pickFiles) {
      fileInput.current?.click();
      return;
    }
    try {
      const picked = await pickFiles({ folder: false, extensions: ["pdf"] });
      const first = picked?.files[0];
      if (first) await reader.addFile(first.name, first.bytes);
    } catch (err) {
      reader.notAdded(err);
    }
  }

  async function markOwn(document: ShelfDocument) {
    await chat.clear(document.id);
    await shelf.setProfile(document.id, props.ownProfile);
    setOpenId(null);
    await refresh();
    props.onMovedToOwn();
  }

  async function remove(document: ShelfDocument) {
    await chat.clear(document.id);
    await shelf.remove(document);
    setOpenId(null);
    await refresh();
  }

  return (
    <div className="h-full overflow-y-auto">
      {open ? (
        <ReturnScreen
          key={open.id}
          document={open}
          state={stateOf(open)}
          working={reader.working}
          modelReady={modelReady}
          messages={chat.messages}
          answering={chat.answering}
          error={chat.error}
          onBack={() => setOpenId(null)}
          onReadAgain={() => void reader.read(open)}
          onMarkOwn={() => void markOwn(open)}
          onRemove={() => void remove(open)}
          onAsk={(question) => void chat.ask(open.id, stateOf(open), question)}
        />
      ) : (
        <StartScreen
          documents={documents}
          stateOf={stateOf}
          modelReady={modelReady}
          working={reader.working}
          notice={reader.notice}
          onAdd={() => void pick()}
          onDropFile={addFromPage}
          onOpen={setOpenId}
          onOpenSettings={props.onOpenSettings}
        />
      )}
      <input
        ref={fileInput}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) addFromPage(file);
        }}
      />
    </div>
  );
}
