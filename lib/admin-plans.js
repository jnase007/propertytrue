const fs = require("fs");
const path = require("path");
const { escapeHtml, renderMarkdown } = require("./admin-markdown");

const BLOB_PREFIX = "admin-plans";
const LOCAL_DIR = path.join(__dirname, "..", "private", "admin-plans");

const FILES = {
  "propertytrue-pitch-drafts.txt": { type: "text/plain; charset=utf-8", download: "propertytrue-pitch-drafts.txt" },
  "propertytrue-fsbo-pilot.pdf": { type: "application/pdf", download: "propertytrue-fsbo-pilot.pdf" },
  "propertytrue-fsbo-pilot.html": { type: "text/html; charset=utf-8", download: "propertytrue-fsbo-pilot.html" },
  "flat-fee-outreach-plan.pdf": { type: "application/pdf", download: "flat-fee-outreach-plan.pdf" },
  "fsbo-referral-one-pager.pdf": { type: "application/pdf", download: "fsbo-referral-one-pager.pdf" },
  "go-no-go.md": { type: "text/markdown; charset=utf-8", download: "go-no-go.md" },
  "report.md": { type: "text/markdown; charset=utf-8", download: "report.md" },
  "statewide.md": { type: "text/markdown; charset=utf-8", download: "statewide.md" },
  "sizing.md": { type: "text/markdown; charset=utf-8", download: "sizing.md" },
  "direct-mail.md": { type: "text/markdown; charset=utf-8", download: "direct-mail.md" },
  "winners.md": { type: "text/markdown; charset=utf-8", download: "winners.md" },
};

const NOTES = [
  { file: "go-no-go.md", title: "Statewide go/no-go", note: "Verdict: TEST FIRST" },
  { file: "report.md", title: "FSBO and expired-listing research", note: "Includes CRMLS rules" },
  { file: "statewide.md", title: "Statewide notes", note: "California FSBO research" },
  { file: "sizing.md", title: "Probate sizing", note: "Market sizing notes" },
  { file: "direct-mail.md", title: "Direct mail", note: "Mail plan and notes" },
  { file: "winners.md", title: "Winning email and letter copy", note: "Copy test winners" },
];

const DOCS = [
  {
    title: "FSBO pilot plan",
    detail: "6-page Orange County pilot plan",
    pdf: "propertytrue-fsbo-pilot.pdf",
    html: "propertytrue-fsbo-pilot.html",
  },
  {
    title: "Flat-fee outreach plan",
    detail: "Outreach plan PDF",
    pdf: "flat-fee-outreach-plan.pdf",
  },
  {
    title: "FSBO referral one-pager",
    detail: "Referral one-pager PDF",
    pdf: "fsbo-referral-one-pager.pdf",
  },
];

function fileMeta(name) {
  return FILES[name] || null;
}

async function readLocal(name) {
  const file = path.join(LOCAL_DIR, name);
  if (!file.startsWith(LOCAL_DIR)) return null;
  try {
    return fs.readFileSync(file);
  } catch (err) {
    return null;
  }
}

function blobStoreHost(token) {
  const parts = String(token || "").split("_");
  const storeId = parts[3] || "";
  if (!/^[A-Za-z0-9]+$/.test(storeId)) return "";
  return storeId.toLowerCase() + ".private.blob.vercel-storage.com";
}

