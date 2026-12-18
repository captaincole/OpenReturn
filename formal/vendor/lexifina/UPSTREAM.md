# Vendored Lexifina US Federal Tax Model (TY2025)

- **Upstream repository:** https://github.com/lexifina/lean-tax-models
- **Source path:** `global/americas/us/lean/TaxCode/` (`Run.lean` omitted; CLI runner unused here)
- **Pinned commit:** `4771f36b001581fd91cce1a6bb836fdf4b467364`
- **License:** CC0-1.0 (Public Domain Dedication)

Only the 2025 US federal `TaxCode` library (28 `.lean` files, zero external Lean dependencies) is vendored here so formal proofs build offline and fast in CI without pulling in the other 201 jurisdictions.

## Upstream bug reports from OpenReturn differential testing

- Saver's Credit § 25B(c) eligibility in `Form1040.lean`: https://github.com/lexifina/lean-tax-models/pull/2
- NIIT § 1411(c)(1)(B) net capital loss deduction in `A/AGI.lean`: https://github.com/lexifina/lean-tax-models/pull/3
