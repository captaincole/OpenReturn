"use client";

import { useAppShell } from "@/components/AppShell";
import type { FormSummary } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  computeStatus,
  mergeFormsAndDrafts,
  type DraftsResponse,
  type FormItem,
  type FormStatus,
} from "@/lib/formsList";
import { useEffect, useMemo, useState } from "react";

const NO_DRAFTS: DraftsResponse = { drafts: [], inputsChangedAt: null };

export function FormsSection() {
  const { state, resetTick, turnTick } = useAppShell();
  const [drafts, setDrafts] = useState<DraftsResponse>(NO_DRAFTS);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/drafts", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as DraftsResponse;
      })
      .then((body) => {
        if (!cancelled) setDrafts(body);
      })
      .catch((err) => {
        console.warn("[forms] drafts fetch failed:", err);
        if (!cancelled) setDrafts(NO_DRAFTS);
      });
    return () => {
      cancelled = true;
    };
  }, [resetTick, turnTick]);

  const items = useMemo(
    () => mergeFormsAndDrafts(state?.forms ?? [], drafts.drafts),
    [state?.forms, drafts.drafts],
  );

  return (
    <section aria-labelledby="forms-heading">
      <div className="mb-5 flex items-baseline justify-between">
        <div>
          <h2 id="forms-heading" className="font-serif text-2xl text-ink-primary">
            Tax forms
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Everything Cade is preparing for your 2025 return. Cade makes the PDFs when the return
            is ready.
          </p>
        </div>
        <span className="text-[11px] tracking-wider text-ink-muted uppercase">
          {items.length} {items.length === 1 ? "form" : "forms"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="card px-6 py-8 text-center">
          <div className="text-sm text-ink-muted">No forms yet.</div>
          <div className="mt-1 text-xs text-ink-faint">
            They appear here as Cade captures facts and packages the return.
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <FormRow key={item.key} item={item} inputsChangedAt={drafts.inputsChangedAt} />
          ))}
        </div>
      )}
    </section>
  );
}

function FormRow({ item, inputsChangedAt }: { item: FormItem; inputsChangedAt: string | null }) {
  const status = computeStatus(item, inputsChangedAt);
  const fill = item.form ? computeFill(item.form) : null;
  const draftHref = item.draft ? `/documents/${item.draft.id}` : null;
  const draftDownloadHref = draftHref ? `${draftHref}?download=1` : null;

  return (
    <div className="card flex items-center gap-4 px-5 py-4">
      <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded border border-border-subtle bg-bg-elevated font-mono text-[10px] text-ink-muted">
        {draftHref ? (item.draft!.mime_type?.includes("json") ? "JSON" : "PDF") : "—"}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-medium text-ink-primary">{item.label}</span>
          <StatusPill status={status} />
        </div>
        {item.description && (
          <div className="mt-0.5 truncate text-[12px] text-ink-secondary">{item.description}</div>
        )}
        {item.draft && STALE_NOTES[status] && (
          <div className="mt-0.5 text-[12px] text-warn">{STALE_NOTES[status]}</div>
        )}
        {fill && (status === "drafting" || status === "not_started") && (
          <div className="mt-2 flex items-center gap-2.5">
            <div className="h-1 max-w-[180px] flex-1 overflow-hidden rounded-full bg-bg-elevated">
              <div
                className={cn(
                  "h-full transition-all duration-500",
                  fill.pct === 100 ? "bg-ok" : fill.pct > 0 ? "bg-accent" : "bg-transparent",
                )}
                style={{ width: `${fill.pct}%` }}
              />
            </div>
            <span className="text-[11px] text-ink-muted tabular-nums">
              {fill.filled} / {fill.total}
            </span>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {draftHref ? (
          <>
            <a
              href={draftHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-border-subtle px-3 py-1.5 text-xs text-ink-secondary transition-colors hover:border-border-strong hover:text-ink-primary"
            >
              Open
            </a>
            <a
              href={draftDownloadHref!}
              className="rounded-md border border-border-subtle px-3 py-1.5 text-xs text-ink-secondary transition-colors hover:border-border-strong hover:text-ink-primary"
            >
              Download
            </a>
          </>
        ) : (
          <span className="px-2 text-[11px] text-ink-faint italic">No PDF yet</span>
        )}
      </div>
    </div>
  );
}

/* Shown under a row whose file is not the current return; the file stays reachable. */
const STALE_NOTES: Partial<Record<FormStatus, string>> = {
  out_of_date: "Your answers changed after this file was made. Ask Cade to make the forms again.",
  not_filing: "This form is no longer on your return.",
};

function StatusPill({ status }: { status: FormStatus }) {
  const map: Record<FormStatus, { label: string; tone: string }> = {
    not_started: { label: "Not started", tone: "bg-bg-elevated text-ink-muted" },
    drafting: { label: "Drafting", tone: "bg-accent/15 text-accent" },
    generated: { label: "Generated", tone: "bg-ok/10 text-ok" },
    out_of_date: { label: "Out of date", tone: "bg-warn/10 text-warn" },
    not_filing: { label: "Not filing", tone: "bg-bg-elevated text-ink-muted" },
    pending_decision: { label: "Pending decision", tone: "bg-warn/10 text-warn" },
  };
  const { label, tone } = map[status];
  return (
    <span className={cn("rounded px-2 py-0.5 text-[10px] tracking-wide uppercase", tone)}>
      {label}
    </span>
  );
}

function computeFill(form: FormSummary): { filled: number; total: number; pct: number } {
  const total = Math.max(0, form.fieldCount - form.unsupportedFieldCount);
  const filled = Math.max(0, total - form.blockedFieldCount);
  const pct = total === 0 ? 0 : Math.round((filled / total) * 100);
  return { filled, total, pct };
}
