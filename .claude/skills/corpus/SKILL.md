---
name: corpus
description: Add or update a reference document (IRS/FTB instructions, publications) and run the corpus CLI (status, sync, reembed, fetch, search, outline, read). Use for any change to canon/.data/corpus.db or a sources/**/*.meta.json sidecar.
---

# Corpus: reference documents and the `corpus` CLI

Each form's instructions are described by `sources/<year>/forms/<jurisdiction>/<short>/instructions.meta.json`. Publications (IRS/FTB guides to a topic across forms) are described by `sources/<year>/publications/<jurisdiction>/<pub>/publication.meta.json`, and their docIds start `irs-pub-` / `ftb-pub-`. The sidecar names the source file by `sourceUrl` and `sha256` (plus `"format": "html"` for a web page); only the sidecar is committed:

```json
{
  "docId": "irs-1040-inst-2025",
  "title": "Instructions for Form 1040 (2025)",
  "publisher": "IRS",
  "taxYear": 2025,
  "sourceUrl": "https://www.irs.gov/pub/irs-pdf/i1040gi.pdf",
  "sha256": "<sha256 of the PDF>"
}
```

When sync needs a source file that is not on disk, it takes it from corpus.db (every ingested file is stored there), else downloads `sourceUrl` (and cleans it, for HTML) and checks `sha256`. Publishers replace files at the same URL with new editions, so the stored copy is what keeps re-ingests working; a mismatch error names the fix (`canon/src/refdocs/fetchSource.ts`).

## The form face

The text printed on the form itself is in the corpus too, so a rule that only the form states has a block id.

