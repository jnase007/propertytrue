#!/usr/bin/env node
/**
 * Apply the reusable monthly market-report slot to a city page.
 * Run: node scripts/apply-city-market-report.mjs costa-mesa
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  marketReportJsonLdScript,
  marketReportSectionHtml,
} from "../lib/market-report.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const cityKey = process.argv[2] || "costa-mesa";

const CITY_PAGES = {
  "costa-mesa": {
    data: "data/market-reports/costa-mesa.json",
    html: "sites/costamesa-path/index.html",
  },
};

const target = CITY_PAGES[cityKey];
if (!target) {
  throw new Error(`Unknown city key: ${cityKey}`);
}

const report = JSON.parse(readFileSync(join(ROOT, target.data), "utf8"));
const htmlPath = join(ROOT, target.html);
let html = readFileSync(htmlPath, "utf8");

const jsonLd = marketReportJsonLdScript(report);
if (html.includes('id="propertytrue-market-dataset"')) {
  html = html.replace(
    /<script type="application\/ld\+json" id="propertytrue-market-dataset">[\s\S]*?<\/script>/,
    jsonLd,
  );
} else {
  html = html.replace("</head>", `  ${jsonLd}\n</head>`);
}

const section = marketReportSectionHtml(report);
if (html.includes('id="monthly-market-report"')) {
  html = html.replace(
    /<section class="cm-section" id="monthly-market-report"[\s\S]*?<\/section>/,
    section,
  );
} else if (html.includes('id="market"')) {
  html = html.replace(
    /(<section class="cm-section[^"]*" id="market"[\s\S]*?<\/section>)/,
    `$1\n    ${section}`,
  );
} else {
  throw new Error(`Could not find insertion point in ${target.html}`);
}

if (!html.includes('href="#monthly-market-report"') && html.includes("cm-jump-row")) {
  html = html.replace(
    '<a href="#local-data">Local data</a>',
    '<a href="#monthly-market-report">Market report</a><a href="#local-data">Local data</a>',
  );
}

const h2Answers = [
  [
    "<h2>Costa Mesa submarkets, late 2026</h2>",
    "<h2>Costa Mesa submarkets, late 2026</h2><p class=\"cm-h2-answer\">This table lists labeled late-2026 submarket list-price benchmarks already published on this page.</p>",
  ],
  [
    "<h2>Costa Mesa submarkets</h2>",
    "<h2>Costa Mesa submarkets</h2><p class=\"cm-h2-answer\">Costa Mesa is grouped here into six live neighborhood guides with labeled late-2026 list-price benchmarks.</p>",
  ],
  [
    "<h2>Sibling markets</h2>",
    "<h2>Sibling markets</h2><p class=\"cm-h2-answer\">Irvine and Newport Beach are the nearby city guides linked from this Costa Mesa overview.</p>",
  ],
  [
    "<h2>Nearby neighborhoods</h2>",
    "<h2>Nearby neighborhoods</h2><p class=\"cm-h2-answer\">Eastside, Mesa Verde, and Westside are the nearby Costa Mesa guides featured in this comparison.</p>",
  ],
  [
    "<h2>Costa Mesa questions</h2>",
    "<h2>Costa Mesa questions</h2><p class=\"cm-h2-answer\">These answers use the labeled prices, school notes, and city rules already published on this page.</p>",
  ],
  [
    "<h2>Costa Mesa lead tools</h2>",
    "<h2>Costa Mesa lead tools</h2><p class=\"cm-h2-answer\">Home value, monthly equity report, and off-market requests are the Costa Mesa tools linked from this page.</p>",
  ],
  [
    "<h2>Get new listings</h2>",
    "<h2>Get new listings</h2><p class=\"cm-h2-answer\">Use this form to ask for Costa Mesa listing alerts. Live MLS search is not on this site yet.</p>",
  ],
];

for (const [heading, replacement] of h2Answers) {
  if (html.includes(heading) && !html.includes(replacement)) {
    html = html.replace(heading, replacement);
  }
}

writeFileSync(htmlPath, html);
console.log(`Applied ${cityKey} market-report slot to ${target.html}`);
