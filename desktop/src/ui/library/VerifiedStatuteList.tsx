/*
 * Formally verified statutes list shown on the Reference Library "The law" tab:
 * each row shows the section's Duvet coverage bar, counts, and opens directly into LawReader.
 */
import type { SectionCoverageSummary } from "../../core/statuteCoverage";

const TERTIARY = { color: "var(--text-tertiary)" };

function headingText(section: SectionCoverageSummary): string {
  const prefix = `§ ${section.citation}. `;
  if (section.title.startsWith(prefix)) return section.title.slice(prefix.length);
  return section.title.replace(/^§\s*[0-9A-Za-z.-]+\.\s*/, "");
}

function CoverageMeter({ section }: { section: SectionCoverageSummary }) {
  const total = Math.max(1, section.totalBlocks);
  const citedPct = (section.citedBlocks / total) * 100;
  const oosPct = (section.outOfScopeBlocks / total) * 100;
  const uncovPct = (section.uncoveredBlocks / total) * 100;
  return (
    <div
      className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full"
      style={{ background: "var(--border-subtle, #e2e8f0)" }}
    >
      <div style={{ width: `${citedPct}%`, background: "#10b981" }} />
      <div style={{ width: `${oosPct}%`, background: "#94a3b8" }} />
      <div style={{ width: `${uncovPct}%`, background: "#ef4444" }} />
    </div>
  );
}

export function VerifiedStatuteList(props: {
  sections: readonly SectionCoverageSummary[];
  onOpen: (citation: string) => void;
}) {
  if (props.sections.length === 0) return null;
  const count = props.sections.length;
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2 text-[13px]" style={TERTIARY}>
        <h2 className="flex items-center gap-1.5 font-medium">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ background: "#10b981" }}
            aria-hidden="true"
          />
          {count} formally verified {count === 1 ? "section" : "sections"}
        </h2>
        <span className="text-[12px]">Dafny 4.11 statute checkers</span>
      </div>
      <div className="overflow-hidden rounded-xl border">
        {props.sections.map((section) => {
          const subtitle = headingText(section);
          return (
            <button
              key={section.sectionId}
              type="button"
              onClick={() => props.onOpen(section.citation)}
              className="block w-full border-b px-4 py-3 text-left last:border-b-0 hover:bg-[var(--bg-hover)]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[14px]">
                  <span className="font-semibold">{section.shortLabel}</span>
                  {subtitle && <span className="ml-2">{subtitle}</span>}
                </span>
                <span className="text-[12px]" style={TERTIARY}>
                  {section.modules.join(", ")}
                </span>
              </div>
              <div
                className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px]"
                style={TERTIARY}
              >
                <span>
                  {section.citedBlocks} cited · {section.outOfScopeBlocks} out of scope
                  {section.uncoveredBlocks > 0 ? ` · ${section.uncoveredBlocks} uncovered` : ""}
                </span>
                {section.numberCount > 0 && <span>· {section.numberCount} verified numbers</span>}
                {section.conflictCount > 0 && (
                  <span>
                    · {section.conflictCount}{" "}
                    {section.conflictCount === 1 ? "conflict" : "conflicts"}
                  </span>
                )}
              </div>
              <CoverageMeter section={section} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
