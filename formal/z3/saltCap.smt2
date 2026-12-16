; ============================================================================
; Formal Verification Spike (Z3 / SMT-LIB 2): 2025 SALT Deduction Cap
;
; Statute: IRC § 164(b)(6)(B) & § 164(b)(7)(A)-(B) (TY2025, P.L. 119-73)
; Engine:  engine/src/federal/schedule-a/saltCap.ts
;
; Run: z3 formal/z3/saltCap.smt2
; ============================================================================

(set-logic ALL)

; Helpers
(define-fun max-real ((first Real) (second Real)) Real
  (ite (>= first second) first second))

(define-fun max-int ((first Int) (second Int)) Int
  (ite (>= first second) first second))

; IRS half-up rounding on non-negative values (engine/src/money.ts: roundDollars):
;   roundDollars(0.3 * excess) for excess >= 0  ==  (3 * excess + 5) div 10
;   roundDollars(cap / 2)      for cap >= 0     ==  (cap + 1) div 2
(define-fun round-30pct ((excess Int)) Int (div (+ (* 3 excess) 5) 10))
(define-fun round-half  ((cap Int))    Int (div (+ cap 1) 2))

; ----------------------------------------------------------------------------
; 1. STATUTE: IRC § 164(b)(6)(B) & § 164(b)(7)(A)-(B) (exact rational math)
;    - Threshold: $500,000 ($250,000 MFS)
;    - Applicable limitation amount: max($10,000, $40,000 - 30% * excess)
;    - MFS limit: half the applicable limitation amount
; ----------------------------------------------------------------------------
(define-fun statute-cap ((magi Real) (mfs Bool)) Real
  (let ((threshold (ite mfs 250000.0 500000.0)))
    (let ((excess (max-real 0.0 (- magi threshold))))
      (let ((applicable-limit (max-real 10000.0 (- 40000.0 (* (/ 3.0 10.0) excess)))))
        (ite mfs (/ applicable-limit 2.0) applicable-limit)))))

; ----------------------------------------------------------------------------
; 2. ENGINE: engine/src/federal/schedule-a/saltCap.ts (whole-dollar MAGI)
;    Applies IRS worksheet rounding at two steps: line 7 (30%) and line 10 (/2).
; ----------------------------------------------------------------------------
(define-fun engine-cap ((magi Int) (mfs Bool)) Int
  (let ((threshold (ite mfs 250000 500000)))
    (let ((excess (max-int 0 (- magi threshold))))
      (let ((cap (max-int 10000 (- 40000 (round-30pct excess)))))
        (ite mfs (round-half cap) cap)))))

; ----------------------------------------------------------------------------
; 3. NAIVE BUGGY READING: halving $40k/$10k BEFORE taking 30% of excess
; ----------------------------------------------------------------------------
(define-fun naive-mfs-cap ((magi Real) (mfs Bool)) Real
  (let ((threshold (ite mfs 250000.0 500000.0))
        (base      (ite mfs 20000.0  40000.0))
        (floor-val (ite mfs 5000.0   10000.0)))
    (let ((excess (max-real 0.0 (- magi threshold))))
      (max-real floor-val (- base (* (/ 3.0 10.0) excess))))))

; ============================================================================
; CHECK 1: Universal bounds (all integer MAGI, including negative AGI)
;   MFS:     5,000 <= engine-cap <= 20,000
;   Non-MFS: 10,000 <= engine-cap <= 40,000
; ============================================================================
(echo "CHECK_1_BOUNDS")
(push)
(declare-const magi Int)
(declare-const mfs Bool)
(assert (not (ite mfs
                  (and (<= 5000 (engine-cap magi mfs)) (<= (engine-cap magi mfs) 20000))
                  (and (<= 10000 (engine-cap magi mfs)) (<= (engine-cap magi mfs) 40000)))))
(check-sat)
(pop)

; ============================================================================
; CHECK 2: Monotonicity in MAGI
;   For all m1 <= m2: engine-cap(m2, mfs) <= engine-cap(m1, mfs)
; ============================================================================
(echo "CHECK_2_MONOTONICITY")
(push)
(declare-const first-magi Int)
(declare-const second-magi Int)
(declare-const mfs Bool)
(assert (<= first-magi second-magi))
(assert (> (engine-cap second-magi mfs) (engine-cap first-magi mfs)))
(check-sat)
(pop)

; ============================================================================
; CHECK 3: Does engine-cap ALWAYS stay within $0.50 of the unrounded statute?
;   Expected: sat — double rounding on MFS produces > $0.50 drift!
; ============================================================================
(echo "CHECK_3_SINGLE_ROUND_EQUIVALENCE")
(push)
(declare-const magi Int)
(declare-const mfs Bool)
(define-fun exact-val () Real (statute-cap (to_real magi) mfs))
(define-fun eng-val   () Real (to_real (engine-cap magi mfs)))
(assert (not (and (< (- exact-val (/ 1.0 2.0)) eng-val)
                  (<= eng-val (+ exact-val (/ 1.0 2.0))))))
(check-sat)
(get-value (magi mfs exact-val eng-val))
(pop)

; ============================================================================
; CHECK 4a: Test whether |engine-cap - statute-cap| <= $0.65
;   Expected: sat — Z3 discovers the $0.70 worst-case double-rounding drift.
; ============================================================================
(echo "CHECK_4A_BOUND_65_CENTS")
(push)
(declare-const magi Int)
(declare-const mfs Bool)
(define-fun exact-val () Real (statute-cap (to_real magi) mfs))
(define-fun eng-val   () Real (to_real (engine-cap magi mfs)))
(define-fun diff      () Real (- eng-val exact-val))
(assert (or (> diff (/ 65.0 100.0)) (< diff (/ -65.0 100.0))))
(check-sat)
(get-value (magi mfs exact-val eng-val diff))
(pop)

; ============================================================================
; CHECK 4b: Tightest worst-case rounding bound: |engine-cap - statute-cap| <= $0.70
;   Expected: unsat — PROVED across all integers.
; ============================================================================
(echo "CHECK_4B_TIGHT_BOUND_70_CENTS")
(push)
(declare-const magi Int)
(declare-const mfs Bool)
(define-fun diff () Real
  (- (to_real (engine-cap magi mfs)) (statute-cap (to_real magi) mfs)))
(assert (or (> diff (/ 70.0 100.0)) (< diff (/ -70.0 100.0))))
(check-sat)
(pop)

; ============================================================================
; CHECK 5: Catching the naive MFS statute misreading
;   Expected: sat — halving before phaseout diverges from IRC § 164(b)(6)-(7).
; ============================================================================
(echo "CHECK_5_NAIVE_MFS_MISREADING")
(push)
(declare-const magi Real)
(declare-const mfs Bool)
(assert (not (= (statute-cap magi mfs) (naive-mfs-cap magi mfs))))
(check-sat)
(get-value (magi mfs (statute-cap magi mfs) (naive-mfs-cap magi mfs)))
(pop)
