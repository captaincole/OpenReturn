/*
 * Shared core types and exact integer arithmetic for OpenReturn Dafny 4.11
 * Statute-Up Return Checkers.
 *
 * All dollar amounts are unbounded mathematical integers (`int`), compiled
 * by Dafny to exact `BigNumber` in JavaScript (zero float64 rounding drift).
 */

module TaxCore {
  type Dollars = int
  type Cents = int
  type BasisPoints = int  // 10000 = 100%, 380 = 3.8%, 750 = 7.5%

  datatype FilingStatus =
    | Single
    | MFJ
    | MFS
    | HOH
    | QSS

  function Max(a: int, b: int): int {
    if a >= b then a else b
  }

  function Min(a: int, b: int): int {
    if a <= b then a else b
  }

  function Pos(x: int): int {
    Max(0, x)
  }

  /*
   * IRS whole-dollar half-up rounding of `numerator / denominator` (d > 0):
   * Matches `Math.floor((2 * numerator + denominator) / (2 * denominator))`.
   * Note: Dafny `/` is Euclidean division, so for `2 * d > 0` it matches floor
   * identically for all integers (positive, zero, and negative).
   */
  function RoundRatio(numerator: int, denominator: int): int
    requires denominator > 0
  {
    (2 * numerator + denominator) / (2 * denominator)
  }

  /*
   * Floor division of `numerator / denominator` (d > 0).
   */
  function FloorDiv(numerator: int, denominator: int): int
    requires denominator > 0
  {
    numerator / denominator
  }

  /*
   * Ceiling division of `numerator / denominator` for non-negative numerator (d > 0).
   */
  function CeilDiv(numerator: int, denominator: int): int
    requires numerator >= 0 && denominator > 0
  {
    (numerator + denominator - 1) / denominator
  }

  /*
   * One number, as one block of official text prints it. `checkNumbers.mjs` opens
   * the block `source`, and fails when it does not print `printed`, or when
   * `printed` does not hold `value`.
   */
  datatype StatuteNumber = StatuteNumber(
    value: int,
    printed: string,
    source: string
  )

  // The tax year the modules check. A clause with an effective date takes the year as an argument.
  const TAX_YEAR: int := 2025

  // The denominator of a rate that the text states in percent.
  const PERCENT: int := 100

  datatype ClauseViolation = ClauseViolation(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  )

  /*
   * In-code conflict & ambiguity annotations (single source of truth).
   *
   * - `RuleChoice<T>`: Full conflict or ambiguous wording — specifies which
   *   reading is active (`chosen`), which reading was rejected (`rejected`),
   *   the exact `block_id`s for both, and why `chosen` wins.
   * - `RuleOverride`: Partial conflict or scrivener's error — specifies when
   *   `overrideSource` overrides `baseSource` (`whenDesc`) and why.
   * - `RuleConflictRecord`: String-typed projection exported by `StatuteChecker`
   *   so `scripts/listConflicts.mjs` and the UI can list every conflict directly
   *   from the compiled JS bundle (no hand-maintained markdown drift).
   */
  datatype RuleChoice<T> = RuleChoice(
    id: string,
    chosen: T,
    rejected: T,
    chosenSource: string,
    rejectedSource: string,
    reason: string
  )

  datatype RuleOverride = RuleOverride(
    id: string,
    baseSource: string,
    overrideSource: string,
    whenDesc: string,
    reason: string
  )

  /*
   * Standardized 4-part conflict / ambiguity record exported by `ConflictRecords()`:
   *   1) `summary`: 1-line plain-English description of the question.
   *   2) `chosenStatement` / `rejectedStatement` paired with `chosenSource` / `rejectedSource`
   *      (clickable statute links + authority labels).
   *   3) `whenScope`: plain-English taxpayer scenario where the two readings diverge.
   *   4) `reason`: why we picked the chosen reading over the other.
   */
  datatype RuleConflictRecord = RuleConflictRecord(
    id: string,
    moduleName: string,
    kind: string,              // "ambiguity" | "partial_conflict" | "full_conflict" | "effective_date" | "scrivener" | "delegated_table"
    summary: string,
    chosenLabel: string,
    rejectedLabel: string,
    chosenStatement: string,
    rejectedStatement: string,
    chosenSource: string,
    rejectedSource: string,
    whenScope: string,
    reason: string
  )