- A form whose instructions are a separate document gets a second sidecar, `blank.meta.json`, next to its committed `blank.pdf`. Its docId takes `-face-` for `-inst-` (`irs-8824-face-2025`). `npm run corpus -- add-face --dir 2025/forms/federal/8824` writes it. It needs no `sourceUrl`.
- A PDF that holds the form and its instructions (`irs-6252-form-2025`) needs nothing more. Ingest finds the face in it.
- The face is the leading run of pages with fill-in widgets. It ends at a page with none, or at the first line that starts the instructions ("General Instructions", "Purpose of Form", FTB's "General Information"). Instructions below the form on the same page are parsed as instructions.
- One section is one part of the form as printed: `face-header` (above Part I), `face-part-i`, `face-part-ii`. A form with no parts gets `face-page-1`, `face-page-2`. Each heading starts "Form face:".
- The face text is rebuilt from the text positions, one form line per row: "14 Subtract line 13 from line 5". Dot leaders and the repeated box number are dropped. A long part splits between rows, never inside one.
- Face blocks have block type `form_face`. `corpus read` marks them "(printed on the form)"; `corpus search` marks them too.
- The instruction blocks of a combined PDF keep their ids and text: the prose parser still reads every page, and only its blocks on the face are replaced. After a change to the face parser, re-ingest the documents that have a face (`corpus sync --force --doc …`) and re-point citations to the face blocks that moved.
- Column tables (Form 8949 rows, Form 8283, Form 3800) and the left-margin labels of Forms 1040 and 540 come out readable but not exact.

## A chart of boxes and arrows

A chart (Form 8915-F's "Which lines on this form should I use?", the QBI Flow Chart in the Form 8995 instructions) is transcribed by hand into a figures file next to the source file: `blank.figures.json` for a form's face, `instructions.figures.json` or `publication.figures.json` for a document.

```json
{
  "figures": [
    {
      "id": "line-3-limitation-chart",
      "page": 6,
      "title": "<the printed title, word for word>",
      "keepTitle": true,
      "notes": ["<a line under the title, or a footnote, word for word>"],
      "start": "medicare",
      "boxes": { "medicare": "<the box, word for word>", "zero": "Enter -0- on the line below for the month." },
      "arrows": [{ "from": "medicare", "answer": "Yes", "to": "zero" }]
    }
  ]
}
```

- `id` is short, with no "figure" in it: the section is `figure-<id>`.
- Write the boxes in reading order. Write each box the page prints, also when two boxes have the same words (give them two names). Keep a label the chart prints in a box ("A Were you…", "11. Is the item…") and a footnote's number ("…tax year?1").
- `start` is the box at "Start here". A figure that prints two charts under one title has a list: `"start": ["nonfarmStart", "farmStart"]`.
- A box that holds a small table (Publication 505, Figure 1-A) cannot be spelled as running text. Name it in `"uncheckedBoxes": ["totalIncome"]` and write its text as a person reads it aloud ("Single: $15,000. Head of household: $22,500."). Ingest does not check that box; the printed words inside the chart that no checked box has leave the page with it. Read such a box twice: nothing finds a wrong amount. Every other box keeps the check. The chart's area comes from the checked words, so this works for a box inside the chart, not for one at its outer edge.
- `answer` is the word on the arrow. "Yes" and "No" need no check; any other answer ("Family coverage") must be printed on the page. Leave `answer` out for an arrow with no word.
- `keepTitle: true` when the title also heads other content of the page (a worksheet under the chart): the title then stays in the page's text. `notes` holds text printed with the chart that is not a box. A sentence that runs on from the title on the title's own line is part of `title`.
- Ingest checks the words: a box, note or answer with a word the page does not print fails, and words inside the chart that the file leaves out fail. It cannot check an arrow. Write a word as the PDF holds it: a word broken at a line end keeps its hyphen ("nondeduct-ible"), and a footnote mark sits where the text item puts it.
- Ingest cuts the chart from the page as a PNG and stores it in corpus.db. After the first ingest, look at the picture and read each arrow of the file against it (in the desktop app: Reference Library, the document, "Figure: …"; or the `ref_figures` table).
- The chart is one block of type `figure` in the section `figure-<id>`, after the document's own sections. Its words leave the page's text.
- In instructions or a publication, the blocks around the chart change: the mixed words go away, and later blocks of the same section take lower numbers. Before the sync, list the document's block ids; after it, find each id that the code or the docs cite and that moved (`grep -rn "<docId>::sec::" engine docs`), and re-point it. A short citation (`::start-here::b01`) counts too.
- `corpus status` lists a document whose figures file changed under `figures`; `corpus sync` re-ingests it. A change to the chart code (the text format) needs `--force --doc`.

## Operator flow

The `corpus` CLI: `npm run corpus` with no args lists all subcommands, `-- <cmd> --help` shows options. It lives under `canon/scripts/corpus/`; run it from the repo root, and `--` passes args through both npm layers.

```bash
# 1. Download the PDF and write its sidecar (docId, title, publisher, taxYear, sourceUrl,
#    sha256) as instructions.meta.json in sources/<year>/forms/<jurisdiction>/<short>/,
#    or publication.meta.json in sources/<year>/publications/<jurisdiction>/<pub>/.
#    Leave the PDF beside it; it is gitignored. For an FTB web page instead:
npm run corpus -- add-html <url> --dir 2025/forms/state/ca/540 --doc-id ca-540-inst-2025
# 1b. Look through the document for a chart of boxes and arrows (a flowchart with Yes/No
#     arrows). Write its figures file before the sync (see "A chart of boxes and arrows").
# 2. See what's drifted vs the corpus DB:
npm run corpus -- status            # diff: present / sha-drift / figures / missing / extra / unconfigured / no source
npm run corpus -- status --strict   # exit non-zero on any drift (for CI/pre-push later)

# 3. Sync changes into corpus.db (idempotent, sha-skips already-ingested docs):
npm run corpus -- sync              # ~$0.50 + a few min per new/changed doc

# 3b. Publish: corpus.db is a GitHub Release asset (canon/seed/corpus.manifest.json);
#     a new release is how other clones get the new documents.

# 4. If a previous sync wrote rows but embeddings failed (Ollama down),
#    re-embed without re-paying for Haiku contextualization:
npm run corpus -- reembed
#    After switching EMBEDDINGS_MODEL (or fetching a corpus built with a
#    different model), rebuild every vector:
npm run corpus -- reembed --all
```

Cost: ~$0.50 Haiku contextualization per doc; embeddings are local and free (EmbeddingGemma 2 via Ollama). Sha-skip means re-runs are free.

## Subcommands

| subcommand | use |
|---|---|
| `fetch` | install the prebuilt corpus.db (local seed or sha-verified release download) |
| `sync [--doc <docId>…]` | idempotent corpus sync from the `sources/**/{instructions,publication,blank}.meta.json` sidecars; fetches source files as needed. `--doc` limits it to those documents |
| `add-html <url> --dir …` | fetch + clean a publisher web page into a sources folder (HTML file + sidecar); re-run to refresh the sha256 |
| `add-face --dir …` | write `blank.meta.json` so a form's face (its `blank.pdf`) enters the corpus; refuses a PDF that is already the instructions document |
| `status [--strict]` | diff repo sidecars vs corpus.db (no source file needed) |
| `ingest` | manual single-doc ingest (any PDF or HTML path; debug flags) |
| `reembed [--all]` | re-embed NULL blocks; `--all` after a model switch |
| `check` | row counts + per-doc embedding coverage |
| `search "q" [--doc-id <docId>] [--limit n] [--jurisdiction federal\|CA] [--mode …]` | search the IRS and FTB texts as Canon does; prints each passage whole, with its block id |
| `cite <blockId> [<blockId>…]` | print the exact text of blocks, to quote them or to check a quote; takes a law block id too |
| `outline <docId>` | list a document's sections, with first page and size; fails when the document is not in corpus.db |
| `read <blockId>` or `read <docId> <section> [--through <section>]` | print whole sections with block ids. When a search hit needs more context, read its block's whole section, or a part with `--through` |

## The law library (one file per jurisdiction)

The law has one file for each jurisdiction, in `canon/.data/law/` (`LAW_DB_DIR`). The file name is the jurisdiction code in lower case: `federal.db` holds the Internal Revenue Code and the Treasury regulations, `ca.db` holds California's code. A new state is one more file. The plain `corpus` commands never read them. Each document goes to the file of its jurisdiction (`JURISDICTION_TABLE` in `canon/src/jurisdiction.ts`). There are three documents, each with a sidecar under `sources/2025/law/`: the Internal Revenue Code (`federal/usc-26/law.meta.json`, one zip named by `sourceUrl` and `sha256`), the Treasury regulations, 26 CFR Parts 1 and 301 (`federal/cfr-26/law.meta.json`, `"format": "ecfr"`, with a `files` entry of `sourceUrl` and `sha256` for each part, from the eCFR's dated API), and California's Revenue and Taxation Code, Division 2, the franchise and income tax laws (Parts 10 to 10.4.1, 10.7, 10.8, 11 and 32) (`state/ca/rtc/law.meta.json`, `"format": "caml"`).

California's source is the Legislature's session archive (`sourceUrl`, about 1.3 GB), a rolling file. The sidecar pins a small extract of it (`law.zip` next to the sidecar, about 2 MB, gitignored): `sha256` is the extract's, `releasePoint` the archive's date, `archiveSha256` the archive the extract came from (for the record only). `law sync` reads the extract from disk, else from ca.db. With neither, download the archive to a folder of its own and run `law extract-ca <zip>`: it writes the extract and prints its sha256 and date. A different sha256 means the archive holds newer text, or the scope changed; to move to it, copy the printed values into the sidecar. The scope is `CA_LIBRARY_SCOPE` in `canon/src/law/caScope.ts`: each part is taken whole, or only the chapters it lists (today every part is whole). To add a chapter, add it to that list, run `law extract-ca`, copy the new sha256 into the sidecar, and run `law sync --doc ca-rtc-2025`. The extract stores its scope (`EXTRACT_SCOPE.json`), and a part taken by chapters says so in its heading ("PART 11. CORPORATION TAX LAW (only Chapter 17 is in the library)"). A California citation names its code (`CA 17041(a)`, `R&TC 17041`); a bare number is the Internal Revenue Code.

| subcommand | use |
|---|---|
| `law fetch [--jurisdiction federal\|CA] [--force]` | install the prebuilt law files (`canon/seed/law.manifest.json`, one entry per jurisdiction); `--jurisdiction` installs one |
| `law sync [--force] [--doc <docId>]` | build it from the sidecars: no model call, only local embedding (about 17 minutes for the Code, about 1 hour 40 minutes for the regulations). `--doc` limits it to one document |
| `law check` | each file's path, row counts and embedding coverage, or "not installed" |
| `law search "q" [--mode …] [--limit n] [--source statute\|regulations\|california] [--jurisdiction federal\|CA\|federal,CA]` | search the law; `--jurisdiction` searches the sources of each jurisdiction named (federal: the statute and the regulations; CA: California's code), taking turns; with neither flag the statute and the regulations take turns in the results, and California is left out |
| `law read <citation>` | print a section or subdivision with block ids: `469`, `"469(g)(1)(A)"`, a regulation `"1.469-5T(a)(1)"`, California's `"CA 17041(a)"`, or a block id |
| `law extract-ca <zip>` | cut California's extract out of the Legislature's session archive into `law.zip` next to its sidecar |
| `law reembed [--all] [--jurisdiction federal\|CA]` | embed the blocks that have no vector, in each installed file; `--all` after a model switch |
| `law split <law.db>` | split an old single `law.db` (release `law-v2` and older) into one file per jurisdiction, with no new embeddings. The path is relative to `canon/`. A file that exists is left alone |

To move to a newer release, change `sourceUrl`, `sha256` and `releasePoint` (and `published` for the Code) in the sidecar, then run `law sync`. Do not read a law file (a search) while `law sync` or `law reembed` writes it: the write stops with SQLITE_BUSY, and `law reembed` then finishes the vectors. After a change to the parser (`canon/src/law/`), run `law sync --force`, then a few `law search` and `law read` calls whose answer you know.

To publish a file, upload it as a release asset (`law-federal.db`, `law-ca.db`), then put its `sha256` (`shasum -a 256`), `sizeBytes` and `url` in its manifest entry and bump `version`. A file whose `sha256` is not filled in is never downloaded. A state can be published again without the federal file.

## In a git worktree

A worktree has no `canon/.data/`. The commands that only read (`status`, `check`, `search`, `cite`, `outline`, `read`, `law check`, `law search`, `law read`) use the main checkout's library, with nothing to set. The commands that write (`sync`, `add-…`, `ingest`, `reembed`, `fetch`, `law sync`, `law fetch`) work on their own checkout's files: run them in the main checkout. Do not `fetch` a second copy.

## Rebuilding

To rebuild the corpus, delete `canon/.data/corpus.db` and run `npm run corpus -- sync` (or `npm run corpus -- fetch` for the prebuilt release). After a parser change, find the documents whose sections change: run the old and the new `parseDoc` over the PDFs stored in `ref_document_files`, and compare. Re-ingest only those: `corpus sync --force --doc <docId> --doc …` (Haiku cost is one call per block of each document). Then re-point code citations to block ids that went away. The corpus and `sources/` survive `npm run reset`.

## Verify your change

- `npm run corpus -- status --strict` exits 0: the sidecars and corpus.db agree.
- `npm run corpus -- check` shows every document with full embedding coverage.
- `npm run corpus -- search "<a phrase from the new or changed document>"` returns a block from it. Run it again with `--mode fts` and with `--mode vector`: both legs must find it, or one leg is broken.
- `npm run test:unit` for Canon: the parser, the search merge and the Ask validation tests.
- A parser, chunking or search change: run a few searches whose answer you know, before and after, and compare the block ids. No eval covers search.
- A change to what the judges read: run the intake of the `e2e` skill: it waits for Canon's review of every decision.
