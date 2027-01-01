# Federal (IRS) statute checkers

Each statute lives in its own isolated folder under `formal/dafny/irs/<id>/` and is registered once in [statutes.json](./statutes.json). Each folder owns its Dafny module, `sources.manifest.json`, generated `SourceIds.dfy` and `section-blocks.json`, `CONFLICT_ADJUDICATIONS.md`, and dedicated `sweep.ts`, and compiles independently to `formal/dafny/generated/irs/<id>.js`.

Every statute checker covers its enacted statute (`26 U.S.C.`) and nothing else: every clause in all three modules cites its statute (60/60 clauses cite `26 U.S.C.`, 0 regulation-only clauses, 0 form-only clauses). Rules that come only from regulations or forms belong in later checkers for those sources, and inputs from other sections or upstream intake are taken as inputs and documented in each sweep's header.

[../README.md](../README.md) explains what each verification gate establishes.

| Folder                     | Module                   | Rule                                                                | Checks passed (scenarios + synthetic) | Planted errors caught |
| -------------------------- | ------------------------ | ------------------------------------------------------------------- | ------------------------------------: | --------------------: |
| [`irc-024/`](./irc-024/)   | `IRC_024_ChildTaxCredit` | Child tax credit, credit for other dependents, ACTC (Schedule 8812) |                                    91 |                    65 |
| [`irc-164/`](./irc-164/)   | `IRC_164_SaltCap`        | 2025 SALT deduction cap & MAGI phasedown (Schedule A line 5e)       |                                    39 |                     9 |
| [`irc-199a/`](./irc-199a/) | `IRC_199A_QBI`           | Qualified business income deduction (Forms 8995 / 8995-A)           |                                   365 |                    11 |

## Gates

| Gate                        | Command                                          | Runs in CI (`gates.yml`)       | Result                                                                                                                                        |
| --------------------------- | ------------------------------------------------ | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Proofs, wiring & JS compile | `npm --prefix formal run dafny:verify`           | Yes (`dafny` job)              | 75 Z3 goals verified, 0 errors, 0 escape hatches; 60 reachable clauses (all 60 cite `26 U.S.C.`), 33 `Facts` fields; 3 independent JS bundles |
| Subdivision coverage        | `npm --prefix formal run dafny:coverage`         | Yes (`dafny` job)              | 134 subdivisions: 50 cited, 84 explicitly scoped out, 0 silently omitted                                                                      |
| Conflict evidence           | `npm --prefix formal run dafny:evidence`         | Yes (`dafny` job)              | 15 conflicts recorded; 2 departures from statute > regulation > instructions, 0 without published evidence                                    |
| Live sweeps                 | `npm --prefix formal run dafny:sweep:irs`        | Yes (`dafny` job)              | 3 of 3 sweeps passed (495 checks, 85 planted errors caught); left-out lists and scenario floors are fail-closed                               |
| Source IDs                  | `npm --prefix formal run dafny:source-ids:check` | Local (needs Canon SQLite DBs) | 3 statutes, 5 sections, 236 blocks, up to date                                                                                                |
| Numbers                     | `npm --prefix formal run dafny:numbers`          | Local (needs Canon SQLite DBs) | 40 `StatuteNumber` quotes match official text (3 of 3 modules converted)                                                                      |

## Known engine defect tracked by the sweeps

- **#1254 (`irc-164`):** Schedule A SALT cap MAGI omits Puerto Rico § 933 excluded income (`26 U.S.C. § 164(b)(7)(B)(iv)`). Pinned in [`irc-164/sweep.ts`](./irc-164/sweep.ts) to both its current engine output and statutory output; when the engine changes, the sweep fails to signal promoting the case to a normal passing test.

Regulation-only engine defects **#1252** (`26 C.F.R. § 1.199A-3(b)(1)(vi)`) and **#1253** (`26 C.F.R. § 1.199A-3(b)(1)(iv)(D)`) remain open as GitHub issues for a future `26 C.F.R. § 1.199A` regulation checker and are out of scope for these pure statute checkers.
