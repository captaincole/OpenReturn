# tests

Scenario tests should cover *EVERY* supported form field at some level. This is the core way that we can establish that our engine is accurate, as all scenarios are CPA reviewed. 

Every test for `@openreturn/engine` lives here. No test file goes under `src/`
or `scripts/`; `unit/layout.test.ts` fails on one. Cade's tests (tools, db)
are in `cade/tests/`; the corpus tests are in `canon/tests/`.

| Folder | Kind | Command (repo root) |
| --- | --- | --- |
| `unit/` | One module, its own small inputs. The same folders as `src/` and `scripts/`. | `npm run test:unit` |
| `integration/` | The whole engine over every scenario. The required-inputs check removes an answer that 20 or more scenarios share from a sample of 10 of them (`helpers/sharedAnswers.ts`). | `npm run test:integration` |
| `integration/optionalInputs/` | The answers the required-inputs check does not remove, with the reason: one file per form (`federal-<short>.ts`, `ca-<short>.ts`) and `general.ts`. The check reads every file of the folder. | — |
| `integration/requiredInputs` in full | The same check with every answer removed from every scenario. Minutes, so it does not run before a commit: it runs on GitHub for each pull request. | `npm run test:inputs` |
| `golden/` | Every scenario against its locked values. | `npm test` |
| `golden/` with `--pdf` | The same, and each form filled and compared with the scenario's golden PDF, and the catalog-fill check of each form. Minutes, so it does not run before a commit: it runs on GitHub for each pull request. | `npm run test:pdf` |
| `scenarios/` | The scenario data. Each folder with an `index.ts` is a scenario; `scenarios/index.ts` finds them. `scenarios/synthetic/` holds the taxpayers we made up with no outside source (its README). | — |
| `helpers/` | Shared assertion, fixture, scenario harness (`scenarioHarness.ts`), and golden-PDF code. | — |

The pre-commit hook runs the scenario values and the unit tests; of the whole-return unit tests (each form's `form.test.ts`, 10 to 40 seconds a file) it runs only those of the forms the commit changes. Every pull request runs all of them on GitHub (`.github/workflows/gates.yml`), as parallel jobs, and merges only when the `all gates` check is green. All are offline: no network, no AI.

**Where a new test goes.** A rule, worksheet, or table test goes in
`unit/`, next to the same path as its module. Give it small inputs of its
own, as a table when there are several cases. Do not change a scenario
to check one rule. Only a check that must hold for every scenario goes
in `integration/`.

## Golden suite

`golden/runAll.ts` prints one summary table. Positional args filter by
check name: `npm test -- alex`, `npm run test:pdf -- catalog-fill`,
`npm run test:pdf -- form-540`.

- **Scenario goldens** (`scenarios/<name>/`) — each scenario bundles
  facts + decisions + per-form expected line values.
  `golden/runScenario.ts` runs the engine over them and asserts every
  field, then diffs the filled PDF against a golden. These are the ground
  truth for "did the math change".
  `npm test -- --list` prints each scenario and what it covers. A scenario
  from a published example has a `README.md` that names its source and
  the lines where the engine follows the instructions and not the answer key.
- **Catalog-fill checks** (`golden/catalogFill.ts`) — for every form in its
  `CATALOGS` registry: fill the blank PDF with synthetic values for every
  cataloged field and diff against a golden snapshot in
  `golden/catalog-fill/<relativeDir>.json`. Catches widget-mapping drift
  without needing scenario coverage.

Blank PDFs come from `@openreturn/sources` (`sources/<year>/forms/…`), through
`helpers/formPaths.ts`. The engine itself reads no files.

## Adding coverage

- **New scenario**: follow [Add a scenario](../../docs/adding-a-scenario.md).
  In short: create `scenarios/<name>/` (see `alex/` for the file shape:
  `facts.ts`, `decisions.ts`, `expected.ts`, `index.ts`). The folder
  registers itself: the golden and integration tests run every folder
  that has an `index.ts`. The scenario's `name` is the folder's name.
- **New form's catalog check**: `CATALOGS` in `golden/catalogFill.ts`
  mirrors the engine registry, so a registered form gets a check by
  itself. The first run fails with "no golden — run --update"; run
  `npx tsx tests/golden/catalogFill.ts --form-id=<id> --update` (from
  `engine/`) to bootstrap the snapshot, eyeball the PDF it wrote,
  and commit it.