async function readBlob(name) {
  const token = String(process.env.BLOB_READ_WRITE_TOKEN || "").trim();
  const host = blobStoreHost(token);
  if (!token || !host) return null;
  const url = "https://" + host + "/" + BLOB_PREFIX + "/" + name;
  const res = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

async function readPlanFile(name) {
  if (!fileMeta(name)) return null;
  const local = await readLocal(name);
  if (local) return local;
  return readBlob(name);
}

const PITCH_TITLES = {
  "1": "Daily Pilot",
  "2": "OC Register",
  "3": "Patch",
  "4": "r/orangecounty",
  "5": "BiggerPockets",
};

function parsePitches(text) {
  const source = String(text || "").replace(/\r\n/g, "\n");
  const matches = [...source.matchAll(/^(\d+)\.\s+(.+)$/gm)];
  return matches.map((match, index) => {
    const start = match.index + match[0].length;
    const end = index + 1 < matches.length ? matches[index + 1].index : source.length;
    const body = source.slice(start, end).trim();
    return {
      id: "pitch-" + match[1],
      outlet: PITCH_TITLES[match[1]] || match[2].trim(),
      body,
    };
  });
}

function pitchCard(pitch) {
  return (
    '<article class="admin-card plans-card">' +
    '<div class="plans-card-top"><h3>' +
    escapeHtml(pitch.outlet) +
    '</h3><span class="admin-pill">Unsent draft, Justin sends himself.</span></div>' +
    '<pre class="plans-draft" id="' +
    escapeHtml(pitch.id) +
    '">' +
    escapeHtml(pitch.body) +
    "</pre>" +
    '<div class="admin-actions"><button type="button" class="btn btn-outline" data-copy="' +
    escapeHtml(pitch.id) +
    '">Copy</button></div></article>'
  );
}

function docCard(doc) {
  const viewHref = doc.html
    ? "/admin/plans/files/" + doc.html
    : "/admin/plans/files/" + doc.pdf;
  const downloadHref = "/admin/plans/files/" + doc.pdf + "?download=1";
  return (
    '<article class="admin-card plans-card"><h3>' +
    escapeHtml(doc.title) +
    "</h3><p>" +
    escapeHtml(doc.detail) +
    '</p><div class="admin-actions">' +
    '<a class="btn btn-gold" href="' +
    viewHref +
    '" target="_blank" rel="noopener">View</a>' +
    '<a class="btn btn-outline" href="' +
    downloadHref +
    '">Download</a>' +
    (doc.html
      ? '<a class="btn btn-outline" href="/admin/plans/files/' + doc.pdf + '" target="_blank" rel="noopener">View PDF</a>'
      : "") +
    "</div></article>"
  );
}

async function renderPlansPage() {
  const pitchBuf = await readPlanFile("propertytrue-pitch-drafts.txt");
  if (!pitchBuf) {
    const err = new Error("Plans archive is unavailable.");
    err.statusCode = 503;
    throw err;
  }
  const pitches = parsePitches(pitchBuf.toString("utf8"));
  const notes = [];
  for (const note of NOTES) {
    const buf = await readPlanFile(note.file);
    if (!buf) {
      const err = new Error("Plans archive is unavailable.");
      err.statusCode = 503;
      throw err;
    }
    notes.push({ ...note, html: renderMarkdown(buf.toString("utf8")) });
  }

  const noteNav = notes
    .map((note) => '<a href="#' + note.file.replace(/\.md$/, "") + '">' + escapeHtml(note.title) + "</a>")
    .join("");

  const noteSections = notes
    .map(
      (note) =>
        '<section class="plans-note" id="' +
        note.file.replace(/\.md$/, "") +
        '"><div class="plans-card-top"><h2>' +
        escapeHtml(note.title) +
        '</h2><a class="btn btn-outline" href="/admin/plans/files/' +
        note.file +
        '?download=1">Download</a></div><p class="admin-note">' +
        escapeHtml(note.note) +
        '</p><div class="plans-md">' +
        note.html +
        "</div></section>"
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Plans &amp; Research — Property True Admin</title>
  <meta name="robots" content="noindex, nofollow" />
  <meta name="googlebot" content="noindex, nofollow" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="stylesheet" href="/styles.css?v=socal-3" />
  <link rel="stylesheet" href="/admin/admin.css?v=admin-7" />
  <link rel="stylesheet" href="/admin/plans.css?v=plans-2" />
</head>
<body class="admin-body">
  <header class="admin-top">
    <div class="admin-top-inner">
      <a class="admin-brand" href="/admin" aria-label="Property True admin">
        <img src="/assets/PropertyTrue-Logo-Light.svg?v=logo-vector-1" alt="Property True" width="180" height="20" />
        <span>Admin</span>
      </a>
      <div class="admin-top-links">
        <a href="/admin">Admin home</a>
        <a href="/">Site</a>
      </div>
    </div>
  </header>
  <main class="admin-wrap">
    <div class="admin-hero">
      <div class="kicker">Private</div>
      <h1>Plans &amp; Research</h1>
      <p>Seller-lead strategy saved for Justin. This page is not public.</p>
    </div>
    <nav class="plans-jump" aria-label="Plans sections">
      <a href="#pitches">Pitch drafts</a>
      <a href="#documents">Plans</a>
      <a href="#research">Research notes</a>
      <a href="#licensing">Licensing steps</a>
      <a href="#lead-sheet">OC FSBO lead sheet</a>
    </nav>

    <section id="pitches">
      <h2>Press and forum pitches</h2>
      <p class="admin-lead">Five unsent drafts. Unsent draft, Justin sends himself.</p>
      <div class="plans-stack">${pitches.map(pitchCard).join("\n")}</div>
    </section>

    <section id="documents">
      <h2>Pilot plans and one-pager</h2>
      <div class="admin-grid">${DOCS.map(docCard).join("\n")}</div>
    </section>

    <section id="research">
      <h2>Research notes</h2>
      <nav class="plans-jump" aria-label="Research notes">${noteNav}</nav>
      ${noteSections}
    </section>

    <section id="licensing">
      <h2>Licensing Steps</h2>
      <div class="admin-card">
        <p>CA salesperson license takes 3 courses (135 hours); RE 435 combined application $450 ($100 exam + $350 license); Live Scan fingerprints (RE 237) $49; DRE review about 6-8 weeks; exam is 150 questions, 70% to pass; the sponsoring broker certifies affiliation in eLicensing in 1-2 days; about 3-5 months total. Advertising rule: first-contact solicitations must show the licensee's name, 8-digit DRE number and responsible broker's name (B&amp;P 10140.6, Reg 2773).</p>
      </div>
    </section>

    <section id="lead-sheet">
      <h2>OC FSBO lead sheet</h2>
      <p><a class="btn btn-gold" href="https://docs.google.com/spreadsheets/d/1JnCVSedFgk5voTEcO6T7Z9OQawsk38fHP4DBUtKw_Z8/edit" target="_blank" rel="noopener">Open the OC FSBO lead sheet</a></p>
    </section>
  </main>
  <script>
    document.querySelectorAll("[data-copy]").forEach(function (button) {
      button.addEventListener("click", function () {
        var node = document.getElementById(button.getAttribute("data-copy"));
        if (!node) return;
        navigator.clipboard.writeText(node.textContent || "").then(function () {
          button.textContent = "Copied";
          setTimeout(function () { button.textContent = "Copy"; }, 1500);
        });
      });
    });
  </script>
</body>
</html>`;
}

module.exports = {
  FILES,
  fileMeta,
  parsePitches,
  readPlanFile,
  renderPlansPage,
};
