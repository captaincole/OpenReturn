/*
 * Unit tests for the Duvet-style statute coverage model, inline StatuteNumber
 * highlighting, generated coverage JSON, and Desktop LawReader view-model join.
 */
import { describe, expect, it, vi } from "vitest";
import { buildDafnyDocument, dependentRegionsOf } from "../../../src/core/dafnyDocument";
import type { AppModel } from "../../../src/core/state/appModel";
import type { LawPage } from "../../../src/core/state/library";
import type { Loaded } from "../../../src/core/state/loaded";
import { StateCell } from "../../../src/core/state/readable";
import {
  highlightQuotedNumbers,
  humanizeClauseName,
  humanizePolicyLabel,
  parseConflictSources,
  sectionIdOfBlock,
  verifiedSectionsByNumber,
  verifiedSectionsFor,
  type BlockCoverageEntry,
  type NumberQuoteRef,
  type StatuteCoverageData,
} from "../../../src/core/statuteCoverage";
import generatedCoverage from "../../../src/data/statute-coverage.json";
import { lawPageState } from "../../../src/viewModels/lawPage";
import { createNavigation } from "../../../src/viewModels/navigation";

const SAMPLE_NUMBERS: NumberQuoteRef[] = [
  {
    name: "CREDIT_h2",
    value: 2200,
    printed: "$2,200",
    moduleName: "IRC_024_ChildTaxCredit",
    file: "formal/dafny/irs/irc-024/IRC_024_ChildTaxCredit.dfy",
    line: 42,
  },
  {
    name: "PARTIAL_TRAP",
    value: 220,
    printed: "$2,20",
    moduleName: "IRC_024_ChildTaxCredit",
    file: "formal/dafny/irs/irc-024/IRC_024_ChildTaxCredit.dfy",
    line: 43,
  },
  {
    name: "THRESHOLD_MFJ",
    value: 400000,
    printed: "$400,000",
    moduleName: "IRC_024_ChildTaxCredit",
    file: "formal/dafny/irs/irc-024/IRC_024_ChildTaxCredit.dfy",
    line: 48,
  },
];

describe("statuteCoverage helpers", () => {
  it("extracts the section prefix from federal, CFR, and California block ids", () => {
    expect(sectionIdOfBlock("usc-26-2025::sec::s55::d-1")).toBe("usc-26-2025::sec::s55");
    expect(sectionIdOfBlock("cfr-26-2025::sec::s1.36b-2::b-6")).toBe("cfr-26-2025::sec::s1.36b-2");
    expect(sectionIdOfBlock("ca-rtc-2025::sec::s17041::a")).toBe("ca-rtc-2025::sec::s17041");
  });

  it("highlights exact StatuteNumber quotes without matching truncated prefixes", () => {
    const text = "Substituting $2,200 for $1,000, phasing out above $400,000.";
    const segments = highlightQuotedNumbers(text, SAMPLE_NUMBERS);
    const highlighted = segments.filter((segment) => segment.number);
    expect(highlighted.map((segment) => [segment.text, segment.number?.name])).toEqual([
      ["$2,200", "CREDIT_h2"],
      ["$400,000", "THRESHOLD_MFJ"],
    ]);
    expect(segments.map((segment) => segment.text).join("")).toBe(text);
  });

  it("returns a single plain segment when no numbers apply", () => {
    expect(highlightQuotedNumbers("Plain text", [])).toEqual([{ text: "Plain text" }]);
  });

  it("loads the committed statute-coverage.json for IRC 24, 164, and 199A with zero uncovered blocks", () => {
    const data = generatedCoverage as StatuteCoverageData;
    expect(data.totals.modules).toBe(3);
    expect(data.totals.sections).toBe(3);
    expect(data.totals.uncoveredBlocks).toBe(0);

    const federal = verifiedSectionsFor(data, "federal");
    expect(federal.map((section) => section.citation)).toEqual(["24", "164", "199A"]);
    expect(verifiedSectionsFor(data, "CA")).toEqual([]);

    const byNumber = verifiedSectionsByNumber(data, "statute");
    expect(Object.keys(byNumber).sort()).toEqual(["164", "199A", "24"]);
    expect(byNumber["199A"].shortLabel).toBe("IRC § 199A");

    const saltFloor = data.blocks["usc-26-2025::sec::s164::b-7-B-iii"];
    expect(saltFloor.clauses.map((clause) => clause.name)).toEqual([
      "Clause_164_b7Biii_ApplyFloor",
    ]);
    expect(saltFloor.clauses[0].summary).toContain("$10,000");
    expect(saltFloor.clauses[0].constants?.FLOOR_2025?.value).toBe(10000);
    expect(saltFloor.clauses[0].usedBy?.map((caller) => caller.name)).toContain(
      "Clause_164_b7A_ApplicableLimit",
    );

    const saltThreshold = data.blocks["usc-26-2025::sec::s164::b-7-B-ii"];
    expect(saltThreshold.clauses.map((clause) => clause.name)).toEqual([
      "Clause_164_b7Bii_Threshold",
    ]);
    expect(saltThreshold.clauses[0].usedBy?.map((caller) => caller.name)).toContain(
      "Clause_164_b7Bi_PhasedownReduction",
    );
  });
});

