/*
 * Complexity-ordered continuous Dafny document model for the LawReader reading margins.
 * Organizes any verified statute's Dafny declarations into four sections:
 *   1. Setup (Policy, Facts, ReturnSnapshot types)
 *   2. Constants (verbatim StatuteNumber anchors)
 *   3. Cross-Form & Direct References (1st-order clauses with no internal callees)
 *   4. Derived Rules (multi-line compound clauses sorted by increasing derivation depth)
 */
import {
  humanizeClauseName,
  shortCitation,
  type BlockCoverageEntry,
  type ClauseConstantRef,
  type ClauseRef,
  type ModuleCoverageSummary,
  type OutOfScopeCategory,
} from "./statuteCoverage";

export type DafnyRegionKind = "setup" | "constant" | "direct" | "derived";

export interface DafnyRegion {
  id: string;
  kind: DafnyRegionKind;
  title: string;
  summary?: string;
  file: string;
  line: number;
  code: string;
  statuteBlockId: string | null;
  citation: string;
  highlightQuote?: string;
  constants?: Partial<Record<string, ClauseConstantRef>>;
  /** Direct intra-module `Clause_*` dependencies in appearance order. */
  callees: string[];
  /** Derivation order for clauses (1 = direct leaf, 2+ = derived). */
  order: number;
}

export interface DafnySectionGroup {
  id: "setup" | "constants" | "direct" | "derived";
  heading: string;
  regions: DafnyRegion[];
}

export interface DependentStatuteItem {
  region: DafnyRegion;
  depth: number;
}

export interface SectionDafnyDocument {
  fileName: string;
  sections: DafnySectionGroup[];
  byId: Readonly<Record<string, DafnyRegion>>;
  byBlockId: Readonly<Record<string, DafnyRegion[]>>;
  outOfScopeCounts: Readonly<Record<OutOfScopeCategory, number>>;
}

export interface CoverageBlockInput {
  blockId: string;
  citation: string;
  coverage: BlockCoverageEntry | null;
}

interface IndexedClause {
  clause: ClauseRef;
  blockId: string;
  citation: string;
  orderInFile: number;
}

function indexClauses(blocks: readonly CoverageBlockInput[]): Map<string, IndexedClause> {
  const indexed = new Map<string, IndexedClause>();
  let seq = 0;
  for (const block of blocks) {
    if (!block.coverage) continue;
    const citation = shortCitation(block.citation);
    for (const clause of block.coverage.clauses) {
      if (indexed.has(clause.name)) continue;
      indexed.set(clause.name, { clause, blockId: block.blockId, citation, orderInFile: seq++ });
    }
  }
  return indexed;
}

function computeCalleesAndOrders(indexed: ReadonlyMap<string, IndexedClause>): {
  calleesOf: Map<string, string[]>;
  orderOf: Map<string, number>;
} {
  const calleesOf = new Map<string, string[]>();
  for (const [calleeName, { clause }] of indexed) {
    for (const caller of clause.usedBy ?? []) {
      if (caller.name === calleeName || !indexed.has(caller.name)) continue;
      const list = calleesOf.get(caller.name) ?? [];
      if (!list.includes(calleeName)) list.push(calleeName);
      calleesOf.set(caller.name, list);
    }
  }
  for (const [callerName, list] of calleesOf) {
    const code = indexed.get(callerName)?.clause.code ?? "";
    list.sort((left, right) => {
      const posL = code.indexOf(left);
      const posR = code.indexOf(right);
      if (posL !== -1 && posR !== -1 && posL !== posR) return posL - posR;
      return (indexed.get(left)?.clause.line ?? 0) - (indexed.get(right)?.clause.line ?? 0);
    });
  }

  const orderOf = new Map<string, number>();
  const depth = (name: string, stack = new Set<string>()): number => {
    const cached = orderOf.get(name);
    if (cached !== undefined) return cached;
    if (stack.has(name)) return 1;
    stack.add(name);
    let maxChild = 0;
    for (const child of calleesOf.get(name) ?? [])
      maxChild = Math.max(maxChild, depth(child, stack));
    stack.delete(name);
    const val = maxChild + 1;
    orderOf.set(name, val);
    return val;
  };
  for (const name of indexed.keys()) depth(name);
  return { calleesOf, orderOf };
}

function countOutOfScope(
  blocks: readonly CoverageBlockInput[],
): Record<OutOfScopeCategory, number> {
  const counts: Record<OutOfScopeCategory, number> = {
    intake: 0,
    deferred: 0,
    other_form: 0,
    not_for_2025: 0,
  };
  for (const block of blocks) {
    if (block.coverage?.status !== "out_of_scope") continue;
    const cat = block.coverage.outOfScope[0]?.category ?? "intake";
    counts[cat] += 1;
  }
  return counts;
}

