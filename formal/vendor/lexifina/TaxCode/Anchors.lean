import TaxCode.Individual.A.SelfEmployment
import TaxCode.Individual.B.Deductions
import TaxCode.Individual.C.AMT

/-!
# TaxCode: parameters anchored in the in-force text

Each theorem states that a model parameter equals the number printed in the saved official text,
times the model unit (money x1, rates x100 per percentage point). The expected value is computed from the
text by the anchoring tool, never copied from the model, so a wrong number in the model breaks the build.
Text, file and SHA-256 are in each docstring; `the anchor check` re-verifies them against the saved files.
-/

-- provenance: statute (expected value = number printed in the in-force text x model unit; text, file and SHA-256 in the docstring)
/-- law/rp-24-40.txt (sha256 7520978136b2105f, offset 17273), in force: Rev. Proc. 2024-40 (IRS, 2025 inflation-adjusted items, us/law/rp-24-40) § 2.11: § 55 (d) (1) exemption 2025: $137,000 joint / surviving spouse, $88,100 unmarried, $68,500 separate (2025 model): ".11 Exemption Amounts for Alternative Minimum Tax. For taxable years beginning in 2025, the exemption amounts under § 55(d)(1) are: Joint Returns or Surviving Spouses $137,000 Unmarried Individuals (other than Surviving Spouses) $88,100 Married Individuals Filing Separate Returns $68,500 Estates and Trusts $30,700 For taxable years beginning in 2025, under § 55(b)(1), the excess taxable income abo". Reviewed. -/
theorem anchor_TaxCode_Individual_C_amtExemption_a24 : TaxCode.Individual.C.amtExemption .mfj = 137000 ∧ TaxCode.Individual.C.amtExemption .qss = 137000 ∧ TaxCode.Individual.C.amtExemption .single = 88100 ∧ TaxCode.Individual.C.amtExemption .hoh = 88100 ∧ TaxCode.Individual.C.amtExemption .mfs = 68500 := by decide

-- provenance: statute (expected value = number printed in the in-force text x model unit; text, file and SHA-256 in the docstring)
/-- law/rp-24-40.txt (sha256 7520978136b2105f, offset 17273), in force: Rev. Proc. 2024-40 (IRS, 2025 inflation-adjusted items, us/law/rp-24-40) § 2.11: § 55 (d) (2) threshold phaseout amount 2025: $1,252,700 joint / surviving spouse, $626,350 unmarried and separate (2025 model): ".11 Exemption Amounts for Alternative Minimum Tax. For taxable years beginning in 2025, the exemption amounts under § 55(d)(1) are: Joint Returns or Surviving Spouses $137,000 Unmarried Individuals (other than Surviving Spouses) $88,100 Married Individuals Filing Separate Returns $68,500 Estates and Trusts $30,700 For taxable years beginning in 2025, under § 55(b)(1), the excess taxable income abo". Reviewed. -/
theorem anchor_TaxCode_Individual_C_amtThreshold_a24 : TaxCode.Individual.C.amtThreshold .mfj = 1252700 ∧ TaxCode.Individual.C.amtThreshold .qss = 1252700 ∧ TaxCode.Individual.C.amtThreshold .single = 626350 ∧ TaxCode.Individual.C.amtThreshold .hoh = 626350 ∧ TaxCode.Individual.C.amtThreshold .mfs = 626350 := by decide

-- provenance: statute (expected value = number printed in the in-force text x model unit; text, file and SHA-256 in the docstring)
/-- law/rp-24-40.txt (sha256 7520978136b2105f, offset 17273), in force: Rev. Proc. 2024-40 (IRS, 2025 inflation-adjusted items, us/law/rp-24-40) § 2.11: § 55 (b) (1) 28 % above $239,100, $119,550 married filing separately (2025 model): ".11 Exemption Amounts for Alternative Minimum Tax. For taxable years beginning in 2025, the exemption amounts under § 55(d)(1) are: Joint Returns or Surviving Spouses $137,000 Unmarried Individuals (other than Surviving Spouses) $88,100 Married Individuals Filing Separate Returns $68,500 Estates and Trusts $30,700 For taxable years beginning in 2025, under § 55(b)(1), the excess taxable income abo". Reviewed. -/
theorem anchor_TaxCode_Individual_C_amtBreak_a24 : TaxCode.Individual.C.amtBreak .mfs = 119550 ∧ TaxCode.Individual.C.amtBreak .single = 239100 ∧ TaxCode.Individual.C.amtBreak .mfj = 239100 ∧ TaxCode.Individual.C.amtBreak .hoh = 239100 ∧ TaxCode.Individual.C.amtBreak .qss = 239100 := by decide

-- provenance: statute (expected value = number printed in the in-force text x model unit; text, file and SHA-256 in the docstring)
/-- law/rp-24-40.txt (sha256 7520978136b2105f, offset 25862), in force: Rev. Proc. 2024-40 (IRS, 2025 inflation-adjusted items, us/law/rp-24-40) § 2.27: § 199A (e) (2) threshold 2025: $394,600 joint, $197,300 separate and all other returns (2025 model): ".27 Qualified Business Income. For taxable years beginning in 2025, the threshold amounts under § 199A(e)(2) and phase-in range amounts under § 199A(b)(3)(B) and § 199A(d)(3)(A) are: Filing Status Threshold amount Phase-in range amount Married Individuals Filing Joint Returns $394,600 $494,600 Married Individuals Filing Separate Returns $197,300 $247,300 All Other Returns $197,300 $247,300". Reviewed. -/
theorem anchor_TaxCode_Individual_B_qbiThreshold_a24 : TaxCode.Individual.B.qbiThreshold .mfj = 394600 ∧ TaxCode.Individual.B.qbiThreshold .mfs = 197300 ∧ TaxCode.Individual.B.qbiThreshold .single = 197300 ∧ TaxCode.Individual.B.qbiThreshold .hoh = 197300 ∧ TaxCode.Individual.B.qbiThreshold .qss = 197300 := by decide

-- provenance: statute (expected value = number printed in the in-force text x model unit; text, file and SHA-256 in the docstring)
/-- law/us_usc2024_26-3101_govinfo_20261127.txt (sha256 397fe5113f44165d, offset 925), in force: 26 U.S.C. § 3101 (b) (2) (GPO U.S. Code 2024 edition, govinfo; copied by A24 from exchange/law/US + ARCHIVE_INDEX): Additional Medicare Tax 0.9 % above $250,000 joint, ½ of that separate, $200,000 in any other case; not indexed, unchanged by Pub. L. 119-21: "(2) Additional tax In addition to the tax imposed by paragraph (1) and the preceding subsection, there is hereby imposed on every taxpayer (other than a corporation, estate, or trust) a tax equal to 0.9 percent of wages which are received with respect to employment (as defined in section 3121(b)) during any taxable year beginning after December 31, 2012, and which are in excess of— (A) in the case". Reviewed. -/
theorem anchor_TaxCode_Individual_A_amtThreshold_a24 : TaxCode.Individual.A.amtThreshold .mfj = 250000 ∧ TaxCode.Individual.A.amtThreshold .mfs = 250000 / 2 ∧ TaxCode.Individual.A.amtThreshold .single = 200000 ∧ TaxCode.Individual.A.amtThreshold .hoh = 200000 ∧ TaxCode.Individual.A.amtThreshold .qss = 200000 := by decide
