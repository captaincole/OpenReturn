# Handling Rule Conflicts & Ambiguity in Dafny Statute Checkers

Every statutory conflict or ambiguity lives **in Dafny code** as a typed `RuleChoice<T>` or `RuleOverride` (defined in `shared/TaxCore.dfy`) and is registered once in its jurisdiction entrypoint (`irs/IrsChecker.dfy` or `ca/CaChecker.dfy`) under `ActiveRuleConflicts()`. Run `node formal/dafny/scripts/listConflicts.mjs` to print every active conflict directly from the compiled JS bundle(s).

Never enforce two contradicting rules at once (which would cause valid returns to fail). Enforce **only the chosen rule**, while keeping the rejected reading, both `block_id`s, and the reason directly in code.

---

## The 4 Scenarios

### 1. No Conflict
Write a plain `function Clause_<sec>_...` and map it to its compiled `*SourceIds` block-ID constant(s) in `ClauseCitations()`. Zero conflict boilerplate, and zero raw block-ID string literals in code.

### 2. Partial Conflict (Conflicts Only in Certain Scenarios)
Two flavors:
- **Scoped override** (*Text A governs in general; Text B overrides A only when condition `C` holds*, e.g. Pub 225 for farms vs Form 461):
  Declare a `const <NAME>_OVERRIDE: RuleOverride` with `baseSource`, `overrideSource`, `whenDesc`, and `reason`, and branch on the typed predicate `if C(f) then ReadingB(f) else ReadingA(f)`.
- **Narrow conflict zone** (*Reading A and Reading B agree almost everywhere and diverge only inside zone `C`*, e.g. IRC § 164(b)(6) SALT MFS halving order):
  Declare `const ACTIVE_<NAME>_RULE: RuleChoice<T>` selecting `chosen`, enforce `ACTIVE_<NAME>_RULE.chosen`, and add two Z3 lemmas:
  1. A **divergence witness** proving an exact input where `chosen != rejected` (e.g. `MfsPoliciesDivergeAt300k`).
  2. A **conflict-zone boundary proof** proving `chosen == rejected` outside zone `C` (e.g. `SaltReadingsAgreeOutsideMfsPhaseout`).

### 3. Full Conflict (Text A and Text B Contradict Everywhere)
Declare `const ACTIVE_<NAME>_RULE: RuleChoice<T>` with `id`, `chosen`, `rejected`, `chosenSource`, `rejectedSource`, and `reason`. Derive `DEFAULT_POLICY` directly from `ACTIVE_<NAME>_RULE.chosen`.

### 4. Ambiguous Wording (One Text, Two Plausible Readings)
Use the exact same `RuleChoice<T>` with `chosenSource == rejectedSource` (same `block_id`), naming the two readings in `chosen` vs `rejected` and stating why `chosen` was selected in `reason`. Where the ambiguity is non-algorithmic legal judgment (e.g. § 469 material participation, § 1(g) kiddie tax), do **not** invent a formula — expose it as a typed `bool` or witness field in `Facts` (owned upstream by Cade + Canon + CPA sign-off).

---

## When Do IRS Instructions Beat Literal Statute Text? (4-Test Checklist)

Legally, **Statute (`usc-26-*`) > Treasury Regulations (`cfr-26-*`) > IRS Form & Instructions (`irs-*`)**. Follow an IRS form/instruction over literal statute text **only** when one of these 4 tests holds — and tag `kind` accordingly:

1. **`scrivener` — the text itself has a mistake:** a wrong cross-reference, or a number left behind by an amendment, in a statute or in a regulation. See the next section for the test.
2. **`delegated_table` — Statutory delegation:** The statute itself explicitly authorizes IRS tables or rounding (e.g. `§ 32(f)(1)` EIC `$50`-bracket table; `§ 6102` whole-dollar rounding; `§ 24(i)` COLA).
3. **`form_mechanics` — Box placement / MeF arithmetic (`$0` tax diff):** Total tax is identical, or IRS e-file arithmetic requires a form-line convention (e.g. Form 8962 Line 5 capping printed FPL% at `401`).
4. **`effective_date` — Amendment lag in the law snapshot:** `federal.db` already contains next tax year's enacted amendment while the current tax year's effective law matches the current IRS form (e.g. `55-EFFDATE-2025`: OBBBA 50% AMT phaseout effective 2026+ vs TY 2025 25%).

If **none** of the 4 tests holds and an IRS instruction changes a taxpayer's dollars against the statute: **the statute legally wins**, and the conflict must be escalated to a CPA (`RuleChoice` with `kind := "full_conflict"` or `"partial_conflict"`).

### When the statute or a regulation has a mistake

A few official texts are wrong as printed. The code follows the corrected reading only when all four of these hold:

1. **Our copy is right.** The words match the publisher's text, so the mistake is not ours.
2. **The literal words cannot work.** They point to a provision that does not fit, or they break the section's own structure. A harsh or an odd result is not a mistake: follow the text.
3. **Another official text confirms the correction:** a regulation, a form, or the structure of the same section.
4. **The record shows it.** A `RuleChoice` with kind `scrivener` holds both readings, quotes the wrong words, and names the text that is wrong and the text that confirms the correction.

When 1 and 2 hold and no text confirms the correction, a person decides. Until then the code follows the literal words.

Two mistakes in the statute are recorded today:

