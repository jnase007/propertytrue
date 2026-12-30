#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const FOOTER = readFileSync(join(ROOT, "includes/site-footer.html"), "utf8").trim();
const LINK = '<link rel="stylesheet" href="/footer.css?v=ft-1" />';

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (name.endsWith(".html") || name.endsWith(".mjs")) files.push(full);
  }
  return files;
}

let changed = 0;
for (const file of walk(ROOT)) {
  if (file.endsWith("includes/site-footer.html")) continue;
  let text = readFileSync(file, "utf8");
  const before = text;
  if (text.includes("<footer class="site-footer">
  <div class="container footer-shell">
    <div class="footer-top">
      <div class="footer-intro">
        <div class="footer-brand"><img src="/assets/PropertyTrue-Logo-Dark.svg?v=logo-vector-1" alt="PropertyTrue" width="168" height="18" /></div>
        <p class="footer-copy">Private real estate capital for operators and investors. Direct relationships.</p>
        <p class="footer-intro-links">
          <a href="/access.html">Contact</a>
          <a href="/privacy.html">Privacy</a>
          <a href="/markets">See all 34 Orange County markets</a>
        </p>
        <p class="footer-contact">
          <img src="/assets/justin-nassie.jpg" alt="" width="28" height="28" />
          <span>Justin Nassie</span>
          <a href="tel:+19498928944">(949) 892-8944</a>
          <a href="mailto:justin@brandastic.com">justin@brandastic.com</a>
        </p>
      </div>
      <div class="footer-dirs">
        <section class="footer-audience" aria-labelledby="footer-investors-label">
          <p class="footer-audience-label" id="footer-investors-label">For Investors</p>
          <div class="footer-audience-cols">
            <details class="footer-col">
              <summary>Brand</summary>
              <a href="/approach.html">Approach</a>
              <a href="/network.html">Network</a>
              <a href="/partners.html">Partners</a>
            </details>
            <details class="footer-col">
              <summary>TrueStorage</summary>
              <a href="/truestorage-menifee.html">Menifee Offering</a>
              <a href="/truestorage-menifee-deck.html">Investor Deck</a>
              <a href="/truestorage-returns-calculator.html">Returns Calculator</a>
              <a href="/menifee-storage-plan.html">Storage Plan</a>
              <a href="/ie-self-storage-market-report.html">IE Market Report</a>
            </details>
            <details class="footer-col">
              <summary>TrueHold</summary>
              <a href="/truehold-menifee.html">Menifee Concept</a>
              <a href="/truehold-menifee-deck.html">Concept Deck</a>
              <a href="/truehold-returns-calculator.html">Returns Calculator</a>
            </details>
          </div>
        </section>
        <section class="footer-audience" aria-labelledby="footer-homeowners-label">
          <p class="footer-audience-label" id="footer-homeowners-label">For Homeowners</p>
          <div class="footer-audience-cols">
            <details class="footer-col">
              <summary>Orange County Markets</summary>
              <a href="/markets">See all 34 Orange County markets</a>
            </details>
            <details class="footer-col">
              <summary>Homeowner Tools</summary>
              <a href="/costamesa/mesa-verde/tools/home-value">Home Value Estimate</a>
              <a href="/costamesa/mesa-verde/tools/equity-report">Monthly Equity Report</a>
              <a href="/costamesa/mesa-verde/tools/off-market">Off-Market Buyers</a>
            </details>
          </div>
        </section>
      </div>
    </div>
    <div class="footer-bottom">
      <p class="legal-copy">© <span id="year"></span> Property True. Informational only. <a href="/privacy.html">Privacy</a> · <a href="/privacy.html#do-not-sell">Do Not Sell or Share</a> · <a href="/accessibility.html">Accessibility</a> · <a href="/admin">Admin</a></p>
      <a class="footer-eho" href="/privacy.html">
        <img src="/assets/equal-housing-opportunity.svg" alt="" width="22" height="22" />
        <span>Equal Housing Opportunity</span>
      </a>
    </div>
  </div>
</footer>")) {
    text = text.replace(/<footer[\s\S]*?<\/footer>/, FOOTER);
  }
  if (text.includes("</head>") && !text.includes("/footer.css")) {
    text = text.replace("</head>", `  ${LINK}\n</head>`);
  }
  if (text !== before) {
    writeFileSync(file, text);
    changed += 1;
  }
}
console.log("updated", changed);
