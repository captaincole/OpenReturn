/*
 * Renders the standalone, offline-ready Duvet Statute Traceability HTML workbench.
 * Keeps all markup, CSS, and client-side review logic self-contained so reviewers can
 * open the generated file directly in any browser with zero server or CDN dependencies.
 */

function escapeScriptJson(payload) {
  return JSON.stringify(payload).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

export function renderDuvetHtml(report) {
  const payloadJson = escapeScriptJson(report);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>OpenReturn — Statute Verification Workbench (Duvet)</title>
<style>
  :root {
    --bg: #ffffff;
    --bg-subtle: #f7f8fa;
    --bg-panel: #f1f3f6;
    --border: #e1e5eb;
    --text: #14181f;
    --text-2: #4b5563;
    --text-3: #6b7280;
    --cited-bg: #ecfdf5;
    --cited-border: #10b981;
    --cited-pill: #d1fae5;
    --cited-fg: #065f46;
    --oos-bg: #f8fafc;
    --oos-border: #94a3b8;
    --oos-pill: #e2e8f0;
    --oos-fg: #475569;
    --uncov-bg: #fef2f2;
    --uncov-border: #ef4444;
    --uncov-fg: #991b1b;
    --conflict-bg: #fffbeb;
    --conflict-border: #f59e0b;
    --conflict-fg: #92400e;
    --mark-bg: #fef08a;
    --mark-fg: #713f12;
    --code-bg: #0f172a;
    --code-fg: #e2e8f0;
    --accent: #2563eb;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0d1117;
      --bg-subtle: #161b22;
      --bg-panel: #1c2128;
      --border: #30363d;
      --text: #e6edf3;
      --text-2: #adbac7;
      --text-3: #768390;
      --cited-bg: #0b261d;
      --cited-border: #10b981;
      --cited-pill: #0f3a2b;
      --cited-fg: #6ee7b7;
      --oos-bg: #151b23;
      --oos-border: #64748b;
      --oos-pill: #212832;
      --oos-fg: #94a3b8;
      --uncov-bg: #2a1215;
      --uncov-border: #f87171;
      --uncov-fg: #fca5a5;
      --conflict-bg: #2b2109;
      --conflict-border: #f59e0b;
      --conflict-fg: #fcd34d;
      --mark-bg: #713f12;
      --mark-fg: #fef08a;
      --code-bg: #090d13;
      --code-fg: #e6edf3;
      --accent: #58a6ff;
    }
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; height: 100%; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); }
  .shell { display: grid; grid-template-rows: auto 1fr; height: 100vh; overflow: hidden; }
  .topbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px 18px; border-bottom: 1px solid var(--border); background: var(--bg-subtle); flex-wrap: wrap; }
  .brand { font-weight: 700; font-size: 15px; letter-spacing: -0.01em; }
  .brand span { color: var(--text-3); font-weight: 500; margin-left: 6px; font-size: 13px; }
  .stats { display: flex; gap: 14px; font-size: 12.5px; color: var(--text-2); flex-wrap: wrap; align-items: center; }
  .stat strong { color: var(--text); font-variant-numeric: tabular-nums; }
  .btn { border: 1px solid var(--border); background: var(--bg); color: var(--text); border-radius: 7px; padding: 5px 10px; font-size: 12.5px; cursor: pointer; font-weight: 500; }
  .btn:hover { border-color: var(--accent); color: var(--accent); }
  .btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .workspace { display: grid; grid-template-columns: 290px minmax(420px, 1fr) 440px; min-height: 0; height: 100%; }
  @media (max-width: 1180px) { .workspace { grid-template-columns: 250px 1fr 360px; } }
  @media (max-width: 900px) { .workspace { grid-template-columns: 1fr; overflow-y: auto; } }
  .sidebar { border-right: 1px solid var(--border); display: flex; flex-direction: column; min-height: 0; background: var(--bg-subtle); }
  .sidebar-head { padding: 12px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; }
  .search { width: 100%; padding: 7px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--bg); color: var(--text); font-size: 13px; }
  .chips { display: flex; gap: 5px; flex-wrap: wrap; }
  .chip { border: 1px solid var(--border); background: var(--bg); color: var(--text-2); border-radius: 999px; padding: 3px 9px; font-size: 11.5px; cursor: pointer; }
  .chip.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .sec-list { overflow-y: auto; flex: 1; padding: 6px; }
  .sec-item { width: 100%; text-align: left; border: 1px solid transparent; background: transparent; color: var(--text); padding: 8px 10px; border-radius: 8px; cursor: pointer; display: block; margin-bottom: 3px; }
  .sec-item:hover { background: var(--bg-panel); }
  .sec-item.active { background: var(--bg); border-color: var(--accent); box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
  .sec-row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
  .sec-title { font-weight: 600; font-size: 13px; }
  .sec-sub { font-size: 11.5px; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
  .bar { height: 5px; border-radius: 999px; overflow: hidden; background: var(--border); display: flex; margin-top: 6px; }
  .bar-cited { background: var(--cited-border); }
  .bar-oos { background: var(--oos-border); }
  .bar-uncov { background: var(--uncov-border); }
  .badge { display: inline-flex; align-items: center; gap: 4px; border-radius: 999px; padding: 2px 8px; font-size: 11px; font-weight: 600; }
  .badge-cited { background: var(--cited-pill); color: var(--cited-fg); }
  .badge-oos { background: var(--oos-pill); color: var(--oos-fg); }
  .badge-uncov { background: var(--uncov-bg); color: var(--uncov-fg); border: 1px solid var(--uncov-border); }
  .badge-conflict { background: var(--conflict-bg); color: var(--conflict-fg); border: 1px solid var(--conflict-border); }
  .badge-num { background: var(--mark-bg); color: var(--mark-fg); }
  .badge-rev { background: #dbeafe; color: #1e40af; }
  .main { overflow-y: auto; padding: 20px 28px 60px; min-height: 0; }
  .sec-header { border-bottom: 1px solid var(--border); padding-bottom: 14px; margin-bottom: 16px; }
  .sec-header h1 { margin: 0; font-size: 21px; }
  .sec-meta { color: var(--text-2); font-size: 13px; margin-top: 4px; }
  .filter-bar { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 12px; align-items: center; }
  .block { border: 1px solid var(--border); border-left-width: 4px; border-radius: 9px; padding: 11px 14px; margin-bottom: 10px; cursor: pointer; transition: border-color 0.12s ease, box-shadow 0.12s ease; }
  .block:hover { box-shadow: 0 2px 6px rgba(0,0,0,0.06); }
  .block.selected { outline: 2px solid var(--accent); outline-offset: 1px; }
  .block.cited { border-left-color: var(--cited-border); background: var(--cited-bg); }
  .block.out_of_scope { border-left-color: var(--oos-border); background: var(--oos-bg); }
  .block.uncovered { border-left-color: var(--uncov-border); background: var(--uncov-bg); }
  .block-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
  .block-id { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: var(--text-3); }
  .block-text { font-size: 14.5px; line-height: 1.65; white-space: pre-wrap; }
  .block.out_of_scope .block-text { color: var(--text-2); }
  mark.num-mark { background: var(--mark-bg); color: var(--mark-fg); border-radius: 3px; padding: 0 3px; font-weight: 600; }
  .oos-inline { margin-top: 8px; font-size: 12.5px; color: var(--oos-fg); padding: 6px 9px; border-radius: 6px; background: var(--bg); border: 1px dashed var(--oos-border); }
  .inspector { border-left: 1px solid var(--border); overflow-y: auto; padding: 16px 18px 40px; background: var(--bg-subtle); min-height: 0; }
  .inspector h2 { margin: 0 0 8px; font-size: 15px; }
  .inspector h3 { margin: 16px 0 8px; font-size: 12.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-3); }
  .card { background: var(--bg); border: 1px solid var(--border); border-radius: 9px; padding: 11px 12px; margin-bottom: 10px; }
  .code { background: var(--code-bg); color: var(--code-fg); padding: 10px 12px; border-radius: 7px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 1.5; overflow-x: auto; white-space: pre; margin: 8px 0 0; }
  .conflict-card { border-left: 3px solid var(--conflict-border); }
  .conflict-card a { color: var(--accent); word-break: break-all; font-size: 12px; }
  .review-box textarea { width: 100%; min-height: 68px; border: 1px solid var(--border); border-radius: 7px; padding: 8px; background: var(--bg); color: var(--text); font-family: inherit; font-size: 13px; margin-top: 8px; resize: vertical; }
  .empty { max-width: 640px; margin: 60px auto; text-align: center; color: var(--text-2); line-height: 1.6; }
  .empty code { background: var(--bg-panel); padding: 2px 6px; border-radius: 5px; font-size: 13px; }
</style>
</head>
<body>
<div class="shell">
  <header class="topbar">
    <div class="brand">OpenReturn Duvet <span>Statute Verification Workbench</span></div>
    <div class="stats" id="topStats"></div>
    <div style="display:flex;gap:8px;">
      <button class="btn" id="exportBtn" title="Copy review notes as Markdown">Export review notes</button>
    </div>
  </header>
  <div class="workspace" id="workspace">
    <aside class="sidebar">
      <div class="sidebar-head">
        <input class="search" id="searchInput" type="search" placeholder="Filter statutes (e.g. s55, 170, 17041)…" />
        <div class="chips" id="jurChips"></div>
      </div>
      <div class="sec-list" id="sectionList"></div>
    </aside>
    <main class="main" id="mainPane"></main>
    <aside class="inspector" id="inspectorPane"></aside>
  </div>
</div>
<script id="duvet-data" type="application/json">${payloadJson}</script>
<script>
const REPORT = JSON.parse(document.getElementById("duvet-data").textContent);
const STORAGE_KEY = "openreturn.duvet.reviews.v1";
const reviews = (() => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
})();
function saveReviews() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews)); } catch {}
}