describe("lawPageState statute coverage join", () => {
  const coverageData: StatuteCoverageData = {
    version: 1,
    generatedFrom: { scope: "irs", corpusVersion: "corpus-v24", lawVersion: "law-v3" },
    totals: {
      modules: 1,
      convertedModules: 1,
      sections: 1,
      blocks: 2,
      citedBlocks: 1,
      outOfScopeBlocks: 1,
      uncoveredBlocks: 0,
      numbers: 1,
      conflicts: 0,
    },
    modules: [
      {
        moduleName: "IRC_024_ChildTaxCredit",
        jurisdiction: "federal",
        file: "formal/dafny/irs/irc-024/IRC_024_ChildTaxCredit.dfy",
        converted: true,
        coveredSections: ["usc-26-2025::sec::s24"],
        citedBlockCount: 1,
        outOfScopeBlockCount: 1,
        numberCount: 1,
        conflictCount: 0,
      },
    ],
    sections: {
      "usc-26-2025::sec::s24": {
        sectionId: "usc-26-2025::sec::s24",
        shortLabel: "IRC § 24",
        citation: "24",
        title: "§ 24. Child tax credit",
        jurisdiction: "federal",
        modules: ["IRC_024_ChildTaxCredit"],
        convertedModules: ["IRC_024_ChildTaxCredit"],
        totalBlocks: 2,
        citedBlocks: 1,
        outOfScopeBlocks: 1,
        uncoveredBlocks: 0,
        numberCount: 1,
        conflictCount: 0,
      },
    },
    blocks: {
      "usc-26-2025::sec::s24::h-2": {
        status: "cited",
        clauses: [
          {
            moduleName: "IRC_024_ChildTaxCredit",
            file: "formal/dafny/irs/irc-024/IRC_024_ChildTaxCredit.dfy",
            line: 100,
            name: "Clause_24_h_2_CreditAmount",
            code: "function Clause_24_h_2_CreditAmount(): Dollars { 2200 }",
          },
        ],
        numbers: [SAMPLE_NUMBERS[0]],
        conflicts: [],
        outOfScope: [],
      },
      "usc-26-2025::sec::s24::k-1": {
        status: "out_of_scope",
        clauses: [],
        numbers: [],
        conflicts: [],
        outOfScope: [
          {
            moduleName: "IRC_024_ChildTaxCredit",
            file: "formal/dafny/irs/irc-024/IRC_024_ChildTaxCredit.dfy",
            reason: "Mirror-code territory payment mechanics handled outside Form 1040.",
          },
        ],
      },
    },
  };

  it("attaches section and per-block coverage onto the open LawSection", () => {
    const pageCell = new StateCell<Loaded<LawPage>>({
      value: {
        kind: "section",
        section: {
          source: "statute",
          targetBlockId: "usc-26-2025::sec::s24::h-2",
          section: {
            number: "24",
            citation: "26 U.S.C. § 24",
            heading: "Child tax credit",
            breadcrumbs: [],
          },
          release: { title: "Internal Revenue Code", published: "2025" },
          versions: [],
          blocks: [
            {
              blockId: "usc-26-2025::sec::s24::h-2",
              citation: "§ 24(h)(2)",
              path: ["h", "2"],
              text: "(2) Substituting $2,200 for $1,000.",
            },
            {
              blockId: "usc-26-2025::sec::s24::k-1",
              citation: "§ 24(k)(1)",
              path: ["k", "1"],
              text: "(1) Special rules for possessions.",
            },
          ],
        },
      },
      problem: null,
    });

    const coverageCell = new StateCell<Loaded<StatuteCoverageData>>({
      value: coverageData,
      problem: null,
    });
    const fakeModel = {
      library: {
        lawPage: () => pageCell,
        statuteCoverage: () => coverageCell,
      },
    } as unknown as AppModel;

    const nav = createNavigation();
    nav.openLaw("library", "24(h)(2)");
    const reader = lawPageState(fakeModel, nav);
    const seen = vi.fn();
    reader.subscribe(seen);

    const current = reader.get();
    expect(current?.section?.coverage?.citedBlocks).toBe(1);
    expect(current?.section?.blocks[0].coverage?.status).toBe("cited");
    expect(current?.section?.blocks[0].coverage?.numbers[0].value).toBe(2200);
    expect(current?.section?.blocks[1].coverage?.status).toBe("out_of_scope");
    expect(current?.section?.blocks[1].coverage?.outOfScope[0].reason).toContain("Mirror-code");
  });

  it("indexes verified sections by number when viewing a law book table of contents", () => {
    const pageCell = new StateCell<Loaded<LawPage>>({
      value: {
        kind: "contents",
        contents: {
          source: "statute",
          docId: "usc-26-2025",
          node: null,
          ancestors: [],
          children: [
            {
              kind: "section",
              number: "24",
              citation: "26 U.S.C. § 24",
              heading: "Child tax credit",
              version: 1,
            },
          ],
          release: { title: "Internal Revenue Code", published: "2025" },
        },
      },
      problem: null,
    });
    const coverageCell = new StateCell<Loaded<StatuteCoverageData>>({
      value: coverageData,
      problem: null,
    });
    const fakeModel = {
      library: {
        lawPage: () => pageCell,
        statuteCoverage: () => coverageCell,
      },
    } as unknown as AppModel;

    const nav = createNavigation();
    nav.goToLaw({ kind: "contents", source: "statute" });
    const reader = lawPageState(fakeModel, nav);
    reader.subscribe(() => {});

    expect(reader.get()?.verifiedSections["24"]?.shortLabel).toBe("IRC § 24");
  });
});

