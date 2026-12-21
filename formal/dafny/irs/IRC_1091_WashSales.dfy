/*
 * IRC § 1091 — Loss from Wash Sales of Stock or Securities (Form 8949 Code W, TY 2025)
 *
 * Blind formalization from official 26 U.S.C. § 1091 (a)-(e) and Form 8949 (2025).
 *
 * Witness-based checker design:
 *   Instead of searching for optimal/FIFO wash-sale lot pairings inside Dafny,
 *   the external engine proposes `witnesses: seq<WashSaleMatchWitness>`, and
 *   this module verifies every witness pair and return-level aggregate against
 *   IRC § 1091(a)-(d) with exact integer arithmetic (`Dollars`, `RoundRatio`).
 *
 * Note on legal judgment & scope:
 *   - "Substantially identical stock or securities" (§ 1091(a)) is a non-algorithmic
 *     legal determination owned upstream; this checker models equivalence via
 *     canonical `securityKey: string`.
 *   - Ordering of partial/excess matches (§ 1091(b), (c)) is delegated to Treasury
 *     regulations; the witness supplies the matching and Dafny enforces validity,
 *     pro-rata disallowance, basis adjustment, and no over-matching.
 *   - § 1091(e) (short sales and securities futures contracts to sell) is noted
 *     below but not part of the long-sale/replacement-buy witness schema.
 *   - § 1091 contains no 2025 inflation-adjusted dollar thresholds; the 30-day
 *     window is a fixed statutory constant.
 */

include "../shared/TaxCore.dfy"

module IRC_1091_WashSales {
  import opened TaxCore

  // =========================================================================
  // 1. Domain Types & Witness Schema
  // =========================================================================

  datatype TradeLot = TradeLot(
    lotId: string,
    securityKey: string,
    dayIndex: int,
    shares: int,
    proceeds: Dollars,
    costBasis: Dollars,
    isSale: bool,
    isDealerOrdinaryTrade: bool
  )

  datatype WashSaleMatchWitness = WashSaleMatchWitness(
    lossSaleIdx: int,
    replacementBuyIdx: int,
    matchedShares: int,
    disallowedLoss: Dollars,
    basisAdjustment: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    totalDisallowedLoss: Dollars,
    totalBasisAdded: Dollars,
    netAdjustedGainLoss: Dollars
  )

  // =========================================================================
  // 2. Clause-Atomic Statutory Rules (citing verbatim packet block_ids)
  // =========================================================================

  const WASH_SALE_WINDOW_DAYS: int := 30

  // Source: usc-26-2025::sec::s1091::a
  // "within a period beginning 30 days before the date of such sale or disposition
  //  and ending 30 days after such date" (61-day inclusive window).
  predicate Clause_1091_a_Within30DayWindow(saleDay: int, buyDay: int) {
    saleDay - WASH_SALE_WINDOW_DAYS <= buyDay <= saleDay + WASH_SALE_WINDOW_DAYS
  }

  // Source: usc-26-2025::sec::s1091::a
  // "substantially identical stock or securities"
  // (Canonical securityKey equivalence determined upstream.)
  predicate Clause_1091_a_SubstantiallyIdentical(s1: string, s2: string) {
    s1 == s2
  }

  // Source: usc-26-2025::sec::s1091::a
  // "unless the taxpayer is a dealer in stock or securities and the loss is
  //  sustained in a transaction made in the ordinary course of such business."
  predicate Clause_1091_a_DealerOrdinaryException(lot: TradeLot) {
    lot.isDealerOrdinaryTrade
  }

  // Source: usc-26-2025::sec::s1091::a
  // Disallowance applies only to a loss claimed from a sale/disposition,
  // excluding dealer ordinary-course losses.
  predicate Clause_1091_a_IsRealizedLoss(sale: TradeLot) {
    sale.isSale && !Clause_1091_a_DealerOrdinaryException(sale) && sale.proceeds < sale.costBasis
  }

  // Source: usc-26-2025::sec::s1091::a
  // Replacement property is an acquisition (not a sale) of a positive share count.
  predicate Clause_1091_a_IsReplacementAcquisition(buy: TradeLot) {
    !buy.isSale && buy.shares > 0
  }