- **§ 1401(b)(2)(B)** reduces the Additional Medicare Tax threshold by wages taxed "under section 3121(b)(2)". That paragraph is about domestic service in a college club and imposes no tax. 26 CFR § 1.1401-1(d)(2)(i) says "section 3101(b)(2)". Record: `1401B2B-SCRIVENER-3101`.
- **§ 163(h)(3)(F)(ii)(I)** dates a refinanced mortgage "for purposes of clause (i)(III)". Subclause (III) is about mortgage insurance premiums. The rule on debt from before December 15, 2017 is subclause (IV). Record: `163H3-F2-SCRIVENER`.

A mistake in a form or its instructions is not in this group. The statute already wins there.

---

## Pass 3 — Neon High Web-Verified Conflict Adjudication

When Pass 1 (`Gemini Helium (High)`, strictly blind to `engine/` and the web) records a substantive rule conflict (`partial_conflict`, `full_conflict`, `scrivener`, or a dollar-impacting `choice`), **do not guess or leave the default unverified**. Escalate it to **Pass 3 (`Gemini Neon (High)` with live `search_web`)**:

1. **Research authoritative primary & practitioner sources on the web:**
   - **Federal:** Treasury Regulations (`26 CFR`), IRS Revenue Rulings / Revenue Procedures / Notices / Chief Counsel Advice, JCT Bluebook / Congressional technical corrections, Tax Court / appellate decisions, IRS Publications, and authoritative CPA / tax-practice consensus (e.g., *The Tax Adviser*, *Journal of Taxation*, *BNA Bloomberg Tax*).
   - **California:** California FTB Legal Rulings, FTB Technical Advice Memoranda (TAMs), California Code of Regulations (`18 CCR`), FTB Publications (Pub. 1001, 1005, 1100, 737), FTB AB 150 / SB 113 / SB 711 FAQs, and OTA (Office of Tax Appeals) precedential opinions.
2. **Issue a structured verdict for each conflict ID:**
   - **`CONFIRMED`** — External authority confirms `chosen` is the legally and practically governing rule; cite exact Reg/Ruling/case + URL.
   - **`FLIP_DEFAULT`** — External authority proves `rejected` actually governs (e.g., an omitted Treasury Reg, Rev. Rul., FTB FAQ, or statutory cross-reference settles it). Flip `chosen` ↔ `rejected` in the `.dfy` module, update `reason` with the primary citation, and re-run `node formal/dafny/scripts/verify.mjs` + scenario sweeps.
   - **`CPA_DECISION_REQUIRED`** — Genuinely unresolved ambiguity (no controlling Reg, Rev. Rul., or OTA/Tax Court precedent; practitioners split). Keep the conservative/statute-grounded default and flag for CPA sign-off in `CONFLICT_ADJUDICATIONS.md`.
3. **Record every adjudication** in `formal/dafny/irs/CONFLICT_ADJUDICATIONS.md` (Federal) or `formal/dafny/ca/CONFLICT_ADJUDICATIONS.md` (California) with primary legal citations and URLs so the full audit trail is inspectable by CPAs and engineers.

---

## Registration Rule (Single Source of Truth)
1. Define `ACTIVE_*_RULE: RuleChoice<T>` or `*_OVERRIDE: RuleOverride` (citing compiled constants from `IrsSourceIds` / `CaSourceIds`, never raw block-ID string literals) + `function ConflictRecord(): RuleConflictRecord` (or `ConflictRecords()`) inside the statute's `.dfy` module.
2. Wire the `RuleChoice` / `RuleOverride` into code reachable from `Check_*` (for example via `ACTIVE_*_RULE.chosen` or a derived `DEFAULT_POLICY`). Referencing a conflict constant only in `ConflictRecord()` / `ActiveRuleConflicts()` fails `checkWiring.mjs`.
   **In a converted module** (one that declares its numbers with `StatuteNumber`) every conflict is a `RuleChoice`, the scoped overrides too, and the code selects the rule from `.chosen`. Both readings stay in the code, and the recorded choice is what decides:
   ```dafny
   datatype FloorReading = NoFloorBefore2026 | HalfPercentFloor
   const ACTIVE_FLOOR_RULE: RuleChoice<FloorReading> := RuleChoice(..., chosen := NoFloorBefore2026, rejected := HalfPercentFloor, ...)

   match ACTIVE_FLOOR_RULE.chosen
   case NoFloorBefore2026 => 0
   case HalfPercentFloor => RoundRatio(contributionBase, 200)
   ```
   A test such as `if |X_OVERRIDE.id| > 0` is always true. It decides nothing, and the check rejects it.
3. Declare every scope limit inside the `.dfy` module itself and in its `OutOfScopeSubdivisions()` (with a `>= 15`-character reason), never only in sweep filters, and register the module's `ModuleCoverage` in `AllModuleCoverage()`.
4. Add one entry to `IrsChecker.ActiveRuleConflicts()` (`formal/dafny/irs/IrsChecker.dfy`) or `CaChecker.ActiveRuleConflicts()` (`formal/dafny/ca/CaChecker.dfy`).
5. Run `node formal/dafny/scripts/verify.mjs`, `node formal/dafny/scripts/checkCoverage.mjs`, and `node formal/dafny/scripts/listConflicts.mjs` (enforces wiring, Z3 verification, exhaustive subdivision coverage, and unique conflict IDs across jurisdictions; pass `--irs`, `--ca`, `--substantive`, or `--json` to filter `listConflicts.mjs`).
