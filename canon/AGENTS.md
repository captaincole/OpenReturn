# Canon (`canon/`) — Agent Guide

Read root [AGENTS.md](../AGENTS.md) first for repo-wide rules, safety invariants, and PR conventions. **Must use** the `corpus` skill (`.agents/plugins/openreturn/skills/corpus/SKILL.md`) for any `npm run corpus` operation or change to `corpus.db` / `*.meta.json`.

## Role & boundaries

`@openreturn/canon` is the tax-attorney package: it owns the IRS/FTB reference corpus (`corpus.db`), the statute/regulation law libraries (`law/<jurisdiction>.db`), hybrid retrieval, and two fixed workflows — **Ask** (`workflows/ask/`) and **Ground** (`workflows/ground/`).

- Enforced by `canon/tests/unit/boundary.test.ts`: Canon never imports Cade, `app.db`, or the form engine.
- Every judge is a single structured-output model call (`canon/src/judge.ts`) with no tools.
- The desktop app runs Canon's search and workflows directly in the page via `desktop/src/canonHost/`.

## Jurisdiction filtering

Search, Ask, and Ground all accept an optional `jurisdictions` list of active jurisdictions (`["federal"]`, `["CA"]`, `["federal", "CA"]`; omitted means all). There is no `"both"` value, and `["CA"]` searches no federal text.

- A document's jurisdiction comes from its publisher in the single table `canon/src/jurisdiction.ts` (adding a state is one row).
- The filter applies inside both search legs before top-N ranking.
- `searchLaw` searches `lawSources` for active jurisdictions; statute rounds in Ask and Ground search only the statutes (IRC / CA RTC), never regulations, within one statute's hit budget. Every result records the jurisdictions searched.

## Ask & Ground workflows

- **Ask (`canon/src/workflows/ask/`):** Fixed pipeline `formulate → retrieve → answer → validate` using `askQueryFormulator` and `askAnswerer`. Retrieval searches with both the user's question and the judge's queries (`ask/searchQueries.ts`). A `"partial"` answer names gaps as queries for one extra retrieval/answer pass. `validate.ts` drops any citation or quote that does not trace verbatim to a retrieved block.
- **Ground (`canon/src/workflows/ground/`):** Loops `(gather → assess → rule) × ≤maxIterations` (default 3) using `queryFormulator`, `assessRiskAgent`, and `ruleAgent`. `ground/validateCitations.ts` enforces in code that every cited `blockId` was retrieved in the run and quoted verbatim. Shared CPA heuristics live in `workflows/ground/judges/cpaRules.ts`.
- **Statute consultation:** Ask (`statuteQueries`) and Ground (`consult_statute`) consult the law library only when a judge explicitly requests it (at most once per run, via `workflows/statute.ts`, `ground/statute.ts`, `ask/statute.ts`). Missing law files are skipped and recorded in `missing`. When statute and instructions conflict, Canon reports both in `conflicts` (checked verbatim by `validateConflicts`) and keeps instructions as the default verdict.

## Reference corpus (`canon/.data/corpus.db`)

Schema and client live in `canon/src/db/libsql.ts`.

```
ref_documents → ref_pages          (page char-ranges into canonical_text)
              → ref_sections       (heading hierarchy with stable slugs)
              → ref_blocks         (citable unit + 768-dim F32_BLOB embedding)
ref_document_files                 (original PDF bytes or cleaned UTF-8 HTML)
ref_figures                        (cropped chart PNGs)
ref_blocks_fts                     (FTS5 mirror of coalesce(contextualized_text, text), porter stemming)
ref_meta                           (embedding_model — search refuses to mix models)
```

- **Stable block IDs:** `<docId>::sec::<sectionSlug>::b<nn>` (e.g. `irs-1040-inst-2025::sec::single::b01`) — section-anchored so parser changes elsewhere do not renumber blocks.
- **Source sidecars:** Git stores only sidecars (`instructions.meta.json`, `publication.meta.json`, `blank.meta.json`) with `sourceUrl` and `sha256`; raw source PDFs/HTML and `*.canonical.txt` are gitignored build artifacts stored inside `corpus.db`.
- **FTB HTML instructions:** Cleaned by `refdocs/html/cleanFtb.ts` (allowlisted tags, heading IDs = section slugs, inlined images) and parsed by `refdocs/html/parseHtml.ts` (`h2`–`h4` sections, all page 1, `§ Section` citations). `sha256` hashes cleaned output; bump `CLEANER_VERSION` when cleaner output changes. Use PDFs when FTB has no HTML page (e.g. 3514, 3526, FTB publications).
- **Form faces (`blank.meta.json`):** Text printed on a blank form gets its own `-face-` doc (`corpus add-face`; `refdocs/face/`, block type `form_face`, sections like `face-part-i`) so rules printed only on the form face have citable block IDs. Combined form+instructions PDFs replace only their face blocks while preserving instruction block IDs.
- **Figures / flowcharts (`*.figures.json`):** Transcribed box-and-arrow charts next to `blank.pdf` / `instructions.pdf` (`refdocs/figures/`, `proseFigures.ts`). Ingest verifies every box's text against the page, strips chart text from surrounding prose, emits one `figure` block (`figure-chart-*`), crops the original PNG into `ref_figures`, and hashes the figures file in `corpus.db`. Re-point code citations after adding figures to an existing instructions PDF.

