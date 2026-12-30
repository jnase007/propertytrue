#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { FEATURED_MARKETS } from "../markets/oc-markets.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const SNIPPET = readFileSync(join(ROOT, "includes/gtag.html"), "utf8").trim();

const featuredFooter = FEATURED_MARKETS.map((market) => `            <a href="${market.href}">${market.name}</a>`).join("\n");
const featuredMobile = FEATURED_MARKETS.map((market) => `        <a href="${market.href}">${market.name}</a>`).join("\n");
const featuredMarket = FEATURED_MARKETS.map((market) => `            <li><a href="${market.href}">${market.name}</a></li>`).join("\n");

const brandFooter = `            <h4>Local Markets</h4>
${featuredFooter}
            <a class="footer-see-all" href="/markets">See all markets</a>`;

const brandMobile = `        <div class="mobile-cat-title">Local Markets</div>
${featuredMobile}
        <a class="footer-see-all" href="/markets">See all markets</a>`;

const marketFooter = `          <h2>Markets</h2>
          <ul>
${featuredMarket}
            <li><a class="footer-see-all" href="/markets">See all markets</a></li>
            <li><a href="https://propertytrue.com/">Investor site</a></li>
            <li><a href="https://propertytrue.com/privacy.html">Privacy</a></li>
          </ul>`;

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, files);
    else if (name.endsWith(".html")) files.push(full);
  }
  return files;
}

function replaceBrandBlock(html, startToken, endToken, replacement) {
  const start = html.indexOf(startToken);
  if (start < 0) return html;
  const end = html.indexOf(endToken, start);
  if (end < 0) return html;
  return html.slice(0, start) + replacement + html.slice(end);
}

let htmlCount = 0;
let injected = 0;
let footers = 0;

for (const file of walk(ROOT)) {
  let html = readFileSync(file, "utf8");
  const before = html;
  htmlCount += 1;

  if (!html.includes("G-XVB77V9250")) {
    if (!html.includes("  <link rel="stylesheet" href="/footer.css?v=ft-1" />
</head>")) {
      throw new Error(`No </head> in ${file}`);
    }
    html = html.replace("</head>", `${SNIPPET}\n</head>`);
    injected += 1;
  }

  if (html.includes("<h4>Local Markets</h4>")) {
    html = replaceBrandBlock(html, "            <h4>Local Markets</h4>", "          </div>\n          <div class=\"footer-col\">\n            <h4>Homeowner Tools</h4>", `${brandFooter}\n`);
    footers += 1;
  }
  if (html.includes('<div class="mobile-cat-title">Local Markets</div>')) {
    html = replaceBrandBlock(
      html,
      '        <div class="mobile-cat-title">Local Markets</div>',
      '        <div class="mobile-cat-title">Homeowner Tools</div>',
      `${brandMobile}\n`
    );
  }

  if (html.includes("<h2>Markets</h2>")) {
    html = html.replace(/<h2>Markets<\/h2>\s*<ul>[\s\S]*?<\/ul>/, marketFooter);
  } else if (html.includes('class="cm-footer"') && !html.includes('href="/markets"')) {
    html = html.replace(
      "</footer>",
      `  <div class="cm-wrap" style="padding-bottom:1.2rem"><a class="footer-see-all" href="/markets">See all markets</a></div>\n  </footer>`
    );
  }

  html = html.replaceAll("/styles.css?v=nav-space-1", "/styles.css?v=nav-space-1");
  html = html.replaceAll("/costamesa/retention.js?v=ld-3", "/costamesa/retention.js?v=ld-4");

  if (html !== before) writeFileSync(file, html);
}

console.log(JSON.stringify({ htmlCount, injected, footers }, null, 2));