describe("buildDafnyDocument", () => {
  it("organizes IRC § 164 into 4 complexity sections and tracks OutOfScope categories", () => {
    const data = generatedCoverage as unknown as StatuteCoverageData;
    const irc164Blocks = Object.entries(data.blocks)
      .filter(([blockId]) => blockId.startsWith("usc-26-2025::sec::s164::"))
      .map(([blockId, coverage]) => ({
        blockId,
        citation: `26 U.S.C. § 164(${blockId.split("::")[3].replaceAll("-", ")(")})`,
        coverage,
      }));
    const irc164Mods = data.modules.filter((mod) => mod.moduleName === "IRC_164_SaltCap");
    const doc = buildDafnyDocument(irc164Blocks, irc164Mods);

    expect(doc.fileName).toBe("IRC_164_SaltCap.dfy");
    expect(doc.sections.map((group) => group.id)).toEqual([
      "setup",
      "constants",
      "direct",
      "derived",
    ]);
    expect(doc.sections[0].regions.map((region) => region.title)).toContain("Facts type");
    expect(doc.sections[1].regions).toHaveLength(4);
    expect(doc.sections[2].regions.map((region) => region.id)).toEqual([
      "Clause_164_b7Biv_ModifiedAgi",
      "Clause_164_b7Bii_Threshold",
      "Clause_164_b7Biii_ApplyFloor",
    ]);
    expect(doc.sections[3].regions.map((region) => region.id)).toEqual([
      "Clause_164_b7Bi_PhasedownReduction",
      "Clause_164_b7A_ApplicableLimit",
      "Clause_164_b6B_CappedSaltDeduction",
    ]);
    expect(doc.outOfScopeCounts).toEqual({
      intake: 4,
      deferred: 11,
      other_form: 3,
      not_for_2025: 4,
    });

    const deps = dependentRegionsOf(doc, ["Clause_164_b7A_ApplicableLimit"]);
    expect(deps.map((dep) => [dep.region.id, dep.depth])).toEqual([
      ["Clause_164_b7Bi_PhasedownReduction", 1],
      ["Clause_164_b7Bii_Threshold", 2],
      ["Clause_164_b7Biii_ApplyFloor", 1],
    ]);
  });

  it("humanizes multi-segment clause names and handles empty modules cleanly", () => {
    const emptyBlock: { blockId: string; citation: string; coverage: BlockCoverageEntry } = {
      blockId: "usc-26-2025::sec::s99::a",
      citation: "26 U.S.C. § 99(a)",
      coverage: { status: "uncovered", clauses: [], numbers: [], conflicts: [], outOfScope: [] },
    };
    const doc = buildDafnyDocument([emptyBlock], []);
    expect(doc.sections).toEqual([]);
    expect(humanizeClauseName("Clause_24_h_7_A_i_FilerSocialSecurityNumber")).toBe(
      "Filer Social Security Number",
    );
    expect(humanizeClauseName("Clause_164_b6B_CappedSaltDeduction")).toBe("Capped SALT Deduction");
    expect(humanizePolicyLabel("HalveAfterFloor")).toBe("Halve after floor");
    expect(humanizePolicyLabel("HalveEachConstant")).toBe("Halve each constant");
    expect(humanizePolicyLabel("FloorQbiSumAtZero")).toBe("Floor QBI sum at zero");
    expect(
      parseConflictSources(
        "usc-26-2025::sec::s164::b-6; irs-1040sa-inst-2025::sec::interest-you-paid::b04; irs-1040sa-inst-2025::sec::line-5e::b01",
      ),
    ).toEqual([
      { label: "§ 164(b)(6)", blockId: "usc-26-2025::sec::s164::b-6", isLaw: true },
      {
        label: "2025 Schedule A Instructions",
        blockId: "irs-1040sa-inst-2025::sec::interest-you-paid::b04",
        isLaw: false,
      },
    ]);
  });
});
