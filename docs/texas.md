# Texas: what is different for a resident's 2025 return

This page records what changes when OpenReturn prepares a 2025 return for a person who lives in Texas, where each rule is written, and what to build. It answers part 1 of issue #1227. It is the result of a source review on 2026-12-26, against `main` at `ab6820b9b`, and it follows the decisions of 2026-12-27 in that issue.

Each claim has one of three marks:

- **Read**: a person or a program read the text itself for this review. The link follows.
- **Inferred**: we joined facts that we read. No source states it.
- **Not checked**: general knowledge, or a text we could not open. Confirm it before you rely on it.

A link to an IRS or FTB text shows its library block id when you point at it.

## The short answer

- **A Texan files a federal return and no Texas return.** Another state can still ask for one.
- **The federal rules are nearly the same.** Of the 43 tier 1 forms, 10 are different for any Texan, 8 more only when a couple files separately, and 25 are the same.
- **The largest work is in our own code.** The engine can already compute a Texan's return. Cade's instructions cover only full-year Californians, and a full-year Texan's return waits for a California answer.
- **The sales tax deduction is often worth nothing to a tier 1 person,** because property tax fills the limit first.
- **Community property has a rule of its own in Texas,** and it matters most when spouses file separately.

## What makes Texas unique

The five points are in order of the money at stake for a tier 1 person. Each starts with a verdict on the starting point in issue #1227.

### 1. No state return: right