  // Source: irs-8949-face-2025::sec::face-part-i::b02
  // Unadjusted gain or (loss) for a sale lot: proceeds minus cost basis.
  function Clause_1091_a_RawSaleGainLoss(lot: TradeLot): Dollars {
    if lot.isSale then lot.proceeds - lot.costBasis else 0
  }

  // Source: usc-26-2025::sec::s1091::b, usc-26-2025::sec::s1091::c
  // Pro-rata disallowed loss for matched shares of a loss sale lot, using
  // exact integer half-up rounding via TaxCore.RoundRatio.
  function Clause_1091_b_c_ProRataDisallowedLoss(sale: TradeLot, matchedShares: int): Dollars
    requires sale.shares > 0
  {
    RoundRatio((sale.costBasis - sale.proceeds) * matchedShares, sale.shares)
  }

  // Source: usc-26-2025::sec::s1091::d
  // Basis of the replacement stock is the basis of the stock sold increased/decreased
  // by (acquisition price - sale price), which equals acquisition price + disallowedLoss.
  // Thus the basis adjustment added to the replacement lot equals the disallowed loss.
  function Clause_1091_d_BasisAdjustment(disallowedLoss: Dollars): Dollars {
    disallowedLoss
  }

  // =========================================================================
  // 3. Per-Witness & Aggregation Helpers
  // =========================================================================

  predicate ValidWitnessIndices(lots: seq<TradeLot>, w: WashSaleMatchWitness) {
    0 <= w.lossSaleIdx < |lots| &&
    0 <= w.replacementBuyIdx < |lots| &&
    w.lossSaleIdx != w.replacementBuyIdx
  }

  predicate ValidWitnessShares(sale: TradeLot, buy: TradeLot, matchedShares: int) {
    sale.shares > 0 &&
    0 < matchedShares &&
    matchedShares <= sale.shares &&
    matchedShares <= buy.shares
  }

  predicate ValidWitness(lots: seq<TradeLot>, w: WashSaleMatchWitness) {
    ValidWitnessIndices(lots, w) &&
    var sale := lots[w.lossSaleIdx];
    var buy := lots[w.replacementBuyIdx];
    Clause_1091_a_IsRealizedLoss(sale) &&
    Clause_1091_a_IsReplacementAcquisition(buy) &&
    Clause_1091_a_SubstantiallyIdentical(sale.securityKey, buy.securityKey) &&
    Clause_1091_a_Within30DayWindow(sale.dayIndex, buy.dayIndex) &&
    ValidWitnessShares(sale, buy, w.matchedShares) &&
    w.disallowedLoss == Clause_1091_b_c_ProRataDisallowedLoss(sale, w.matchedShares) &&
    w.basisAdjustment == Clause_1091_d_BasisAdjustment(w.disallowedLoss)
  }

  // Total matched shares across all witnesses referencing sale lot `idx`.
  function MatchedSharesForSale(ws: seq<WashSaleMatchWitness>, idx: int): int {
    if |ws| == 0 then 0
    else (if ws[0].lossSaleIdx == idx then ws[0].matchedShares else 0) +
         MatchedSharesForSale(ws[1..], idx)
  }

  // Total matched shares across all witnesses referencing replacement buy lot `idx`.
  function MatchedSharesForBuy(ws: seq<WashSaleMatchWitness>, idx: int): int {
    if |ws| == 0 then 0
    else (if ws[0].replacementBuyIdx == idx then ws[0].matchedShares else 0) +
         MatchedSharesForBuy(ws[1..], idx)
  }

  // Sum of disallowed losses across all witnesses.
  function SumDisallowed(ws: seq<WashSaleMatchWitness>): Dollars {
    if |ws| == 0 then 0 else ws[0].disallowedLoss + SumDisallowed(ws[1..])
  }

  // Sum of basis adjustments across all witnesses.
  function SumBasisAdj(ws: seq<WashSaleMatchWitness>): Dollars {
    if |ws| == 0 then 0 else ws[0].basisAdjustment + SumBasisAdj(ws[1..])
  }

  // Sum of raw unadjusted gains/losses across all sale lots.
  function SumRawSaleGainLoss(lots: seq<TradeLot>): Dollars {
    if |lots| == 0 then 0 else Clause_1091_a_RawSaleGainLoss(lots[0]) + SumRawSaleGainLoss(lots[1..])
  }

