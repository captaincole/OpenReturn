# Form 3468 — open questions

The rules follow the 2025 form (`irs-3468-face-2025`) and its instructions
(`irs-3468-inst-2025`). The instructions publish one example with numbers:
the Part II basis reduction (`part-ii-qualifying-advanced-coal::b02`).

## Two texts conflict

Each is decided, with a `DECISION` comment in the code and a row in
`docs/rule-decisions.md`. The statute column of each row was read with the
law library; none of them disagrees with the engine's choice.

- **A97. A facility smaller than its low-income allocation** takes the whole
  bonus on line 1j (Part VI lines 3f, 11i, 17f, 23f the same). The form's
  words fill neither line 1j nor 1k; the instructions make the allocation a
  cap only. `lines.ts`.
- **A98. No bonus on a 0% base rate.** A property whose construction began
  too late has no credit, so its domestic content and energy community lines
  stay blank. `energySections.ts`.
- **A99. The ratio lines keep every digit** and print 6 places. `lines.ts`.
- **A100. Part III checks line 7c**, as its own line instruction says, though
  the table does not name line 7. `partI.ts`.
- **A101. Line 11f prints the originating entity's EIN** for an owner too.
  `partI.ts`.
- **A102. Part V line 6a counts only tax-exempt financing**, as the
  instructions and section 45(b)(3) say. `parts.ts`.

## Should we do this now

1. **An individual makes no elective payment under section 6417.** Lines 8
   and 30 are for an elective payment election "for applicable entities"
   (`line-8::b01`, `line-30::b01`; `applicable-entities::b01`). The engine
   enters line 7 on line 8 and line 29 on line 30. An elective payment stated
   on Parts III, V or VI is a gap on the part's total line. Part IV, the
   section 48D election, is open to any taxpayer (`elective-payment-under-section::b01`).
   Done.
2. **A transfer is for Parts III, V and VI only** (`credit-transfers::b01`). A
   transfer on another part is a gap on its total line. Done.
3. **A rehabilitated building outside its 5 years.** Line 1j is "allowed
   ratably over a 5-year period beginning in the tax year that the qualified
   rehabilitated building is placed in service" (`line-1j::b01`). A building
   placed in service before 2021 gets 0 on line 1j. Done; such a building
   files no Form 3468 for 2025.
4. **A building that is not substantially rehabilitated** (line 1f not more
   than the greater of $5,000 and line 1e, `part-vii-rehabilitation-credit-under::b02`)
   is not a qualified rehabilitated building. Line 1j is 0. The form has no
   line for the test. Done.
5. **Progress expenditures for a building not yet in service** (the section
   47(d)(5) election, line 1c). Not now: the instructions do not say how the
   5-year ratable rule applies to them, so line 1j and line 3 are
   unsupported. The same for Parts II to VI: a property not placed in service
   in 2025 is a gap.
6. **Percentages print without "%".** The form prints "%" after each
   percentage box, so the box holds "30", "7.5" or "1.2". Lines 1l, 3h, 11k,
   17h and 23h have no printed "%"; they print "7.5%". Done.
7. **Part I prints only the lines the instructions' table names for the part**
   (`part-i-information-on-qualified::b02`). A stated answer on another line is
   not printed. Done.
8. **Line 3d** fills its comb boxes: the latitude's degrees in 2 digits, the
   longitude's in 3 ("097"), and 6 digits after the point. Done.
9. **Part V Section A capacity.** When more than one of lines 12a(i), 12b and
   12c(ii) is filled, the low-income lines read the solar entry first, then
   wind, then other. Done; it changes dollars only for a facility with two
   kinds.
10. **Section M with box 8a or 8d.** The form gives a rate for 8b and 8c only.
    Any answer but 8b takes the lower rate. Done.
11. **Section C line 5a** has no beginning-of-construction caution: its basis
    is from 2006 to October 2008. Done.
12. **A stated Form 3800 credit for a Form 3468 line** (`general_business_credit.current.*`
    with source "3468 Part …") still reaches Form 3800 and files no Form
    3468. A return that states both counts the credit twice. Not now: the fix
    is in Form 3800's sources, which other forms change at the same time, and
    Cade records one or the other.
13. **Basis reductions on other forms.** The energy credit reduces the
    property's depreciable basis by half the credit, the rehabilitation credit
    by all of it (`part-vi-energy-credit-under-section::b03`,
    `part-vii-rehabilitation-credit-under::b01`). Done (law audit 4562-F29):
    the property fact names its Form 4562 asset (`depreciationAsset`), and
    Form 4562 lowers that asset's basis by the part's total: half for Parts V
    and VI (section 50(c)(3)), all of it for the other parts
    (`federal/4562/creditBasis.ts`). A property of a pass-through entity, or a
    lessee's, lowers no asset of the return. A business depreciation stated
    as one amount (no Form 4562 answers) is the taxpayer's figure and is not
    changed.
14. **Recapture** (`recapture-of-credit::b01` to `::b05`) is Form 4255's. Not
    now: Form 4255 is its own form.
15. **Line 7 is the filer's answer, not the property's nameplate.** The
    1 MW test is for the whole energy project, "a project consisting of one or
    more energy properties" (`filers-completing-part-v-or-vi::b02`; Part I
    lines 7 and 8, `part-vi-energy-credit-under-section::b08`). The engine reads the stated
    line 7 box and never derives it from a 350 kW ac nameplate on line 12.
    Done (6% against 30% in blind case 3: $36,000 against $180,000 on
    line 3c).
