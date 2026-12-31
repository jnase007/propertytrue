#!/usr/bin/env node
/**
 * Render monthly market reports from market-data JSON onto city and neighborhood pages.
 * Run: node scripts/apply-market-reports.mjs
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  datasetJsonLd,
  faqJsonLd,
  renderCityReport,
  renderNeighborhoodReport,
} from "../lib/render-market-report.mjs";
import {
  breakdownHtml,
  briefHtml,
  buildCommunityModel,
  communityJsonLd,
  heroFiguresHtml,
} from "../lib/community-score.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const DATA = join(ROOT, "market-data");

const COSTA_MESA_FOLDERS = {
  "/costamesa/eastside": "sites/eastside-path",
  "/costamesa/mesa-verde": "sites/mesaverde-path",
  "/costamesa/westside": "sites/westside-path",
  "/costamesa/south-coast-metro": "sites/southcoastmetro-path",
  "/costamesa/sobeca": "sites/sobeca-path",
  "/costamesa/college-park": "sites/collegepark-path",
};

function cityFiles() {
  return readdirSync(DATA).filter((name) => name.endsWith("-data.json"));
}

function htmlCandidates(url) {
  const path = new URL(url).pathname.replace(/\/$/, "") || "/";
  const files = [];
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 1) files.push(join(ROOT, "sites", `${parts[0]}-path`, "index.html"));
  for (const [prefix, folder] of Object.entries(COSTA_MESA_FOLDERS)) {
    if (path === prefix) files.push(join(ROOT, folder, "index.html"));
    else if (path.startsWith(`${prefix}/`)) {
      files.push(join(ROOT, folder, path.slice(prefix.length + 1), "index.html"));
    }
  }
  if (parts.length >= 2 && parts[0] !== "costamesa") {
    files.push(join(ROOT, "sites", `${parts[0]}-path`, ...parts.slice(1), "index.html"));
  }
  return [...new Set(files)].filter((file) => existsSync(file));
}

function upsertHead(html, id, json) {
  const tag = `<script type="application/ld+json" id="${id}">${JSON.stringify(json)}</script>`;
  const pattern = new RegExp(`<script type="application/ld\\+json" id="${id}">[\\s\\S]*?<\\/script>`);
  if (pattern.test(html)) return html.replace(pattern, () => tag);
  return html.replace("</head>", () => `  ${tag}\n</head>`);
}

function upsertCss(html) {
  if (html.includes("market-report.css")) {
    html = html.replace(/market-report\.css\?v=[^"]+/, "market-report.css?v=mr-9");
    return html.replace(/retention\.css\?v=[^"]+/, "retention.css?v=lead-3");
  }
  if (html.includes("costamesa.css")) {
    return html.replace(
      /(<link rel="stylesheet" href="\/costamesa\/costamesa\.css[^"]*" \/>)/,
      `$1\n  <link rel="stylesheet" href="/costamesa/market-report.css?v=mr-9" />`,
    );
  }
  return html.replace("</head>", `  <link rel="stylesheet" href="/costamesa/market-report.css?v=mr-9" />\n</head>`);
}

function upsertJs(html) {
  if (html.includes("market-report.js")) {
    return html.replace(/market-report\.js\?v=[^"]+/, "market-report.js?v=mr-8");
  }
  if (html.includes("</body>")) {
    return html.replace("</body>", `  <script src="/costamesa/market-report.js?v=mr-8" defer></script>\n</body>`);
  }
  return html;
}

function upsertSection(html, section) {
  if (html.includes('id="monthly-market-report"')) {
    return html.replace(/<section class="cm-section" id="monthly-market-report"[\s\S]*?<\/section>/, () => section);
  }
  if (/<section class="cm-section[^"]*" id="market"/.test(html)) {
    return html.replace(/(<section class="cm-section[^"]*" id="market"[\s\S]*?<\/section>)/, (match) => `${match}\n    ${section}`);
  }
  if (html.includes("</main>")) return html.replace("</main>", () => `    ${section}\n  </main>`);
  throw new Error("No insertion point for market report section");
}

function upsertHero(html, figures, brief) {
  html = html.replace(/<div class="cm-hero-figures[\s\S]*?<\/div>/, "");
  html = html.replace(/<section class="cm-market-brief"[\s\S]*?<\/section>\s*/, "");
  if (!figures) return html;
  if (html.includes("cm-hero-copy")) {
    html = html.replace(/(<div class="cm-wrap cm-hero-copy">[\s\S]*?<\/h1>)/, (match) => `${match}\n          ${figures}`);
    html = html.replace(/(<section class="cm-hero-scroll"[\s\S]*?<\/section>)/, (match) => `${match}\n    ${brief}`);
    return html;
  }
  if (html.includes('<section class="cm-hero">')) {
    html = html.replace(/(<section class="cm-hero">[\s\S]*?<\/h1>)/, (match) => `${match}${figures}`);
    html = html.replace(/(<section class="cm-hero">[\s\S]*?<\/section>)/, (match) => `${match}${brief}`);
  }
  return html;
}