const state = {
  jurisdiction: "all",
  query: "",
  blockFilter: "all",
  sectionId: REPORT.sectionsOrder[0] || null,
  blockId: null,
};

function esc(text) {
  return String(text ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

function highlightNumbers(text, numbers) {
  if (!numbers || numbers.length === 0) return esc(text);
  const ranges = [];
  for (const item of numbers) {
    if (!item.printed) continue;
    const escaped = item.printed.replace(/[.*+?^\${}()|[\\]\\\\]/g, "\\\\$&").replace(/\\s+/g, "\\\\s+");
    const pattern = new RegExp("(?<![\\\\d,.])" + escaped + "(?![\\\\d]|[,.]\\\\d)", "g");
    let match;
    while ((match = pattern.exec(text)) !== null) {
      ranges.push({ start: match.index, end: match.index + match[0].length, item });
    }
  }
  if (ranges.length === 0) return esc(text);
  ranges.sort((left, right) => left.start - right.start || right.end - left.end);
  const merged = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    merged.push(range);
    cursor = range.end;
  }
  let out = "";
  let pos = 0;
  for (const range of merged) {
    out += esc(text.slice(pos, range.start));
    const tip = range.item.name + " = " + range.item.value + " (" + range.item.moduleName + ":" + range.item.line + ")";
    out += '<mark class="num-mark" title="' + esc(tip) + '">' + esc(text.slice(range.start, range.end)) + "</mark>";
    pos = range.end;
  }
  out += esc(text.slice(pos));
  return out;
}

function renderTopStats() {
  const totals = REPORT.totals;
  const reviewedCount = Object.values(reviews).filter((entry) => entry && entry.status).length;
  document.getElementById("topStats").innerHTML = [
    '<span class="stat"><strong>' + totals.modules + "</strong> modules (" + totals.convertedModules + " converted)</span>",
    '<span class="stat"><strong>' + totals.sections + "</strong> sections</span>",
    '<span class="stat"><strong style="color:var(--cited-fg)">' + totals.citedBlocks + "</strong> cited</span>",
    '<span class="stat"><strong>' + totals.outOfScopeBlocks + "</strong> out of scope</span>",
    totals.uncoveredBlocks > 0 ? '<span class="stat"><strong style="color:var(--uncov-fg)">' + totals.uncoveredBlocks + "</strong> uncovered</span>" : "",
    '<span class="stat"><strong>' + totals.numbers + "</strong> verified numbers</span>",
    '<span class="stat"><strong>' + totals.conflicts + "</strong> conflicts</span>",
    reviewedCount > 0 ? '<span class="stat"><strong>' + reviewedCount + "</strong> reviewed</span>" : "",
  ].filter(Boolean).join("");
}

function renderSidebar() {
  const chipsEl = document.getElementById("jurChips");
  const options = [["all", "All"], ["federal", "Federal"], ["california", "California"], ["conflicts", "Has conflicts"]];
  chipsEl.innerHTML = options.map(([id, label]) =>
    '<button class="chip ' + (state.jurisdiction === id ? "active" : "") + '" data-jur="' + id + '">' + label + "</button>"
  ).join("");
  chipsEl.querySelectorAll("button").forEach((button) => {
    button.onclick = () => { state.jurisdiction = button.dataset.jur; renderAll(); };
  });

  const query = state.query.trim().toLowerCase();
  const visible = REPORT.sectionsOrder.filter((id) => {
    const sec = REPORT.sections[id];
    if (state.jurisdiction === "federal" && sec.jurisdiction !== "federal") return false;
    if (state.jurisdiction === "california" && sec.jurisdiction !== "california") return false;
    if (state.jurisdiction === "conflicts" && sec.conflictCount === 0) return false;
    if (!query) return true;
    return (
      id.toLowerCase().includes(query) ||
      (sec.title || "").toLowerCase().includes(query) ||
      sec.modules.some((mod) => mod.toLowerCase().includes(query))
    );
  });

  if (visible.length > 0 && !visible.includes(state.sectionId)) {
    state.sectionId = visible[0];
    state.blockId = null;
  }

  const listEl = document.getElementById("sectionList");
  if (visible.length === 0) {
    listEl.innerHTML = '<div style="padding:18px;font-size:13px;color:var(--text-3)">No matching statute sections.</div>';
    return;
  }
  listEl.innerHTML = visible.map((id) => {
    const sec = REPORT.sections[id];
    const total = Math.max(1, sec.totalBlocks);
    const pctCited = (sec.citedBlocks / total) * 100;
    const pctOos = (sec.outOfScopeBlocks / total) * 100;
    const pctUncov = (sec.uncoveredBlocks / total) * 100;
    const active = id === state.sectionId ? "active" : "";
    return (
      '<button class="sec-item ' + active + '" data-sec="' + esc(id) + '">' +
        '<div class="sec-row">' +
          '<span class="sec-title">' + esc(sec.shortLabel) + "</span>" +
          '<span class="block-id">' + sec.citedBlocks + "/" + sec.totalBlocks + "</span>" +
        "</div>" +
        '<div class="sec-sub">' + esc(sec.title || sec.modules.join(", ")) + "</div>" +
        '<div class="bar">' +
          '<div class="bar-cited" style="width:' + pctCited + '%"></div>' +
          '<div class="bar-oos" style="width:' + pctOos + '%"></div>' +
          '<div class="bar-uncov" style="width:' + pctUncov + '%"></div>' +
        "</div>" +
      "</button>"
    );
  }).join("");
  listEl.querySelectorAll("button").forEach((button) => {
    button.onclick = () => { state.sectionId = button.dataset.sec; state.blockId = null; renderAll(); };
  });
}

function renderMain() {
  const mainEl = document.getElementById("mainPane");
  if (!state.sectionId || !REPORT.sections[state.sectionId]) {
    mainEl.innerHTML =
      '<div class="empty"><h2>No statute modules found in this checkout yet</h2>' +
      '<p>Only shared Dafny infrastructure is merged on <code>main</code> so far. ' +
      'Run <code>node formal/dafny/scripts/buildDuvet.mjs --dafny-root=&lt;path-to-worktree&gt;/formal/dafny</code> ' +
      'or merge PR #1179 / #1180 to populate all covered Federal &amp; California statutes.</p></div>';
    return;
  }
  const sec = REPORT.sections[state.sectionId];
  const blockIds = sec.blockIds || [];
  const filtered = blockIds.filter((blockId) => {
    const entry = REPORT.blocks[blockId];
    const rev = reviews[blockId];
    if (state.blockFilter === "cited") return entry.status === "cited";
    if (state.blockFilter === "out_of_scope") return entry.status === "out_of_scope";
    if (state.blockFilter === "conflicts") return entry.conflicts.length > 0;
    if (state.blockFilter === "unreviewed") return !rev || !rev.status;
    return true;
  });

  if (filtered.length > 0 && !filtered.includes(state.blockId)) {
    state.blockId = filtered[0];
  }

  const filters = [
    ["all", "All (" + blockIds.length + ")"],
    ["cited", "Cited (" + sec.citedBlocks + ")"],
    ["out_of_scope", "Out of scope (" + sec.outOfScopeBlocks + ")"],
    ["conflicts", "Conflicts (" + sec.conflictCount + ")"],
    ["unreviewed", "Unreviewed"],
  ];

  const blocksHtml = filtered.map((blockId) => {
    const entry = REPORT.blocks[blockId];
    const rev = reviews[blockId];
    const badges = [];
    if (entry.status === "cited") badges.push('<span class="badge badge-cited">' + entry.clauses.length + " clause" + (entry.clauses.length === 1 ? "" : "s") + "</span>");
    if (entry.status === "out_of_scope") badges.push('<span class="badge badge-oos">Out of scope</span>');
    if (entry.status === "uncovered") badges.push('<span class="badge badge-uncov">Uncovered</span>');
    if (entry.numbers.length > 0) badges.push('<span class="badge badge-num">' + entry.numbers.length + " number" + (entry.numbers.length === 1 ? "" : "s") + "</span>");
    if (entry.conflicts.length > 0) badges.push('<span class="badge badge-conflict">' + entry.conflicts.length + " conflict" + (entry.conflicts.length === 1 ? "" : "s") + "</span>");
    if (rev && rev.status === "ok") badges.push('<span class="badge badge-rev">Reviewed</span>');
    if (rev && rev.status === "flag") badges.push('<span class="badge badge-uncov">Needs guidance</span>');

    const oosHtml = entry.outOfScope.length > 0
      ? '<div class="oos-inline">' + entry.outOfScope.map((item) => "<strong>" + esc(item.moduleName) + ":</strong> " + esc(item.reason)).join("<br/>") + "</div>"
      : "";

    return (
      '<div class="block ' + entry.status + (blockId === state.blockId ? " selected" : "") + '" data-block="' + esc(blockId) + '">' +
        '<div class="block-top">' +
          '<span class="block-id">' + esc(blockId) + "</span>" +
          '<div style="display:flex;gap:5px;flex-wrap:wrap">' + badges.join("") + "</div>" +
        "</div>" +
        '<div class="block-text">' + highlightNumbers(entry.text || "(Text not found in local law DB)", entry.numbers) + "</div>" +
        oosHtml +
      "</div>"
    );
  }).join("");

  mainEl.innerHTML =
    '<div class="sec-header">' +
      "<h1>" + esc(sec.shortLabel) + (sec.title ? " — " + esc(sec.title) : "") + "</h1>" +
      '<div class="sec-meta">Modules: ' + sec.modules.map((mod) => "<code>" + esc(mod) + "</code>").join(", ") +
        (sec.convertedModules.length > 0 ? ' · <span class="badge badge-cited">Converted (StatuteNumber verified)</span>' : ' · <span class="badge badge-oos">First version</span>') +
      "</div>" +
      '<div class="filter-bar">' +
        filters.map(([id, label]) => '<button class="chip ' + (state.blockFilter === id ? "active" : "") + '" data-filter="' + id + '">' + label + "</button>").join("") +
      "</div>" +
    "</div>" +
    (blocksHtml || '<div style="padding:20px;color:var(--text-3)">No paragraphs match this filter.</div>');

  mainEl.querySelectorAll("[data-filter]").forEach((button) => {
    button.onclick = () => { state.blockFilter = button.dataset.filter; renderAll(); };
  });
  mainEl.querySelectorAll("[data-block]").forEach((node) => {
    node.onclick = () => { state.blockId = node.dataset.block; renderAll(); };
  });
}

function renderInspector() {
  const el = document.getElementById("inspectorPane");
  if (!state.blockId || !REPORT.blocks[state.blockId]) {
    el.innerHTML = '<div style="color:var(--text-3);font-size:13px;padding:12px">Click any statute paragraph to inspect its Dafny clauses, verified numbers, conflicts, and record review notes.</div>';
    return;
  }
  const blockId = state.blockId;
  const entry = REPORT.blocks[blockId];
  const rev = reviews[blockId] || { status: "", note: "" };

  const numbersHtml = entry.numbers.length === 0 ? "" :
    "<h3>Verified Numbers (" + entry.numbers.length + ")</h3>" +
    entry.numbers.map((num) =>
      '<div class="card">' +
        '<div><strong><code>' + esc(num.name) + "</code> = " + esc(num.value) + "</strong></div>" +
        '<div style="font-size:12.5px;color:var(--text-2);margin-top:4px">Quote: <mark class="num-mark">' + esc(num.printed) + "</mark></div>" +
        '<div class="block-id" style="margin-top:4px">' + esc(num.file) + ":" + num.line + "</div>" +
      "</div>"
    ).join("");

  const conflictsHtml = entry.conflicts.length === 0 ? "" :
    "<h3>Rule Conflicts (" + entry.conflicts.length + ")</h3>" +
    entry.conflicts.map((conflict) =>
      '<div class="card conflict-card">' +
        '<div style="display:flex;justify-content:space-between;gap:6px;align-items:center">' +
          "<strong>" + esc(conflict.id) + "</strong>" +
          '<span class="badge badge-conflict">' + esc(conflict.kind) + "</span>" +
        "</div>" +
        (conflict.summary ? '<div style="font-size:13px;font-weight:600;margin-top:6px">' + esc(conflict.summary) + "</div>" : "") +
        '<div style="font-size:12.5px;margin-top:6px"><strong>Used:</strong> ' + esc(conflict.chosenStatement || conflict.chosenLabel) + "</div>" +
        '<div style="font-size:12.5px;color:var(--text-2)"><strong>Other:</strong> ' + esc(conflict.rejectedStatement || conflict.rejectedLabel) + "</div>" +
        '<div style="font-size:12.5px;color:var(--text-2);margin-top:4px"><strong>Scenario:</strong> ' + esc(conflict.whenScope) + "</div>" +
        '<div style="font-size:12.5px;margin-top:6px"><strong>Why:</strong> ' + esc(conflict.reason) + "</div>" +
        (conflict.evidenceUrls.length > 0
          ? '<div style="margin-top:6px">' + conflict.evidenceUrls.map((url) => '<div><a href="' + esc(url) + '" target="_blank" rel="noreferrer">' + esc(url) + "</a></div>").join("") + "</div>"
          : "") +
      "</div>"
    ).join("");

  const oosHtml = entry.outOfScope.length === 0 ? "" :
    "<h3>Out of Scope (" + entry.outOfScope.length + ")</h3>" +
    entry.outOfScope.map((item) =>
      '<div class="card"><strong>' + esc(item.moduleName) + '</strong><div style="font-size:13px;margin-top:4px">' + esc(item.reason) + "</div></div>"
    ).join("");

  const clausesHtml = entry.clauses.length === 0 ? "" :
    "<h3>Dafny Clauses (" + entry.clauses.length + ")</h3>" +
    entry.clauses.map((clause) =>
      '<div class="card">' +
        '<div style="font-weight:600;font-size:13px">' + esc(clause.name) + "</div>" +
        '<div class="block-id">' + esc(clause.file) + ":" + clause.line + "</div>" +
        '<pre class="code">' + esc(clause.code) + "</pre>" +
      "</div>"
    ).join("");

  el.innerHTML =
    "<h2>" + esc(blockId) + "</h2>" +
    '<div class="card review-box">' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
        '<button class="btn ' + (rev.status === "ok" ? "active" : "") + '" id="revOk">✓ Looks right</button>' +
        '<button class="btn ' + (rev.status === "flag" ? "active" : "") + '" id="revFlag">⚠ Needs guidance</button>' +
        (rev.status ? '<button class="btn" id="revClear">Clear</button>' : "") +
      "</div>" +
      '<textarea id="revNote" placeholder="Notes or guidance for how this subdivision should be modeled…">' + esc(rev.note || "") + "</textarea>" +
    "</div>" +
    conflictsHtml + numbersHtml + oosHtml + clausesHtml;

  const setStatus = (next) => {
    reviews[blockId] = { status: next, note: document.getElementById("revNote").value };
    saveReviews();
    renderAll();
  };
  document.getElementById("revOk").onclick = () => setStatus("ok");
  document.getElementById("revFlag").onclick = () => setStatus("flag");
  const clearBtn = document.getElementById("revClear");
  if (clearBtn) clearBtn.onclick = () => { delete reviews[blockId]; saveReviews(); renderAll(); };
  document.getElementById("revNote").oninput = (event) => {
    reviews[blockId] = { status: (reviews[blockId] && reviews[blockId].status) || "flag", note: event.target.value };
    saveReviews();
  };
}

function renderAll() {
  renderTopStats();
  renderSidebar();
  renderMain();
  renderInspector();
}

document.getElementById("searchInput").oninput = (event) => {
  state.query = event.target.value;
  renderSidebar();
};

document.getElementById("exportBtn").onclick = () => {
  const entries = Object.entries(reviews).filter(([, item]) => item && (item.status || (item.note && item.note.trim())));
  if (entries.length === 0) {
    alert("No review notes recorded yet. Click any paragraph and mark it Reviewed or Needs guidance.");
    return;
  }
  const lines = ["# Statute Verification Review Notes", ""];
  for (const [blockId, item] of entries) {
    lines.push("- **[" + (item.status === "ok" ? "OK" : "NEEDS GUIDANCE") + "] \`" + blockId + "\`**: " + (item.note ? item.note.trim() : "(no note)"));
  }
  const markdown = lines.join("\\n");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(markdown).then(() => alert("Copied " + entries.length + " review note(s) as Markdown."));
  } else {
    prompt("Copy Markdown:", markdown);
  }
};

renderAll();
</script>
</body>
</html>
`;
}
