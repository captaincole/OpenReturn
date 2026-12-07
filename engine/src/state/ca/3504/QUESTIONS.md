# FTB 3504 — open questions

The form computes no amount. Line 4 column (d) lists each exempt amount as the
member states it. Schedule CA (540) takes the amounts off federal income
(`schedule-ca/tribalExemption.ts`). No example with numbers exists.

## Two texts conflict

1. **Who files when the form is "optional".** The purpose says "This form is
   optional" (`ca-3504-inst-2025::sec::a-purpose::b01`). Schedule CA says
   "Attach form FTB 3504 ... to Form 540"
   (`ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b02`).
   Decided: the form files whenever a member's certification is stated, and
   Schedule CA subtracts only when it files. The `DECISION` comment is in
   `resolveInfo.ts`; row A153 in `docs/rule-decisions.md`. Dollars: none when
   the member attaches it.

## Should we do this now

2. **Which line takes exempt wages.** Done. The Schedule CA line 1
   instruction puts earnings on lines 1a to 1h (`::line-1a-through-line-1i-and-line-1z::b02`),
   and the line 8 instruction puts the exempt income on line 8z
   (`::line-8-other-income::b15`). Each speaks of its own line, and Pub. 1001
   joins them: "Enter earnings on ... line 1a through line 1h ... Enter any
   other income ... on line 8z"
   (`ftb-pub-1001-2025::sec::item-differences-between-federal::b02`). Wages and
   military pay go on line 1a, per capita income on line 8z. Changes no total.

3. **The physical address.** Done: `mailing_*` reads `identity.address.*`, and `physical_*` reads `identity.principal_residence` when `decisions.scope.mailing_same_as_principal_residence` is `false` (and asks for it while absent), returning `unsupported` if the resolved physical street is a PO box (`ca-3504-inst-2025::sec::specific-line-instructions::b01`). Changes no dollars.

4. **The signature dates.** Done. The designee "must print their name and
   title, sign, and date" (`::part-ii-residency-verification::b01`), and the
   member signs at the bottom (`::b-who-can-file::b02`). Both dates are gaps:
   each is written by hand at signing. The member's name prints even when the
   form is attached to Form 540. No dollars.

5. **Per capita income outside the member's own tribe's country.** Done. "You
   must reside in your tribe's California Indian country"
   (`::exemption-requirements::b01`). A per capita row of a member who lives
   elsewhere is left off line 4 and off Schedule CA.

6. **Part-year amounts.** Done. Only income earned while living in California
   Indian country is exempt. The member states the qualifying amount (column
   (d) is "Amount qualifying as exempt income"). The engine does not prorate.

7. **Line 8z with another item.** Not now: the other item's California rule is
   not modeled. Schedule CA takes the per capita income only when the per
   capita sources are all of line 8z column A (the treaty rule's shape); with
   another line 8z item, column B is a gap. A per capita payment that is only
   partly exempt states its whole federal amount on its line 4 row
   (`federalAmount`): "Enter on line 8z, column B the income included in
   federal income that is exempt for California" (`::line-8-other-income::b15`),
   so column B takes the qualifying part. Without the federal amount such a
   row leaves column B a gap. Found by the blind fill (a $12,000 1099-MISC,
   $7,000 paid after the move: column B $7,000).

8. **Other earned income.** Not now: no instruction names its Schedule CA
   line. Income that is not wages, military pay or per capita income (a
   business or professional fees on the reservation) makes line 10 column B a
   gap. The statute counts it: "'Earned income' has the same meaning as
   provided in Section 32(c)(2) of the Internal Revenue Code ... to the extent
   that the earned income is derived from sources within Indian country in
   this state" (`ca-rtc-2025::sec::s17131.7::b`). Section 32(c)(2) includes net
   earnings from self-employment, so the exemption applies; only the line is
   open (Section B line 3 column B is the likely line for a business).

9. **Military pay and AGI percentages.** Not now, as a gap. "Native Americans
   who are domiciled on an Indian reservation and receive military
   compensation must refigure any AGI percentage calculation(s)"
   (`ftb-pub-1001-2025::sec::item-differences-between-federal::b02`). Schedule
   CA Part II line 24 and line 29 (above the AGI threshold) are gaps, and line 4
   column C is a gap already. The charitable limits (a percentage of AGI) are
   not refigured: column A copies federal Schedule A. Only a member with
   military pay who itemizes up to a charitable limit gets a wrong amount.

10. **More rows than the form.** Not now (see "Pattern change"). Line 2 has 2
    rows, line 4 three, line 5 two. The instructions name no attached statement
    and no second form. More entries make that line's fields gaps; Schedule CA
    still takes every row's amount.

11. **The enrollment card.** Done. "If you reside on a reservation that is not
    the same tribe as your enrollment, attach a copy of your tribal enrollment
    card" (`::part-i-tribal-information::b01`). No field holds it; the member
    attaches it. No dollars.

12. **Schedule CA (540NR).** Done. It runs the same column B rules. Column E
    (the California amounts) stays the member's stated answer. "California does
    not tax per capita distributions received by a nonresident"
    (`ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-16::b02`) is a
    column E answer, not a rule here.

13. **Military pay: "lives" or "domiciled".** Done, with no change. Schedule CA
    says "Military compensation is considered income from reservation sources"
    (`ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b02`).
    Pub. 1001 uses "domiciled on an Indian reservation" only in its sentence on
    the AGI refigure (doubt 9); its exemption sentence says "living in
    California Indian country" (`::item-differences-between-federal::b01`). The
    texts do not conflict. The member states the qualifying amount of a
    military row.

14. **A member of a tribe outside California.** Not now: no official text in
    the corpus gives another rule. The first requirement names a "federally
    recognized California Indian tribe"
    (`ca-3504-inst-2025::sec::exemption-requirements::b01`), so such a member
    gets no form and no exemption. Federal Indian law may exempt a member who
    lives in their own tribe's Indian country in California. Changes dollars
    for such a member.

15. **Rows rounded against the Schedule CA total.** Done. Column (d) prints
    each row rounded; Schedule CA lines 1a and 8z add the cents and round once
    (the 1040 rule), as federal line 1a does. Two W-2s of $12,345.40 and
    $6,000.40 print $12,345 and $6,000 on line 4 and $18,346 on line 1a column
    B, the same as federal line 1a. The blind fill agrees.

## Pattern change

- **More rows than the form prints.** Before: a fourth line 4 source (or a
  third residence or property) makes that line's fields gaps, because the
  engine writes no attached statements. After: the engine would print a second
  FTB 3504 for the member with the rest of the rows, or a statement page, once
  FTB names which one it accepts.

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

| Field group                                                     | Confidence                                  |
| --------------------------------------------------------------- | ------------------------------------------- |
| Header (name, SSN, addresses)                                   | stated rule                                 |
| Line 1, line 2                                                  | stated rule                                 |
| Part II name and title                                          | stated rule (the member names the designee) |
| Part II date, signature date                                    | unsupported (written by hand)               |
| Line 4 columns (a) to (d)                                       | stated rule                                 |
| Line 5                                                          | stated rule                                 |
| Print name                                                      | own reading (doubt 4)                       |
| Schedule CA lines 1a, 1z, 8z column B                           | stated rule                                 |
| Schedule CA line 8z column C blank, label "FTB 3504"            | stated rule                                 |
| Schedule CA line 10 gap (other income), Part II gaps (military) | own reading (doubts 8, 9)                   |

## Proposals for a discussion

- The pattern change above: a second form or a statement page for more than
  the form's rows, once FTB names one.
