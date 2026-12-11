"use client";

import { useAppShell } from "@/components/AppShell";
import { startPriorYearIngest } from "@/lib/api";
import { briefValue, humanizeKey } from "@/lib/format";
import {
  stageLabel,
  type CarryforwardCandidate,
  type PriorYearIngestRun,
  type PriorYearWorkpaper,
} from "@/lib/priorYear";
import { uploadDocument } from "@/lib/uploads";
import { useEffect, useRef, useState, type RefObject } from "react";

const POLL_MS = 3000;

function dollars(value: number | null): string {
  if (value === null) return "—";
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

export function PriorYearCard() {
  const { state, refreshState, sendChat, cadeBusy, setMobilePane } = useAppShell();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const priorYear = state?.priorYear;
  const workpaper = priorYear?.workpaper ?? null;
  const latestRun = priorYear?.runs?.[0] ?? null;
  const isRunning = latestRun?.status === "running";

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => void refreshState(), POLL_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- poll only while a run is active
  }, [isRunning]);

  async function handleFileSelect(file: File) {
    setErrorMsg(null);
    setUploading(true);
    try {
      const uploaded = await uploadDocument(file);
      await startPriorYearIngest(uploaded.id);
      await refreshState();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleReviewWithCade() {
    setMobilePane("chat");
    void sendChat({
      text: "I uploaded my prior-year tax return and it finished processing — can you review the prior-year workpaper with me?",
    });
  }

  const statusText = isRunning
    ? "Reading…"
    : workpaper?.hasPriorYearReturn
      ? `${workpaper.returnYear ?? 2024} loaded`
      : "Optional";

  return (
    <section className="card">
      <div className="card-header">
        <span>Last year&apos;s return</span>
        <span className="tracking-normal text-ink-muted normal-case">{statusText}</span>
      </div>
      <div className="space-y-4 px-5 pt-1 pb-5">
        {isRunning && latestRun && <RunProgress run={latestRun} />}

        {!isRunning && latestRun?.status === "failed" && (
          <div className="rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
            Failed to read {latestRun.filename}: {latestRun.error ?? "unknown error"}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
            {errorMsg}
          </div>
        )}

        {workpaper?.hasPriorYearReturn ? (
          <WorkpaperSummary
            workpaper={workpaper}
            expanded={expanded}
            onToggle={() => setExpanded((prev) => !prev)}
          />
        ) : (
          !isRunning && (
            <p className="text-sm leading-relaxed text-ink-secondary">
              Upload your 2024 federal or California return PDF. We&apos;ll extract prior-year AGI,
              safe-harbor tax, carryovers, and recurring payers in the background without filling
              your chat.
            </p>
          )
        )}

        <CardActions
          fileInputRef={fileInputRef}
          hasReturn={Boolean(workpaper?.hasPriorYearReturn)}
          uploading={uploading}
          isRunning={isRunning}
          cadeBusy={cadeBusy}
          onSelect={(file) => void handleFileSelect(file)}
          onReview={handleReviewWithCade}
        />
      </div>
    </section>
  );
}

function CardActions({
  fileInputRef,
  hasReturn,
  uploading,
  isRunning,
  cadeBusy,
  onSelect,
  onReview,
}: {
  fileInputRef: RefObject<HTMLInputElement | null>;
  hasReturn: boolean;
  uploading: boolean;
  isRunning: boolean;
  cadeBusy: boolean;
  onSelect: (file: File) => void;
  onReview: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onSelect(file);
        }}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading || isRunning}
        className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:bg-bg-elevated disabled:text-ink-muted"
      >
        {uploading
          ? "Uploading…"
          : hasReturn
            ? "Upload another return PDF"
            : "Upload 2024 return PDF"}
      </button>
      {hasReturn && !isRunning && (
        <button
          type="button"
          onClick={onReview}
          disabled={cadeBusy}
          className="rounded-lg border border-border-strong px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-bg-elevated disabled:opacity-50"
        >
          Review with Cade
        </button>
      )}
    </div>
  );
}

