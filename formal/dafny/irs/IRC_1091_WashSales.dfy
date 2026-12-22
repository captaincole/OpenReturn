/*
 * Section 1091: a loss on stock or securities that the taxpayer replaces within 30 days before or after
 * the sale. The loss is not deductible. It goes into the basis of the replacement.
 *
 * Two checks:
 *   - `Check_IRC_1091` takes every block of shares a person bought and sold. It works out which shares
 *     replace which, as 26 CFR 1.1091-1(b) to (e) direct, and compares the loss disallowed on each
 *     sale, the basis of each block, and the period of the sold shares that section 1223(3) adds.
 *   - `Check_IRC_1091_Form8949Row` and `Check_IRC_1091_ScheduleDLine` take the disallowed loss as given,
 *     and compare how Form 8949 and Schedule D report it.
 *
 * What this says about the engine. The engine does not look for wash sales. It takes the amount that the
 * broker prints (Form 1099-B box 1g) or that the person states as the adjustment of a sale. Only the
 * second pair of checks runs on what the engine figures. The first check proves the rule itself, on the
 * regulation's examples and the published rulings. No engine code does that matching, so a passing sweep
 * does not say that a return found all its wash sales.
 *
 * Inputs that are legal judgments: which securities are substantially identical (the same name in
 * `security` or `optionOn`), whether the seller is a dealer, and who the buyer is. A purchase by another
 * person or a corporation that is in substance the taxpayer's own (Shoenberg v. Commissioner, 77 F.2d 446)
 * is stated as the taxpayer's.
 *
 * A block is a number of equal shares, bought together and sold together. A purchase that is sold in
 * parts is several blocks with one `purchase` number. An option that is exercised is one block with two
 * days: the day of the option and the day the shares came (Rev. Rul. 56-452).
 *
 * What the module does not cover:
 *   - Losses on short sales and on securities futures contracts to sell (section 1091(e), 26 CFR 1.1091-1(g)).
 *   - Residual interests in a REMIC, with a period of 6 months (section 860F(d)), and straddles
 *     (26 CFR 1.1092(b)-1T).
 *   - Whether a replacement that was itself a replacement is held more than one year. Each row gives the
 *     days of one sale; the period of a chain is the sum of its rows.
 *   - A disallowed loss that goes to shares already sold. The module adds it to their basis, so it is
 *     deductible on that sale. It does not test that added part again.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1091_WashSales {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  const DAYS_BEFORE := StatuteNumber(30, "beginning 30 days before the date of such sale", IrsSourceIds.USC_s1091__a)
  const DAYS_AFTER := StatuteNumber(30, "ending 30 days after such date", IrsSourceIds.USC_s1091__a)

  // Arithmetic, not law.
  const CENTS_PER_DOLLAR: int := PERCENT

  // ---------------------------------------------------------------------------
  // Places where two official texts differ, or one text has two readings
  // ---------------------------------------------------------------------------

  datatype PurchaseReading = AnotherPurchase | AnyPurchase
  const ACTIVE_SAME_PURCHASE_RULE: RuleChoice<PurchaseReading> := RuleChoice(
    id := "1091A-SAME-PURCHASE",
    chosen := AnotherPurchase,
    rejected := AnyPurchase,
    chosenSource := "Rev. Rul. 56-602, 1956-2 C.B. 527",
    rejectedSource := IrsSourceIds.USC_s1091__a,
    reason := "Section 1091(a) disallows a loss when the taxpayer has acquired substantially identical stock within 30 days before the sale. Read by the letter, the purchase of the sold shares themselves is such an acquisition, so no loss on shares held 30 days or less could be deducted. Rev. Rul. 56-602 holds that the loss is not disallowed merely because the sale is of a part of a lot bought less than 30 days before, unless the taxpayer acquires additional shares in another transaction. Congress spoke of repurchasing and buying back, the ruling says, not of a sale made to reduce the holding."
  )

  datatype IraReading = OwnersPurchase | TrustsPurchase
  const ACTIVE_IRA_PURCHASE_RULE: RuleChoice<IraReading> := RuleChoice(
    id := "1091A-IRA-PURCHASE",
    chosen := OwnersPurchase,
    rejected := TrustsPurchase,
    chosenSource := IrsSourceIds.CORPUS_irs_pub_550_2025__wash_sales__b01,
    rejectedSource := IrsSourceIds.USC_s1091__a,
    reason := "Section 1091(a) speaks of what the taxpayer has acquired, and an individual retirement account is a separate trust. Rev. Rul. 2008-5 holds that a person whose IRA or Roth IRA buys the stock has nevertheless acquired it, and that the loss is disallowed."
  )

  datatype IraBasisReading = LossIsLost | LossIsAdded
  const ACTIVE_IRA_BASIS_RULE: RuleChoice<IraBasisReading> := RuleChoice(
    id := "1091D-IRA-BASIS",
    chosen := LossIsLost,
    rejected := LossIsAdded,
    chosenSource := IrsSourceIds.CORPUS_irs_pub_550_2025__wash_sales__b01,
    rejectedSource := IrsSourceIds.USC_s1091__d,
    reason := "Section 1091(d) gives the replacement the basis of the stock sold, with no exception. Rev. Rul. 2008-5 holds that the basis in the IRA or Roth IRA is not increased by virtue of section 1091(d). The loss is then never deducted."
  )

  datatype SpouseReading = TheTaxpayerOnly | SpouseToo
  const ACTIVE_SPOUSE_PURCHASE_RULE: RuleChoice<SpouseReading> := RuleChoice(
    id := "1091A-SPOUSE-PURCHASE",
    chosen := TheTaxpayerOnly,
    rejected := SpouseToo,
    chosenSource := IrsSourceIds.USC_s1091__a,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_550_2025__wash_sales__b01,
    reason := "Section 1091(a) and 26 CFR 1.1091-1(a) disallow the loss when the taxpayer has acquired the stock. Neither names a spouse. Pub. 550 says that a purchase by the spouse, or by a corporation the person controls, is a wash sale too, and cites nothing. A planned purchase by a spouse can lose the deduction under section 267, which is another section."
  )

  datatype TraderReading = DealersOnly | AnyTradeOrBusiness
  const ACTIVE_TRADER_RULE: RuleChoice<TraderReading> := RuleChoice(
    id := "1091A-TRADER",
    chosen := DealersOnly,
    rejected := AnyTradeOrBusiness,
    chosenSource := IrsSourceIds.USC_s1091__a,
    rejectedSource := IrsSourceIds.CFR_s1_1091_1__a,
    reason := "26 CFR 1.1091-1(a) still exempts a person who is not a corporation when the sale is made in connection with the person's trade or business. Pub. L. 98-369, section 106(b), took that rule out of the statute for sales after December 31, 1984. Now only a dealer in the ordinary course of that business is exempt."
  )

  datatype MoneyMarketReading = NoWashSale | LikeOtherShares
  const ACTIVE_MONEY_MARKET_RULE: RuleChoice<MoneyMarketReading> := RuleChoice(
    id := "1091A-MONEY-MARKET-FUND",
    chosen := NoWashSale,
    rejected := LikeOtherShares,
    chosenSource := IrsSourceIds.CORPUS_irs_1040sd_inst_2025__wash_sales__b01,
    rejectedSource := IrsSourceIds.USC_s1091__a,
    reason := "Section 1091 has no exception for shares of a money market fund. Rev. Proc. 2023-35, section 4, says that the IRS will not treat a redemption of such shares at a loss as part of a wash sale. It covers every money market fund after October 2, 2023; the 2025 Schedule D instructions still name only a fund with a floating value, as Rev. Proc. 2014-45 did."
  )

  datatype SoldReplacementReading = AcquiredIsEnough | StillHeld
  const ACTIVE_SOLD_REPLACEMENT_RULE: RuleChoice<SoldReplacementReading> := RuleChoice(
    id := "1091A-REPLACEMENT-ALREADY-SOLD",
    chosen := AcquiredIsEnough,
    rejected := StillHeld,
    chosenSource := IrsSourceIds.USC_s1091__a,
    rejectedSource := IrsSourceIds.USC_s1091__a,
    reason := "The statute asks whether the taxpayer has acquired the replacement within the period, not whether the taxpayer still holds it. Shares bought in another purchase and sold on or before the day of the loss sale therefore count. The other reading rests on the purpose stated in Rev. Rul. 56-602, a loss taken while the position is given up for only a few days. The total of the results is the same under both, because the loss goes into the basis of the shares already sold; which sale shows it, and its term, can differ."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_SAME_PURCHASE_RULE.id, "IRC_1091_WashSales", "partial_conflict",
        "AnotherPurchase", "AnyPurchase",
        ACTIVE_SAME_PURCHASE_RULE.chosenSource, ACTIVE_SAME_PURCHASE_RULE.rejectedSource,
        "Shares sold at a loss 30 days or less after their own purchase",
        ACTIVE_SAME_PURCHASE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_IRA_PURCHASE_RULE.id, "IRC_1091_WashSales", "partial_conflict",
        "OwnersPurchase", "TrustsPurchase",
        ACTIVE_IRA_PURCHASE_RULE.chosenSource, ACTIVE_IRA_PURCHASE_RULE.rejectedSource,
        "The person's IRA or Roth IRA buys the replacement",
        ACTIVE_IRA_PURCHASE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_IRA_BASIS_RULE.id, "IRC_1091_WashSales", "partial_conflict",
        "LossIsLost", "LossIsAdded",
        ACTIVE_IRA_BASIS_RULE.chosenSource, ACTIVE_IRA_BASIS_RULE.rejectedSource,
        "The person's IRA or Roth IRA buys the replacement",
        ACTIVE_IRA_BASIS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SPOUSE_PURCHASE_RULE.id, "IRC_1091_WashSales", "partial_conflict",
        "TheTaxpayerOnly", "SpouseToo",
        ACTIVE_SPOUSE_PURCHASE_RULE.chosenSource, ACTIVE_SPOUSE_PURCHASE_RULE.rejectedSource,
        "The seller's spouse, or a corporation the seller controls, buys the replacement",
        ACTIVE_SPOUSE_PURCHASE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_TRADER_RULE.id, "IRC_1091_WashSales", "partial_conflict",
        "DealersOnly", "AnyTradeOrBusiness",
        ACTIVE_TRADER_RULE.chosenSource, ACTIVE_TRADER_RULE.rejectedSource,
        "A trader who is not a dealer and has no mark-to-market election sells at a loss",
        ACTIVE_TRADER_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_MONEY_MARKET_RULE.id, "IRC_1091_WashSales", "partial_conflict",
        "NoWashSale", "LikeOtherShares",
        ACTIVE_MONEY_MARKET_RULE.chosenSource, ACTIVE_MONEY_MARKET_RULE.rejectedSource,
        "Shares of a money market fund are redeemed at a loss",
        ACTIVE_MONEY_MARKET_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SOLD_REPLACEMENT_RULE.id, "IRC_1091_WashSales", "choice",
        "AcquiredIsEnough", "StillHeld",
        ACTIVE_SOLD_REPLACEMENT_RULE.chosenSource, ACTIVE_SOLD_REPLACEMENT_RULE.rejectedSource,
        "Shares of another purchase in the period were sold on or before the day of the loss sale",
        ACTIVE_SOLD_REPLACEMENT_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and result
  // ---------------------------------------------------------------------------

  // Days are counted from any fixed day.
  datatype Day = NoDay | On(day: int)

  // The two spouses of a joint return are two persons.
  datatype Owner = Person(id: int) | IraOf(id: int)

  datatype Manner =
    | Purchase
    | TaxedExchange   // the entire gain or loss was recognized by law
    | Otherwise       // a gift, an inheritance, a tax-free exchange

  datatype Seller =
    | Investor
    | DealerInOrdinaryCourse
    | TraderNotDealer
    | MarkedToMarket         // the loss is recognized under section 475(a) or section 1256(a)(1)
    | MoneyMarketRedemption  // the shares are shares of a money market fund

  datatype Sale = Held | Sold(day: int, price: Cents, seller: Seller)

  datatype Block = Block(
    security: string,    // what the block is; identical securities have the same name
    optionOn: string,    // the security that a contract or option of this block is to acquire; "" when none
    purchase: int,       // blocks of one purchase have the same number
    owner: Owner,
    manner: Manner,
    acquired: Day,       // the day the security was acquired
    optionEntered: Day,  // the day the contract or option was entered into
    shares: int,         // the shares, or the shares that the contract covers
    cost: Cents,         // what was paid, before any amount of section 1091(d)
    sale: Sale
  )

  datatype Facts = Facts(
    blocks: seq<Block>,
    // True when the order of the sales on one day is known. The list is then in that order.
    sameDayOrderKnown: bool
  )

  // The period that section 1223(3) adds to `shares` shares of block `replacement`.
  datatype AddedPeriod = AddedPeriod(sold: int, replacement: int, shares: int, days: int)

  datatype ReturnSnapshot = ReturnSnapshot(
    disallowed: seq<Cents>,  // for each block, the loss of its sale that is not deductible
    basis: seq<Cents>,       // for each block, its basis
    periods: seq<AddedPeriod>
  )

  predicate ValidBlock(b: Block) {
    b.shares > 0 && b.security != "" &&
    (b.sale.Sold? ==> b.acquired.On? && b.acquired.day <= b.sale.day)
  }

  // A sale before the purchase is a short sale (section 1091(e)), which the module does not cover.
  predicate ValidFacts(f: Facts) {
    forall i :: 0 <= i < |f.blocks| ==> ValidBlock(f.blocks[i])
  }

  // ---------------------------------------------------------------------------
  // Section 1091(a): which loss, and which acquisition
  // ---------------------------------------------------------------------------

  // "within a period beginning 30 days before the date of such sale or disposition and ending 30 days after such date"
  predicate Clause_1091_a_Within61Days(saleDay: int, day: int) {
    saleDay - DAYS_BEFORE.value <= day <= saleDay + DAYS_AFTER.value
  }

  function DayInPeriod(saleDay: int, day: Day): Day {
    if day.On? && Clause_1091_a_Within61Days(saleDay, day.day) then day else NoDay
  }

  function Earlier(a: Day, b: Day): Day {
    if a.NoDay? then b else if b.NoDay? then a else On(Min(a.day, b.day))
  }

  // "the taxpayer has acquired ... or has entered into a contract or option so to acquire, substantially
  // identical stock or securities". A contract counts on the day it is entered into, also when it settles in
  // cash (section 1091(f)). "Stock or securities" includes options, so an identical option is an acquisition too.
  function Clause_1091_a_DayAcquired(sold: Block, b: Block): Day
    requires sold.sale.Sold?
  {
    var asSecurity := if b.security == sold.security then DayInPeriod(sold.sale.day, b.acquired) else NoDay;
    var byContract := if b.optionOn == sold.security then DayInPeriod(sold.sale.day, b.optionEntered) else NoDay;
    Earlier(asSecurity, byContract)
  }

  // "by purchase or by an exchange on which the entire amount of gain or loss was recognized by law"
  predicate Clause_1091_a_PurchaseOrTaxedExchange(b: Block) {
    b.manner.Purchase? || b.manner.TaxedExchange?
  }

  // "the taxpayer has acquired"
  predicate Clause_1091_a_AcquiredByTheTaxpayer(sold: Block, b: Block) {
    var samePersonOrSpouse := b.owner.id == sold.owner.id || ACTIVE_SPOUSE_PURCHASE_RULE.chosen.SpouseToo?;
    match b.owner
    case Person(_) => samePersonOrSpouse
    case IraOf(_) => samePersonOrSpouse && ACTIVE_IRA_PURCHASE_RULE.chosen.OwnersPurchase?
  }

  // The rest of the lot that is sold in part, and the sold shares themselves, replace nothing.
  predicate Clause_1091_a_IsNewAcquisition(sold: Block, b: Block) {
    match ACTIVE_SAME_PURCHASE_RULE.chosen
    case AnotherPurchase => b.purchase != sold.purchase
    case AnyPurchase => true
  }

  predicate Clause_1091_a_CountsAfterItsSale(sold: Block, b: Block)
    requires sold.sale.Sold?
  {
    match ACTIVE_SOLD_REPLACEMENT_RULE.chosen
    case AcquiredIsEnough => true
    case StillHeld => b.sale.Sold? ==> b.sale.day > sold.sale.day
  }

  // "unless the taxpayer is a dealer in stock or securities and the loss is sustained in a transaction made in
  // the ordinary course of such business"; section 475(d)(1) and section 1256(f)(5) for marked-to-market losses.
  predicate Clause_1091_a_LossMayBeDisallowed(sold: Block)
    requires sold.sale.Sold?
  {
    sold.owner.Person? &&
    match sold.sale.seller
    case Investor => true
    case DealerInOrdinaryCourse => false
    case TraderNotDealer => ACTIVE_TRADER_RULE.chosen.DealersOnly?
    case MarkedToMarket => false
    case MoneyMarketRedemption => ACTIVE_MONEY_MARKET_RULE.chosen.LikeOtherShares?
  }

  predicate Replaces(sold: Block, b: Block)
    requires sold.sale.Sold?
  {
    Clause_1091_a_DayAcquired(sold, b).On? &&
    Clause_1091_a_PurchaseOrTaxedExchange(b) &&
    Clause_1091_a_AcquiredByTheTaxpayer(sold, b) &&
    Clause_1091_a_IsNewAcquisition(sold, b) &&
    Clause_1091_a_CountsAfterItsSale(sold, b)
  }

  // ---------------------------------------------------------------------------
  // Section 1091(d) and section 1223(3)
  // ---------------------------------------------------------------------------

  // The basis of the stock sold, "increased or decreased ... by the difference, if any, between the price at which
  // the property was acquired and the price at which such substantially identical stock ... were sold". For the
  // matched shares this is the cost plus the loss (BasisIsCostPlusLoss below).
  function Clause_1091_d_Basis(b: Block, lossReceived: Cents): Cents {
    b.cost + (if b.owner.IraOf? && ACTIVE_IRA_BASIS_RULE.chosen.LossIsLost? then 0 else lossReceived)
  }

  // "there shall be included the period for which he held the stock ... the loss from the sale ... of which was not
  // deductible". The day of the purchase does not count and the day of the sale does.
  function Clause_1223_3_DaysAdded(sold: Block): int
    requires ValidBlock(sold) && sold.sale.Sold?
  {
    sold.sale.day - sold.acquired.day
  }

  // ---------------------------------------------------------------------------
  // 26 CFR 1.1091-1(b) to (e): which shares are matched
  // ---------------------------------------------------------------------------

  datatype Matching = Matching(
    used: seq<int>,          // the shares of each block that have replaced a share sold at a loss
    received: seq<Cents>,    // the disallowed loss of the shares that each block replaced
    disallowed: seq<Cents>,
    periods: seq<AddedPeriod>
  )

  predicate Fits(f: Facts, m: Matching) {
    |m.used| == |f.blocks| && |m.received| == |f.blocks| && |m.disallowed| == |f.blocks| &&
    forall i :: 0 <= i < |f.blocks| ==> 0 <= m.used[i] <= f.blocks[i].shares
  }

  // (e): an acquisition that made one loss nondeductible "shall be disregarded in determining the deductibility of
  // any other loss".
  function Clause_1_1091_1_e_SharesLeft(f: Facts, m: Matching, i: int): int
    requires Fits(f, m) && 0 <= i < |f.blocks|
  {
    f.blocks[i].shares - m.used[i]
  }

  predicate IsAvailable(f: Facts, m: Matching, s: int, i: int)
    requires Fits(f, m) && 0 <= s < |f.blocks| && 0 <= i < |f.blocks| && f.blocks[s].sale.Sold?
  {
    Replaces(f.blocks[s], f.blocks[i]) && Clause_1_1091_1_e_SharesLeft(f, m, i) > 0
  }

  // Block i, from block `from` on, is available and no other available block was acquired before it.
  predicate IsEarliest(f: Facts, m: Matching, s: int, from: nat, i: int)
    requires Fits(f, m) && 0 <= s < |f.blocks| && f.blocks[s].sale.Sold? && from <= |f.blocks|
  {
    (i == -1 || (from <= i < |f.blocks| && IsAvailable(f, m, s, i))) &&
    forall k :: from <= k < |f.blocks| && IsAvailable(f, m, s, k) ==>
      i != -1 &&
      Clause_1091_a_DayAcquired(f.blocks[s], f.blocks[i]).day <= Clause_1091_a_DayAcquired(f.blocks[s], f.blocks[k]).day
  }

  // (c) and (d): "in accordance with the order of acquisition (beginning with the earliest acquisition)".
  // The answer is -1 when no share is left that replaces the sold ones.
  function Clause_1_1091_1_d_Earliest(f: Facts, m: Matching, s: int, from: nat): int
    requires Fits(f, m) && 0 <= s < |f.blocks| && f.blocks[s].sale.Sold? && from <= |f.blocks|
    ensures IsEarliest(f, m, s, from, Clause_1_1091_1_d_Earliest(f, m, s, from))
    decreases |f.blocks| - from
  {
    if from == |f.blocks| then -1
    else
      var later := Clause_1_1091_1_d_Earliest(f, m, s, from + 1);
      if !IsAvailable(f, m, s, from) then later
      else if later == -1 then from
      else if Clause_1091_a_DayAcquired(f.blocks[s], f.blocks[from]).day <= Clause_1091_a_DayAcquired(f.blocks[s], f.blocks[later]).day then from
      else later
  }

  // The loss on the first `part` of `whole` shares, to the cent.
  function LossOn(loss: Cents, part: int, whole: int): Cents
    requires whole > 0
  {
    RoundRatio(loss * part, whole)
  }

  // (c) and (d): the shares sold are matched "with an equal number of the shares" acquired. The sections (b) and (c)
  // of the statute leave the choice of the shares to this regulation.
  function Clause_1_1091_1_c_d_Match(f: Facts, m: Matching, s: int, loss: Cents, left: int): Matching
    requires ValidFacts(f) && Fits(f, m)
    requires 0 <= s < |f.blocks| && f.blocks[s].sale.Sold? && 0 <= left <= f.blocks[s].shares
    ensures Fits(f, Clause_1_1091_1_c_d_Match(f, m, s, loss, left))
    decreases left
  {
    var i := Clause_1_1091_1_d_Earliest(f, m, s, 0);
    if left == 0 || i == -1 then m
    else
      var sold := f.blocks[s];
      var equalNumber := Min(left, Clause_1_1091_1_e_SharesLeft(f, m, i));
      var before := sold.shares - left;
      var part := LossOn(loss, before + equalNumber, sold.shares) - LossOn(loss, before, sold.shares);
      var next := Matching(
        m.used[i := m.used[i] + equalNumber],
        m.received[i := m.received[i] + part],
        m.disallowed[s := m.disallowed[s] + part],
        m.periods + [AddedPeriod(s, i, equalNumber, Clause_1223_3_DaysAdded(sold))]
      );
      Clause_1_1091_1_c_d_Match(f, next, s, loss, left - equalNumber)
  }

  // The loss realized on a sale, with the basis that earlier wash sales gave the shares.
  function Clause_1091_a_LossClaimed(f: Facts, m: Matching, s: int): Cents
    requires Fits(f, m) && 0 <= s < |f.blocks| && f.blocks[s].sale.Sold?
  {
    Pos(Clause_1091_d_Basis(f.blocks[s], m.received[s]) - f.blocks[s].sale.price)
  }

  function AfterSale(f: Facts, m: Matching, s: int): Matching
    requires ValidFacts(f) && Fits(f, m) && 0 <= s < |f.blocks| && f.blocks[s].sale.Sold?
    ensures Fits(f, AfterSale(f, m, s))
  {
    var loss := Clause_1091_a_LossClaimed(f, m, s);
    if loss > 0 && Clause_1091_a_LossMayBeDisallowed(f.blocks[s])
    then Clause_1_1091_1_c_d_Match(f, m, s, loss, f.blocks[s].shares)
    else m
  }

  // (b): "in the order in which the stock ... were disposed of (beginning with the earliest disposition)". When the
  // order on one day cannot be determined, "in the order in which they were originally acquired".
  predicate Clause_1_1091_1_b_IsBefore(f: Facts, a: int, b: int)
    requires ValidFacts(f) && 0 <= a < |f.blocks| && 0 <= b < |f.blocks|
    requires f.blocks[a].sale.Sold? && f.blocks[b].sale.Sold?
  {
    var x := f.blocks[a];
    var y := f.blocks[b];
    if x.sale.day != y.sale.day then x.sale.day < y.sale.day
    else if f.sameDayOrderKnown || x.acquired.day == y.acquired.day then a < b
    else x.acquired.day < y.acquired.day
  }

  predicate AreSales(f: Facts, order: seq<int>) {
    forall k :: 0 <= k < |order| ==> 0 <= order[k] < |f.blocks| && f.blocks[order[k]].sale.Sold?
  }

  function PutInOrder(f: Facts, s: int, order: seq<int>): seq<int>
    requires ValidFacts(f) && AreSales(f, order) && 0 <= s < |f.blocks| && f.blocks[s].sale.Sold?
    ensures AreSales(f, PutInOrder(f, s, order))
    ensures multiset(PutInOrder(f, s, order)) == multiset(order) + multiset([s])
  {
    if |order| == 0 then [s]
    else if Clause_1_1091_1_b_IsBefore(f, s, order[0]) then [s] + order
    else
      assert order == [order[0]] + order[1..];
      [order[0]] + PutInOrder(f, s, order[1..])
  }

  function SalesInOrder(f: Facts, from: nat): seq<int>
    requires ValidFacts(f) && from <= |f.blocks|
    ensures AreSales(f, SalesInOrder(f, from))
    decreases |f.blocks| - from
  {
    if from == |f.blocks| then []
    else
      var later := SalesInOrder(f, from + 1);
      if f.blocks[from].sale.Sold? then PutInOrder(f, from, later) else later
  }

  function AfterSales(f: Facts, m: Matching, order: seq<int>): Matching
    requires ValidFacts(f) && Fits(f, m) && AreSales(f, order)
    ensures Fits(f, AfterSales(f, m, order))
    decreases |order|
  {
    if |order| == 0 then m else AfterSales(f, AfterSale(f, m, order[0]), order[1..])
  }

  function NothingMatched(f: Facts): Matching
    requires ValidFacts(f)
    ensures Fits(f, NothingMatched(f))
  {
    var none := seq(|f.blocks|, i => 0);
    Matching(none, none, none, [])
  }

  function MatchAll(f: Facts): Matching
    requires ValidFacts(f)
    ensures Fits(f, MatchAll(f))
  {
    AfterSales(f, NothingMatched(f), SalesInOrder(f, 0))
  }

  function RequiredReturn(f: Facts): ReturnSnapshot
    requires ValidFacts(f)
  {
    var m := MatchAll(f);
    ReturnSnapshot(
      m.disallowed,
      seq(|f.blocks|, i requires 0 <= i < |f.blocks| => Clause_1091_d_Basis(f.blocks[i], m.received[i])),
      m.periods
    )
  }

  predicate ReturnObeys_IRC_1091(f: Facts, r: ReturnSnapshot) {
    ValidFacts(f) && r == RequiredReturn(f)
  }

  // ---------------------------------------------------------------------------
  // The check of the matching
  // ---------------------------------------------------------------------------

  function Violation(clause: string, reason: string, expected: int, actual: int): seq<ClauseViolation>
    ensures |Violation(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then [] else [ClauseViolation("IRC 1091", clause, reason, expected, actual)]
  }

  function CheckAmounts(clause: string, reason: string, need: seq<int>, have: seq<int>): seq<ClauseViolation>
    ensures |CheckAmounts(clause, reason, need, have)| == 0 <==> need == have
    decreases |need|
  {
    if |need| != |have| then Violation(clause, reason + " (number of blocks)", |need|, |have|)
    else if |need| == 0 then []
    else
      assert need == [need[0]] + need[1..] && have == [have[0]] + have[1..];
      Violation(clause, reason, need[0], have[0]) + CheckAmounts(clause, reason, need[1..], have[1..])
  }

  function CheckPeriods(need: seq<AddedPeriod>, have: seq<AddedPeriod>): seq<ClauseViolation>
    ensures |CheckPeriods(need, have)| == 0 <==> need == have
    decreases |need|
  {
    if |need| != |have| then Violation("1091(a)", "Number of matches", |need|, |have|)
    else if |need| == 0 then []
    else
      assert need == [need[0]] + need[1..] && have == [have[0]] + have[1..];
      Violation("1.1091-1(b)", "The block whose loss is disallowed", need[0].sold, have[0].sold)
      + Violation("1.1091-1(d)", "The block that replaces it", need[0].replacement, have[0].replacement)
      + Violation("1.1091-1(c)", "Shares matched", need[0].shares, have[0].shares)
      + Violation("1223(3)", "Days added to the holding period", need[0].days, have[0].days)
      + CheckPeriods(need[1..], have[1..])
  }

  function Check_IRC_1091(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1091(f, r)| == 0 <==> ReturnObeys_IRC_1091(f, r)
  {
    if !ValidFacts(f) then
      [ClauseViolation("IRC 1091", "facts", "A block has no shares or no name, or is sold before it was acquired", 1, 0)]
    else
      var need := RequiredReturn(f);
      CheckAmounts("1091(a)", "Loss not deductible", need.disallowed, r.disallowed)
      + CheckAmounts("1091(d)", "Basis", need.basis, r.basis)
      + CheckPeriods(need.periods, r.periods)
  }

  // ---------------------------------------------------------------------------
  // How the disallowed loss is reported: Form 8949 and Schedule D
  // ---------------------------------------------------------------------------

  // One sale. `adjustment` is the net amount for all the codes, as box 1g or the person states it.
  datatype RowFacts = RowFacts(proceeds: Cents, basis: Cents, washSale: bool, otherCodes: bool, adjustment: Cents)

  datatype RowLines = RowLines(codeW: bool, columnD: Dollars, columnE: Dollars, columnG: Dollars, columnH: Dollars)

  datatype TotalLines = TotalLines(columnD: Dollars, columnE: Dollars, columnG: Dollars, columnH: Dollars)

  // "drop cent amounts under 50 cents and increase cent amounts over 49 cents to the next dollar"
  function Clause_8949_WholeDollars(amount: Cents): Dollars {
    if amount < 0 then -RoundRatio(-amount, CENTS_PER_DOLLAR) else RoundRatio(amount, CENTS_PER_DOLLAR)
  }

  // Code W: "enter the amount of the nondeductible loss as a positive number in column (g)".
  predicate Clause_8949_g_IsNotNegative(f: RowFacts) {
    f.washSale && !f.otherCodes ==> f.adjustment >= 0
  }

  // Section 1091(a) disallows "any loss ... sustained". It takes away no more than the loss, so a sale with a
  // disallowed loss never shows a gain. Another code on the row changes the result before section 1091 applies.
  // The facts hold only the net amount of a row, so a net amount below 0 is not tested.
  predicate Clause_1091_a_NoMoreThanTheLoss(f: RowFacts) {
    f.washSale && f.adjustment > 0 ==> f.proceeds - f.basis + f.adjustment <= 0
  }

  function Clause_8949_h_GainOrLoss(columnD: Dollars, columnE: Dollars, columnG: Dollars): Dollars {
    columnD - columnE + columnG
  }

  function Check_IRC_1091_Form8949Row(f: RowFacts, r: RowLines): seq<ClauseViolation> {
    Violation("8949 (f)", "Code W", if f.washSale then 1 else 0, if r.codeW then 1 else 0)
    + Violation("8949 (d)", "Proceeds", Clause_8949_WholeDollars(f.proceeds), r.columnD)
    + Violation("8949 (e)", "Basis", Clause_8949_WholeDollars(f.basis), r.columnE)
    + Violation("8949 (g)", "Loss not deductible", Clause_8949_WholeDollars(f.adjustment), r.columnG)
    + Violation("8949 (h)", "Gain or loss", Clause_8949_h_GainOrLoss(r.columnD, r.columnE, r.columnG), r.columnH)
    + (if Clause_8949_g_IsNotNegative(f) then []
       else [ClauseViolation("IRC 1091", "8949 code W", "A disallowed loss is a positive number", 0, f.adjustment)])
    + (if Clause_1091_a_NoMoreThanTheLoss(f) then []
       else [ClauseViolation("IRC 1091", "1091(a) limit", "More is disallowed than the loss, in cents", f.basis - f.proceeds, f.adjustment)])
  }

  function SumOf(rows: seq<RowFacts>, amount: RowFacts -> Cents): Cents {
    if |rows| == 0 then 0 else amount(rows[0]) + SumOf(rows[1..], amount)
  }

  // "The total of the amounts in column (h) of line 2 of all your Forms 8949 should equal the amount you get by
  // combining columns (d), (e), and (g) on the corresponding line of Schedule D". Each column adds the cents and
  // rounds once.
  function Clause_8949_Line2(rows: seq<RowFacts>): TotalLines {
    var columnD := Clause_8949_WholeDollars(SumOf(rows, (row: RowFacts) => row.proceeds));
    var columnE := Clause_8949_WholeDollars(SumOf(rows, (row: RowFacts) => row.basis));
    var columnG := Clause_8949_WholeDollars(SumOf(rows, (row: RowFacts) => row.adjustment));
    TotalLines(columnD, columnE, columnG, Clause_8949_h_GainOrLoss(columnD, columnE, columnG))
  }

  // The sales of one line of Schedule D (or of one page of Form 8949) and its four columns.
  function Check_IRC_1091_ScheduleDLine(rows: seq<RowFacts>, line: TotalLines): seq<ClauseViolation>
    ensures |Check_IRC_1091_ScheduleDLine(rows, line)| == 0 <==> line == Clause_8949_Line2(rows)
  {
    var need := Clause_8949_Line2(rows);
    Violation("Schedule D (d)", "Total proceeds", need.columnD, line.columnD)
    + Violation("Schedule D (e)", "Total basis", need.columnE, line.columnE)
    + Violation("Schedule D (g)", "Total adjustments", need.columnG, line.columnG)
    + Violation("Schedule D (h)", "Total gain or loss", need.columnH, line.columnH)
  }

  // ---------------------------------------------------------------------------
  // Which text each clause comes from
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1091_a_Within61Days", [IrsSourceIds.USC_s1091__a, IrsSourceIds.CFR_s1_1091_1__a]),
      ClauseCitation("Clause_1091_a_DayAcquired", [IrsSourceIds.USC_s1091__a, IrsSourceIds.USC_s1091__f, IrsSourceIds.CFR_s1_1091_1__f]),
      ClauseCitation("Clause_1091_a_PurchaseOrTaxedExchange", [IrsSourceIds.USC_s1091__a, IrsSourceIds.CFR_s1_1091_1__f]),
      ClauseCitation("Clause_1091_a_AcquiredByTheTaxpayer", [IrsSourceIds.USC_s1091__a, IrsSourceIds.CORPUS_irs_pub_550_2025__wash_sales__b01]),
      ClauseCitation("Clause_1091_a_IsNewAcquisition", [IrsSourceIds.USC_s1091__a]),
      ClauseCitation("Clause_1091_a_CountsAfterItsSale", [IrsSourceIds.USC_s1091__a]),
      ClauseCitation("Clause_1091_a_LossMayBeDisallowed", [
        IrsSourceIds.USC_s1091__a, IrsSourceIds.CFR_s1_1091_1__a, IrsSourceIds.USC_s475__d_1, IrsSourceIds.USC_s1256__f_5,
        IrsSourceIds.CORPUS_irs_1040sd_inst_2025__wash_sales__b01
      ]),
      ClauseCitation("Clause_1091_a_LossClaimed", [IrsSourceIds.USC_s1091__a, IrsSourceIds.USC_s1091__d]),
      ClauseCitation("Clause_1091_d_Basis", [
        IrsSourceIds.USC_s1091__d, IrsSourceIds.CFR_s1_1091_1__h_ex2_p2, IrsSourceIds.CFR_s1_1091_2__a,
        IrsSourceIds.CORPUS_irs_pub_550_2025__wash_sales__b01
      ]),
      ClauseCitation("Clause_1223_3_DaysAdded", [IrsSourceIds.USC_s1223__3, IrsSourceIds.CFR_s1_1091_1__h_ex3]),
      ClauseCitation("Clause_1_1091_1_b_IsBefore", [IrsSourceIds.CFR_s1_1091_1__b]),
      ClauseCitation("Clause_1_1091_1_c_d_Match", [
        IrsSourceIds.USC_s1091__b, IrsSourceIds.USC_s1091__c, IrsSourceIds.CFR_s1_1091_1__c, IrsSourceIds.CFR_s1_1091_1__d,
        IrsSourceIds.CFR_s1_1091_1__h_ex1, IrsSourceIds.CFR_s1_1091_1__h_ex2
      ]),
      ClauseCitation("Clause_1_1091_1_d_Earliest", [IrsSourceIds.CFR_s1_1091_1__c, IrsSourceIds.CFR_s1_1091_1__d]),
      ClauseCitation("Clause_1_1091_1_e_SharesLeft", [IrsSourceIds.CFR_s1_1091_1__e]),
      ClauseCitation("Clause_8949_WholeDollars", [IrsSourceIds.CORPUS_irs_8949_inst_2025__rounding_off_to_whole_dollars__b01]),
      ClauseCitation("Clause_8949_g_IsNotNegative", [IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b38, IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b29]),
      ClauseCitation("Clause_1091_a_NoMoreThanTheLoss", [IrsSourceIds.USC_s1091__a]),
      ClauseCitation("Clause_8949_h_GainOrLoss", [IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b40, IrsSourceIds.CORPUS_irs_8949_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_8949_Line2", [IrsSourceIds.CORPUS_irs_8949_inst_2025__line_2__b01, IrsSourceIds.CORPUS_irs_8949_face_2025__face_part_i__b02])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1091_WashSales",
      coveredSections := [IrsSourceIds.SEC_USC_s1091, IrsSourceIds.SEC_CFR_s1_1091_1, IrsSourceIds.SEC_CFR_s1_1091_2],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1091__e, "Not covered yet: a loss on closing a short sale, or on a securities futures contract to sell. The engine takes the disallowed amount of such a sale as stated, like any other."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_1091_1__g, "Not covered yet: the date on which a short sale counts for the 61-day period. The module takes no short sales."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_1091_1__h, "The sentence that introduces the examples. It states no rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_1091_2__b, "Points to 26 CFR 1.1012-1(e) for fund shares with an average basis. The basis of the shares sold is an input here.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // The regulation's examples of section 1091(d)
  // ---------------------------------------------------------------------------

  // Section 1091(d) starts from the basis of the stock sold; Pub. 550 adds the loss to the cost. Both give one amount.
  lemma BasisIsCostPlusLoss(b: Block, soldBasis: Cents, soldPrice: Cents)
    requires b.owner.Person?
    ensures Clause_1091_d_Basis(b, soldBasis - soldPrice) == soldBasis + (b.cost - soldPrice)
  {}

  // 26 CFR 1.1091-2(a), examples 1 and 2: a share bought for $100 and sold for $80, then a new one for $90 or for $70.
  const OLD_COST := StatuteNumber(100, "for $100 in 1935", IrsSourceIds.CFR_s1_1091_2__a)
  const OLD_PRICE := StatuteNumber(80, "sold January 15, 1955, for $80", IrsSourceIds.CFR_s1_1091_2__a)
  const NEW_COST_1 := StatuteNumber(90, "same corporation for $90", IrsSourceIds.CFR_s1_1091_2__a)
  const NEW_BASIS_1 := StatuteNumber(110, "The basis of the new share is $110", IrsSourceIds.CFR_s1_1091_2__a)
  const NEW_COST_2 := StatuteNumber(70, "same corporation for $70", IrsSourceIds.CFR_s1_1091_2__a)
  const NEW_BASIS_2 := StatuteNumber(90, "The basis of the new share is $90", IrsSourceIds.CFR_s1_1091_2__a)

  lemma Example_1_1091_2(b: Block)
    requires b.owner.Person?
    ensures b.cost == NEW_COST_1.value ==> Clause_1091_d_Basis(b, OLD_COST.value - OLD_PRICE.value) == NEW_BASIS_1.value
    ensures b.cost == NEW_COST_2.value ==> Clause_1091_d_Basis(b, OLD_COST.value - OLD_PRICE.value) == NEW_BASIS_2.value
  {}

  // ---------------------------------------------------------------------------
  // The disallowed loss is not lost: it is in the basis of the replacement
  // ---------------------------------------------------------------------------

  lemma SumAfterChange(amounts: seq<Cents>, i: nat, amount: Cents)
    requires i < |amounts|
    ensures SumSeq(amounts[i := amount]) == SumSeq(amounts) - amounts[i] + amount
    decreases |amounts|
  {
    if i == 0 {
      assert amounts[i := amount][1..] == amounts[1..];
    } else {
      assert amounts[i := amount][1..] == amounts[1..][i - 1 := amount];
      SumAfterChange(amounts[1..], i - 1, amount);
    }
  }

  lemma MatchKeepsTheTotal(f: Facts, m: Matching, s: int, loss: Cents, left: int)
    requires ValidFacts(f) && Fits(f, m)
    requires 0 <= s < |f.blocks| && f.blocks[s].sale.Sold? && 0 <= left <= f.blocks[s].shares
    requires SumSeq(m.disallowed) == SumSeq(m.received)
    ensures var after := Clause_1_1091_1_c_d_Match(f, m, s, loss, left);
            SumSeq(after.disallowed) == SumSeq(after.received)
    decreases left
  {
    var i := Clause_1_1091_1_d_Earliest(f, m, s, 0);
    if left != 0 && i != -1 {
      var sold := f.blocks[s];
      var equalNumber := Min(left, Clause_1_1091_1_e_SharesLeft(f, m, i));
      var before := sold.shares - left;
      var part := LossOn(loss, before + equalNumber, sold.shares) - LossOn(loss, before, sold.shares);
      var next := Matching(
        m.used[i := m.used[i] + equalNumber],
        m.received[i := m.received[i] + part],
        m.disallowed[s := m.disallowed[s] + part],
        m.periods + [AddedPeriod(s, i, equalNumber, Clause_1223_3_DaysAdded(sold))]
      );
      SumAfterChange(m.received, i, m.received[i] + part);
      SumAfterChange(m.disallowed, s, m.disallowed[s] + part);
      MatchKeepsTheTotal(f, next, s, loss, left - equalNumber);
    }
  }

  lemma SalesKeepTheTotal(f: Facts, m: Matching, order: seq<int>)
    requires ValidFacts(f) && Fits(f, m) && AreSales(f, order)
    requires SumSeq(m.disallowed) == SumSeq(m.received)
    ensures var after := AfterSales(f, m, order);
            SumSeq(after.disallowed) == SumSeq(after.received)
    decreases |order|
  {
    if |order| > 0 {
      var s := order[0];
      var loss := Clause_1091_a_LossClaimed(f, m, s);
      if loss > 0 && Clause_1091_a_LossMayBeDisallowed(f.blocks[s]) {
        MatchKeepsTheTotal(f, m, s, loss, f.blocks[s].shares);
      }
      SalesKeepTheTotal(f, AfterSale(f, m, s), order[1..]);
    }
  }

  // What section 1091(d) adds to the cost of all blocks.
  function AddedToBasis(blocks: seq<Block>, basis: seq<Cents>): Cents
    requires |blocks| == |basis|
  {
    if |blocks| == 0 then 0 else basis[0] - blocks[0].cost + AddedToBasis(blocks[1..], basis[1..])
  }

  // The part of the disallowed loss that went to shares bought by an IRA.
  function LostInAnIra(blocks: seq<Block>, received: seq<Cents>): Cents
    requires |blocks| == |received|
  {
    if |blocks| == 0 then 0
    else (if blocks[0].owner.IraOf? then received[0] else 0) + LostInAnIra(blocks[1..], received[1..])
  }

  lemma ReceivedIsAddedOrLost(blocks: seq<Block>, received: seq<Cents>, basis: seq<Cents>)
    requires |blocks| == |received| == |basis|
    requires forall i :: 0 <= i < |blocks| ==> basis[i] == Clause_1091_d_Basis(blocks[i], received[i])
    ensures SumSeq(received) == AddedToBasis(blocks, basis) + LostInAnIra(blocks, received)
    decreases |blocks|
  {
    if |blocks| > 0 {
      forall i | 0 <= i < |blocks| - 1
        ensures basis[1..][i] == Clause_1091_d_Basis(blocks[1..][i], received[1..][i])
      {
        assert basis[1..][i] == basis[i + 1];
      }
      ReceivedIsAddedOrLost(blocks[1..], received[1..], basis[1..]);
    }
  }

  // Every cent that a return may not deduct is in the basis of a replacement, or was lost to an IRA (Rev. Rul. 2008-5).
  lemma DisallowedLossIsInTheBasis(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1091(f, r)
    ensures |r.basis| == |f.blocks|
    ensures SumSeq(r.disallowed) == AddedToBasis(f.blocks, r.basis) + LostInAnIra(f.blocks, MatchAll(f).received)
    ensures (forall i :: 0 <= i < |f.blocks| ==> f.blocks[i].owner.Person?) ==> SumSeq(r.disallowed) == AddedToBasis(f.blocks, r.basis)
  {
    SalesKeepTheTotal(f, NothingMatched(f), SalesInOrder(f, 0));
    ReceivedIsAddedOrLost(f.blocks, MatchAll(f).received, r.basis);
    if forall i :: 0 <= i < |f.blocks| ==> f.blocks[i].owner.Person? {
      NothingLostWithoutAnIra(f.blocks, MatchAll(f).received);
    }
  }

  lemma NothingLostWithoutAnIra(blocks: seq<Block>, received: seq<Cents>)
    requires |blocks| == |received|
    requires forall i :: 0 <= i < |blocks| ==> blocks[i].owner.Person?
    ensures LostInAnIra(blocks, received) == 0
    decreases |blocks|
  {}

  // The results of all sales, as the return shows them.
  function AllResults(blocks: seq<Block>, basis: seq<Cents>, disallowed: seq<Cents>): Cents
    requires |blocks| == |basis| == |disallowed|
  {
    if |blocks| == 0 then 0
    else (if blocks[0].sale.Sold? then blocks[0].sale.price - basis[0] + disallowed[0] else 0)
         + AllResults(blocks[1..], basis[1..], disallowed[1..])
  }

  // The same sales with no section 1091: the price less the cost.
  function AllResultsAtCost(blocks: seq<Block>): Cents {
    if |blocks| == 0 then 0
    else (if blocks[0].sale.Sold? then blocks[0].sale.price - blocks[0].cost else 0) + AllResultsAtCost(blocks[1..])
  }

  lemma ResultsDifferByTheBasisAdded(blocks: seq<Block>, basis: seq<Cents>, disallowed: seq<Cents>)
    requires |blocks| == |basis| == |disallowed|
    requires forall i :: 0 <= i < |blocks| ==> blocks[i].sale.Sold?
    ensures AllResults(blocks, basis, disallowed) == AllResultsAtCost(blocks) - AddedToBasis(blocks, basis) + SumSeq(disallowed)
    decreases |blocks|
  {
    if |blocks| > 0 {
      ResultsDifferByTheBasisAdded(blocks[1..], basis[1..], disallowed[1..]);
    }
  }

  // Section 1091 postpones a loss and takes none away: when a person has sold every share, and no IRA bought any, the
  // results add up to what they are without the section.
  lemma LossIsOnlyPostponed(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1091(f, r)
    requires forall i :: 0 <= i < |f.blocks| ==> f.blocks[i].sale.Sold? && f.blocks[i].owner.Person?
    ensures |r.basis| == |f.blocks| && |r.disallowed| == |f.blocks|
    ensures AllResults(f.blocks, r.basis, r.disallowed) == AllResultsAtCost(f.blocks)
  {
    DisallowedLossIsInTheBasis(f, r);
    ResultsDifferByTheBasisAdded(f.blocks, r.basis, r.disallowed);
  }

  // ---------------------------------------------------------------------------
  // Shares do not replace themselves (Rev. Rul. 56-602)
  // ---------------------------------------------------------------------------

  lemma OnePurchaseMatchesNothing(f: Facts, order: seq<int>)
    requires ValidFacts(f) && AreSales(f, order)
    requires forall i, j :: 0 <= i < |f.blocks| && 0 <= j < |f.blocks| ==> f.blocks[i].purchase == f.blocks[j].purchase
    ensures AfterSales(f, NothingMatched(f), order) == NothingMatched(f)
    decreases |order|
  {
    if |order| > 0 {
      var m := NothingMatched(f);
      assert Clause_1_1091_1_d_Earliest(f, m, order[0], 0) == -1;
      assert AfterSale(f, m, order[0]) == m;
      OnePurchaseMatchesNothing(f, order[1..]);
    }
  }

  // A person who made one purchase, and sold all or any part of it on any days, has no wash sale.
  lemma OnePurchaseIsNeverAWashSale(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1091(f, r)
    requires forall i, j :: 0 <= i < |f.blocks| && 0 <= j < |f.blocks| ==> f.blocks[i].purchase == f.blocks[j].purchase
    ensures |r.disallowed| == |f.blocks| && forall i :: 0 <= i < |f.blocks| ==> r.disallowed[i] == 0
    ensures r.periods == []
  {
    OnePurchaseMatchesNothing(f, SalesInOrder(f, 0));
  }

  // ---------------------------------------------------------------------------
  // The earliest sale comes first (26 CFR 1.1091-1(b))
  // ---------------------------------------------------------------------------

  predicate EarliestFirst(f: Facts, order: seq<int>)
    requires AreSales(f, order)
  {
    forall a, b :: 0 <= a < b < |order| ==> f.blocks[order[a]].sale.day <= f.blocks[order[b]].sale.day
  }

  lemma PutInOrderKeepsTheOrder(f: Facts, s: int, order: seq<int>)
    requires ValidFacts(f) && AreSales(f, order) && 0 <= s < |f.blocks| && f.blocks[s].sale.Sold?
    requires EarliestFirst(f, order)
    ensures EarliestFirst(f, PutInOrder(f, s, order))
    decreases |order|
  {
    if |order| > 0 && !Clause_1_1091_1_b_IsBefore(f, s, order[0]) {
      var rest := PutInOrder(f, s, order[1..]);
      PutInOrderKeepsTheOrder(f, s, order[1..]);
      forall k | 0 <= k < |rest|
        ensures f.blocks[order[0]].sale.day <= f.blocks[rest[k]].sale.day
      {
        assert rest[k] in multiset(rest);
        assert multiset(rest) == multiset(order[1..]) + multiset{s};
        if rest[k] != s {
          assert rest[k] in order[1..];
          var j :| 0 <= j < |order[1..]| && order[1..][j] == rest[k];
          assert order[j + 1] == rest[k];
        }
      }
    }
  }

  lemma SalesAreInOrder(f: Facts, from: nat)
    requires ValidFacts(f) && from <= |f.blocks|
    ensures EarliestFirst(f, SalesInOrder(f, from))
    ensures forall s :: from <= s < |f.blocks| && f.blocks[s].sale.Sold? ==> multiset(SalesInOrder(f, from))[s] == 1
    ensures forall k :: 0 <= k < |SalesInOrder(f, from)| ==> SalesInOrder(f, from)[k] >= from
    decreases |f.blocks| - from
  {
    if from < |f.blocks| {
      SalesAreInOrder(f, from + 1);
      if f.blocks[from].sale.Sold? {
        var later := SalesInOrder(f, from + 1);
        var all := PutInOrder(f, from, later);
        PutInOrderKeepsTheOrder(f, from, later);
        assert multiset(all) == multiset(later) + multiset{from};
        assert from !in later;
        assert from !in multiset(later);
        forall k | 0 <= k < |all|
          ensures all[k] >= from
        {
          assert all[k] in multiset(all);
          if all[k] != from { assert all[k] in later; }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // No more is disallowed than the loss
  // ---------------------------------------------------------------------------

  lemma WholeLoss(loss: Cents, shares: int)
    requires loss >= 0 && shares > 0
    ensures LossOn(loss, 0, shares) == 0
    ensures LossOn(loss, shares, shares) == loss
  {
    var d := 1 + 1;
    assert d * (loss * shares) + shares == loss * (d * shares) + shares;
    QuotientIs(d * (loss * shares) + shares, d * shares, loss);
    QuotientIs(shares, d * shares, 0);
  }

  lemma QuotientIs(top: int, bottom: int, quotient: int)
    requires bottom > 0 && quotient * bottom <= top < quotient * bottom + bottom
    ensures top / bottom == quotient
  {
    var q := top / bottom;
    assert q * bottom <= top < q * bottom + bottom;
    if q > quotient {
      assert q * bottom >= (quotient + 1) * bottom;
    } else if q < quotient {
      assert quotient * bottom >= (q + 1) * bottom;
    }
  }

  lemma PartsGrow(loss: Cents, a: int, b: int, shares: int)
    requires loss >= 0 && 0 <= a <= b && shares > 0
    ensures LossOn(loss, a, shares) <= LossOn(loss, b, shares)
  {
    assert loss * a <= loss * b;
    RoundRatioMonotone(loss * a, loss * b, shares);
  }

  lemma MatchStaysWithinTheLoss(f: Facts, m: Matching, s: int, loss: Cents, left: int)
    requires ValidFacts(f) && Fits(f, m) && loss >= 0
    requires 0 <= s < |f.blocks| && f.blocks[s].sale.Sold? && 0 <= left <= f.blocks[s].shares
    requires m.disallowed[s] == LossOn(loss, f.blocks[s].shares - left, f.blocks[s].shares)
    ensures var after := Clause_1_1091_1_c_d_Match(f, m, s, loss, left);
            && 0 <= after.disallowed[s] <= loss
            && (forall i :: 0 <= i < |f.blocks| ==> after.received[i] >= m.received[i])
            && (forall i :: 0 <= i < |f.blocks| && i != s ==> after.disallowed[i] == m.disallowed[i])
    decreases left
  {
    var sold := f.blocks[s];
    var before := sold.shares - left;
    WholeLoss(loss, sold.shares);
    PartsGrow(loss, 0, before, sold.shares);
    PartsGrow(loss, before, sold.shares, sold.shares);
    var i := Clause_1_1091_1_d_Earliest(f, m, s, 0);
    if left != 0 && i != -1 {
      var equalNumber := Min(left, Clause_1_1091_1_e_SharesLeft(f, m, i));
      var part := LossOn(loss, before + equalNumber, sold.shares) - LossOn(loss, before, sold.shares);
      PartsGrow(loss, before, before + equalNumber, sold.shares);
      var next := Matching(
        m.used[i := m.used[i] + equalNumber],
        m.received[i := m.received[i] + part],
        m.disallowed[s := m.disallowed[s] + part],
        m.periods + [AddedPeriod(s, i, equalNumber, Clause_1223_3_DaysAdded(sold))]
      );
      MatchStaysWithinTheLoss(f, next, s, loss, left - equalNumber);
    }
  }

  // The loss of block i that is not deductible is between 0 and the loss, with the basis that the block has.
  predicate WithinTheLoss(f: Facts, m: Matching, i: int)
    requires Fits(f, m) && 0 <= i < |f.blocks|
  {
    0 <= m.received[i] &&
    0 <= m.disallowed[i] &&
    (m.disallowed[i] > 0 ==> f.blocks[i].sale.Sold? && m.disallowed[i] <= Clause_1091_a_LossClaimed(f, m, i))
  }

  lemma SalesStayWithinTheLoss(f: Facts, m: Matching, order: seq<int>)
    requires ValidFacts(f) && Fits(f, m) && AreSales(f, order)
    requires forall i :: 0 <= i < |f.blocks| ==> WithinTheLoss(f, m, i)
    requires forall k :: 0 <= k < |order| ==> m.disallowed[order[k]] == 0 && multiset(order)[order[k]] == 1
    ensures forall i :: 0 <= i < |f.blocks| ==> WithinTheLoss(f, AfterSales(f, m, order), i)
    decreases |order|
  {
    if |order| > 0 {
      var s := order[0];
      var next := AfterSale(f, m, s);
      var loss := Clause_1091_a_LossClaimed(f, m, s);
      if loss > 0 && Clause_1091_a_LossMayBeDisallowed(f.blocks[s]) {
        WholeLoss(loss, f.blocks[s].shares);
        MatchStaysWithinTheLoss(f, m, s, loss, f.blocks[s].shares);
      }
      assert order == [s] + order[1..];
      assert multiset(order) == multiset{s} + multiset(order[1..]);
      forall k | 0 <= k < |order[1..]|
        ensures next.disallowed[order[1..][k]] == 0 && multiset(order[1..])[order[1..][k]] == 1
      {
        assert order[1..][k] == order[k + 1];
        assert order[1..][k] in multiset(order[1..]);
        assert order[1..][k] != s;
      }
      forall i | 0 <= i < |f.blocks|
        ensures WithinTheLoss(f, next, i)
      {
        assert WithinTheLoss(f, m, i);
      }
      SalesStayWithinTheLoss(f, next, order[1..]);
    }
  }

  // Section 1091(a) disallows a loss, and never more than the loss: no sale turns into a gain, and a gain stays as it is.
  lemma NoMoreThanTheLossIsDisallowed(f: Facts, r: ReturnSnapshot, i: int)
    requires ReturnObeys_IRC_1091(f, r) && 0 <= i < |f.blocks|
    ensures |r.disallowed| == |f.blocks| && |r.basis| == |f.blocks|
    ensures r.disallowed[i] >= 0
    ensures r.disallowed[i] > 0 ==> f.blocks[i].sale.Sold? && f.blocks[i].sale.price - r.basis[i] + r.disallowed[i] <= 0
  {
    var m := NothingMatched(f);
    var order := SalesInOrder(f, 0);
    SalesAreInOrder(f, 0);
    forall k | 0 <= k < |order|
      ensures m.disallowed[order[k]] == 0 && multiset(order)[order[k]] == 1
    {}
    SalesStayWithinTheLoss(f, m, order);
    assert WithinTheLoss(f, MatchAll(f), i);
  }
}
