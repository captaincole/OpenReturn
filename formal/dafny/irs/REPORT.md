# Federal (IRS) statute checkers

Each statute lives in its own isolated folder under `formal/dafny/irs/<id>/` and is registered once in [statutes.json](./statutes.json). Each folder owns its Dafny module, `sources.manifest.json`, generated `SourceIds.dfy` and `section-blocks.json`, `CONFLICT_ADJUDICATIONS.md`, and dedicated `sweep.ts`, and compiles independently to `formal/dafny/generated/irs/<id>.js`.

[../README.md](../README.md) explains what each verification gate establishes.

| Folder | Module | Rule | Checks passed (scenarios + synthetic) | Planted errors caught |
| --- | --- | --- | ---: | ---: |
| [`irc-024/`](./irc-024/) | `IRC_024_ChildTaxCredit` | Child tax credit, credit for other dependents, ACTC (Schedule 8812) | 91 | 65 |
| [`irc-164/`](./irc-164/) | `IRC_164_SaltCap` | 2025 SALT deduction cap & MAGI phasedown (Schedule A lines 5a–5e) | 39 | 10 |
| [`irc-199a/`](./irc-199a/) | `IRC_199A_QBI` | Qualified business income deduction (Forms 8995 / 8995-A) | 365 | 99 |

## Gates

| Gate | Command | Runs in CI (`gates.yml`) | Result |
| --- | --- | --- | --- |
| Proofs, wiring & JS compile | `npm --prefix formal run dafny:verify` | Yes (`dafny` job) | 146 Z3 goals verified, 0 errors, 0 escape hatches; 92 reachable clauses, 42 `Facts` fields; 3 independent JS bundles |
| Subdivision coverage | `npm --prefix formal run dafny:coverage` | Yes (`dafny` job) | 134 subdivisions: 51 cited, 83 explicitly scoped out, 0 silently omitted |
| Conflict evidence | `npm --prefix formal run dafny:evidence` | Yes (`dafny` job) | 21 conflicts recorded; 6 departures from statute > regulation > instructions, 0 without published evidence |
| Live sweeps | `npm --prefix formal run dafny:sweep:irs` | Yes (`dafny` job) | 3 of 3 sweeps passed (495 checks, 174 planted errors caught); left-out lists and scenario floors are fail-closed |
| Source IDs | `npm --prefix formal run dafny:source-ids:check` | Local (needs Canon SQLite DBs) | 3 statutes, 12 sections, 551 blocks, up to date |
| Numbers | `npm --prefix formal run dafny:numbers` | Local (needs Canon SQLite DBs) | 126 `StatuteNumber` quotes match official text (3 of 3 modules converted) |

## Known engine defects tracked by the sweeps

- **#1252 (`irc-199a`):** Partnership K-1 QBI omits the deductible half of self-employment tax (`26 C.F.R. § 1.199A-3(b)(1)(vi)`).
- **#1253 (`irc-199a`):** Prior-year suspended SSTB K-1 loss is dropped above the phase-in range (`26 C.F.R. § 1.199A-3(b)(1)(iv)(D)`).
- **#1254 (`irc-164`):** Schedule A SALT cap MAGI omits Puerto Rico § 933 excluded income (`26 U.S.C. § 164(b)(7)(B)(iv)`).

Each known difference is pinned to both its current engine output and statutory output in its sweep; when the engine changes, the sweep fails to signal promoting the case to a normal passing test.