function buildModuleIntroSections(
  modules: readonly ModuleCoverageSummary[],
  citationsByBlock: ReadonlyMap<string, string>,
  fallbackBlockId: string | null,
): { setup: DafnyRegion[]; constants: DafnyRegion[] } {
  const setup: DafnyRegion[] = [];
  const constants: DafnyRegion[] = [];
  const fallbackCitation = fallbackBlockId ? (citationsByBlock.get(fallbackBlockId) ?? "") : "";
  for (const mod of modules) {
    const file = mod.file.split("/").at(-1) ?? mod.file;
    for (const decl of mod.setupDecls ?? []) {
      setup.push({
        id: `setup:${mod.moduleName}:${decl.name}`,
        kind: "setup",
        title: `${decl.name} type`,
        file,
        line: decl.line,
        code: decl.code,
        statuteBlockId: fallbackBlockId,
        citation: fallbackCitation,
        callees: [],
        order: 0,
      });
    }
    for (const decl of mod.constantDecls ?? []) {
      const citation = citationsByBlock.get(decl.blockId) ?? fallbackCitation;
      constants.push({
        id: `const:${mod.moduleName}:${decl.name}`,
        kind: "constant",
        title: `${decl.name} (${decl.value.toLocaleString("en-US")})`,
        file,
        line: decl.line,
        code: decl.code,
        statuteBlockId: decl.blockId,
        citation,
        highlightQuote: decl.printed,
        callees: [],
        order: 0,
      });
    }
  }
  return { setup, constants };
}

function toClauseRegion(
  name: string,
  info: IndexedClause,
  callees: string[],
  order: number,
): DafnyRegion {
  const kind: DafnyRegionKind = order <= 1 ? "direct" : "derived";
  const commentLine = info.clause.summary ? `// ${info.clause.summary}\n` : "";
  return {
    id: name,
    kind,
    title: humanizeClauseName(name),
    summary: info.clause.summary,
    file: info.clause.file.split("/").at(-1) ?? info.clause.file,
    line: info.clause.line,
    code: `${commentLine}${info.clause.code}`,
    statuteBlockId: info.blockId,
    citation: info.citation,
    constants: info.clause.constants,
    callees,
    order,
  };
}

/** Builds the 4-section complexity-ordered Dafny document for a verified statute section. */
export function buildDafnyDocument(
  blocks: readonly CoverageBlockInput[],
  modules: readonly ModuleCoverageSummary[],
): SectionDafnyDocument {
  const citationsByBlock = new Map(
    blocks.map((block) => [block.blockId, shortCitation(block.citation)]),
  );
  const firstCited = blocks.find((block) => block.coverage?.status === "cited")?.blockId ?? null;
  const indexed = indexClauses(blocks);
  const { calleesOf, orderOf } = computeCalleesAndOrders(indexed);
  const { setup, constants } = buildModuleIntroSections(modules, citationsByBlock, firstCited);

  const direct: DafnyRegion[] = [];
  const derived: DafnyRegion[] = [];
  for (const [name, info] of indexed) {
    const order = orderOf.get(name) ?? 1;
    const region = toClauseRegion(name, info, calleesOf.get(name) ?? [], order);
    if (order <= 1) direct.push(region);
    else derived.push(region);
  }
  direct.sort((left, right) => left.line - right.line);
  derived.sort((left, right) => left.order - right.order || left.line - right.line);

  const sections: DafnySectionGroup[] = [];
  if (setup.length > 0) sections.push({ id: "setup", heading: "// 1. Setup", regions: setup });
  if (constants.length > 0) {
    sections.push({ id: "constants", heading: "// 2. Constants", regions: constants });
  }
  if (direct.length > 0) {
    sections.push({
      id: "direct",
      heading: "// 3. Cross-Form & Direct References",
      regions: direct,
    });
  }
  if (derived.length > 0) {
    sections.push({ id: "derived", heading: "// 4. Derived Rules", regions: derived });
  }

  const byId: Record<string, DafnyRegion> = {};
  const byBlockId: Record<string, DafnyRegion[]> = {};
  for (const group of sections) {
    for (const region of group.regions) {
      byId[region.id] = region;
      if ((region.kind === "direct" || region.kind === "derived") && region.statuteBlockId) {
        (byBlockId[region.statuteBlockId] ??= []).push(region);
      }
    }
  }
  const fileName = modules[0]?.file.split("/").at(-1) ?? "";
  return { fileName, sections, byId, byBlockId, outOfScopeCounts: countOutOfScope(blocks) };
}

/** Transitive intra-module dependent clauses for one or more starting region IDs, in call order. */
export function dependentRegionsOf(
  doc: SectionDafnyDocument,
  startIds: readonly string[],
): DependentStatuteItem[] {
  const seen = new Set(startIds);
  const result: DependentStatuteItem[] = [];
  const walk = (id: string, depth: number) => {
    const region = doc.byId[id];
    if (!region) return;
    for (const callee of region.callees) {
      if (seen.has(callee)) continue;
      seen.add(callee);
      const target = doc.byId[callee];
      if (!target) continue;
      result.push({ region: target, depth });
      walk(callee, depth + 1);
    }
  };
  for (const id of startIds) walk(id, 1);
  return result;
}
