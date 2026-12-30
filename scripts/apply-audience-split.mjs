#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const FOOTER = readFileSync(join(ROOT, "includes/site-footer.html"), "utf8").trim();

const NAV = `<nav class="nav-desktop">
        <a href="/">Home</a>
        <div class="nav-group">
          <button type="button" class="nav-group-btn" aria-expanded="false" aria-controls="navInvestors">For Investors</button>
          <div id="navInvestors" class="nav-group-menu">
            <a href="/truestorage-menifee.html">TrueStorage / Latest Offering</a>
            <a href="/track-record.html">Track Record</a>
            <a href="/thesis.html">Thesis</a>
            <a href="/approach.html">Approach</a>
            <a href="/network.html">Network</a>
            <a href="/partners.html">Partners</a>
          </div>
        </div>
        <div class="nav-group">
          <button type="button" class="nav-group-btn" aria-expanded="false" aria-controls="navHomeowners">For Homeowners</button>
          <div id="navHomeowners" class="nav-group-menu">
            <a href="/markets">Orange County Markets</a>
            <a href="/costamesa/mesa-verde/tools/home-value">Home Value Estimate</a>
            <a href="/costamesa/mesa-verde/tools/equity-report">Monthly Equity Report</a>
            <a href="/costamesa/mesa-verde/tools/off-market">Off-Market Buyers</a>
          </div>
        </div>
        <a href="/about.html">About</a>
        <a class="btn btn-gold" href="/access.html">Contact Us</a>
      </nav>`;

const MOBILE = `<div id="mobileMenu" class="mobile-menu">
      <div class="container mobile-cats">
        <div class="mobile-menu-kicker">Navigate</div>
        <a href="/">Home</a>
        <div class="nav-group">
          <button type="button" class="nav-group-btn" aria-expanded="false" aria-controls="mobileInvestors">For Investors</button>
          <div id="mobileInvestors" class="nav-group-menu">
            <a href="/truestorage-menifee.html">TrueStorage / Latest Offering</a>
            <a href="/track-record.html">Track Record</a>
            <a href="/thesis.html">Thesis</a>
            <a href="/approach.html">Approach</a>
            <a href="/network.html">Network</a>
            <a href="/partners.html">Partners</a>
          </div>
        </div>
        <div class="nav-group">
          <button type="button" class="nav-group-btn" aria-expanded="false" aria-controls="mobileHomeowners">For Homeowners</button>
          <div id="mobileHomeowners" class="nav-group-menu">
            <a href="/markets">Orange County Markets</a>
            <a href="/costamesa/mesa-verde/tools/home-value">Home Value Estimate</a>
            <a href="/costamesa/mesa-verde/tools/equity-report">Monthly Equity Report</a>
            <a href="/costamesa/mesa-verde/tools/off-market">Off-Market Buyers</a>
          </div>
        </div>
        <a href="/about.html">About</a>
        <a class="mobile-nav-contact" href="/access.html">Contact Us</a>
      </div>
    </div>
        <div class="nav-group">
          <button type="button" class="nav-group-btn" aria-expanded="false" aria-controls="mobileHomeowners">For Homeowners</button>
          <div id="mobileHomeowners" class="nav-group-menu">
            <a href="/markets">Orange County Markets</a>
            <a href="/costamesa/mesa-verde/tools/home-value">Home Value Estimate</a>
            <a href="/costamesa/mesa-verde/tools/equity-report">Monthly Equity Report</a>
            <a href="/costamesa/mesa-verde/tools/off-market">Off-Market Buyers</a>
          </div>
        </div>
        <a href="/about.html">About</a>
        <a class="mobile-nav-contact" href="/access.html">Contact Us</a>
      </div>
    </div>`;

const DOORS = `
    <section class="audience-doors" aria-label="Choose a path">
      <div class="container audience-door-grid">
        <a class="audience-card" href="/truestorage-menifee.html">
          <img src="/assets/hero-storage.jpg" alt="" width="1200" height="675" />
          <div class="audience-card-copy">
            <h2>For Investors</h2>
            <p>Private co-invest opportunities and partnered track record</p>
          </div>
        </a>
        <a class="audience-card" href="/markets">
          <img src="/costamesa/assets/heroes/mesaverde-day.jpg" alt="" width="1200" height="675" />
          <div class="audience-card-copy">
            <h2>For Homeowners</h2>
            <p>Local market data and free home value tools across 34 Orange County cities</p>
          </div>
        </a>
      </div>
    </section>
`;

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
  if (text.includes('<nav class="nav-desktop">')) {
    text = text.replace(/<nav class="nav-desktop">[\s\S]*?<\/nav>/, NAV);
  }
  if (text.includes('id="mobileMenu"')) {
    text = text.replace(/<div id="mobileMenu"[\s\S]*?<\/div>\s*<\/div>/, MOBILE);
  }
  if (file.endsWith("index.html") && text.includes('class="hero hero-simple hero-club"') && !text.includes("audience-doors")) {
    text = text.replace('<div class="marquee-band" aria-hidden="true">', `${DOORS}\n    <div class="marquee-band" aria-hidden="true">`);
  }
  if (text.includes('class="cm-brand-sub"') && !text.includes('class="cm-audience"')) {
    text = text.replace(
      /(<a class="cm-brand-sub"[^>]*>[\s\S]*?<\/a>)/g,
      '$1\n        <span class="cm-audience">For Homeowners</span>'
    );
  }
  if (text.includes('class="cm-here-crumb"') && !text.includes('For Homeowners</a>')) {
    text = text.replace(
      /<p class="cm-here-crumb">/,
      '<p class="cm-here-crumb"><a class="cm-audience" href="/markets">For Homeowners</a>'
    );
  }
  text = text
    .replace(/\/footer\.css\?v=ft-3/g, "/footer.css?v=ft-4")
    .replace(/\/styles\.css\?v=[^"']+/g, "/styles.css?v=nav-hover-1")
    .replace(/\/site\.js\?v=[^"']+/g, "/site.js?v=nav-hover-1")
    .replace(/\/costamesa\/costamesa\.css\?v=[^"']+/g, "/costamesa/costamesa.css?v=cm-30");
  if (text !== before) {
    writeFileSync(file, text);
    changed += 1;
  }
}
console.log("updated", changed);
