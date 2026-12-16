/-
  Formal Verification Spike (Lean 4): 2025 SALT Deduction Cap

  Statute: IRC § 164(b)(6)(B) & § 164(b)(7)(A)-(B) (TY2025, P.L. 119-73)
  Engine:  engine/src/federal/schedule-a/saltCap.ts

  Zero external dependencies (pure Lean 4 core + `omega` decision procedure).
-/

namespace OpenReturn.SaltCap

/-- IRS half-up rounding of `0.30 * excess` for non-negative whole-dollar `excess`. -/
def round30pct (excess : Int) : Int :=
  (3 * excess + 5).ediv 10

/-- IRS half-up rounding of `cap / 2` for non-negative whole-dollar `cap`. -/
def roundHalf (cap : Int) : Int :=
  (cap + 1).ediv 2

/--
  Engine implementation (`engine/src/federal/schedule-a/saltCap.ts`)
  for whole-dollar `magi`. Rounds at two steps: 30% reduction and MFS halving.
-/
def engineCap (magi : Int) (mfs : Bool) : Int :=
  let threshold : Int := if mfs then 250000 else 500000
  let excess    : Int := if magi > threshold then magi - threshold else 0
  let reduced   : Int := 40000 - round30pct excess
  let cap       : Int := if reduced < 10000 then 10000 else reduced
  if mfs then roundHalf cap else cap

/--
  Exact statute (`IRC § 164(b)(6)(B)` and `§ 164(b)(7)(A)-(B)`), scaled by 20
  (units of $0.05) so both `30%` and `/ 2` are exact integers with zero division.
-/
def statuteCapTwentieths (magi : Int) (mfs : Bool) : Int :=
  let threshold : Int := if mfs then 250000 else 500000
  let excess    : Int := if magi > threshold then magi - threshold else 0
  let reducedTenths : Int := 400000 - 3 * excess
  let applicableLimitTenths : Int :=
    if reducedTenths < 100000 then 100000 else reducedTenths
  if mfs then applicableLimitTenths else 2 * applicableLimitTenths

/--
  Naive buggy reading of § 164(b)(6)-(7) that halves $40,000 / $10,000
  BEFORE applying the 30% phasedown, scaled by 20 (units of $0.05).
-/
def naiveMfsCapTwentieths (magi : Int) (mfs : Bool) : Int :=
  let threshold : Int := if mfs then 250000 else 500000
  let baseTenths : Int := if mfs then 200000 else 400000
  let floorTenths : Int := if mfs then 50000 else 100000
  let excess : Int := if magi > threshold then magi - threshold else 0
  let reducedTenths : Int := baseTenths - 3 * excess
  2 * (if reducedTenths < floorTenths then floorTenths else reducedTenths)

/--
  Theorem 1 (Universal Bounds):
  For every integer MAGI (including negative AGI) and both filing statuses:
    - MFS:     $5,000  ≤ engineCap ≤ $20,000
    - Non-MFS: $10,000 ≤ engineCap ≤ $40,000
-/
theorem engineCap_bounds (magi : Int) (mfs : Bool) :
    if mfs then 5000 ≤ engineCap magi mfs ∧ engineCap magi mfs ≤ 20000
    else 10000 ≤ engineCap magi mfs ∧ engineCap magi mfs ≤ 40000 := by
  unfold engineCap round30pct roundHalf
  cases mfs <;> dsimp <;> split <;> split <;> omega

/--
  Theorem 2 (Monotonicity in MAGI):
  Higher MAGI can never increase the SALT cap.
-/
theorem engineCap_mono (m1 m2 : Int) (mfs : Bool) (h : m1 ≤ m2) :
    engineCap m2 mfs ≤ engineCap m1 mfs := by
  unfold engineCap round30pct roundHalf
  cases mfs <;> dsimp <;> split <;> split <;> split <;> split <;> omega

/--
  Theorem 3 (Tight Rounding Bound — $0.70):
  Across all integer MAGIs and both filing statuses, the engine's double-rounded
  worksheet value never deviates from the exact unrounded statute by more than
  $0.70 (14 twentieths of a dollar).
-/
theorem engineCap_within_70_cents_of_statute (magi : Int) (mfs : Bool) :
    -14 ≤ 20 * engineCap magi mfs - statuteCapTwentieths magi mfs ∧
     20 * engineCap magi mfs - statuteCapTwentieths magi mfs ≤ 14 := by
  unfold engineCap statuteCapTwentieths round30pct roundHalf
  cases mfs <;> dsimp <;> split <;> split <;> split <;> omega

/--
  Theorem 4 (Non-MFS Rounding Bound — $0.50):
  For non-MFS filers (single rounding only), the engine is always within $0.50
  (10 twentieths of a dollar) of the exact statute.
-/
theorem engineCap_non_mfs_within_50_cents (magi : Int) :
    -10 ≤ 20 * engineCap magi false - statuteCapTwentieths magi false ∧
     20 * engineCap magi false - statuteCapTwentieths magi false ≤ 10 := by
  unfold engineCap statuteCapTwentieths round30pct
  dsimp
  split <;> split <;> split <;> omega

/--
  Theorem 5 (Tightness Witness):
  At MFS, MAGI = $250,018, the engine returns $19,998 while the exact statute
  is $19,997.30 — hitting the exact +$0.70 (14/20) upper bound.
-/
theorem double_rounding_reaches_70_cents :
    engineCap 250018 true = 19998 ∧
    statuteCapTwentieths 250018 true = 399946 ∧
    20 * engineCap 250018 true - statuteCapTwentieths 250018 true = 14 := by
  decide

/--
  Theorem 6 (Naive MFS Misreading):
  Halving before the 30% phasedown understates the MFS cap at MAGI = $300,000
  by $7,500 ($5,000 naive vs. $12,500 statutory).
-/
theorem naive_mfs_diverges_by_7500 :
    statuteCapTwentieths 300000 true = 250000 ∧
    naiveMfsCapTwentieths 300000 true = 100000 := by
  decide

end OpenReturn.SaltCap