function RunProgress({ run }: { run: PriorYearIngestRun }) {
  return (
    <div className="surface space-y-2 px-4 py-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-2 font-medium text-ink-primary">
          <span className="h-2 w-2 animate-pulse-soft rounded-full bg-accent" />
          {stageLabel(run)}
        </span>
        <span className="truncate text-ink-muted">{run.filename}</span>
      </div>
      {run.formsDetected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {run.formsDetected.map((form) => (
            <span
              key={form}
              className="rounded-md bg-bg-elevated px-2 py-0.5 text-[11px] text-ink-secondary"
            >
              {form}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function WorkpaperSummary({
  workpaper,
  expanded,
  onToggle,
}: {
  workpaper: PriorYearWorkpaper;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { headline, derivedFacts, carryforwardCandidates, warnings } = workpaper;
  const activeDerived = derivedFacts.filter((fact) => !fact.overriddenByCurrentYear);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Metric label="2024 AGI" value={dollars(headline.federalAgi)} />
        <Metric label="2024 Total Tax" value={dollars(headline.federalTotalTax)} />
        <Metric label="Applied to 2025" value={dollars(headline.federalOverpaymentApplied)} />
        <Metric
          label="2024 Deduction"
          value={
            headline.federalItemized === null
              ? "—"
              : headline.federalItemized
                ? "Itemized"
                : "Standard"
          }
        />
      </div>

      {headline.caAgi !== null && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Metric label="CA 2024 AGI" value={dollars(headline.caAgi)} />
          <Metric label="CA Total Tax" value={dollars(headline.caTotalTax)} />
          <Metric label="CA Applied to 2025" value={dollars(headline.caOverpaymentApplied)} />
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-lg border border-warn/30 bg-warn/10 px-3.5 py-2 text-xs text-warn">
          {warnings.map((warning, idx) => (
            <div key={idx}>{warning}</div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-ink-secondary">
        <span>
          {activeDerived.length} fact{activeDerived.length === 1 ? "" : "s"} feeding your 2025
          return
          {carryforwardCandidates.length > 0
            ? ` · ${carryforwardCandidates.length} carryforward check${carryforwardCandidates.length === 1 ? "" : "s"}`
            : ""}
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="font-medium text-accent hover:underline"
        >
          {expanded ? "Hide workpaper" : "Inspect workpaper"}
        </button>
      </div>

      {expanded && <WorkpaperDetails workpaper={workpaper} />}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface px-3 py-2">
      <div className="text-[11px] text-ink-muted">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-ink-primary tabular-nums">{value}</div>
    </div>
  );
}

function CandidateBadge({ status }: { status: CarryforwardCandidate["status"] }) {
  if (status === "matches_current") {
    return (
      <span className="bg-success/15 text-success rounded px-1.5 py-0.5 text-[10px] font-medium">
        Matches 2025
      </span>
    );
  }
  if (status === "changed_in_current") {
    return (
      <span className="rounded bg-warn/15 px-1.5 py-0.5 text-[10px] font-medium text-warn">
        Changed in 2025
      </span>
    );
  }
  return (
    <span className="rounded bg-bg-elevated px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
      Unconfirmed
    </span>
  );
}

function WorkpaperDetails({ workpaper }: { workpaper: PriorYearWorkpaper }) {
  const sources = workpaper.recurringSources;
  const sourceGroups: Array<[string, string[]]> = [
    ["Employers", sources?.employers ?? []],
    ["Interest payers", sources?.interestPayers ?? []],
    ["Dividend payers", sources?.dividendPayers ?? []],
    ["Brokers", sources?.brokers ?? []],
    ["Businesses", sources?.businesses ?? []],
    ["Rentals", sources?.rentalProperties ?? []],
    ["K-1 entities", sources?.k1Entities ?? []],
  ].filter((entry): entry is [string, string[]] => entry[1].length > 0);

  return (
    <div className="surface space-y-4 px-4 py-3 text-xs">
      {workpaper.derivedFacts.length > 0 && (
        <div>
          <div className="mb-1.5 font-medium text-ink-primary">Feeding 2025 automatically</div>
          <div className="space-y-1">
            {workpaper.derivedFacts.map((fact) => (
              <div key={fact.key} className="flex items-baseline justify-between gap-3">
                <span className="text-ink-secondary">{humanizeKey(fact.key)}</span>
                <span className="font-medium text-ink-primary tabular-nums">
                  {briefValue(fact.value)}
                  {fact.overriddenByCurrentYear ? " (2025 overrides)" : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {workpaper.carryforwardCandidates.length > 0 && (
        <div>
          <div className="mb-1.5 font-medium text-ink-primary">2024 → 2025 personal details</div>
          <div className="space-y-1.5">
            {workpaper.carryforwardCandidates.map((cand) => (
              <div key={cand.field} className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-ink-secondary">{cand.label}: </span>
                  <span className="text-ink-primary">{cand.priorValue}</span>
                  {cand.status === "changed_in_current" && cand.currentValue && (
                    <span className="text-ink-muted"> → 2025: {cand.currentValue}</span>
                  )}
                </div>
                <CandidateBadge status={cand.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {sourceGroups.length > 0 && (
        <div>
          <div className="mb-1.5 font-medium text-ink-primary">Recurring 2024 sources</div>
          <div className="space-y-1 text-ink-secondary">
            {sourceGroups.map(([label, items]) => (
              <div key={label}>
                <span className="text-ink-muted">{label}: </span>
                <span>{items.join(", ")}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
