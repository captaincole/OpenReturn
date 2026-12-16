# Formal Verification Spike: Catala — 2025 SALT Cap

Exploratory spike encoding **IRC § 164(b)(6)–(7)** (TY2025, P.L. 119-73) in **Catala**, a literate domain-specific language created at Inria specifically for translating statutory law into executable code.

## Why Catala is interesting for OpenReturn

The hardest failure mode in tax software is the **formalization gap** — misreading statutory text before writing code. Look at [`salt_cap.catala_en`](./salt_cap.catala_en):

- **Statute and code share one file:** Verbatim IRC paragraphs sit directly above each ` ```catala ` rule block, so a tax attorney or CPA can audit subsection by subsection.
- **Native default + exception logic:** Catala's `label` / `exception` rules directly model _"the applicable limitation amount (half ... in the case of a married individual filing a separate return)"_ and _"shall not result in the applicable limitation amount being less than $10,000"_.
- **Exact `money` arithmetic:** No IEEE-754 floating-point drift; at `MFS, MAGI = $250,018`, Catala computes the exact statutory `$19,997.30` (compared to `$19,998` from [`engine/src/federal/schedule-a/saltCap.ts`](../../engine/src/federal/schedule-a/saltCap.ts), which rounds at both IRS worksheet steps).
- **Compiles to JavaScript / TypeScript:** Catala can generate an independent JS reference implementation straight from the statute to cross-check against `@openreturn/engine`.

## Run locally (with Docker)

```bash
docker run --rm -v "$(pwd)/formal/catala:/work" -w /work \
  registry.gitlab.inria.fr/catala/ci-images:latest \
  opam exec -- clerk test
```

## Trade-offs observed

- **Strengths:** Best-in-class for turning English statutory prose into an auditable, executable reference spec; built-in exception trees (`catala exceptions`) expose rule conflicts.
- **Limits:** Separate OCaml-based toolchain; `clerk test` checks concrete test cases rather than proving universal theorems over all inputs (though Catala is designed to pair with SMT/proof backends like Z3).
