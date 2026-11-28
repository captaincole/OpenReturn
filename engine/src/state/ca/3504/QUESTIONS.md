# FTB 3504 — open questions

The form computes no amount. Line 4 column (d) lists each exempt amount as the
member states it. Schedule CA (540) takes the amounts off federal income
(`schedule-ca/tribalExemption.ts`). No example with numbers exists.

## Doubts

1. **Who files when the form is "optional".** The purpose says "This form is
   optional" (`ca-3504-inst-2025::sec::a-purpose::b01`). Schedule CA says
   "Attach form FTB 3504 ... to Form 540"
   (`ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b02`).
   Default: the form files whenever a member's certification is stated, and
   Schedule CA subtracts only when it files. A `DECISION` comment and row A in
   `docs/rule-decisions.md` record it. Dollars: none when the member attaches it.

2. **Which line takes exempt wages.** The line 1 instruction puts earnings on
   lines 1a to 1h. The line 8z instruction (`::line-8-other-income::b15`) also
   names the "Native American earned income exemption". Pub. 1001 settles it:
   "Enter earnings on ... line 1a through line 1h ... Enter any other income ...
   on line 8z" (`ftb-pub-1001-2025::sec::item-differences-between-federal::b02`).
   Default: wages and military pay on line 1a, per capita income on line 8z.
   Changes no total.

3. **The physical address.** The header asks for "Physical address (not a PO
   box)" (`ca-3504-inst-2025::sec::specific-line-instructions::b01`). The engine
   prints the home address facts on both rows. It cannot tell a PO box from a
   street. Changes no dollars.

4. **The signature dates.** The designee "must print their name and title, sign,
   and date" (`::part-ii-residency-verification::b01`), and the member signs at
   the bottom (`::b-who-can-file::b02`). The engine prints both names and leaves
   both dates as gaps: each is written by hand at signing. When the form is
   attached to Form 540, the instructions do not say whether the bottom
   signature is needed. Default: print the member's name anyway. No dollars.

5. **Per capita income outside the member's own tribe's country.** "You must
   reside in your tribe's California Indian country"
   (`::exemption-requirements::b01`). Default: a per capita row of a member who
   lives elsewhere is not exempt; it is left off line 4 and off Schedule CA.
   Changes dollars only for such a member.

6. **Part-year amounts.** Only income earned while living in California Indian
   country is exempt. The member states the qualifying amount (column (d) is
   "Amount qualifying as exempt income"). The engine does not prorate.

7. **Line 8z with another item.** Schedule CA takes the per capita income only
   when the per capita sources are all of line 8z column A (the treaty rule's
   shape). With another line 8z item, column B is a gap. A per capita payment
   that is only partly exempt (the member moved onto the reservation during the
   year) states its whole federal amount on its line 4 row (`federalAmount`):
   "Enter on line 8z, column B the income included in federal income that is
   exempt for California" (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b15`),
   so column B takes the qualifying part and the rest stays taxed with no
   adjustment. Without the federal amount such a row leaves column B a gap.
   Found by the blind fill (a $12,000 1099-MISC, $7,000 paid after the move:
   column B $7,000; the engine had a gap).

8. **Other earned income.** Income that is not wages, military pay or per capita
   income (a business or professional fees on the reservation) has no Schedule
   CA line in the instructions. Line 10 column B is a gap. The statute counts it:
   "'Earned income' has the same meaning as provided in Section 32(c)(2) of the
   Internal Revenue Code ... to the extent that the earned income is derived from
   sources within Indian country in this state" (`ca-rtc-2025::sec::s17131.7::b`).
   Section 32(c)(2) includes net earnings from self-employment, so a business on
   the reservation is exempt; only its Schedule CA line is open.

9. **Military pay and AGI percentages.** "Native Americans who are domiciled on
   an Indian reservation and receive military compensation must refigure any AGI
   percentage calculation(s)"
   (`ftb-pub-1001-2025::sec::item-differences-between-federal::b02`). The engine
   makes Schedule CA Part II line 24 and line 29 (above the AGI threshold) gaps.
   Line 4 column C is a gap already. Other AGI-based amounts (FTB 3506's decimal,
   the exemption credit limit) are not percentages of AGI by this reading; they
   are unchanged.

10. **More rows than the form.** Line 2 has 2 rows, line 4 three, line 5 two.
    The instructions name no attached statement. More entries make that line's
    fields gaps.

11. **The enrollment card.** "If you reside on a reservation that is not the
    same tribe as your enrollment, attach a copy of your tribal enrollment card"
    (`::part-i-tribal-information::b01`). No field holds it; the member attaches
    it. No dollars.

12. **Schedule CA (540NR).** It runs the same column B rules. Column E (the
    California amounts) stays the member's stated answer. "California does not
    tax per capita distributions received by a nonresident"
    (`ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-16::b02`) is a
    column E answer, not a rule here.

13. **Military pay: "lives" or "domiciled".** Schedule CA says "Military
    compensation is considered income from reservation sources"
    (`ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b02`).
    Pub. 1001 speaks of members "domiciled on an Indian reservation"
    (`ftb-pub-1001-2025::sec::item-differences-between-federal::b02`). The
    engine exempts a military row of any member whose certification files; the
    member states the qualifying amount. A member who lives in Indian country
    but is domiciled elsewhere could lose the exemption on all of the pay.
    Changes dollars only for such a member.

14. **A member of a tribe outside California.** The first requirement names a
    "federally recognized California Indian tribe"
    (`ca-3504-inst-2025::sec::exemption-requirements::b01`). Default: no form and
    no exemption. Federal Indian law may exempt a member who lives in their own
    tribe's Indian country in California; FTB 3504's text does not cover that
    case, so the engine follows it. Changes dollars for such a member.

15. **Rows rounded against the Schedule CA total.** Column (d) prints each row
    rounded; Schedule CA lines 1a and 8z add the cents and round once (the 1040
    rule). Two W-2s of $12,345.40 and $6,000.40 print $12,345 and $6,000 on line
    4 and $18,346 on line 1a column B, the same as federal line 1a. The rows can
    differ by $1 from the Schedule CA amount. The blind fill agrees.

## Second opinions

- **PolicyEngine-US 2.154.2** (commit c1fea42a, 2026-11-27): it does not model
  the tribal exemption. Its California subtractions
  (`parameters/gov/states/ca/tax/income/agi/subtractions.yaml`) list Social
  Security, unemployment, U.S. government interest, the state tax refund, the
  military retirement exclusion and `ca_other_subtractions`, a bare input for
  line 8z column B with no formula. Nothing to compare.
- **IRS Direct File** is federal only; it has no California rule.
- **Blind fill** (14 cases, `ca-3504-inst-2025`, Schedule CA instructions, Pub.
  1001): one difference, the partly exempt per capita payment (doubt 7), fixed.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header (name, SSN, addresses) | stated rule |
| Line 1, line 2 | stated rule |
| Part II name and title | stated rule (the member names the designee) |
| Part II date, signature date | unsupported (written by hand) |
| Line 4 columns (a) to (d) | stated rule |
| Line 5 | stated rule |
| Print name | own reading (doubt 4) |
| Schedule CA lines 1a, 1z, 8z column B | stated rule |
| Schedule CA line 8z column C blank, label "FTB 3504" | stated rule |
| Schedule CA line 10 gap (other income), Part II gaps (military) | own reading (doubts 8, 9) |

## Proposals for a discussion

- A statement page for more than the form's rows, if FTB names one.