function applyFile(file, section, dataset, faq, url, community) {
  let html = readFileSync(file, "utf8");
  html = upsertCss(html);
  html = upsertJs(html);
  html = upsertHead(html, "propertytrue-market-dataset", dataset);
  html = upsertHead(html, "propertytrue-market-faq", faqJsonLd(faq, url));
  if (community) html = upsertHead(html, "propertytrue-community-score", communityJsonLd(community.model, url));
  html = upsertSection(html, community ? section.replace("<!--COMMUNITY-SCORE-->", () => community.breakdown) : section);
  if (community) html = upsertHero(html, community.figures, community.brief);
  if (html.includes("cm-jump-row") && !html.includes('href="#monthly-market-report"')) {
    html = html.replace(
      '<a href="#local-data">Local data</a>',
      '<a href="#monthly-market-report">Market report</a><a href="#local-data">Local data</a>',
    );
  }
  writeFileSync(file, html);
}

const inputsPath = join(DATA, "community-inputs.json");
const inputs = existsSync(inputsPath) ? JSON.parse(readFileSync(inputsPath, "utf8")) : null;

function zipList(rows) {
  return (rows || []).map((row) => (typeof row === "string" ? row : row.zip)).filter(Boolean);
}

function communityFor(options) {
  if (!inputs) return null;
  const model = buildCommunityModel({ ...options, inputs });
  const plain = options.plainHero;
  return {
    model,
    figures: heroFiguresHtml(model, plain),
    brief: briefHtml(model),
    breakdown: breakdownHtml(model),
  };
}

const built = [];
const missing = [];
const reportsBySlug = new Map();

for (const file of cityFiles()) {
  const report = JSON.parse(readFileSync(join(DATA, file), "utf8"));
  reportsBySlug.set(report.site.slug, report);
  const rendered = renderCityReport(report);
  const files = htmlCandidates(report.site.url);
  if (!files.length) {
    missing.push(report.site.url);
    continue;
  }
  const community = communityFor({
    placeName: report.city,
    cityName: report.city,
    neighborhood: false,
    metrics: report.current,
    cityMetrics: report.current,
    zipCodes: zipList(report.site?.zips || report.zips),
    zipFallback: false,
    plainHero: false,
  });
  for (const htmlFile of files) {
    applyFile(htmlFile, rendered.html, datasetJsonLd(report), rendered.faq, report.site.url, community);
    built.push(htmlFile.replace(ROOT, ""));
  }
}

const index = JSON.parse(readFileSync(join(DATA, "submarkets/index.json"), "utf8"));
for (const entry of index) {
  if (entry.status !== "built" || !entry.markdown) continue;
  const jsonPath = join(DATA, entry.markdown.replace(/\.md$/, ".json"));
  if (!existsSync(jsonPath)) {
    missing.push(entry.url);
    continue;
  }
  const sub = JSON.parse(readFileSync(jsonPath, "utf8"));
  const cityReport = [...reportsBySlug.values()].find((report) => report.city === entry.city);
  const rendered = renderNeighborhoodReport({ ...sub, city: entry.city }, cityReport);
  const files = htmlCandidates(entry.url);
  if (!files.length) {
    missing.push(entry.url);
    continue;
  }
  const dataset = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${entry.url}#monthly-market-report`,
    name: `${entry.name} monthly housing market section`,
    description: rendered.summary,
    url: entry.url,
    temporalCoverage: sub.report_month || cityReport?.report_month,
    dateModified: (cityReport?.generated_at || "").slice(0, 10),
    creator: {
      "@type": "Organization",
      "@id": "https://propertytrue.com/#organization",
      name: "PropertyTrue",
    },
    citation: [{ "@type": "CreativeWork", "name": "Zillow Research", url: "https://www.zillow.com/research/data/" }],
  };
  const ownZips = zipList(sub.zips);
  const cityZips = zipList(cityReport?.site?.zips || cityReport?.zips);
  for (const htmlFile of files) {
    const page = readFileSync(htmlFile, "utf8");
    const community = communityFor({
      placeName: entry.name,
      cityName: entry.city,
      neighborhood: true,
      metrics: sub.neighborhood?.metrics || {},
      cityMetrics: cityReport?.current || {},
      zipCodes: ownZips.length ? ownZips : cityZips,
      zipFallback: ownZips.length === 0,
      plainHero: !page.includes("cm-hero-copy"),
    });
    applyFile(htmlFile, rendered.html, dataset, rendered.faq, entry.url, community);
    built.push(htmlFile.replace(ROOT, ""));
  }
}

console.log(`Applied market reports to ${built.length} HTML files.`);
if (missing.length) {
  console.log("Pages that could not be matched:");
  for (const url of missing) console.log(`  ${url}`);
}