**Read.** The state constitution says the legislature “may not impose a tax on the net incomes of individuals” ([Article VIII](https://tcss.legis.texas.gov/resources/CN/htm/CN.8.htm), section 24-a, added in 2019). Section 24-b, added on November 4, 2025, says the same of a tax on “the realized or unrealized capital gains” of an individual ([Article VIII](https://tcss.legis.texas.gov/resources/CN/htm/CN.8.htm)).

**Inferred.** So there is no Texas return, no Texas withholding on a W-2 and no Texas estimated payment. Three things still need a question:

- **Another state's tax.** A Texan can owe a return to a state where they worked, own rental property or have a K-1 business. Texas has no income tax to credit it against.
- **A refund from the year before.** A person who moved to Texas can get a 2025 refund from the old state. It is not taxable if the person took the standard deduction or deducted sales tax that year ([Form 1040 instructions, page 88](https://www.irs.gov/pub/irs-pdf/i1040gi.pdf#page=88 "irs-1040-inst-2025::sec::additional-income::b01")).
- **The mailing address.** A paper Form 1040 from Texas goes to Austin, or to Charlotte with a payment ([Form 1040 instructions, page 126](https://www.irs.gov/pub/irs-pdf/i1040gi.pdf#page=126 "irs-1040-inst-2025::sec::employee-103::b07")).

### 2. Community property: right, with limits

**Read.** Texas counts everything that either spouse acquires during marriage as community property, “other than separate property” ([Family Code, chapter 3](https://tcss.legis.texas.gov/resources/FA/htm/FA.3.htm), section 3.002). Separate property is what a spouse owned before the marriage, or received as a gift or an inheritance (section 3.001). A payment for a personal injury is separate too, except the part for lost earning capacity.

**Read.** Income is not on that list, and Texas's own text puts it on the community side. The Family Code names “revenue from separate property” among the community property that one spouse manages alone ([Family Code, chapter 3](https://tcss.legis.texas.gov/resources/FA/htm/FA.3.htm), section 3.102). The constitution lets spouses agree in writing that such income “shall be the separate property of that spouse” ([Article XVI](https://tcss.legis.texas.gov/resources/CN/htm/CN.16.htm), section 15).

**Inferred.** So without an agreement such income is generally shared. The exceptions are in the list below.

**Read.** Publication 555 says the same, and this is where Texas differs from California: “In Idaho, Louisiana, Texas, and Wisconsin, income from most separate property is community income” ([Publication 555, page 4](https://www.irs.gov/pub/irs-pdf/p555.pdf#page=4 "irs-pub-555-2025::sec::in-idaho-louisiana-texas-and-wisconsin-in::b06")). A gain on separate property is not split. It belongs to the owner ([Publication 555, page 5](https://www.irs.gov/pub/irs-pdf/p555.pdf#page=5 "irs-pub-555-2025::sec::in-idaho-louisiana-texas-and-wisconsin-in::b10")).

**Inferred.** This changes no total on a joint return. On separate returns it moves money. A $20,000 dividend on stock that one spouse inherited is reported $10,000 and $10,000 in Texas. In California the owner reports all of it.

**Two IRS texts disagree here.** Form 8958 says “Generally, income from separate property is the separate income” of the owner ([Form 8958, page 3](https://www.irs.gov/pub/irs-pdf/f8958.pdf#page=3 "irs-8958-form-2025::sec::community-or-separate-income::b01")). Publication 555 names Texas as an exception. We follow Publication 555, because it is the specific text, state law governs, and section 3.102 agrees with it. In the example, the general sentence would tax the owner on $20,000 and not on $10,000.

**Read.** Six things can change the answer, so each one is a question to ask:

- **An agreement.** Spouses can agree that income from separate property stays separate (section 4.103), or divide community property and its future income (section 4.102). It must be “in writing and signed by both parties” ([Family Code, chapter 4](https://tcss.legis.texas.gov/resources/FA/htm/FA.4.htm), section 4.104).
- **A gift between spouses.** It is presumed to include “all the income and property” that it later produces ([Family Code, chapter 3](https://tcss.legis.texas.gov/resources/FA/htm/FA.3.htm), section 3.005).
- **Minerals.** A royalty on production from separate land “remains separate property”, because it pays for the land's own oil and gas ([Norris v. Vaughan](https://law.justia.com/cases/texas/supreme-court/1953/a-3977-0.html), Texas Supreme Court, 1953). Rent paid to delay drilling is community income, and a lease bonus is separate ([Bennett v. Scofield](https://law.justia.com/cases/federal/appellate-courts/F2/170/887/1567739/), a federal estate tax case, 1948). We read short extracts of both cases, not the whole decisions. Publication 555 does not mention minerals, and neither do the sections of the Family Code quoted here, so a program that follows only these texts gives half of such a royalty to the wrong spouse.
- **Shares granted before the wedding.** Texas counts part of them as separate property, by the time from the grant to the marriage ([Family Code, chapter 3](https://tcss.legis.texas.gov/resources/FA/htm/FA.3.htm), section 3.007). How that changes the wages on separate returns is **not checked**.
- **Living apart all year.** If the spouses passed none of their pay to each other, federal law taxes each one on their own pay, business and separate property ([IRC §66(a)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s66::a"), [IRC §879(a)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s879::a")). The Texas rule on separate property then does not count.
- **An informal marriage.** Texas recognises a couple who agreed to be married, lived together in Texas and “represented to others that they were married” ([Family Code, chapter 2](https://tcss.legis.texas.gov/resources/FA/htm/FA.2.htm), section 2.401). The IRS follows the state ([Publication 501, page 6](https://www.irs.gov/pub/irs-pdf/p501.pdf#page=6 "irs-pub-501-2025::sec::marital-status::b04")).

### 3. The sales tax deduction: right, but often worth nothing

**Read.** A person who itemizes can deduct general sales tax in place of state income tax on Schedule A line 5a ([Schedule A instructions, page 3](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=3 "irs-1040sa-inst-2025::sec::state-and-local-general-sales-taxes::b01")). Line 5a shares one limit with property tax. For 2025 the limit is $40,000 ([IRC §164(b)(7)(A)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s164::b-7-A")). It falls by 30 cents for each dollar of modified adjusted gross income (MAGI) above $500,000 ([IRC §164(b)(7)(B)(i)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s164::b-7-B-i"), [IRC §164(b)(7)(B)(ii)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s164::b-7-B-ii")), and stops at $10,000 ([IRC §164(b)(7)(B)(iii)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s164::b-7-B-iii")). On a separate return the limit is $20,000, falls by 15 cents for each dollar above $250,000, and stops at $5,000 ([Schedule A instructions, page 1](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=1 "irs-1040sa-inst-2025::sec::what-s-new::b01"), [Schedule A instructions, page 7](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=7 "irs-1040sa-inst-2025::sec::interest-you-paid::b04")).

**Inferred.** So the property tax bill decides whether sales tax is worth asking about:

|MAGI, joint return|Limit|Sales tax helps only a couple that itemizes and pays property tax below|
|---|---|---|
|$500,000 or less|$40,000|$40,000|
|$550,000|$25,000|$25,000|
|$600,000 or more|$10,000|$10,000|

An example: a couple has MAGI of $550,000 and pays $24,000 of property tax. Of $4,000 in sales tax, $1,000 fits under the limit. That saves $350 if they itemize and their top rate is 35%. It saves nothing if their deductions come to less than the standard deduction of $31,500.

**Read.** The amount can come from receipts or from the IRS table. The table's last row for Texas starts at $300,000 of income, and gives $1,854 for a family of two ([Schedule A instructions, page 16](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=16 "irs-1040sa-inst-2025::sec::total-itemized-deductions::b24")). That is for the state rate of 6.25%. Cities and other local bodies can add up to 2% ([Sales tax page](https://comptroller.texas.gov/taxes/sales/)). Sales tax on a car, a boat or building materials for a home can be added to the table amount ([Schedule A instructions, page 6](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=6 "irs-1040sa-inst-2025::sec::line-7::b01")).

**Inferred.** With a full 2% local rate, the table amount for two is $1,854 × 8.25 ÷ 6.25 = $2,447.

### 4. Property tax: right about the documents

**Read.** Bills go out around October 1 ([Tax Code, chapter 31](https://tcss.legis.texas.gov/resources/TX/htm/TX.31.htm), section 31.01), and are late if unpaid “before February 1” (section 31.02). A federal deduction goes to the year of payment: “Only taxes paid in 2025 and assessed prior to 2026 can be deducted for 2025” ([Schedule A instructions, page 6](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=6 "irs-1040sa-inst-2025::sec::line-5b::b02")).

**Inferred.** A person can therefore pay two bills in 2025 (the 2024 bill in January and the 2025 bill in December), or none. Cade should ask for the payment dates, not only the bill.

**Read.** Three more points on the amount:

- **Escrow.** Only what the lender “actually paid to the taxing authority in 2025” counts ([Schedule A instructions, page 6](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=6 "irs-1040sa-inst-2025::sec::line-5b::b02")). Box 10 of Form 1098 may show it, but the lender does not have to fill it in ([Form 1098 instructions, page 6](https://www.irs.gov/pub/irs-prior/i1098--2025.pdf#page=6 "irs-1098-inst-2025::sec::box-10-other::b01")).
- **A late change in 2025.** The school tax exemption for a home rose from $100,000 to $140,000 by a vote on November 4, 2025 ([Article VIII](https://tcss.legis.texas.gov/resources/CN/htm/CN.8.htm), section 1-b), and it counts for the 2025 bills ([Senate Bill 4](https://capitol.texas.gov/tlodocs/89R/billtext/html/SB00004F.htm), section 1.04). A refund in 2025 of tax paid in 2025 lowers the deduction ([Schedule A instructions, page 6](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=6 "irs-1040sa-inst-2025::sec::line-5b::b02")).
- **Charges that are not tax.** A charge for an improvement that raises the value of the property does not count ([Schedule A instructions, page 6](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=6 "irs-1040sa-inst-2025::sec::line-5b::b01")). A bill from an improvement district needs a look.

### 5. Franchise tax: right, it falls on the entity

**Read.** The tax applies to entities, and a limited liability company is one ([Tax Code, chapter 171](https://tcss.legis.texas.gov/resources/TX/htm/TX.171.htm), section 171.0002). An LLC with one owner is included, although the federal return ignores it. A person who runs a business in their own name is not ([Franchise tax overview](https://comptroller.texas.gov/taxes/publications/98-806.php)).

**Read.** No tax is due up to a revenue limit: $2.47 million for reports due in 2024 and 2025, and $2.65 million for reports due in 2026 and 2027 ([Franchise tax rates](https://comptroller.texas.gov/taxes/franchise/)). Below the limit an LLC files no franchise tax report, but still files a Public Information Report ([2026 franchise tax reports](https://comptroller.texas.gov/taxes/franchise/forms/2026-franchise.php)).

**Inferred.** The line for OpenReturn: Cade tells the owner of a Texas LLC that these reports exist, and we prepare none of them. Tax that the LLC paid in 2025 is a business expense, on Schedule C line 23 or on Schedule E.

## What a tier 1 person in Texas files

**Inferred.** We looked for a state rule in each of the 43 forms marked `tier1` in `engine/scripts/formLists/federal-2025.json`: in the form, its instructions and the engine's code. A form files only when the person has what it is for. None of the 43 is closed to a Texan.

### Different for any Texan: 10 forms

|Form|What is different|
|---|---|
|1040|No state return follows it. The mailing address is Austin or Charlotte.|
|Schedule 1|A state refund on line 1 can only come from another state.|
|Schedule 2|Lower when Schedule H is lower.|
|Schedule A|Sales tax on line 5a, and Texas property tax documents on line 5b.|
|Schedule C|Line 23 can hold Texas franchise tax. California's LLC tax and fee do not apply.|
|Schedule E|Mineral royalties: severance tax on line 16 and depletion on line 18.|
|Schedule H|No extra federal unemployment tax. California employers pay 1.2% more for 2025, at most $84 for each employee ([Schedule H instructions, page 9](https://www.irs.gov/pub/irs-prior/i1040sh--2025.pdf#page=9 "irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions::b04")).|
|1116|Sales tax lowers foreign income in proportion (line 3a, [Form 1116 instructions, page 17](https://www.irs.gov/pub/irs-pdf/i1116.pdf#page=17 "irs-1116-inst-2025::sec::line-3a::b01")). State income tax lowers only the income it was charged on.|
|2210|In some counties a 2025 disaster moved the dates of estimated payments (see below).|
|8960|Sales tax does not lower net investment income ([Form 8960 instructions, page 18](https://www.irs.gov/pub/irs-pdf/i8960.pdf#page=18 "irs-8960-inst-2025::sec::line-9b-state-local-and-foreign-income-tax::b02")). State income tax can.|

### Different only when a couple files separately: 8 forms

**Inferred.** On a separate return, Texas can move half of this income to the other spouse, even when one spouse owns the property alone.

|Form|What is different|
|---|---|
|Schedule B|Interest and dividends on separate property are split.|
|Schedule SE|Business profit is split for income tax, but the spouse who runs the business pays all of the self-employment tax ([Schedule SE instructions, page 2](https://www.irs.gov/pub/irs-pdf/i1040sse.pdf#page=2 "irs-1040sse-inst-2025::sec::community-income::b02")). California has this rule too. Texas adds a business that one spouse owned before the marriage.|
|461|Business income and loss follow the split.|
|4952|Investment income follows the split.|
|7203|K-1 income of an S corporation is split. Who then reports the basis is **not checked**.|
|8582|Rental and passive income follow the split.|
|8995|Business income follows the split.|
|8995-A|Business income follows the split.|

Other forms can carry part of a business, a rental or an investment that is split, such as Forms 4562, 6198, 8582-CR and 8621. They follow the split and have no Texas rule of their own.

### The same: 25 forms

We found no Texas rule in these 16: Schedule 1-A, Schedule 3, Form 3800, Form 4562, Form 4797, Form 5695, Form 6198, Form 6252, Form 6781, Form 8283, Form 8582-CR, Form 8621, Form 8801, Form 8814, Form 8938 and Form 8959.

That includes crypto and large gifts. In the other 9 someone may expect a difference. We found none that changes the form:

|Form|Why it is the same|
|---|---|
|Schedule 8812|“Disregard community property laws” ([Schedule 8812 instructions, page 8](https://www.irs.gov/pub/irs-pdf/i1040s8.pdf#page=8 "irs-1040s8-inst-2025::sec::earned-income-worksheet::b01")).|
|Schedule D|A gain on separate property stays with its owner.|
|2441|Community property is disregarded here too ([Publication 503, page 11](https://www.irs.gov/pub/irs-pdf/p503.pdf#page=11 "irs-pub-503-2025::sec::earned-income-limit::b02")).|
|5329|An IRA belongs to the spouse whose name is on it, in both states. A pension is generally shared by the years in the plan while married and living in a community property state ([Publication 555, page 5](https://www.irs.gov/pub/irs-pdf/p555.pdf#page=5 "irs-pub-555-2025::sec::in-idaho-louisiana-texas-and-wisconsin-in::b11")). Texas traces the separate part of a 401(k) instead ([Family Code, chapter 3](https://tcss.legis.texas.gov/resources/FA/htm/FA.3.htm), section 3.007). The tax on this form follows the payout.|
|6251|Line 2a adds back sales tax as it does income tax ([Form 6251 instructions, page 2](https://www.irs.gov/pub/irs-pdf/i6251.pdf#page=2 "irs-6251-inst-2025::sec::line-2a-taxes::b01")).|
|8606|As the IRA on Form 5329 ([IRC §408(g)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s408::g")).|
|8824|What counts as real property depends on where the land is, not on where the owner lives.|
|8889|As an IRA ([IRC §223(d)(4)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s223::d-4")).|
|8949|At the death of a spouse, both halves of community property take a new basis ([Publication 551, page 15](https://www.irs.gov/pub/irs-pdf/p551.pdf#page=15 "irs-pub-551-2025::sec::community-property::b01")). California is the same.|

**Read.** Two disasters in 2025 moved IRS dates. The storms of March 26 moved them to November 3, 2025, in four counties of South Texas ([TX-2025-03](https://www.irs.gov/newsroom/irs-announces-tax-relief-for-taxpayers-impacted-by-severe-storms-and-flooding-in-texas-various-deadlines-postponed-to-nov-3)). The floods of July 2 moved them to February 2, 2026, in 22 counties, among them Travis, where Austin is, and Williamson ([TX-2025-04](https://www.irs.gov/newsroom/irs-announces-tax-relief-for-taxpayers-impacted-by-severe-storms-straight-line-winds-and-flooding-in-texas-various-deadlines-postponed-to-feb-2-2026)). The IRS finds these people by county and applies the relief itself ([Form 2210 instructions, page 2](https://www.irs.gov/pub/irs-pdf/i2210.pdf#page=2 "irs-2210-inst-2025::sec::waiver-of-penalty::b02")). The engine's Form 2210 knows no disaster dates, so it can show a penalty that they do not owe (**inferred**).

## What an expanded person files

**Inferred**, except where a quote follows. "Today" means the engine and Cade at `ab6820b9b`.

### Married, filing separately

Each spouse attaches Form 8958 and reports “half of all community income” plus their own separate income ([Form 8958, page 3](https://www.irs.gov/pub/irs-pdf/f8958.pdf#page=3 "irs-8958-form-2025::sec::community-or-separate-income::b01")). Tax withheld on shared pay is split in the same way.

**Today:** `engine/src/federal/8958/lines.ts` knows the Texas rule and halves income from separate property, royalties included. An item marked `separate` stays with its owner, so a production royalty on separate land already comes out right if Cade picks that mark. The made-up taxpayer `careane`, a wife in El Paso, already files Form 8958 under the Texas rule. Her royalty from inherited land and her husband's from land he owned before the marriage are both marked `separate_property`, so both are split. If they are production royalties, both should be marked `separate`. Nothing asks whether there is community income at all. Pull request #1219 adds the question, and can finish a return where only pay is shared. When the spouse's half of interest, dividends, rent, a business or a pension has to move to the filer's return, that line still stops.

### A move between California and Texas

The person files Form 540NR for California, and nothing for Texas. California taxes all income while the person lived there, and California-source income after that ([Form 540NR booklet, page 10](https://www.ftb.ca.gov/forms/2025/2025-540nr-booklet.pdf#page=10 "ca-540nr-booklet-2025::sec::how-nonresidents-and-part-year-residents-are-taxed::b01")). The IRS sales tax table is prorated by days in each state ([Schedule A instructions, page 5](https://www.irs.gov/pub/irs-pdf/i1040sca.pdf#page=5 "irs-1040sa-inst-2025::sec::line-1-2::b02")).

**Today:** the engine has Form 540NR and Schedule CA (540NR). `engine/src/state/ca/540nr/mustFile.ts` asks about it once the residency decision says part-year. Cade's instructions let him record only `full_year`.

### California income of a Texan

Shares that vested in Texas are partly California wages if the person worked in California “from the grant date to the vesting date” ([FTB Publication 1004](https://www.ftb.ca.gov/forms/misc/1004.html "ftb-pub-1004-2025::sec::equity-based-compensation-summary-table::b03")). Federal law stops California from taxing most retirement income once the person lives elsewhere ([4 U.S.C. §114](https://www.govinfo.gov/content/pkg/USCODE-2025-title4/html/USCODE-2025-title4-chap4-sec114.htm)).

The filing test looks at income from everywhere, but only for a person who had some California income ([Form 540NR booklet, page 4](https://www.ftb.ca.gov/forms/2025/2025-540nr-booklet.pdf#page=4 "ca-540nr-booklet-2025::sec::do-i-have-to-file::b01")). If the income is community income, “Both spouses will have California source income” ([Form 540NR booklet, page 4](https://www.ftb.ca.gov/forms/2025/2025-540nr-booklet.pdf#page=4 "ca-540nr-booklet-2025::sec::filing-status::b01")). So a Texas couple with a joint federal return must then also file jointly in California, unless one of them was on active military duty in 2025.

**Today:** the engine sees California income in the state boxes of a W-2, a W-2G or a Form 1099-INT, MISC, K, NEC or R, in a stated California amount, and in a business that divides its income between states. It does not see a California rental, a K-1 or a sale of land. It takes the California share of the wages as a stated amount, and does not work it out from the days. Issue #1235 now covers all of this, and the move above.

### Oil, gas and mineral royalties

The gross royalty goes on Schedule E line 4, with the tax that the producer withheld on line 16 ([Schedule E instructions, page 6](https://www.irs.gov/pub/irs-prior/i1040se--2025.pdf#page=6 "irs-1040se-inst-2025::sec::line-4::b02")). Texas takes 4.6% of oil and 7.5% of gas, and the owner of a royalty bears a share ([Tax Code, chapter 202](https://tcss.legis.texas.gov/resources/TX/htm/TX.202.htm), sections 202.052 and 202.156, [Tax Code, chapter 201](https://tcss.legis.texas.gov/resources/TX/htm/TX.201.htm), sections 201.052 and 201.205). The usual deduction for depletion is 15% of the gross royalty ([IRC §613A(c)(1)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s613a::c-1")). It has limits, and a lease bonus does not count for it ([IRC §613A(d)(5)](https://uscode.house.gov/download/releasepoints/us/pl/119/73/xml_usc26@119-73.zip "usc-26-2025::sec::s613a::d-5")). A royalty of $100,000 can mean a deduction of $15,000. The owner also pays property tax on the minerals.

**Today:** `engine/src/federal/schedule-e/rentalLines.ts` takes the royalty, the taxes and the depletion as stated amounts. Nothing works out depletion or compares the gross amount with the checks. A working interest, where the owner shares the drilling costs, is a business and a different case.

### An LLC with one owner

The federal return ignores the LLC. Its business is on Schedule C, and its rental property on Schedule E. The Texas reports are point 5 above.

**Today:** Schedule C takes the tax as a stated amount on line 23. Cade says nothing about the Texas reports.

### A farm or a ranch

Schedule F, and Schedule SE for the person who runs it. Texas can value farm land by what it earns, not by its market price ([Tax Code, chapter 23](https://tcss.legis.texas.gov/resources/TX/htm/TX.23.htm), section 23.52), so the property tax is lower. Only the tax paid counts.

**Today:** the engine has Schedule F. It stops when the person is on the accrual method and claims a fuel tax credit for the current year (`engine/src/federal/schedule-f/otherIncomeGap.ts`).

## What OpenReturn does with a Texan today

**Read**, in the code. We did not run a Texan through the app.

- **A Texan's return waits for Form 540.** The engine asks for the decision `decisions.scope.must_file_ca_540` even when the address is in Texas and the residency decision says nonresident (`form540MustFile` in `engine/src/state/ca/540nr/mustFile.ts`). Until the answer is no, the return is not ready to file.
- **With the answer no, California is gone.** Our count finds 103 made-up people in `engine/tests/scenarios/` who lived in Texas all year and compute this way. Three itemize, `falendre` with sales tax among them, and one files separately (`careane`). So the engine is further along than issue #1227 says.
- **Cade declines to prepare a Texan's return.** His instructions limit him to a “California resident, **full calendar year**” (`cade/src/mastra/agents/cade.instructions.ts`).
- **Cade asks California questions of everyone:** California estimated payments, and in the deductions conversation, a vehicle registered in California (`cade/src/mastra/deductions/lifeQuestions.ts`).
- **No question opens the subject of sales tax.** Cade can record an amount and the choice if the person raises it (`cade/src/mastra/skills/otherIncome.ts`). The engine asks for one only when the other is there. It has no table, no local rate and no vehicle part, and the deductions conversation has no sales tax item.
- **The app's screens say California** in fixed text, for example `desktop/src/ui/HomeView.tsx`.

## Where the rules are written

**Read.** The federal library already holds what issue #1227 asks for on the federal side: Publication 555, Form 8958, and the Schedule A instructions with the sales tax tables. The table lists the Texas sources, and the few others that the library lacks. What goes into the library follows the table.

|Source|Publisher|Format and date|Can a program fetch it?|
|---|---|---|---|
|Constitution, Family Code, Tax Code|Texas Legislature|One web page for each chapter, changed in place. [A download page](https://statutes.capitol.texas.gov/download/) offers each code as a zip.|Yes|
|Bills that changed them in 2025, such as [Senate Bill 4](https://capitol.texas.gov/tlodocs/89R/billtext/html/SB00004F.htm)|Texas Legislature|Web pages, dated|Yes|
|[Franchise tax rates](https://comptroller.texas.gov/taxes/franchise/), [Franchise tax overview](https://comptroller.texas.gov/taxes/publications/98-806.php), [Sales tax page](https://comptroller.texas.gov/taxes/sales/)|Texas Comptroller|Web pages, no date|Some. The site refused our script and answered another reader.|
|Local sales tax rates: one [rate file](https://comptroller.texas.gov/taxes/file-pay/edi/sales-tax-rates.php) for each quarter of 2025|Texas Comptroller|Text files, dated by quarter|Not tried|
|Comptroller's rules, Administrative Code Title 34|Texas Secretary of State|Web application|No. The page loads empty for a program.|
|[Norris v. Vaughan](https://law.justia.com/cases/texas/supreme-court/1953/a-3977-0.html), [Bennett v. Scofield](https://law.justia.com/cases/federal/appellate-courts/F2/170/887/1567739/)|The courts. Read on Justia, a private copy.|Web pages|Only in part. Justia refused our browser, and another reader returned short extracts. We found no official copy.|
|Disaster notices [TX-2025-03](https://www.irs.gov/newsroom/irs-announces-tax-relief-for-taxpayers-impacted-by-severe-storms-and-flooding-in-texas-various-deadlines-postponed-to-nov-3), [TX-2025-04](https://www.irs.gov/newsroom/irs-announces-tax-relief-for-taxpayers-impacted-by-severe-storms-straight-line-winds-and-flooding-in-texas-various-deadlines-postponed-to-feb-2-2026)|IRS|Web pages, dated, updated in place|Yes|
|United States Code, title 4, [4 U.S.C. §114](https://www.govinfo.gov/content/pkg/USCODE-2025-title4/html/USCODE-2025-title4-chap4-sec114.htm)|Government Publishing Office|Web page, 2025 edition|Yes|

**What goes into the library** (decided in issue #1227):

- **In:** the constitution, [Article XVI](https://tcss.legis.texas.gov/resources/CN/htm/CN.16.htm), section 15, and the Family Code, chapters [2](https://tcss.legis.texas.gov/resources/FA/htm/FA.2.htm), [3](https://tcss.legis.texas.gov/resources/FA/htm/FA.3.htm) and [4](https://tcss.legis.texas.gov/resources/FA/htm/FA.4.htm). They make one law file for Texas, pinned by sha256 as California's is. Whose income it is on separate returns is the one place where the engine applies Texas law, and `engine/src/federal/8958/lines.ts` does so today with only Publication 555 behind it.
- **Out:** the Tax Code, the Comptroller's rules and the Comptroller's web pages. They stay as links on this page.
- **Court decisions are in no library, for any state.** A rule that rests on a case gets a `DECISION` comment and a row in the form's `DECISIONS.md`. They name the case, link it, quote it, and say that the library cannot check it. Someone reads the whole decision first.

**Read.** What the publishers say about reuse:

- **The Comptroller:** the information on its sites “is public domain and may be copied and used as permitted by law”, except pictures, symbols and logos ([site policies](https://comptroller.texas.gov/about/policies/privacy.php)).
- **The Legislature:** the text is “made available as a public service” ([link policy](https://capitol.texas.gov/Resources/linkpolicy.aspx)). We found no copyright notice and no licence.
- **The federal texts** have no copyright ([17 U.S.C. §105](https://www.govinfo.gov/content/pkg/USCODE-2024-title17/html/USCODE-2024-title17-chap1-sec105.htm)).

**Inferred.** The Legislature's pages of the constitution and the codes change in place, so a sha256 pins only a saved copy. The library pull request has to keep the copy it cites.

**Not checked:**

- Title 34, and California Family Code section 770, whose site refused us. The California side of the comparison rests on Publication 555.
- The whole text of the two court cases. Justia refused our browser, and the reader that opens it returns short extracts. The quotes from the Comptroller and from Article XVI came through the same reader.
- Later Texas cases on minerals. We did not search for all of them.
- Whether an LLC above the revenue limit that owes less than $1,000 may skip the franchise tax report. The tax is $0 either way.

## What the next state can reuse

**Inferred.** Issue #1227 keeps the work to Texas for now, so Florida, Nevada and Washington wait. These notes are for later.

- **For any state with no income tax** (Florida, Nevada, Washington): point 1, the limit in point 3 with that state's own table row, the 25 forms that are the same, and pull requests 0 to 6 below.
- **For Nevada and Washington:** they have community property, but income from separate property stays separate there, as in California ([Publication 555, page 6](https://www.irs.gov/pub/irs-pdf/p555.pdf#page=6 "irs-pub-555-2025::sec::in-idaho-louisiana-texas-and-wisconsin-in::b15")).
- **Only Texas:** the split of income from separate property, the mineral cases, franchise tax and the disaster dates.
- **Not checked:** Washington taxes some capital gains, so it needs its own look at point 1.

## What to build, in order

The rows are in the order to build. The numbers 1 to 9 stay as they were, because issue #1227 refers to them, so they do not run in sequence.

|#|Pull request|Waits for|
|---|---|---|
|0|The split by state, as issue #1227 describes it: one folder and one Cade skill for each state, a state profile that federal code reads through one registry, and tests that fail when federal code, Cade's main instructions or a screen names a state. It can take more than one pull request.|nothing|
|1|The engine: a nonresident with no California income gets no California form and no California question. It uses the residency decision, not the address. California income of a nonresident is issue #1235.|0|
|2|Cade: ask where the person lived before anything about California, and accept a full-year Texan. His scope names California and Texas only.|0, and easier after 1|
|3|The app: no California amounts or labels when no California form files.|0|
|4|A made-up tier 1 couple in Austin with a joint return: two W-2s, RSUs, a home and large gifts.|1 and 2, for the whole intake in the app|
|5|Cade asks about sales tax when property tax leaves room under the limit. A stated amount is enough.|2|
|6|The sales tax table and the vehicle part, with the local rate as a stated answer.|5|
|9|The Texas library: the one law file above, with a Texas row in `canon/src/jurisdiction.ts` and in Cade's copy, and a reader for the Legislature's pages. The Texas rule on income from separate property then quotes it. The rule is in `engine/src/federal/8958/lines.ts` today, and in the Texas profile after 0.|nothing. 1 to 5 do not wait for it.|
|10|A production royalty from separate land stays with its owner: the `DECISION` comment and the `DECISIONS.md` row for [Norris v. Vaughan](https://law.justia.com/cases/texas/supreme-court/1953/a-3977-0.html). If the two royalties in `careane`, hers and her husband's, are production royalties, both change to `separate` with it.|reading the whole decision|
|7|Community income beyond pay on separate returns, one kind at a time: royalties, interest and dividends, rent, a business. With it, a made-up couple with unequal pay.|#1219, 9, and 10 for royalties|
|8|The disaster dates in Form 2210, by county. We suggest that the two IRS notices go into the federal library with it.|nothing|

**Supported after 0 to 5:** a full-year Texan with a joint or single return, itemized or not. **Named gaps after that:** shared income other than pay on separate returns, disaster dates, income in two states (issue #1235), depletion as a computed amount, working interests, and every franchise tax report.
