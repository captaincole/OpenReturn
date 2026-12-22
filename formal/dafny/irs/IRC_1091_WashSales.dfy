/*
 * Section 1091: a loss on stock or securities that the taxpayer replaces within 30 days before or after
 * the sale. The loss is not deductible. It goes into the basis of the replacement.
 *
 * Two checks:
 *   - `Check_IRC_1091` takes every block of shares a person bought and sold. It works out share by share
 *     which one replaces which, as 26 CFR 1.1091-1(b) to (e) direct. It compares the loss disallowed on
 *     each sale, and the basis and the added holding period of the shares. A block that is only partly a
 *     replacement is not averaged: it has two parts. How a purchase is divided into blocks changes
 *     nothing (`SplittingABlockChangesNothing`), but for the rounding of each block to the cent.
 *   - `Check_IRC_1091_Form8949Row` and `Check_IRC_1091_ScheduleDLine` take the disallowed loss as given,
 *     and compare how Form 8949 and Schedule D report it.
 *
 * What this says about the engine. The engine does not look for wash sales. It takes the amount that the
 * broker prints (Form 1099-B box 1g) or that the person states as the adjustment of a sale. Only the
 * second pair of checks runs on what the engine figures. The first check proves the rule itself, on the
 * regulation's examples and the published rulings. No engine code does that matching, so a passing sweep
 * does not say that a return found all its wash sales.
 *
 * What a row of Form 8949 cannot show. A row can hold several lots, with "VARIOUS" as the date, and some of
 * them can have a gain. The code W amount is limited by the losses of its lots, which the row does not
 * print. So a row with more in column (g) than its loss, or with a gain, is not proved wrong here. Whether
 * a stated amount has a loss behind it is a question for the intake.
 *
 * An open question. No text says whether shares count as a replacement when they were sold on or before
 * the day of the loss sale. There are three readings (`1091A-REPLACEMENT-ALREADY-SOLD`). A return that
 * follows any one of them passes. A violation shows the amounts of the reading that the module chose.
 *
 * Inputs that are legal judgments:
 *   - Whether the property is stock or a security. A digital asset is one only when it is "also stock or
 *     securities" (Schedule D instructions). Bitcoin is stated as `OtherProperty`.
 *   - Which securities are substantially identical: they have the same name in `security` or `optionOn`.
 *   - Which contract is one to acquire. A put that the person wrote deep in the money is in substance such a
 *     contract (Rev. Rul. 85-87), and is stated with `optionOn` and the day it was written.
 *   - Whether the seller is a dealer.
 *   - Who the buyer is. A purchase in the name of a spouse, a relative or a corporation that is in substance
 *     the taxpayer's own is stated as the taxpayer's. Where spouses own half of each purchase as community
 *     property, half of the shares are stated for each.
 *
 * Blocks of one day and one price that differ in nothing else are matched in the order of the list. No text
 * says which of them comes first. An option that is exercised is one block with two days: the day of the
 * option and the day the shares came (Rev. Rul. 56-452).
 *
 * What the module does not cover:
 *   - Losses on short sales and on securities futures contracts to sell (section 1091(e), 26 CFR 1.1091-1(g)).
 *   - Residual interests in a REMIC, with a period of 6 months (section 860F(d)), and straddles
 *     (26 CFR 1.1092(b)-1T).
 *   - Fund shares with an average basis (26 CFR 1.1012-1(e)).
 *   - With the reading `AcquiredIsEnough` only: a disallowed loss that goes to shares already sold. The module
 *     adds it to their basis and does not test that added part again. No amounts would satisfy that reading.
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
    reason := "Section 1091(a) and 26 CFR 1.1091-1(a) disallow the loss when the taxpayer has acquired the stock. Neither names a spouse. Gummey v. Commissioner, 26 B.T.A. 894, held that spouses are separate taxpayers here, also on a joint return. Pub. 550 says that a purchase by the spouse, or by a corporation the person controls, is a wash sale too, and cites nothing. When the spouse's account is in substance the seller's, the loss is disallowed (Brochon, 30 B.T.A. 404; Morse, 34 B.T.A. 943): that is an input here. A planned purchase by a spouse can lose the deduction under section 267, which is another section."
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

  // The first counts every acquisition. The second counts shares held after the day of the loss sale. The third
  // counts shares that are held when the loss sale is reached in the order of 26 CFR 1.1091-1(b).
  datatype SoldReplacementReading = AcquiredIsEnough | HeldAfterThatDay | HeldInOrderOfSales
  const ACTIVE_SOLD_REPLACEMENT_RULE: RuleChoice<SoldReplacementReading> := RuleChoice(
    id := "1091A-REPLACEMENT-ALREADY-SOLD",
    chosen := HeldAfterThatDay,
    rejected := AcquiredIsEnough,
    chosenSource := IrsSourceIds.USC_s1091__a,
    rejectedSource := IrsSourceIds.USC_s1091__a,
    reason := "OPEN. The statute asks whether the taxpayer has acquired the replacement within the period, not whether the taxpayer still holds it. Read that way, two lots bought within 30 days and both sold at a loss replace each other. The loss of each goes into the basis of the other (section 1091(d)), so it raises a loss that was figured before, also of a closed year, and that larger loss is then not disallowed as section 1091(a) says. No amounts satisfy both subsections. The purpose stated in Rev. Rul. 56-602, a position given up for only a few days, points to shares that are held after the day of the loss sale. That reading always disallows the whole loss of a share that is replaced (WholeLossIsDisallowed), so the module chose it. A third reading, HeldInOrderOfSales, takes the sales of one day one after the other, as 26 CFR 1.1091-1(b) orders them, and counts the shares held at that moment. The total of the results is the same under all three. Which sale shows the loss, its term and its year can differ. No ruling decides it, and the check accepts all three."
  )

  datatype TotalReading = CentsUntilTheTotal | PrintedRowsAdded
  const ACTIVE_TOTAL_ROUNDING_RULE: RuleChoice<TotalReading> := RuleChoice(
    id := "8949-LINE-2-CENTS",
    chosen := CentsUntilTheTotal,
    rejected := PrintedRowsAdded,
    chosenSource := IrsSourceIds.USC_s6102__c + "; " + IrsSourceIds.CFR_s301_6102_1__c,
    rejectedSource := IrsSourceIds.CORPUS_irs_8949_face_2025__face_part_i__b02,
    reason := "Line 2 of Form 8949 says to add the amounts in columns (d), (e), (g) and (h), and its instructions round all amounts. Read by the letter, the total adds the whole dollars that the rows print. Section 6102(c) keeps the cents of the items of a computation and rounds only the final amount. The regulation gives the case: each item of receipt counts at its exact amount, including cents, in the total receipts. The 2025 Schedule D instructions say the same for a line that adds amounts. So two rows that each print $10 for $10.40 can have a total of $21."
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
        "HeldAfterThatDay", "AcquiredIsEnough or HeldInOrderOfSales",
        ACTIVE_SOLD_REPLACEMENT_RULE.chosenSource, ACTIVE_SOLD_REPLACEMENT_RULE.rejectedSource,
        "Shares of another purchase in the period were sold on or before the day of the loss sale",
        ACTIVE_SOLD_REPLACEMENT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_TOTAL_ROUNDING_RULE.id, "IRC_1091_WashSales", "form_mechanics",
        "CentsUntilTheTotal", "PrintedRowsAdded",
        ACTIVE_TOTAL_ROUNDING_RULE.chosenSource, ACTIVE_TOTAL_ROUNDING_RULE.rejectedSource,
        "Two or more sales with cents on one page of Form 8949 or one line of Schedule D",
        ACTIVE_TOTAL_ROUNDING_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and result
  // ---------------------------------------------------------------------------

  // Money in the smallest part that states each share exactly: `unitsPerCent` of them are one cent.
  type Amount = int

  // Days are counted from any fixed day.
  datatype Day = NoDay | On(day: int)

  // The two spouses of a joint return are two persons.
  datatype Owner = Person(id: int) | IraOf(id: int)

  datatype Property = StockOrSecurity | OtherProperty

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

  datatype Sale = Held | Sold(day: int, price: Amount, seller: Seller)

  datatype Share = Share(
    property: Property,
    security: string,    // what the share is; identical securities have the same name
    optionOn: string,    // the security that this contract or option is to acquire; "" when none
    purchase: int,       // shares of one purchase have the same number
    owner: Owner,
    manner: Manner,
    acquired: Day,       // the day the security was acquired
    optionEntered: Day,  // the day the contract or option was entered into
    cost: Amount,        // what was paid for one share, before any amount of section 1091(d)
    sale: Sale
  )

  // A number of equal shares, bought and sold together.
  datatype Block = Block(shares: int, share: Share)

  datatype Facts = Facts(
    blocks: seq<Block>,
    // True when the order of the sales on one day is known. The list is then in that order.
    sameDayOrderKnown: bool,
    unitsPerCent: int
  )

  // Shares of one block with one basis and one added holding period.
  datatype Part = Part(shares: int, basis: Cents, daysAdded: int)

  datatype BlockResult = BlockResult(disallowed: Cents, parts: seq<Part>)

  // One result for each block, in the order of the facts.
  datatype ReturnSnapshot = ReturnSnapshot(blocks: seq<BlockResult>)

  predicate ValidShare(b: Share) {
    b.security != "" && (b.sale.Sold? ==> b.acquired.On? && b.acquired.day <= b.sale.day)
  }

  // A sale before the purchase is a short sale (section 1091(e)), which the module does not cover.
  predicate ValidFacts(f: Facts) {
    f.unitsPerCent > 0 &&
    forall i :: 0 <= i < |f.blocks| ==> f.blocks[i].shares > 0 && ValidShare(f.blocks[i].share)
  }

  function Copies(b: Share, n: nat): seq<Share> {
    seq(n, i => b)
  }

  // Every share of the blocks, one by one. The rules below see only this list.
  function SharesOf(blocks: seq<Block>): seq<Share> {
    if |blocks| == 0 then [] else Copies(blocks[0].share, Pos(blocks[0].shares)) + SharesOf(blocks[1..])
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
  function Clause_1091_a_DayAcquired(sold: Share, b: Share): Day
    requires sold.sale.Sold?
  {
    var asSecurity := if b.security == sold.security then DayInPeriod(sold.sale.day, b.acquired) else NoDay;
    var byContract := if b.optionOn == sold.security then DayInPeriod(sold.sale.day, b.optionEntered) else NoDay;
    Earlier(asSecurity, byContract)
  }

  // "by purchase or by an exchange on which the entire amount of gain or loss was recognized by law"
  predicate Clause_1091_a_PurchaseOrTaxedExchange(b: Share) {
    b.manner.Purchase? || b.manner.TaxedExchange?
  }

  // "the taxpayer has acquired"
  predicate Clause_1091_a_AcquiredByTheTaxpayer(sold: Share, b: Share) {
    var samePersonOrSpouse := b.owner.id == sold.owner.id || ACTIVE_SPOUSE_PURCHASE_RULE.chosen.SpouseToo?;
    match b.owner
    case Person(_) => samePersonOrSpouse
    case IraOf(_) => samePersonOrSpouse && ACTIVE_IRA_PURCHASE_RULE.chosen.OwnersPurchase?
  }

  // The rest of the lot that is sold in part, and the sold shares themselves, replace nothing.
  predicate Clause_1091_a_IsNewAcquisition(sold: Share, b: Share) {
    match ACTIVE_SAME_PURCHASE_RULE.chosen
    case AnotherPurchase => b.purchase != sold.purchase
    case AnyPurchase => true
  }

  // Share i was perhaps sold before share s was. Three readings of "has acquired" say whether it still counts.
  predicate Clause_1091_a_CountsAfterItsSale(reading: SoldReplacementReading, orderKnown: bool, shares: seq<Share>, s: int, i: int)
    requires AreValid(shares) && 0 <= s < |shares| && 0 <= i < |shares| && shares[s].sale.Sold?
  {
    match reading
    case AcquiredIsEnough => true
    case HeldAfterThatDay => shares[i].sale.Sold? ==> shares[i].sale.day > shares[s].sale.day
    case HeldInOrderOfSales => shares[i].sale.Sold? ==> Clause_1_1091_1_b_IsBefore(orderKnown, shares, s, i)
  }

  predicate AreValid(shares: seq<Share>) {
    forall i :: 0 <= i < |shares| ==> ValidShare(shares[i])
  }

  // "any loss claimed to have been sustained from any sale ... of shares of stock or securities". The Schedule D
  // instructions apply it to digital assets only when they are "also stock or securities".
  predicate Clause_1091_a_IsStockOrSecurity(sold: Share) {
    sold.property.StockOrSecurity?
  }

  // "unless the taxpayer is a dealer in stock or securities and the loss is sustained in a transaction made in
  // the ordinary course of such business"; section 475(d)(1) and section 1256(f)(5) for marked-to-market losses.
  predicate Clause_1091_a_LossMayBeDisallowed(sold: Share)
    requires sold.sale.Sold?
  {
    sold.owner.Person? && Clause_1091_a_IsStockOrSecurity(sold) &&
    match sold.sale.seller
    case Investor => true
    case DealerInOrdinaryCourse => false
    case TraderNotDealer => ACTIVE_TRADER_RULE.chosen.DealersOnly?
    case MarkedToMarket => false
    case MoneyMarketRedemption => ACTIVE_MONEY_MARKET_RULE.chosen.LikeOtherShares?
  }

  predicate Replaces(sold: Share, b: Share)
    requires sold.sale.Sold?
  {
    Clause_1091_a_DayAcquired(sold, b).On? &&
    Clause_1091_a_PurchaseOrTaxedExchange(b) &&
    Clause_1091_a_AcquiredByTheTaxpayer(sold, b) &&
    Clause_1091_a_IsNewAcquisition(sold, b)
  }

  // ---------------------------------------------------------------------------
  // Section 1091(d) and section 1223(3)
  // ---------------------------------------------------------------------------

  // The basis of the stock sold, "increased or decreased ... by the difference, if any, between the price at which
  // the property was acquired and the price at which such substantially identical stock ... were sold". For the
  // share that replaces this is the cost plus the loss (BasisIsCostPlusLoss below).
  function Clause_1091_d_Basis(b: Share, lossReceived: Amount): Amount {
    b.cost + (if b.owner.IraOf? && ACTIVE_IRA_BASIS_RULE.chosen.LossIsLost? then 0 else lossReceived)
  }

  // "there shall be included the period for which he held the stock ... the loss from the sale ... of which was not
  // deductible". The day of the purchase does not count and the day of the sale does. A share that was itself a
  // replacement brings the days that were added to it.
  function Clause_1223_3_DaysAdded(sold: Share, daysAddedToSold: int): int
    requires ValidShare(sold) && sold.sale.Sold?
  {
    sold.sale.day - sold.acquired.day + daysAddedToSold
  }

  // ---------------------------------------------------------------------------
  // 26 CFR 1.1091-1(b) to (e): which shares are matched
  // ---------------------------------------------------------------------------

  // For each share: whether it has replaced a share sold at a loss, the loss it took over, the days added to its
  // holding period, and the loss of its own sale that is not deductible.
  datatype Matching = Matching(used: seq<bool>, received: seq<Amount>, days: seq<int>, disallowed: seq<Amount>)

  predicate Fits(shares: seq<Share>, m: Matching) {
    |m.used| == |shares| && |m.received| == |shares| && |m.days| == |shares| && |m.disallowed| == |shares|
  }

  // How the shares are matched, apart from the shares themselves.
  datatype Method = Method(reading: SoldReplacementReading, orderKnown: bool)

  // (e): an acquisition that made one loss nondeductible "shall be disregarded in determining the deductibility of
  // any other loss".
  predicate Clause_1_1091_1_e_NotUsed(m: Matching, i: int)
    requires 0 <= i < |m.used|
  {
    !m.used[i]
  }

  predicate IsAvailable(how: Method, shares: seq<Share>, m: Matching, s: int, i: int)
    requires AreValid(shares) && Fits(shares, m)
    requires 0 <= s < |shares| && 0 <= i < |shares| && shares[s].sale.Sold?
  {
    Clause_1_1091_1_e_NotUsed(m, i) &&
    Replaces(shares[s], shares[i]) &&
    Clause_1091_a_CountsAfterItsSale(how.reading, how.orderKnown, shares, s, i)
  }

  // Share i, from share `from` on, is available and no other available share was acquired before it.
  predicate IsEarliest(how: Method, shares: seq<Share>, m: Matching, s: int, from: nat, i: int)
    requires AreValid(shares) && Fits(shares, m)
    requires 0 <= s < |shares| && shares[s].sale.Sold? && from <= |shares|
  {
    (i == -1 || (from <= i < |shares| && IsAvailable(how, shares, m, s, i))) &&
    forall k :: from <= k < |shares| && IsAvailable(how, shares, m, s, k) ==>
      i != -1 &&
      Clause_1091_a_DayAcquired(shares[s], shares[i]).day <= Clause_1091_a_DayAcquired(shares[s], shares[k]).day
  }

  // (c) and (d): "in accordance with the order of acquisition (beginning with the earliest acquisition)".
  // The answer is -1 when no share is left that replaces the sold one.
  function Clause_1_1091_1_d_Earliest(how: Method, shares: seq<Share>, m: Matching, s: int, from: nat): int
    requires AreValid(shares) && Fits(shares, m)
    requires 0 <= s < |shares| && shares[s].sale.Sold? && from <= |shares|
    ensures IsEarliest(how, shares, m, s, from, Clause_1_1091_1_d_Earliest(how, shares, m, s, from))
    decreases |shares| - from
  {
    if from == |shares| then -1
    else
      var later := Clause_1_1091_1_d_Earliest(how, shares, m, s, from + 1);
      if !IsAvailable(how, shares, m, s, from) then later
      else if later == -1 then from
      else if Clause_1091_a_DayAcquired(shares[s], shares[from]).day <= Clause_1091_a_DayAcquired(shares[s], shares[later]).day then from
      else later
  }

  // The loss realized on one share, with the basis that an earlier wash sale gave it.
  function Clause_1091_a_LossClaimed(shares: seq<Share>, m: Matching, s: int): Amount
    requires Fits(shares, m) && 0 <= s < |shares| && shares[s].sale.Sold?
  {
    Pos(Clause_1091_d_Basis(shares[s], m.received[s]) - shares[s].sale.price)
  }

  // (c) and (d): the shares sold are matched "with an equal number of the shares" acquired, so one share replaces one.
  // The subsections (b) and (c) of the statute leave the choice of the shares to this regulation.
  function Clause_1_1091_1_c_d_Match(how: Method, shares: seq<Share>, m: Matching, s: int): Matching
    requires AreValid(shares) && Fits(shares, m) && 0 <= s < |shares| && shares[s].sale.Sold?
    ensures Fits(shares, Clause_1_1091_1_c_d_Match(how, shares, m, s))
  {
    var loss := Clause_1091_a_LossClaimed(shares, m, s);
    if loss == 0 || !Clause_1091_a_LossMayBeDisallowed(shares[s]) then m
    else
      var i := Clause_1_1091_1_d_Earliest(how, shares, m, s, 0);
      if i == -1 then m
      else Matching(
        m.used[i := true],
        m.received[i := m.received[i] + loss],
        m.days[i := Clause_1223_3_DaysAdded(shares[s], m.days[s])],
        m.disallowed[s := m.disallowed[s] + loss]
      )
  }

  // (b): "in the order in which the stock ... were disposed of (beginning with the earliest disposition)". When the
  // order on one day cannot be determined, "in the order in which they were originally acquired".
  predicate Clause_1_1091_1_b_IsBefore(orderKnown: bool, shares: seq<Share>, a: int, b: int)
    requires AreValid(shares) && 0 <= a < |shares| && 0 <= b < |shares|
    requires shares[a].sale.Sold? && shares[b].sale.Sold?
  {
    var x := shares[a];
    var y := shares[b];
    if x.sale.day != y.sale.day then x.sale.day < y.sale.day
    else if orderKnown || x.acquired.day == y.acquired.day then a < b
    else x.acquired.day < y.acquired.day
  }

  predicate AreSales(shares: seq<Share>, order: seq<int>) {
    forall k :: 0 <= k < |order| ==> 0 <= order[k] < |shares| && shares[order[k]].sale.Sold?
  }

  function PutInOrder(orderKnown: bool, shares: seq<Share>, s: int, order: seq<int>): seq<int>
    requires AreValid(shares) && AreSales(shares, order) && 0 <= s < |shares| && shares[s].sale.Sold?
    ensures AreSales(shares, PutInOrder(orderKnown, shares, s, order))
    ensures multiset(PutInOrder(orderKnown, shares, s, order)) == multiset(order) + multiset([s])
  {
    if |order| == 0 then [s]
    else if Clause_1_1091_1_b_IsBefore(orderKnown, shares, s, order[0]) then [s] + order
    else
      assert order == [order[0]] + order[1..];
      [order[0]] + PutInOrder(orderKnown, shares, s, order[1..])
  }

  function SalesInOrder(orderKnown: bool, shares: seq<Share>, from: nat): seq<int>
    requires AreValid(shares) && from <= |shares|
    ensures AreSales(shares, SalesInOrder(orderKnown, shares, from))
    decreases |shares| - from
  {
    if from == |shares| then []
    else
      var later := SalesInOrder(orderKnown, shares, from + 1);
      if shares[from].sale.Sold? then PutInOrder(orderKnown, shares, from, later) else later
  }

  function AfterSales(how: Method, shares: seq<Share>, m: Matching, order: seq<int>): Matching
    requires AreValid(shares) && Fits(shares, m) && AreSales(shares, order)
    ensures Fits(shares, AfterSales(how, shares, m, order))
    decreases |order|
  {
    if |order| == 0 then m
    else AfterSales(how, shares, Clause_1_1091_1_c_d_Match(how, shares, m, order[0]), order[1..])
  }

  function NothingMatched(shares: seq<Share>): Matching
    ensures Fits(shares, NothingMatched(shares))
  {
    var none := seq(|shares|, i => 0);
    Matching(seq(|shares|, i => false), none, none, none)
  }

  function MatchAll(how: Method, shares: seq<Share>): Matching
    requires AreValid(shares)
    ensures Fits(shares, MatchAll(how, shares))
  {
    AfterSales(how, shares, NothingMatched(shares), SalesInOrder(how.orderKnown, shares, 0))
  }

  // What the return says of one share.
  datatype ShareResult = ShareResult(basis: Amount, daysAdded: int, disallowed: Amount)

  function ShareResults(how: Method, shares: seq<Share>): seq<ShareResult>
    requires AreValid(shares)
    ensures |ShareResults(how, shares)| == |shares|
  {
    var m := MatchAll(how, shares);
    seq(|shares|, i requires 0 <= i < |shares| =>
      ShareResult(Clause_1091_d_Basis(shares[i], m.received[i]), m.days[i], m.disallowed[i]))
  }

  // ---------------------------------------------------------------------------
  // The results of a block: one part for each run of shares with one basis and one added period
  // ---------------------------------------------------------------------------

  datatype Run = Run(shares: int, basis: Amount, daysAdded: int)

  function RunsOf(results: seq<ShareResult>): seq<Run> {
    if |results| == 0 then []
    else
      var first := results[0];
      var rest := RunsOf(results[1..]);
      if |rest| > 0 && rest[0].basis == first.basis && rest[0].daysAdded == first.daysAdded
      then [rest[0].(shares := rest[0].shares + 1)] + rest[1..]
      else [Run(1, first.basis, first.daysAdded)] + rest
  }

  function SumDisallowed(results: seq<ShareResult>): Amount {
    if |results| == 0 then 0 else results[0].disallowed + SumDisallowed(results[1..])
  }

  function ToCents(amount: Amount, unitsPerCent: int): Cents
    requires unitsPerCent > 0
  {
    RoundRatio(amount, unitsPerCent)
  }

  function BlockResultOf(results: seq<ShareResult>, unitsPerCent: int): BlockResult
    requires unitsPerCent > 0
  {
    var runs := RunsOf(results);
    BlockResult(
      ToCents(SumDisallowed(results), unitsPerCent),
      seq(|runs|, i requires 0 <= i < |runs| =>
        Part(runs[i].shares, ToCents(runs[i].shares * runs[i].basis, unitsPerCent), runs[i].daysAdded))
    )
  }

  function ByBlock(blocks: seq<Block>, results: seq<ShareResult>, unitsPerCent: int): seq<BlockResult>
    requires unitsPerCent > 0 && |results| == |SharesOf(blocks)|
  {
    if |blocks| == 0 then []
    else
      var n := Pos(blocks[0].shares);
      [BlockResultOf(results[..n], unitsPerCent)] + ByBlock(blocks[1..], results[n..], unitsPerCent)
  }

  lemma SharesAreValid(blocks: seq<Block>)
    requires forall i :: 0 <= i < |blocks| ==> ValidShare(blocks[i].share)
    ensures AreValid(SharesOf(blocks))
    decreases |blocks|
  {
    if |blocks| > 0 { SharesAreValid(blocks[1..]); }
  }

  function RequiredReturn(f: Facts, reading: SoldReplacementReading): ReturnSnapshot
    requires ValidFacts(f)
  {
    SharesAreValid(f.blocks);
    var shares := SharesOf(f.blocks);
    ReturnSnapshot(ByBlock(f.blocks, ShareResults(Method(reading, f.sameDayOrderKnown), shares), f.unitsPerCent))
  }

  // While the question is open, a return may follow any one of the readings, for all its sales.
  predicate ReturnObeys_IRC_1091(f: Facts, r: ReturnSnapshot) {
    ValidFacts(f) &&
    (r == RequiredReturn(f, ACTIVE_SOLD_REPLACEMENT_RULE.chosen) ||
     r == RequiredReturn(f, ACTIVE_SOLD_REPLACEMENT_RULE.rejected) ||
     r == RequiredReturn(f, HeldInOrderOfSales))
  }

  // ---------------------------------------------------------------------------
  // The check of the matching
  // ---------------------------------------------------------------------------

  function Violation(clause: string, reason: string, expected: int, actual: int): seq<ClauseViolation>
    ensures |Violation(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then [] else [ClauseViolation("IRC 1091", clause, reason, expected, actual)]
  }

  function CheckParts(need: seq<Part>, have: seq<Part>): seq<ClauseViolation>
    ensures |CheckParts(need, have)| == 0 <==> need == have
    decreases |need|
  {
    if |need| != |have| then Violation("1.1091-1(c)", "Parts of a block that differ", |need|, |have|)
    else if |need| == 0 then []
    else
      assert need == [need[0]] + need[1..] && have == [have[0]] + have[1..];
      Violation("1.1091-1(c)", "Shares that replace", need[0].shares, have[0].shares)
      + Violation("1091(d)", "Basis", need[0].basis, have[0].basis)
      + Violation("1223(3)", "Days added to the holding period", need[0].daysAdded, have[0].daysAdded)
      + CheckParts(need[1..], have[1..])
  }

  function CheckBlocks(need: seq<BlockResult>, have: seq<BlockResult>): seq<ClauseViolation>
    ensures |CheckBlocks(need, have)| == 0 <==> need == have
    decreases |need|
  {
    if |need| != |have| then Violation("facts", "Number of blocks", |need|, |have|)
    else if |need| == 0 then []
    else
      assert need == [need[0]] + need[1..] && have == [have[0]] + have[1..];
      Violation("1091(a)", "Loss not deductible", need[0].disallowed, have[0].disallowed)
      + CheckParts(need[0].parts, have[0].parts)
      + CheckBlocks(need[1..], have[1..])
  }

  function Check_IRC_1091(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1091(f, r)| == 0 <==> ReturnObeys_IRC_1091(f, r)
  {
    if !ValidFacts(f) then
      [ClauseViolation("IRC 1091", "facts", "A block has no shares or no name, or is sold before it was acquired", 1, 0)]
    else if ReturnObeys_IRC_1091(f, r) then []
    else CheckBlocks(RequiredReturn(f, ACTIVE_SOLD_REPLACEMENT_RULE.chosen).blocks, r.blocks)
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

  // Code W: "enter the amount of the nondeductible loss as a positive number in column (g)". This is all that a row
  // can show about the amount: a row can hold lots with a gain and lots with a loss ("VARIOUS" in column (b)). With
  // another code the row holds only the net amount, so its sign says nothing.
  predicate Clause_8949_g_IsNotNegative(f: RowFacts) {
    f.washSale && !f.otherCodes ==> f.adjustment >= 0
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
  }

  function SumOf(rows: seq<RowFacts>, amount: RowFacts -> Cents): Cents {
    if |rows| == 0 then 0 else amount(rows[0]) + SumOf(rows[1..], amount)
  }

  // One column of line 2.
  function Clause_6102_c_Total(rows: seq<RowFacts>, amount: RowFacts -> Cents): Dollars {
    match ACTIVE_TOTAL_ROUNDING_RULE.chosen
    case CentsUntilTheTotal => Clause_8949_WholeDollars(SumOf(rows, amount))
    case PrintedRowsAdded => SumOf(rows, row => Clause_8949_WholeDollars(amount(row)))
  }

  // "The total of the amounts in column (h) of line 2 of all your Forms 8949 should equal the amount you get by
  // combining columns (d), (e), and (g) on the corresponding line of Schedule D".
  function Clause_8949_Line2(rows: seq<RowFacts>): TotalLines {
    var columnD := Clause_6102_c_Total(rows, (row: RowFacts) => row.proceeds);
    var columnE := Clause_6102_c_Total(rows, (row: RowFacts) => row.basis);
    var columnG := Clause_6102_c_Total(rows, (row: RowFacts) => row.adjustment);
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
      ClauseCitation("Clause_1091_a_IsStockOrSecurity", [IrsSourceIds.USC_s1091__a, IrsSourceIds.CORPUS_irs_1040sd_inst_2025__wash_sales__b01]),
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
      ClauseCitation("Clause_1_1091_1_e_NotUsed", [IrsSourceIds.CFR_s1_1091_1__e]),
      ClauseCitation("Clause_8949_WholeDollars", [IrsSourceIds.CORPUS_irs_8949_inst_2025__rounding_off_to_whole_dollars__b01]),
      ClauseCitation("Clause_8949_g_IsNotNegative", [IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b38, IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b16, IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b29]),
      ClauseCitation("Clause_8949_h_GainOrLoss", [IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b40, IrsSourceIds.CORPUS_irs_8949_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_6102_c_Total", [IrsSourceIds.USC_s6102__c, IrsSourceIds.CFR_s301_6102_1__c, IrsSourceIds.CORPUS_irs_8949_face_2025__face_part_i__b02]),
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
        OutOfScopeBlock(IrsSourceIds.CFR_s1_1091_2__b, "Not covered: a replacement that is a fund share with an average basis. The module adds the loss to the share that replaces; 26 CFR 1.1012-1(e) then averages the basis of all the shares, which the module does not do.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // The regulation's examples of section 1091(d)
  // ---------------------------------------------------------------------------

  // Section 1091(d) starts from the basis of the stock sold; Pub. 550 adds the loss to the cost. Both give one amount.
  lemma BasisIsCostPlusLoss(b: Share, soldBasis: Amount, soldPrice: Amount)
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

  lemma Example_1_1091_2(b: Share)
    requires b.owner.Person?
    ensures b.cost == NEW_COST_1.value ==> Clause_1091_d_Basis(b, OLD_COST.value - OLD_PRICE.value) == NEW_BASIS_1.value
    ensures b.cost == NEW_COST_2.value ==> Clause_1091_d_Basis(b, OLD_COST.value - OLD_PRICE.value) == NEW_BASIS_2.value
  {}

  // ---------------------------------------------------------------------------
  // How a purchase is stated in blocks changes nothing
  // ---------------------------------------------------------------------------

  lemma SharesOfJoined(a: seq<Block>, b: seq<Block>)
    ensures SharesOf(a + b) == SharesOf(a) + SharesOf(b)
    decreases |a|
  {
    if |a| == 0 {
      assert a + b == b;
    } else {
      assert (a + b)[0] == a[0] && (a + b)[1..] == a[1..] + b;
      SharesOfJoined(a[1..], b);
    }
  }

  // One block of a + b shares, or a block of a and a block of b: the same shares, in the same order.
  lemma SplittingABlockKeepsTheShares(before: seq<Block>, share: Share, a: nat, b: nat, after: seq<Block>)
    ensures SharesOf(before + [Block(a, share), Block(b, share)] + after) == SharesOf(before + [Block(a + b, share)] + after)
  {
    var two := [Block(a, share), Block(b, share)];
    var one := [Block(a + b, share)];
    assert SharesOf(two) == SharesOf(one) by {
      assert two[1..] == [Block(b, share)];
      assert two[1..][1..] == [] && one[1..] == [];
      assert SharesOf(two[1..]) == Copies(share, b) + [];
      assert Copies(share, a) + Copies(share, b) == Copies(share, a + b);
    }
    SharesOfJoined(before + two, after);
    SharesOfJoined(before, two);
    SharesOfJoined(before + one, after);
    SharesOfJoined(before, one);
  }

  // So every share has the same basis, the same added days and the same disallowed loss, under each reading.
  lemma SplittingABlockChangesNothing(how: Method, before: seq<Block>, share: Share, a: nat, b: nat, after: seq<Block>)
    requires AreValid(SharesOf(before + [Block(a + b, share)] + after))
    ensures AreValid(SharesOf(before + [Block(a, share), Block(b, share)] + after))
    ensures ShareResults(how, SharesOf(before + [Block(a, share), Block(b, share)] + after))
         == ShareResults(how, SharesOf(before + [Block(a + b, share)] + after))
  {
    SplittingABlockKeepsTheShares(before, share, a, b, after);
  }

  // And the disallowed loss of a block is the sum of what its two parts show.
  lemma PartsAddUp(results: seq<ShareResult>, a: nat)
    requires a <= |results|
    ensures SumDisallowed(results) == SumDisallowed(results[..a]) + SumDisallowed(results[a..])
    decreases a
  {
    if a == 0 {
      assert results[a..] == results;
    } else {
      assert results[..a][1..] == results[1..][..a - 1];
      assert results[1..][a - 1..] == results[a..];
      PartsAddUp(results[1..], a - 1);
    }
  }

  // ---------------------------------------------------------------------------
  // The disallowed loss is not lost: it is in the basis of the replacement
  // ---------------------------------------------------------------------------

  lemma SumAfterChange(amounts: seq<Amount>, i: nat, amount: Amount)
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

  lemma SalesKeepTheTotal(how: Method, shares: seq<Share>, m: Matching, order: seq<int>)
    requires AreValid(shares) && Fits(shares, m) && AreSales(shares, order)
    requires SumSeq(m.disallowed) == SumSeq(m.received)
    ensures SumSeq(AfterSales(how, shares, m, order).disallowed) == SumSeq(AfterSales(how, shares, m, order).received)
    decreases |order|
  {
    if |order| > 0 {
      var s := order[0];
      var loss := Clause_1091_a_LossClaimed(shares, m, s);
      if loss != 0 && Clause_1091_a_LossMayBeDisallowed(shares[s]) {
        var i := Clause_1_1091_1_d_Earliest(how, shares, m, s, 0);
        if i != -1 {
          SumAfterChange(m.received, i, m.received[i] + loss);
          SumAfterChange(m.disallowed, s, m.disallowed[s] + loss);
        }
      }
      SalesKeepTheTotal(how, shares, Clause_1_1091_1_c_d_Match(how, shares, m, s), order[1..]);
    }
  }

  lemma NoneIsZero(amounts: seq<Amount>)
    requires forall i :: 0 <= i < |amounts| ==> amounts[i] == 0
    ensures SumSeq(amounts) == 0
    decreases |amounts|
  {}

  // What section 1091(d) adds to the cost of all shares.
  function AddedToBasis(shares: seq<Share>, results: seq<ShareResult>): Amount
    requires |shares| == |results|
  {
    if |shares| == 0 then 0 else results[0].basis - shares[0].cost + AddedToBasis(shares[1..], results[1..])
  }

  // The part of the disallowed loss that went to shares bought by an IRA.
  function LostInAnIra(shares: seq<Share>, received: seq<Amount>): Amount
    requires |shares| == |received|
  {
    if |shares| == 0 then 0
    else (if shares[0].owner.IraOf? then received[0] else 0) + LostInAnIra(shares[1..], received[1..])
  }

  lemma ReceivedIsAddedOrLost(shares: seq<Share>, received: seq<Amount>, disallowed: seq<Amount>, results: seq<ShareResult>)
    requires |shares| == |received| == |results| == |disallowed|
    requires forall i :: 0 <= i < |shares| ==>
               results[i].basis == Clause_1091_d_Basis(shares[i], received[i]) && results[i].disallowed == disallowed[i]
    ensures SumSeq(received) == AddedToBasis(shares, results) + LostInAnIra(shares, received)
    ensures SumSeq(disallowed) == SumDisallowed(results)
    decreases |shares|
  {
    if |shares| > 0 {
      forall i | 0 <= i < |shares| - 1
        ensures results[1..][i].basis == Clause_1091_d_Basis(shares[1..][i], received[1..][i]) && results[1..][i].disallowed == disallowed[1..][i]
      {
        assert results[1..][i] == results[i + 1];
      }
      ReceivedIsAddedOrLost(shares[1..], received[1..], disallowed[1..], results[1..]);
    }
  }

  lemma NothingLostWithoutAnIra(shares: seq<Share>, received: seq<Amount>)
    requires |shares| == |received|
    requires forall i :: 0 <= i < |shares| ==> shares[i].owner.Person?
    ensures LostInAnIra(shares, received) == 0
    decreases |shares|
  {}

  // Everything that a return may not deduct is in the basis of a replacement, or was lost to an IRA (Rev. Rul. 2008-5).
  lemma DisallowedLossIsInTheBasis(how: Method, shares: seq<Share>)
    requires AreValid(shares)
    ensures SumDisallowed(ShareResults(how, shares))
         == AddedToBasis(shares, ShareResults(how, shares)) + LostInAnIra(shares, MatchAll(how, shares).received)
    ensures (forall i :: 0 <= i < |shares| ==> shares[i].owner.Person?) ==>
              SumDisallowed(ShareResults(how, shares)) == AddedToBasis(shares, ShareResults(how, shares))
  {
    var start := NothingMatched(shares);
    NoneIsZero(start.received);
    NoneIsZero(start.disallowed);
    SalesKeepTheTotal(how, shares, start, SalesInOrder(how.orderKnown, shares, 0));
    var m := MatchAll(how, shares);
    ReceivedIsAddedOrLost(shares, m.received, m.disallowed, ShareResults(how, shares));
    if forall i :: 0 <= i < |shares| ==> shares[i].owner.Person? {
      NothingLostWithoutAnIra(shares, m.received);
    }
  }

  // The results of all sales, as the return shows them.
  function AllResults(shares: seq<Share>, results: seq<ShareResult>): Amount
    requires |shares| == |results|
  {
    if |shares| == 0 then 0
    else (if shares[0].sale.Sold? then shares[0].sale.price - results[0].basis + results[0].disallowed else 0)
         + AllResults(shares[1..], results[1..])
  }

  // The same sales with no section 1091: the price less the cost.
  function AllResultsAtCost(shares: seq<Share>): Amount {
    if |shares| == 0 then 0
    else (if shares[0].sale.Sold? then shares[0].sale.price - shares[0].cost else 0) + AllResultsAtCost(shares[1..])
  }

  lemma ResultsDifferByTheBasisAdded(shares: seq<Share>, results: seq<ShareResult>)
    requires |shares| == |results|
    requires forall i :: 0 <= i < |shares| ==> shares[i].sale.Sold?
    ensures AllResults(shares, results) == AllResultsAtCost(shares) - AddedToBasis(shares, results) + SumDisallowed(results)
    decreases |shares|
  {
    if |shares| > 0 {
      ResultsDifferByTheBasisAdded(shares[1..], results[1..]);
    }
  }

  // Section 1091 postpones a loss and takes none away: when a person has sold every share, and no IRA bought any, the
  // results add up to what they are without the section. So the three readings of the open question give one total.
  lemma LossIsOnlyPostponed(how: Method, shares: seq<Share>)
    requires AreValid(shares)
    requires forall i :: 0 <= i < |shares| ==> shares[i].sale.Sold? && shares[i].owner.Person?
    ensures AllResults(shares, ShareResults(how, shares)) == AllResultsAtCost(shares)
  {
    DisallowedLossIsInTheBasis(how, shares);
    ResultsDifferByTheBasisAdded(shares, ShareResults(how, shares));
  }

  // ---------------------------------------------------------------------------
  // Shares do not replace themselves (Rev. Rul. 56-602), and only stock or securities are covered
  // ---------------------------------------------------------------------------

  lemma NothingIsMatched(how: Method, shares: seq<Share>, order: seq<int>)
    requires AreValid(shares) && AreSales(shares, order)
    requires forall s, i :: 0 <= s < |shares| && 0 <= i < |shares| && shares[s].sale.Sold? ==>
               !Clause_1091_a_LossMayBeDisallowed(shares[s]) || !Replaces(shares[s], shares[i])
    ensures AfterSales(how, shares, NothingMatched(shares), order) == NothingMatched(shares)
    decreases |order|
  {
    if |order| > 0 {
      var m := NothingMatched(shares);
      var s := order[0];
      assert IsEarliest(how, shares, m, s, 0, Clause_1_1091_1_d_Earliest(how, shares, m, s, 0));
      assert Clause_1_1091_1_c_d_Match(how, shares, m, s) == m;
      NothingIsMatched(how, shares, order[1..]);
    }
  }

  // A person who made one purchase, and sold all or any part of it on any days, has no wash sale.
  lemma OnePurchaseIsNeverAWashSale(how: Method, shares: seq<Share>, i: int)
    requires AreValid(shares) && 0 <= i < |shares|
    requires forall a, b :: 0 <= a < |shares| && 0 <= b < |shares| ==> shares[a].purchase == shares[b].purchase
    ensures ShareResults(how, shares)[i] == ShareResult(shares[i].cost, 0, 0)
  {
    NothingIsMatched(how, shares, SalesInOrder(how.orderKnown, shares, 0));
  }

  // Property that is not stock or a security has no wash sale.
  lemma OtherPropertyIsNeverAWashSale(how: Method, shares: seq<Share>, i: int)
    requires AreValid(shares) && 0 <= i < |shares|
    requires forall a :: 0 <= a < |shares| ==> shares[a].property.OtherProperty?
    ensures ShareResults(how, shares)[i] == ShareResult(shares[i].cost, 0, 0)
  {
    NothingIsMatched(how, shares, SalesInOrder(how.orderKnown, shares, 0));
  }

  // ---------------------------------------------------------------------------
  // The earliest sale comes first (26 CFR 1.1091-1(b)), and each share is sold once
  // ---------------------------------------------------------------------------

  predicate EarliestFirst(shares: seq<Share>, order: seq<int>)
    requires AreSales(shares, order)
  {
    forall a, b :: 0 <= a < b < |order| ==> shares[order[a]].sale.day <= shares[order[b]].sale.day
  }

  lemma PutInOrderKeepsTheOrder(orderKnown: bool, shares: seq<Share>, s: int, order: seq<int>)
    requires AreValid(shares) && AreSales(shares, order) && 0 <= s < |shares| && shares[s].sale.Sold?
    requires EarliestFirst(shares, order)
    ensures EarliestFirst(shares, PutInOrder(orderKnown, shares, s, order))
    decreases |order|
  {
    if |order| > 0 && !Clause_1_1091_1_b_IsBefore(orderKnown, shares, s, order[0]) {
      var rest := PutInOrder(orderKnown, shares, s, order[1..]);
      PutInOrderKeepsTheOrder(orderKnown, shares, s, order[1..]);
      forall k | 0 <= k < |rest|
        ensures shares[order[0]].sale.day <= shares[rest[k]].sale.day
      {
        assert rest[k] in multiset(rest);
        assert multiset(rest) == multiset(order[1..]) + multiset([s]);
        if rest[k] != s {
          assert rest[k] in order[1..];
          var j :| 0 <= j < |order[1..]| && order[1..][j] == rest[k];
          assert order[j + 1] == rest[k];
        }
      }
    }
  }

  lemma SalesAreInOrder(orderKnown: bool, shares: seq<Share>, from: nat)
    requires AreValid(shares) && from <= |shares|
    ensures EarliestFirst(shares, SalesInOrder(orderKnown, shares, from))
    ensures forall s :: from <= s < |shares| && shares[s].sale.Sold? ==> multiset(SalesInOrder(orderKnown, shares, from))[s] == 1
    ensures forall k :: 0 <= k < |SalesInOrder(orderKnown, shares, from)| ==> SalesInOrder(orderKnown, shares, from)[k] >= from
    decreases |shares| - from
  {
    if from < |shares| {
      SalesAreInOrder(orderKnown, shares, from + 1);
      if shares[from].sale.Sold? {
        var later := SalesInOrder(orderKnown, shares, from + 1);
        var all := PutInOrder(orderKnown, shares, from, later);
        PutInOrderKeepsTheOrder(orderKnown, shares, from, later);
        assert multiset(all) == multiset(later) + multiset([from]);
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

  // The loss of a share that is not deductible is between 0 and the loss, with the basis that the share has.
  predicate WithinTheLoss(shares: seq<Share>, m: Matching, i: int)
    requires Fits(shares, m) && 0 <= i < |shares|
  {
    0 <= m.received[i] &&
    0 <= m.disallowed[i] &&
    (m.disallowed[i] > 0 ==> shares[i].sale.Sold? && m.disallowed[i] <= Clause_1091_a_LossClaimed(shares, m, i))
  }

  lemma SalesStayWithinTheLoss(how: Method, shares: seq<Share>, m: Matching, order: seq<int>)
    requires AreValid(shares) && Fits(shares, m) && AreSales(shares, order)
    requires forall i :: 0 <= i < |shares| ==> WithinTheLoss(shares, m, i)
    requires forall k :: 0 <= k < |order| ==> m.disallowed[order[k]] == 0 && multiset(order)[order[k]] == 1
    ensures forall i :: 0 <= i < |shares| ==> WithinTheLoss(shares, AfterSales(how, shares, m, order), i)
    decreases |order|
  {
    if |order| > 0 {
      var s := order[0];
      var next := Clause_1_1091_1_c_d_Match(how, shares, m, s);
      assert order == [s] + order[1..];
      assert multiset(order) == multiset{s} + multiset(order[1..]);
      forall k | 0 <= k < |order[1..]|
        ensures next.disallowed[order[1..][k]] == 0 && multiset(order[1..])[order[1..][k]] == 1
      {
        assert order[1..][k] == order[k + 1];
        assert order[1..][k] in multiset(order[1..]);
        assert order[1..][k] != s;
      }
      forall i | 0 <= i < |shares|
        ensures WithinTheLoss(shares, next, i)
      {
        assert WithinTheLoss(shares, m, i);
        assert WithinTheLoss(shares, m, s);
      }
      SalesStayWithinTheLoss(how, shares, next, order[1..]);
    }
  }

  // Section 1091(a) disallows a loss, and never more than the loss: no share sold at a loss shows a gain, and the
  // result of a share sold at a gain stays as it is, also in a block or a row with others that have a loss.
  lemma NoMoreThanTheLossIsDisallowed(how: Method, shares: seq<Share>, i: int)
    requires AreValid(shares) && 0 <= i < |shares|
    ensures ShareResults(how, shares)[i].disallowed >= 0
    ensures ShareResults(how, shares)[i].disallowed > 0 ==>
              shares[i].sale.Sold? &&
              shares[i].sale.price - ShareResults(how, shares)[i].basis + ShareResults(how, shares)[i].disallowed <= 0
  {
    var m := NothingMatched(shares);
    var order := SalesInOrder(how.orderKnown, shares, 0);
    SalesAreInOrder(how.orderKnown, shares, 0);
    forall k | 0 <= k < |order|
      ensures m.disallowed[order[k]] == 0 && multiset(order)[order[k]] == 1
    {}
    SalesStayWithinTheLoss(how, shares, m, order);
    assert WithinTheLoss(shares, MatchAll(how, shares), i);
  }

  // ---------------------------------------------------------------------------
  // The whole loss of a share that is replaced
  // ---------------------------------------------------------------------------

  // Section 1091(a): "no deduction shall be allowed". None of the loss, or, when no share replaces it, all of it.
  predicate IsAllOrNothing(shares: seq<Share>, m: Matching, s: int)
    requires Fits(shares, m) && 0 <= s < |shares| && shares[s].sale.Sold?
  {
    m.disallowed[s] == 0 || m.disallowed[s] == Clause_1091_a_LossClaimed(shares, m, s)
  }

  // A replacement held after the day of the loss sale is sold later, so its basis is complete before its own sale.
  // With AcquiredIsEnough it can be a share whose sale was figured before: then only a part of that loss is
  // disallowed (the sweep has the example).
  lemma WholeLossIsDisallowed(orderKnown: bool, shares: seq<Share>, s: int)
    requires AreValid(shares) && 0 <= s < |shares| && shares[s].sale.Sold?
    ensures IsAllOrNothing(shares, MatchAll(Method(HeldAfterThatDay, orderKnown), shares), s)
  {
    var order := SalesInOrder(orderKnown, shares, 0);
    SalesAreInOrder(orderKnown, shares, 0);
    LaterSalesChangeNoEarlierOne(orderKnown, shares, NothingMatched(shares), order, s);
  }

  lemma LaterSalesChangeNoEarlierOne(orderKnown: bool, shares: seq<Share>, m: Matching, order: seq<int>, s: int)
    requires AreValid(shares) && Fits(shares, m) && AreSales(shares, order) && EarliestFirst(shares, order)
    requires 0 <= s < |shares| && shares[s].sale.Sold? && IsAllOrNothing(shares, m, s)
    requires s in order ==> m.disallowed[s] == 0 && multiset(order)[s] == 1
    requires s !in order ==> forall k :: 0 <= k < |order| ==> shares[s].sale.day <= shares[order[k]].sale.day
    ensures IsAllOrNothing(shares, AfterSales(Method(HeldAfterThatDay, orderKnown), shares, m, order), s)
    decreases |order|
  {
    if |order| > 0 {
      var how := Method(HeldAfterThatDay, orderKnown);
      var first := order[0];
      var next := Clause_1_1091_1_c_d_Match(how, shares, m, first);
      assert order == [first] + order[1..];
      assert multiset(order) == multiset{first} + multiset(order[1..]);
      if first == s {
        assert s !in multiset(order[1..]);
        assert s !in order[1..];
      }
      forall k | 0 <= k < |order[1..]| && s !in order[1..]
        ensures shares[s].sale.day <= shares[order[1..][k]].sale.day
      {
        assert order[1..][k] == order[k + 1];
      }
      LaterSalesChangeNoEarlierOne(orderKnown, shares, next, order[1..], s);
    }
  }
}