  predicate AllWitnessesValid(lots: seq<TradeLot>, ws: seq<WashSaleMatchWitness>) {
    forall k :: 0 <= k < |ws| ==> ValidWitness(lots, ws[k])
  }

  predicate NoOverMatchingSales(lots: seq<TradeLot>, ws: seq<WashSaleMatchWitness>) {
    forall i :: 0 <= i < |lots| && lots[i].isSale ==> MatchedSharesForSale(ws, i) <= lots[i].shares
  }

  predicate NoOverMatchingBuys(lots: seq<TradeLot>, ws: seq<WashSaleMatchWitness>) {
    forall j :: 0 <= j < |lots| && !lots[j].isSale ==> MatchedSharesForBuy(ws, j) <= lots[j].shares
  }

  predicate AggregatesMatch(lots: seq<TradeLot>, ws: seq<WashSaleMatchWitness>, ret: ReturnSnapshot) {
    ret.totalDisallowedLoss == SumDisallowed(ws) &&
    ret.totalBasisAdded == SumBasisAdj(ws) &&
    ret.netAdjustedGainLoss == SumRawSaleGainLoss(lots) + ret.totalDisallowedLoss
  }

  // =========================================================================
  // 4. Declarative Return Predicate
  // =========================================================================

  predicate ReturnObeys_IRC_1091(
    lots: seq<TradeLot>,
    witnesses: seq<WashSaleMatchWitness>,
    ret: ReturnSnapshot
  ) {
    AllWitnessesValid(lots, witnesses) &&
    NoOverMatchingSales(lots, witnesses) &&
    NoOverMatchingBuys(lots, witnesses) &&
    AggregatesMatch(lots, witnesses, ret)
  }

  // =========================================================================
  // 5. Executable Checker & Proven Soundness
  // =========================================================================

  function CheckOneWitness(lots: seq<TradeLot>, w: WashSaleMatchWitness): seq<ClauseViolation> {
    if !ValidWitnessIndices(lots, w) then
      [ClauseViolation("IRC 1091", "1091(a)", "Invalid lot index or self-match in wash-sale witness", 0, 1)]
    else
      var sale := lots[w.lossSaleIdx];
      var buy := lots[w.replacementBuyIdx];
      var v1 := if !Clause_1091_a_IsRealizedLoss(sale) then
        [ClauseViolation("IRC 1091", "1091(a)", "Witness lossSaleIdx is not a non-dealer realized loss sale", 1, 0)]
        else [];
      var v2 := if !Clause_1091_a_IsReplacementAcquisition(buy) then
        [ClauseViolation("IRC 1091", "1091(a)", "Witness replacementBuyIdx is not a positive-share acquisition", 1, 0)]
        else [];
      var v3 := if !Clause_1091_a_SubstantiallyIdentical(sale.securityKey, buy.securityKey) then
        [ClauseViolation("IRC 1091", "1091(a)", "Securities are not substantially identical", 1, 0)]
        else [];
      var v4 := if !Clause_1091_a_Within30DayWindow(sale.dayIndex, buy.dayIndex) then
        [ClauseViolation("IRC 1091", "1091(a)", "Replacement acquisition outside +-30 day wash-sale window", sale.dayIndex, buy.dayIndex)]
        else [];
      var v5 := if !ValidWitnessShares(sale, buy, w.matchedShares) then
        [ClauseViolation("IRC 1091", "1091(b)/(c)", "matchedShares must be positive and not exceed sale or buy shares", Min(sale.shares, buy.shares), w.matchedShares)]
        else [];
      var v6 := if sale.shares > 0 && w.disallowedLoss != Clause_1091_b_c_ProRataDisallowedLoss(sale, w.matchedShares) then
        [ClauseViolation("IRC 1091", "1091(b)/(c)", "Pro-rata disallowed loss mismatch", Clause_1091_b_c_ProRataDisallowedLoss(sale, w.matchedShares), w.disallowedLoss)]
        else [];
      var v7 := if w.basisAdjustment != Clause_1091_d_BasisAdjustment(w.disallowedLoss) then
        [ClauseViolation("IRC 1091", "1091(d)", "Replacement basis adjustment must equal disallowed loss", Clause_1091_d_BasisAdjustment(w.disallowedLoss), w.basisAdjustment)]
        else [];
      v1 + v2 + v3 + v4 + v5 + v6 + v7
  }

