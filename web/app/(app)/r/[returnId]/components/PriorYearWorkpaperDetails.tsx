"use client";

import { briefValue, humanizeKey } from "@/lib/format";
import {
  formatFormCode,
  type CarryforwardCandidate,
  type PriorYearWorkpaper,
} from "@/lib/priorYear";

export function formatSignedDollars(value: number | null): string {
  if (value === null) return "—";
  const rounded = Math.round(value);
  return rounded < 0
    ? `-$${Math.abs(rounded).toLocaleString("en-US")}`
    : `$${rounded.toLocaleString("en-US")}`;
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

function FormsAndSignalsSection({ workpaper }: { workpaper: PriorYearWorkpaper }) {
  const signals = workpaper.activitySignals;
  const forms = signals?.formsPresent ?? [];
  const flags: Array<{ label: string; warn?: boolean }> = [];
  if (signals?.digitalAssets === true) {
    flags.push({ label: "Digital assets / crypto: Yes", warn: true });
  }
  if (signals?.foreignAccounts) flags.push({ label: "Foreign accounts: Yes", warn: true });
  if (signals?.householdEmployee) flags.push({ label: "Household employee (Schedule H)" });
  if (forms.length === 0 && flags.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="font-medium text-ink-primary">2024 forms &amp; activity signals</div>
      {flags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {flags.map((flag) => (
            <span
              key={flag.label}
              className={
                flag.warn
                  ? "rounded bg-warn/15 px-2 py-0.5 text-[11px] font-medium text-warn"
                  : "rounded bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent"
              }
            >
              {flag.label}
            </span>
          ))}
        </div>
      )}
      {forms.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {forms.map((code) => (
            <span
              key={code}
              className="rounded-md bg-bg-elevated px-2 py-0.5 text-[11px] text-ink-secondary"
            >
              {formatFormCode(code)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function RecurringAndEntitiesSection({ workpaper }: { workpaper: PriorYearWorkpaper }) {
  const sources = workpaper.recurringSources;
  const { k1s, rentals, businesses } = workpaper.entityCarryovers;
  const groups: Array<[string, string[]]> = [
    ["Employers", sources?.w2Employers ?? []],
    ["Interest payers", sources?.interestPayers ?? []],
    ["Dividend payers", sources?.dividendPayers ?? []],
    ["Childcare providers", sources?.childcareProviders ?? []],
    ["Schedule C businesses", businesses.map((biz) => biz.name)],
    ["Rentals", rentals.map((rental) => rental.address || rental.description)],
    ["K-1 entities", k1s.map((k1) => k1.entityName)],
  ].filter((entry): entry is [string, string[]] => entry[1].length > 0);
  if (groups.length === 0) return null;

  return (
    <div>
      <div className="mb-1.5 font-medium text-ink-primary">
        Recurring 2024 payers &amp; entities
      </div>
      <div className="space-y-1 text-ink-secondary">
        {groups.map(([label, items]) => (
          <div key={label}>
            <span className="text-ink-muted">{label}: </span>
            <span>{items.join(", ")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WorkpaperDetails({ workpaper }: { workpaper: PriorYearWorkpaper }) {
  const incomeRows = workpaper.incomeBreakdown ?? [];

  return (
    <div className="surface space-y-4 px-4 py-3 text-xs">
      {incomeRows.length > 0 && (
        <div>
          <div className="mb-1.5 font-medium text-ink-primary">
            2024 income breakdown (Form 1040)
          </div>
          <div className="space-y-1">
            {incomeRows.map((row) => (
              <div key={row.line} className="flex items-baseline justify-between gap-3">
                <span className="text-ink-secondary">
                  <span className="text-ink-muted">Line {row.line}</span> · {row.label}
                </span>
                <span className="font-medium text-ink-primary tabular-nums">
                  {formatSignedDollars(row.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <FormsAndSignalsSection workpaper={workpaper} />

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

      <RecurringAndEntitiesSection workpaper={workpaper} />
    </div>
  );
}
