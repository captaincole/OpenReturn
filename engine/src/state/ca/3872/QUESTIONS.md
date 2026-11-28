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
   `facts/kinds/caDisasterRelief.ts`, row A139 in `docs/rule-decisions.md`):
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

## Defaults with no conflicting text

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
   requested" (`c-where-to-file::b01`). Default: attached when Form 540 or
   Form 540NR files, and then Part III is blank (`d-signature::b01`). With
   neither, it files separately: the phones print, and the dates are
   unsupported because the form is dated when it is signed. No dollars.
7. **Part II line 2 without box g.** The line is required with box g
   (`g-other::b01`), and the face asks every filer to explain. Default: the
   stated explanation prints with or without box g; it waits only with box g.
   No dollars.
8. **Line 1, both name and FEMA number.** "Enter the name of the disaster or
   the FEMA number" (`line-1-…::b01`); the face says "and/or". Default: both
   print when both are stated, as "name, FEMA number". No dollars.
9. **The header for an individual.** Default, the same as FTB 3840: the
   spouse's SSN only on a joint return; the corporation number, FEIN, Secretary
   of State number, PMB, additional information and foreign address lines
   blank, because the engine prepares an individual's return and the address
   facts are a U.S. address with no In-Care-Of name. The owner, officer or
   representative line and the firm lines are blank: an individual signs for
   herself. No dollars.
10. **One disaster.** Part I has room for one disaster, and the fact holds one
    request. A second disaster in the same year would need a second form. No
    case for it yet. No dollars.
11. **"Write the name of the disaster at the top of the return"**
    (`important-information::b01`) is an instruction for Form 540, which has
    no field for it. The engine does not print it. No dollars.

## Confidence

| Field group | Confidence |
| --- | --- |
| Who files (resolver) | stated rule |
| Header: name, SSNs, address | stated rule (`specific-line-instructions::b01`) |
| Header: entity numbers, PMB, foreign, additional information | own reading (as FTB 3840) |
| Part I lines 1 to 3 | stated rule, line 3 decided (A139) |
| Part II line 1, boxes a to g | stated rule |
| Part II line 2 | stated rule, own reading without box g |
| Part III, attached | stated rule (`d-signature::b01`) |
| Part III, filed separately: phones | own reading |
| Part III, filed separately: dates | unsupported (signed by hand) |

No published example with numbers exists for this form: it has no amounts.
