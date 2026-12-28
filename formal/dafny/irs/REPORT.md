# Federal (IRS) statute checkers

Each statute lives in its own isolated folder under `formal/dafny/irs/<id>/` and is registered once in [statutes.json](./statutes.json). Each folder owns its Dafny module, `sources.manifest.json`, generated `SourceIds.dfy` and `section-blocks.json`, `CONFLICT_ADJUDICATIONS.md`, and dedicated `sweep.ts`, and compiles independently to `formal/dafny/generated/irs/<id>.js`.

[../README.md](../README.md) explains what each verification gate establishes.

| Folder | Module | Rule | Checks passed (scenarios + synthetic) | Planted errors caught |
| --- | --- | --- | ---: | ---: |
| [`irc-024/`](./irc-024/) | `IRC_024_ChildTaxCredit` | Child tax credit, credit for other dependents, ACTC (Schedule 8812) | 91 | 65 |
| [`irc-164/`](./irc-164/) | `IRC_164_SaltCap` | 2025 SALT deduction cap & MAGI phasedown (Schedule A lines 5a–5e) | 34 | 8 |
| [`irc-199a/`](./irc-199a/) | `IRC_199A_QBI` | Qualified business income deduction (Forms 8995 / 8995-A) | 365 | 98 |

## Gates

| Gate | Command | Result |
| --- | --- | --- |
| Source IDs | `npm --prefix formal run dafny:source-ids:check` | 3 statutes, 12 sections, 551 blocks, up to date |
| Proofs & JS compile | `npm --prefix formal run dafny:verify` | 145 Z3 goals verified, 0 errors, 0 escape hatches; 3 independent JS bundles |
| Wiring | `npm --prefix formal run dafny:wiring` | 92 reachable clauses, 41 `Facts` fields, 0 violations |
| Numbers | `npm --prefix formal run dafny:numbers` | 126 `StatuteNumber` quotes match official text (3 of 3 modules converted) |
| Subdivision coverage | `npm --prefix formal run dafny:coverage` | 134 subdivisions: 51 cited, 83 explicitly scoped out, 0 silently omitted |
| Conflict evidence | `npm --prefix formal run dafny:evidence` | 20 conflicts recorded; 6 departures from statute > regulation > instructions, 0 without published evidence |
| Live sweeps | `npm --prefix formal run dafny:sweep:irs` | 3 of 3 sweeps passed (490 checks, 171 planted errors caught) |

A Z3 proof shows that a module agrees with its own definitions; it does not prove that hardcoded text matches enacted law. Law-to-model fidelity is checked by `dafny:source-ids:check`, `dafny:numbers`, `dafny:coverage`, `dafny:evidence`, and each statute's `CONFLICT_ADJUDICATIONS.md`.