  lemma CheckOneWitnessSound(lots: seq<TradeLot>, w: WashSaleMatchWitness)
    requires |CheckOneWitness(lots, w)| == 0
    ensures ValidWitness(lots, w)
  {}

  function CheckAllWitnesses(
    lots: seq<TradeLot>,
    ws: seq<WashSaleMatchWitness>
  ): seq<ClauseViolation>
    decreases |ws|
  {
    if |ws| == 0 then []
    else CheckOneWitness(lots, ws[0]) + CheckAllWitnesses(lots, ws[1..])
  }

  lemma CheckAllWitnessesSound(lots: seq<TradeLot>, ws: seq<WashSaleMatchWitness>)
    requires |CheckAllWitnesses(lots, ws)| == 0
    ensures AllWitnessesValid(lots, ws)
    decreases |ws|
  {
    if |ws| > 0 {
      CheckOneWitnessSound(lots, ws[0]);
      CheckAllWitnessesSound(lots, ws[1..]);
      forall k | 0 <= k < |ws|
        ensures ValidWitness(lots, ws[k])
      {
        if k == 0 {
          assert ValidWitness(lots, ws[0]);
        } else {
          assert ws[k] == ws[1..][k - 1];
        }
      }
    }
  }

  function CheckOverMatchingFrom(
    lots: seq<TradeLot>,
    ws: seq<WashSaleMatchWitness>,
    idx: int
  ): seq<ClauseViolation>
    requires 0 <= idx <= |lots|
    decreases |lots| - idx
  {
    if idx == |lots| then []
    else
      var vSale := if lots[idx].isSale && MatchedSharesForSale(ws, idx) > lots[idx].shares then
        [ClauseViolation("IRC 1091", "1091(b)", "Total matched shares exceed loss sale lot shares", lots[idx].shares, MatchedSharesForSale(ws, idx))]
        else [];
      var vBuy := if !lots[idx].isSale && MatchedSharesForBuy(ws, idx) > lots[idx].shares then
        [ClauseViolation("IRC 1091", "1091(c)", "Total matched shares exceed replacement buy lot shares", lots[idx].shares, MatchedSharesForBuy(ws, idx))]
        else [];
      vSale + vBuy + CheckOverMatchingFrom(lots, ws, idx + 1)
  }

  lemma CheckOverMatchingFromSound(
    lots: seq<TradeLot>,
    ws: seq<WashSaleMatchWitness>,
    idx: int
  )
    requires 0 <= idx <= |lots|
    requires |CheckOverMatchingFrom(lots, ws, idx)| == 0
    ensures forall i :: idx <= i < |lots| && lots[i].isSale ==> MatchedSharesForSale(ws, i) <= lots[i].shares
    ensures forall j :: idx <= j < |lots| && !lots[j].isSale ==> MatchedSharesForBuy(ws, j) <= lots[j].shares
    decreases |lots| - idx
  {
    if idx < |lots| {
      CheckOverMatchingFromSound(lots, ws, idx + 1);
    }
  }

  function CheckAggregates(
    lots: seq<TradeLot>,
    ws: seq<WashSaleMatchWitness>,
    ret: ReturnSnapshot
  ): seq<ClauseViolation> {
    var expectedDisallowed := SumDisallowed(ws);
    var expectedBasis := SumBasisAdj(ws);
    var expectedNet := SumRawSaleGainLoss(lots) + ret.totalDisallowedLoss;
    var v1 := if ret.totalDisallowedLoss != expectedDisallowed then
      [ClauseViolation("IRC 1091", "1091(a)", "totalDisallowedLoss does not match sum of witness disallowed losses", expectedDisallowed, ret.totalDisallowedLoss)]
      else [];
    var v2 := if ret.totalBasisAdded != expectedBasis then
      [ClauseViolation("IRC 1091", "1091(d)", "totalBasisAdded does not match sum of witness basis adjustments", expectedBasis, ret.totalBasisAdded)]
      else [];
    var v3 := if ret.netAdjustedGainLoss != expectedNet then
      [ClauseViolation("IRC 1091", "8949-col-h", "netAdjustedGainLoss must equal raw sale gain/loss plus totalDisallowedLoss", expectedNet, ret.netAdjustedGainLoss)]
      else [];
    v1 + v2 + v3
  }

