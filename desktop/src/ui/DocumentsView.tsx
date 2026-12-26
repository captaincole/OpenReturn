/*
 * The document shelf: add files or a whole folder, see what each file is, and
 * put the readings of a tax year into a return. A file is analyzed once; the
 * reading stays here for every return and estimate that needs it.
 */
import { useState } from "react";
import type { DocumentShelf, ShelfProfile, ShelfReading } from "../core/documentShelf";
import type { FilingRecord, FilingStore } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";
import { AddDocuments } from "./documents/AddDocuments";
import { addToReturn } from "./documents/addToReturn";
import { DocumentList } from "./documents/DocumentList";
import { DropArea } from "./documents/DropArea";
import {
  ModelNeeded,
  NotAnalyzed,
  Notice,
  ReturnOffer,
  WorkProgress,
} from "./documents/ShelfBanners";
import { returnOffers } from "./documents/shelfGroups";
import { useAddFiles } from "./documents/useAddFiles";
import { useAnalysis } from "./documents/useAnalysis";
import { useShelfContents } from "./documents/useShelfContents";

export function DocumentsView(props: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  store: FilingStore;
  profile: ShelfProfile;
  filings: FilingRecord[];
  model: ModelConfig;
  modelReady: boolean;
  onOpenSettings: () => void;
  /** After the shelf or a return changed: the app refreshes its counts and figures. */
  onChanged: (filingId?: string) => void;
}) {
  const { kernel, shelf, store, profile, filings, model, modelReady } = props;
  const { documents, readings, usesByFiling, factCounts, refresh } = useShelfContents(
    shelf,
    profile,
    filings,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const { working, setWorking, steps, startedAt, elapsed, analyzeAll } = useAnalysis({
    kernel,
    shelf,
    model,
    refresh,
    onChanged: () => props.onChanged(),
  });
  const { fileInput, folderInput, addFiles, pick } = useAddFiles({
    kernel,
    shelf,
    profile,
    setWorking,
    setNotice,
    onAdded: async (added) => {
      await refresh();
      props.onChanged();
      if (modelReady && added.length > 0) await analyzeAll(added);
    },
  });

  async function takeIntoReturn(filing: FilingRecord, toUse: ShelfReading[]) {
    setWorking(`Adding ${toUse.length} readings to ${filing.title}…`);
    const outcome = await addToReturn({ shelf, store, filing, readings: toUse, documents });
    setWorking(null);
    setNotice(outcome);
    await refresh();
    props.onChanged(filing.id);
  }

  const notAnalyzed = documents.filter(
    (document) => document.status === "new" || document.status === "failed",
  );
  const offers = returnOffers(filings, readings, usesByFiling);

  return (
    <DropArea onDragOver={setDragOver} onFiles={addFiles}>
      <div className="mx-auto max-w-[820px] space-y-5">
        <AddDocuments
          dragOver={dragOver}
          fileInput={fileInput}
          folderInput={folderInput}
          onPick={pick}
          onFiles={addFiles}
        />

        {working && (
          <WorkProgress working={working} steps={steps} startedAt={startedAt} elapsed={elapsed} />
        )}
        {notice && !working && <Notice text={notice} onClose={() => setNotice(null)} />}

        {!modelReady && documents.length > 0 && (
          <ModelNeeded onOpenSettings={props.onOpenSettings} />
        )}

        {modelReady && notAnalyzed.length > 0 && !working && (
          <NotAnalyzed count={notAnalyzed.length} onAnalyze={() => void analyzeAll(notAnalyzed)} />
        )}

        {offers.map(({ filing, toUse }) => (
          <ReturnOffer
            key={filing.id}
            filing={filing}
            toUse={toUse}
            disabled={working !== null}
            onTake={() => void takeIntoReturn(filing, toUse)}
          />
        ))}

        <DocumentList
          documents={documents}
          readings={readings}
          factCounts={factCounts}
          canAnalyze={modelReady && working === null}
          onAnalyze={(document) => void analyzeAll([document])}
          onRemove={(document) =>
            void shelf
              .remove(document)
              .then(refresh)
              .then(() => props.onChanged())
          }
        />
      </div>
    </DropArea>
  );
}
