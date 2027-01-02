/*
 * Continuous editor-style Dafny document view for the LawReader left column (Primary = Dafny).
 * Renders declarations as one calm, line-numbered code sheet grouped by complexity:
 *   1. Setup  ->  2. Constants  ->  3. Cross-Form & Direct References  ->  4. Derived Rules
 */
import type { DafnyRegion, SectionDafnyDocument } from "../../core/dafnyDocument";
import { DafnyLine } from "./dafnyHighlight";

function RegionBlock(props: {
  region: DafnyRegion;
  isActive: boolean;
  isDependent: boolean;
  onHover: (id: string | null) => void;
  onPin: (id: string) => void;
  setRef: (node: HTMLDivElement | null) => void;
}) {
  const { region, isActive, isDependent, onHover, onPin, setRef } = props;
  const lines = region.code.split("\n");
  const borderLeft = isActive
    ? "2px solid var(--accent, #4f46e5)"
    : isDependent
      ? "2px solid rgba(16, 185, 129, 0.65)"
      : "2px solid transparent";
  const background = isActive
    ? "color-mix(in srgb, var(--accent, #4f46e5) 7%, transparent)"
    : undefined;
  return (
    <div
      ref={setRef}
      role="button"
      tabIndex={0}
      onMouseEnter={() => onHover(region.id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onPin(region.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPin(region.id);
        }
      }}
      className="cursor-pointer scroll-mt-4 rounded-r py-1.5 pr-3 transition-colors hover:bg-[var(--bg-hover)]"
      style={{ borderLeft, background }}
    >
      {lines.map((line, index) => (
        <div key={index} className="flex leading-[1.62]">
          <span
            className="w-10 shrink-0 pr-3 text-right tabular-nums opacity-45 select-none"
            style={{ color: "var(--text-tertiary)" }}
          >
            {region.line + index}
          </span>
          <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">
            <DafnyLine line={line} constants={region.constants} />
          </span>
        </div>
      ))}
    </div>
  );
}

export function LawDafnyDocument(props: {
  doc: SectionDafnyDocument;
  activeRegionId: string | null;
  dependentIds: ReadonlySet<string>;
  onHover: (id: string | null) => void;
  onPin: (id: string) => void;
  setRegionRef: (id: string, node: HTMLDivElement | null) => void;
}) {
  const { doc, activeRegionId, dependentIds, onHover, onPin, setRegionRef } = props;
  return (
    <div
      className="rounded-xl border py-4 pr-2 font-mono text-[12px]"
      style={{ background: "var(--bg-canvas)" }}
    >
      {doc.sections.map((group, groupIndex) => (
        <div key={group.id} className={groupIndex > 0 ? "mt-5 border-t pt-4" : undefined}>
          <div className="mb-1.5 flex leading-[1.62]">
            <span className="w-10 shrink-0 pr-3 select-none" aria-hidden="true" />
            <span className="font-semibold italic" style={{ color: "var(--text-tertiary)" }}>
              {group.heading}
            </span>
          </div>
          {group.regions.map((region) => (
            <RegionBlock
              key={region.id}
              region={region}
              isActive={activeRegionId === region.id}
              isDependent={activeRegionId !== region.id && dependentIds.has(region.id)}
              onHover={onHover}
              onPin={onPin}
              setRef={(node) => setRegionRef(region.id, node)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