  function Check_IRC_1091(
    lots: seq<TradeLot>,
    witnesses: seq<WashSaleMatchWitness>,
    ret: ReturnSnapshot
  ): seq<ClauseViolation>
    ensures |Check_IRC_1091(lots, witnesses, ret)| == 0 ==> ReturnObeys_IRC_1091(lots, witnesses, ret)
  {
    var vw := CheckAllWitnesses(lots, witnesses);
    var vo := CheckOverMatchingFrom(lots, witnesses, 0);
    var va := CheckAggregates(lots, witnesses, ret);
    assert |vw + vo + va| == 0 ==> |vw| == 0 && |vo| == 0 && |va| == 0;
    if |vw| == 0 then
      CheckAllWitnessesSound(lots, witnesses);
      if |vo| == 0 then
        CheckOverMatchingFromSound(lots, witnesses, 0);
        vw + vo + va
      else
        vw + vo + va
    else
      vw + vo + va
  }

  // =========================================================================
  // 6. Machine-Checked Statutory Theorems (Z3 Lemmas)
  // =========================================================================

  // Helper: every valid witness has basisAdjustment == disallowedLoss, so sums match.
  lemma SumBasisEqualsSumDisallowed(lots: seq<TradeLot>, ws: seq<WashSaleMatchWitness>)
    requires AllWitnessesValid(lots, ws)
    ensures SumBasisAdj(ws) == SumDisallowed(ws)
    decreases |ws|
  {
    if |ws| > 0 {
      assert ValidWitness(lots, ws[0]);
      assert AllWitnessesValid(lots, ws[1..]) by {
        forall k | 0 <= k < |ws[1..]|
          ensures ValidWitness(lots, ws[1..][k])
        {
          assert ws[1..][k] == ws[k + 1];
        }
      }
      SumBasisEqualsSumDisallowed(lots, ws[1..]);
    }
  }

  // Theorem 1: Basis Preservation (§ 1091(d))
  // Total basis added to replacement shares exactly equals total disallowed loss.
  lemma BasisPreservation(
    lots: seq<TradeLot>,
    ws: seq<WashSaleMatchWitness>,
    ret: ReturnSnapshot
  )
    requires ReturnObeys_IRC_1091(lots, ws, ret)
    ensures ret.totalBasisAdded == ret.totalDisallowedLoss
  {
    SumBasisEqualsSumDisallowed(lots, ws);
  }

  // Theorem 2: Window Symmetry (§ 1091(a))
  // The 61-day window [saleDay - 30, saleDay + 30] is symmetric.
  lemma WindowSymmetry(saleDay: int, buyDay: int)
    ensures Clause_1091_a_Within30DayWindow(saleDay, buyDay) <==>
            Clause_1091_a_Within30DayWindow(buyDay, saleDay)
  {}

  // Theorem 3: Gain Sale Cannot Have Wash Sale (§ 1091(a))
  // A sale with proceeds >= costBasis can never be matched as a wash-sale loss lot.
  lemma GainSaleCannotHaveWashSale(sale: TradeLot)
    requires sale.isSale && sale.proceeds >= sale.costBasis
    ensures !Clause_1091_a_IsRealizedLoss(sale)
  {}

  // Theorem 4: Dealer Ordinary-Course Exception (§ 1091(a))
  // A dealer loss in the ordinary course of business is never disallowed under § 1091.
  lemma DealerOrdinaryTradeExcluded(sale: TradeLot)
    requires sale.isDealerOrdinaryTrade
    ensures !Clause_1091_a_IsRealizedLoss(sale)
  {}

  // Helper: Euclidean division (m * k + r) / k == m when m >= 0 and 0 <= r < k.
  // Uses the same explicit quotient/remainder proof pattern as TaxCore.RoundRatioMonotone.
  lemma DivMulAdd(m: int, k: int, r: int)
    requires m >= 0 && k > 0 && 0 <= r < k
    ensures (m * k + r) / k == m
  {
    var a := m * k + r;
    var q := a / k;
    var rem := a % k;
    assert q * k + rem == a;
    assert 0 <= rem < k;
    if q > m {
      assert (q - m) >= 1;
      assert (q - m) * k >= k;
      assert q * k + rem >= m * k + k;
    } else if q < m {
      assert (m - q) >= 1;
      assert (m - q) * k >= k;
      assert m * k + r >= q * k + k;
    }
  }