  /*
   * Statutory subdivision coverage & citation traceability types.
   *
   * Every statute module declares:
   * - `OutOfScopeKind`: why a statutory subdivision is not modeled in this Dafny module
   *   (`Intake` for Cade/Canon classification, `OtherForm` for another form/module,
   *   `Deferred` for a real 2025 rule not yet modeled, `NotFor2025` for headings,
   *   cross-references, non-individual, expired, or 2026+ rules).
   * - `OutOfScopeBlock`: statutory subdivision explicitly scoped out of the
   *   module (with a category and non-trivial >= 15-char reason), never silently omitted.
   * - `ClauseCitation`: maps a reachable `Clause_*` predicate/function name to
   *   its compiled `IrsSourceIds` / `CaSourceIds` block-ID constants.
   * - `ModuleCoverage`: per-module coverage manifest aggregated by
   *   `AllModuleCoverage()` and checked exhaustively by `checkCoverage.mjs`.
   */
  datatype OutOfScopeKind =
    | Intake
    | OtherForm
    | Deferred
    | NotFor2025

  datatype OutOfScopeBlock = OutOfScopeBlock(
    blockId: string,
    reason: string,
    kind: OutOfScopeKind
  )

  datatype ClauseCitation = ClauseCitation(
    clauseName: string,
    sources: seq<string>
  )

  datatype ModuleCoverage = ModuleCoverage(
    moduleName: string,
    coveredSections: seq<string>,
    clauseCitations: seq<ClauseCitation>,
    outOfScope: seq<OutOfScopeBlock>
  )

  lemma RoundRatioNonNeg(n: int, d: int)
    requires n >= 0 && d > 0
    ensures RoundRatio(n, d) >= 0
  {}

  lemma RoundRatioMonotone(n1: int, n2: int, d: int)
    requires n1 <= n2 && d > 0
    ensures RoundRatio(n1, d) <= RoundRatio(n2, d)
  {
    var a := 2 * n1 + d;
    var b := 2 * n2 + d;
    var k := 2 * d;
    var q1 := a / k;
    var q2 := b / k;
    assert q1 * k + a % k == a;
    assert q2 * k + b % k == b;
    assert 0 <= a % k < k && 0 <= b % k < k;
    if q1 > q2 {
      assert (q1 - q2) >= 1;
      assert (q1 - q2) * k >= k;
      assert a > b;
    }
  }

  /*
   * Shared sequence helpers for Witness-based checkers
   * (e.g., passive loss allocation witnesses, wash-sale lot matching witnesses,
   * multi-activity aggregation, and carryforward ledgers).
   */
  function SumSeq(xs: seq<Dollars>): Dollars {
    if |xs| == 0 then 0 else xs[0] + SumSeq(xs[1..])
  }

  predicate AllNonNeg(xs: seq<Dollars>) {
    forall i :: 0 <= i < |xs| ==> xs[i] >= 0
  }

  lemma SumSeqNonNeg(xs: seq<Dollars>)
    requires AllNonNeg(xs)
    ensures SumSeq(xs) >= 0
  {
    if |xs| > 0 {
      SumSeqNonNeg(xs[1..]);
    }
  }

  lemma SumSeqAppend(xs: seq<Dollars>, x: Dollars)
    ensures SumSeq(xs + [x]) == SumSeq(xs) + x
  {
    if |xs| == 0 {
      assert xs + [x] == [x];
    } else {
      assert (xs + [x])[0] == xs[0];
      assert (xs + [x])[1..] == xs[1..] + [x];
      SumSeqAppend(xs[1..], x);
    }
  }
}
