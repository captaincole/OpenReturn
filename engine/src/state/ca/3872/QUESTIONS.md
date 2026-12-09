# FTB 3872 — open points

Each point says where the form and its instructions do not settle a rule,
the default the engine applies, and whether it changes a dollar amount.
Instructions: `ca-3872-inst-2025`. The form has no amount, so no point
changes a dollar amount on the return.

## Two texts conflict

1. **Part I line 3, which address.** The face says "Location of the
   disaster"; the instruction says "Enter the address during disaster, must be
   your principal residence or principal place of business during the
   disaster" (`line-3-location-of-the-disaster::b01`). Decided (DECISION in
   `facts/kinds/caDisasterRelief.ts`, row A156 in `docs/rule-decisions.md`):
   the instruction's address. No dollars.
2. **Box d and the statute (for `docs/law-findings.md`).** The instruction
   describes "a statement ... from a tax professional indicating that records
   necessary to meet an impacted taxpayer's disaster-postponed tax deadline
   were located in the covered disaster area"
   (`d-evidence-that-records-were-maintained-in-the-disaster-area::b01`). The
   statute says the records "were destroyed in the disaster area"
   (`ca-rtc-2025::sec::s18572::d-2-E-iii`). The statute's list also has no
   "Other" kind, which the form adds as box g (`g-other::b01`). The engine
   checks the box the taxpayer states, so the form's text decides. No dollars.

## Should we do this now

Each point is a default with no conflicting text. Points 3 to 10, 12 and 13
are done: the engine applies the default. Point 11 is not done, for the
reason it gives.

3. **Who files.** "Impacted taxpayers must request an additional relief
   period if the state postponement period expires before federal
   postponement period" (`b-who-must-file::b01`). Default: a stated request
   files the form unless its answers show no such period: both end dates
   stated and the state one not earlier, or no federal postponement. A state
   period that is "none" leaves the whole federal period. No dollars.
4. **Disasters before June 27, 2024.** "Beginning on or after June 27, 2024,
   the Director of Finance shall determine ..."
   (`general-information::b02`); R&TC 18572(f) applies the amendments to a
   disaster "on or after the effective date" (`ca-rtc-2025::sec::s18572::f`).
   Default: a disaster that began earlier files no FTB 3872. No dollars.
5. **The impacted taxpayer test.** The taxpayer "did not file their
   California tax return or make payments ... before the expiration of the
   state postponement period" (`b-who-must-file::b01`). The engine cannot
   know when the return is filed. Default: Cade records a request only for a
   taxpayer who meets it. No dollars.
6. **Attached or filed separately.** "Form FTB 3872 must be filed with each
   California tax return for which an additional relief period is being
   requested" (`c-where-to-file::b01`). Default: attached when Form 540,
   Form 540NR, or Form 540 2EZ files, and then Part III is blank
   (`d-signature::b01`). With none of those, it files separately: the phones
   print, and the dates are unsupported because the form is dated when it is
   signed. No dollars.
7. **Part II line 2 without box g.** The line is required with box g
   (`g-other::b01`), and the face asks every filer to explain. Default: the
   stated explanation prints with or without box g; it waits only with box g.
   No dollars.
8. **Line 1, both name and FEMA number.** "Enter the name of the disaster or
   the FEMA number" (`line-1-…::b01`); the face says "and/or". Default: both
   print when both are stated, as "name, FEMA number". No dollars.
9. **The header for an individual.** The spouse's SSN prints only on a joint
   return. Additional address information (In-Care-Of), private mailbox (PMB),
   and foreign mailing address fields print when stated via
   `RETURN_HEADER_KEYS` (`facts/kinds/returnHeader.ts`, matching Forms 540,
   540NR, and 540 2EZ). The corporation number, FEIN, Secretary of State
   number, owner/officer/representative line, and firm lines stay blank
   because the engine prepares an individual's return and an individual signs
   for herself. No dollars.
10. **One disaster for each form.** Part I has room for one disaster, and
    the face speaks of "the disaster listed above" (`face-part-ii::b01`).
    Default (since the second pass): each request is its own fact
    (`ca_disaster_relief.<slug>`), and each request that has an additional
    relief period prints its own copy of the form. The text does not say
    "a separate form for each disaster", but the form holds no second one.
    No dollars.
11. **"Write the name of the disaster at the top of the return"**
    (`important-information::b01`) is an instruction for Form 540, which has
    no field for it. The engine does not print it. Not now: Form 540's
    catalog has no widget at the top for the text, so it is the preparer's
    step when the return is printed. No dollars.
12. **Box g next to boxes a to f.** Line 1 says "Check all boxes a-g that
    apply" (`part-ii-supporting-documentation::b01`), and box g applies "if
    you are entitled to relief under R&TC Section 18572 and the relief is
    not due to one of the check boxes listed above" (`g-other::b01`).
    Default (since the blind fill, case 13): a stated "other" checks box g
    only when no kind of boxes a to f is stated; then Part II line 2 does
    not wait, and a stated explanation still prints. No dollars.
13. **An IRS end date not known yet.** The filing test needs both end dates.
    Default: the form files and asks for the request again, so the open
    answer stays in sight (the blind fill chose the same). No dollars.

## Pattern change

None. Before, the request was one fact with one key. After, each request
is a keyed fact (`ca_disaster_relief.<slug>`, as FTB 3913's moves), and
the form repeats with the copies mechanism (as FTB 3840); both are
existing patterns.

## Blind fill (2026-11-28)

Fourteen cases, filled by hand from the blank form and the instructions.
The engine and the blind fill agreed on every field but two in case 13:
box g and whether Part II line 2 is required. The blind fill was right
(`g-other::b01`, point 12), and the engine now follows it. Each of the
blind preparer's doubts is a point above (1, 3, 4, 7, 12, 13); none
changes a dollar amount, because the form has none.

## Second opinions

- PolicyEngine-US 2.154.2 (commit c1fea42a38), California variables and
  parameters: it does not model FTB 3872 or the postponement of deadlines.
  Its only disaster rule is the casualty loss deduction. Nothing to compare.
- IRS Direct File tax logic covers federal returns only. Nothing to compare.

## Confidence

| Field group                                          | Confidence                                                          |
| ---------------------------------------------------- | ------------------------------------------------------------------- |
| Who files (resolver)                                 | stated rule                                                         |
| Header: name, SSNs, address                          | stated rule (`specific-line-instructions::b01`)                     |
| Header: additional information, PMB, foreign address | stated rule (`additional-information::b01`, `foreign-address::b01`) |
| Header: entity numbers                               | own reading (individual return)                                     |
| Part I lines 1 to 3                                  | stated rule, line 3 decided (A156)                                  |
| Part II line 1, boxes a to g                         | stated rule                                                         |
| Part II line 2                                       | stated rule, own reading without box g                              |
| Part III, attached                                   | stated rule (`d-signature::b01`)                                    |
| Part III, filed separately: phones                   | own reading                                                         |
| Part III, filed separately: dates                    | unsupported (signed by hand)                                        |

No published example with numbers exists for this form: it has no amounts.