  // Helper: RoundRatio(m * d, d) == m for any non-negative integer m and d > 0.
  lemma RoundRatioMulCancel(m: int, d: int)
    requires m >= 0 && d > 0
    ensures RoundRatio(m * d, d) == m
  {
    var k := 2 * d;
    assert 2 * (m * d) + d == m * k + d;
    DivMulAdd(m, k, d);
  }

  // Theorem 5: Pro-Rata Disallowed Loss Statutory Bounds (§ 1091(b)/(c))
  // For any valid realized loss sale and 0 <= matchedShares <= sale.shares,
  // the pro-rata disallowed loss lies in [0, fullLoss].
  lemma ProRataDisallowedLossBound(sale: TradeLot, matchedShares: int)
    requires Clause_1091_a_IsRealizedLoss(sale) && sale.shares > 0
    requires 0 <= matchedShares <= sale.shares
    ensures 0 <= Clause_1091_b_c_ProRataDisallowedLoss(sale, matchedShares) <= sale.costBasis - sale.proceeds
  {
    var fullLoss := sale.costBasis - sale.proceeds;
    var num := fullLoss * matchedShares;
    assert fullLoss > 0;
    assert (sale.shares - matchedShares) * fullLoss >= 0;
    assert 0 <= num <= fullLoss * sale.shares;
    RoundRatioNonNeg(num, sale.shares);
    RoundRatioMonotone(num, fullLoss * sale.shares, sale.shares);
    RoundRatioMulCancel(fullLoss, sale.shares);
  }

  // Helper: sum of disallowed losses over valid witnesses is non-negative.
  lemma SumDisallowedNonNeg(lots: seq<TradeLot>, ws: seq<WashSaleMatchWitness>)
    requires AllWitnessesValid(lots, ws)
    ensures SumDisallowed(ws) >= 0
    decreases |ws|
  {
    if |ws| > 0 {
      var w := ws[0];
      assert ValidWitness(lots, w);
      ProRataDisallowedLossBound(lots[w.lossSaleIdx], w.matchedShares);
      assert AllWitnessesValid(lots, ws[1..]) by {
        forall k | 0 <= k < |ws[1..]|
          ensures ValidWitness(lots, ws[1..][k])
        {
          assert ws[1..][k] == ws[k + 1];
        }
      }
      SumDisallowedNonNeg(lots, ws[1..]);
    }
  }

  // Theorem 6: Non-Negativity of Total Disallowed Loss
  lemma DisallowedLossNonNeg(
    lots: seq<TradeLot>,
    ws: seq<WashSaleMatchWitness>,
    ret: ReturnSnapshot
  )
    requires ReturnObeys_IRC_1091(lots, ws, ret)
    ensures ret.totalDisallowedLoss >= 0
  {
    SumDisallowedNonNeg(lots, ws);
  }

  // Theorem 7: Net Adjusted Gain/Loss Floor
  // Disallowing wash-sale losses can never decrease net reported gain/loss below raw gain/loss.
  lemma NetAdjustedGainLossFloor(
    lots: seq<TradeLot>,
    ws: seq<WashSaleMatchWitness>,
    ret: ReturnSnapshot
  )
    requires ReturnObeys_IRC_1091(lots, ws, ret)
    ensures ret.netAdjustedGainLoss >= SumRawSaleGainLoss(lots)
  {
    DisallowedLossNonNeg(lots, ws, ret);
  }

  // Theorem 8: § 1091(d) Basis Formula Algebraic Equivalence
  // Statutory phrasing: soldBasis + (buyPrice - soldProceeds) == buyPrice + (soldBasis - soldProceeds).
  lemma BasisAdjustmentEquivalence(soldBasis: Dollars, soldProceeds: Dollars, buyPrice: Dollars)
    ensures soldBasis + (buyPrice - soldProceeds) == buyPrice + (soldBasis - soldProceeds)
  {}
}
