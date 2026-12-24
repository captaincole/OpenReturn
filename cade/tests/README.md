# tests

Cade's tests: tools, db, and the case-state hand-off. The reference
corpus, retrieval and Ask pipeline are tested in
[`canon/tests/`](../../canon/tests/); the form engine's tests (unit,
integration, golden, and the scenarios) are in
[`engine/tests/`](../../engine/tests/README.md).

| Folder | Kind | Command (repo root) |
| --- | --- | --- |
| `unit/` | One module, its own small inputs. The same folders as `src/` and `scripts/`. | `npm run test:unit` |
| `integration/` | Agent code over engine output. | `npm run test:integration` |

`unit/boundary.test.ts` fails if Cade imports Canon's code or opens
corpus.db. Cade reaches Canon over MCP, or through the calls the desktop
app gives it. The tests of Cade in the desktop app are in
[`desktop/tests/`](../../desktop/tests/).

No test file goes under `src/` or `scripts/`; `unit/layout.test.ts` fails
on one. Scenario data comes from `@openreturn/engine/scenarios`
(`loadScenario("<name>")`); do not copy it here.