### Ingest pipeline & env

```
sidecar sha256 check → ensureSourceFile (disk / corpus.db / sourceUrl + sha256)
  → PDF (unpdf + parseDoc) or HTML (parseHtmlDoc)
  → contextualize (REFDOCS_MODEL, default claude-haiku-5-5, section-scoped prompt cache)
  → writeDocument + setDocumentSource (embedding=NULL)
  → embed (Ollama embeddinggemma-2, batches of 32, task prefixes)
  → setBlockEmbeddings + ref_meta.embedding_model stamp
```

Rows are written before embedding so an Ollama outage never wastes contextualization spend (recover with `npm run corpus -- reembed`). Optional env files (`canon/.env`, gitignored; see `canon/.env.example`) are for the corpus CLI only — loaded after imports, so read `process.env` at call time.

### Hybrid retrieval (`canon/src/db/corpusSearch.ts`)

`callMatch` unions FTS5 top-50 (BM25) and exact brute-force cosine top-50 (`vector_distance_cos`), then merges via reciprocal rank fusion (`1 / (60 + rank)` per leg). Query embeddings use `src/refdocs/embeddings.ts` (`EMBEDDINGS_MODEL`, default `ollama/embeddinggemma-2`). If Ollama is down or `ref_meta.embedding_model` mismatches, search falls back cleanly to FTS-only with a warning (`npm run corpus -- reembed --all` fixes mismatches). `mode` (`fts | vector | hybrid`) supports A/B testing.

## The law library (`canon/.data/law/<jurisdiction>.db`)

One SQLite/libsql file per jurisdiction (`federal.db`, `ca.db`), same schema/search as `corpus.db`, addressed via `Library = "corpus" | "law:<jurisdiction>"` (`canon/src/law/lawLibrary.ts`). Manifest: `canon/seed/law.manifest.json`.

- **Documents:** Federal IRC (`usc-26-2025`, `parseUslm.ts`) and 26 CFR Parts 1 & 301 (`cfr-26-2025`, `parseEcfr.ts`) under `sources/2025/law/federal/`; California RTC Division 2 (`ca-rtc-2025`, `CA_LIBRARY_SCOPE` in `canon/src/law/caScope.ts`, extracted via `npm run corpus -- law extract-ca <zip>`) under `sources/2025/law/state/ca/rtc/`.
- **Never searched by default:** Only searched on explicit `law search` / `law read` or when Ask/Ground judges ask for statutes. `searchLaw` interleaves documents (statute first) so larger regulation sets don't drown out statute hits.
- **California specifics:** Bare citations resolve to IRC; California requires `source: "california"`, `jurisdictions: ["CA"]`, or `"CA 17041(a)"`. Dual-operative sections have two rows (`s17058`, `s17058-v2`). Note IRC conformity date (CA RTC § 17024.5: Jan 1, 2025 for 2025+). See `docs/california-law-sources.md` before adding new CA legal sources.
- **Block IDs & ingest:** Citation-based IDs (`usc-26-2025::sec::s469::g-1`, `cfr-26-2025::sec::s1.469-5t::a-1`). No LLM call at ingest; statutory notes stay in the stored source zip.
- **CLI for coding agents:** `npm run corpus -- search "<words>"`, `read <blockId>`, `cite <blockId>`, `law search`, `law read`. In a git worktree these automatically read the main checkout's library.

## Pipeline lessons (read before changing retrieval or judges)

- **Never add tools or a second structuring pass to a judge.** Run tools deterministically in workflow code and pass results into a single structured-output judge call (`canon/src/judge.ts`).
- **Keep contextualization section-scoped.** Whole-document caching exceeds 200k tokens on large docs (e.g. 1040 instructions); section prefixes cache cleanly with no doc-size ceiling.
- **Preserve embedding task prefixes.** EmbeddingGemma requires `task: search result | query: …` and `title: none | text: …` (`src/refdocs/embeddings.ts`). Never compare vectors across different embedding models.
- **Serialize vector literals as strings** (`vectorLiteral([…])` → `"[1,2,3]"` for `vector32()`), never JS arrays.
- **Debug retrieval bottom-up:** parser → FTS index → embeddings → RRF merge → prompt. Verify section attribution in `ref_blocks` first.
- **Heading parser (`canon/src/refdocs/parse.ts`):** Uses regex (`Line Nx`, `Part N`, `Box 1b`), `KNOWN_PROSE_HEADINGS`, multi-line title-case continuation, and 1,200-char block caps (`refdocs/chunk.ts`). FTB PDFs select FTB rules via `publisher: "FTB"`. After parser changes, run `corpus sync --force --doc <docId>…` and re-point code citations.
- **Don't add pre-retrieval or curated topic indexes** unless real failures prove query formulation is broken — fix prompts and retrieval first. Evals cover document reading only; after judge/retrieval changes, run unit tests and inspect real outputs rather than relying on tiny smoke evals.