16. **Line 9b with line 7a.** Line 9b is for a facility where "48E(a)(2)(A)(ii)
    ... is not satisfied (2% bonus)", and box 7a satisfies that clause
    (`filers-completing-part-v-or-vi::b01`). The engine takes the checked box
    and prints 2% (line 1d: "If you checked Part I, line 9b, enter 2%"); it
    does not cross-check the two answers. Done (blind case 10: $10,000
    against $50,000 on line 1e).
17. **One Part I for two properties.** "Complete a separate Form 3468 ... for
    each facility or property" (`general-instructions::b01`), but Part V's
    Sections A and B (a facility and its storage) share one copy and one
    Part I. Both sections read the same answers. Done.
18. **Rows past the form's limits.** Each property fact is its own copy of
    the form, and the cooperative credits take one more copy, so no part runs
    out of rows. Line 13 asks for a statement when a lessee has more than one
    property; each copy prints its own lessor. Done.
19. **A microgrid controller with line 7a only.** The form: line 21b, "If you
    checked the box in Part I, line 7a or 8b, enter 30%. Otherwise, enter 6%"
    (`irs-3468-face-2025::sec::face-part-vi-6::b01`). The regulation: "Because
    electrochromic glass property ..., fiber-optic solar energy property ...,
    and microgrid controllers ... do not generate electricity or thermal
    energy, these energy properties are not eligible for the One Megawatt
    Exception" (`cfr-26-2025::sec::s1.48-13::e-1`). The engine follows the
    form (`rateUntil2024` in `energy.ts`): a $100,000 controller with line 7a
    and not 8b gets 30%, $30,000; the regulation gives 6%, $6,000. Not
    changed: the form's own text decides the line until a person decides the
    regulation overrides it. Solar illumination (line 3b, "See instructions")
    already takes 30% from line 8b only. Since the Form 7220 join, line 7a does
    not remove the Form 7220 wait of a controller that also checks 8b
    (decision 7220-6). Open for a person.

## Pattern change

- **K-1 box 20 codes D and E** (qualified rehabilitation expenditures other
  than rental real estate, and the basis of energy property). Before: they are
  `other_information` items with no route, so the K-1 stays unsupported
  (passThrough README, "Nothing is dropped"). After: a `form_3468` route
  carries them, taken when a property fact names the K-1 (`k1Key`), as box 15
  code E is today.
- **Basis reduction on Form 4562.** Decided and built (2026-12-03, law audit
  4562-F29). The property fact names the asset, as Forms 7205, 8882 and 8908
  do: `depreciationAsset` is the business or rental fact key and the 2025
  asset's description, or `"none"` when no Form 4562 asset of the return holds
  the property. Form 4562 reads the part's total from `propertyResult.ts`
  (`partResult` and `electionGap`, moved out of `copies.ts` so the activity
  scope can read them without an import circle) and lowers the asset's federal
  basis before the special allowance and MACRS; California's FTB 3885A does
  not read it. A property that names no asset while the return has a 2025
  asset it could be makes those activities wait, and Form 4562 lists the
  property fact as a missing input; a credit that waits or is a gap holds the
  asset's activity the same way.
- **The allocation letter and the NPS certification.** Before: the property
  fact holds their numbers as the filer's answers, and the product reads no
  such document. After: if they become input documents, they are a new family
  of documents, which needs a person's decision.

## Second opinions

- **Blind fill** (15 cases, from the blank form and instructions only): one
  difference after the first run, settled.
  - Case 10, Part V lines 6b to 11 ($8,006 against $8,000 on line 6b): the
    engine rounded the line 6a ratio to 4 places (0.0417); the blind fill kept
    the exact fraction. The instructions define the reduction as the credit
    times "A fraction" (`section-c-totals-credit-reduction-for::b01`,
    `section-n-totals-and-credit-reduction-for::b01`), and section 45(b)(3)
    says the same. The engine now keeps every digit and prints 6 places, for
    every ratio line (row A99, changed).
  - Blind doubts that change dollars: line 7 against the nameplate (item 15),
    line 9b with 7a (item 16), the line 6a numerator (row A102). Doubts
    with no dollar change (one Part I for two sections, item 17; 0 against
    blank for a building that is not substantially rehabilitated, item 4; the
    earlier-year building, item 3; the heat pump's 6% from the form, the
    fuel cell's construction date) match the engine's defaults.
- **PolicyEngine-US 2.154.1** (commit 0fbed6ddb1): `general_business_credit`
  is a bare input ("General business credit from Form 3800") with no
  formula; `variables/gov/irs` and `parameters/gov/irs` have no section 47,
  48, 48C, 48D or 48E variable and no Form 3468 rate. Only
  `recapture_of_investment_credit` (an input) names the credit. Nothing to
  compare.
- **IRS Direct File** (named in issue #140): no checkout in the repository;
  not compared.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Part I, lines 1 to 13 | stated rule (the table, lines 7 to 11 instructions) |
| Part II, lines 1a to 7 | published example with numbers (basis reduction); the form's rates |
| Part III, lines 1a to 3 | stated rule |
| Part IV, lines 1a to 3 | stated rule (25% before 2026, 35% after) |
| Part V, sections A to C | stated rule; line 1j for a smaller capacity: own reading (A97); line 8: own reading (item 1) |
| Part VI, sections A to M | stated rule; the rate tables; no bonus at 0%: own reading (A98) |
| Part VI, section N | stated rule; line 30: own reading (item 1) |
| Part VII, lines 1a to 3 | stated rule; line 1j at 0: own reading (items 3 and 4) |
| Cooperative lines (II 6, III 2, IV 2, V 10, VI 31, VII 2) | stated rule (K-1 codes P to U, stated cooperative facts) |
| Ratio lines | own reading (A99) |
| Line 1j and 3 with the 47(d)(5) election before service | unsupported (item 5) |
