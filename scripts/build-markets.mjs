#!/usr/bin/env node
/**
 * Generate Irvine and Newport Beach market pages.
 * Run: node scripts/build-markets.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { IRVINE_CITY, IRVINE_VILLAGES } from "../markets/irvine.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function write(rel, contents) {
  const full = join(ROOT, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, contents);
}

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function money(value) {
  return `$${Number(value).toLocaleString("en-US")}`;
}

const LIVE_IRVINE = new Set(["woodbridge", "northwood", "turtle-rock", "university-park", "great-park", "portola-springs", "quail-hill"]);

function villageHref(slug) {
  return LIVE_IRVINE.has(slug) ? `/irvine/${slug}` : null;
}

function hoodMenu() {
  return IRVINE_VILLAGES.map((village) => {
    const href = villageHref(village.slug);
    return href
      ? `<a href="${href}">${esc(village.name)}</a>`
      : `<span class="cm-soon">${esc(village.name)}<small>Coming soon</small></span>`;
  }).join("");
}

function contactCard(place) {
  return `<aside class="cm-contact-card">
          <picture>
            <source srcset="/assets/justin-nassie.webp" type="image/webp" />
            <img src="/assets/justin-nassie.jpg" alt="Justin Nassie" width="72" height="72" loading="lazy" />
          </picture>
          <div>
            <strong>Justin Nassie</strong>
            <span>PropertyTrue · ${esc(place)}</span>
            <a href="mailto:justin@brandastic.com">justin@brandastic.com</a>
            <a href="tel:+19498928944">(949) 892-8944</a>
          </div>
        </aside>`;
}

function chrome({ title, description, canonical, active, main, schema, base = "/irvine", place = "Irvine", section = "Overview" }) {
  const tools = {
    overview: base,
    qa: `${base}#qa`,
    value: `${base}/tools/home-value`,
    equity: `${base}/tools/equity-report`,
    off: `${base}/tools/off-market`,
    alerts: `${base}#alerts`,
  };
  const link = (href, label, key) =>
    `<a${active === key ? ' class="is-active"' : ""} href="${href}">${label}</a>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="https://propertytrue.com/costamesa/assets/heroes/irvine-hub-day.jpg" />
  <script type="application/ld+json">${JSON.stringify(schema)}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="stylesheet" href="/costamesa/costamesa.css?v=cm-30" />
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XVB77V9250"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XVB77V9250');
</script>
<script src="/analytics.js?v=ga4-1" defer></script>
  <link rel="stylesheet" href="/footer.css?v=ft-4" />
  <link rel="stylesheet" href="/costamesa/address-autocomplete.css?v=addr-2" />
</head>
<body data-site="irvine">
  <a class="cm-skip" href="#main">Skip to content</a>
  <header class="cm-header">
    <div class="cm-wrap cm-header-row">
      <div class="cm-brand">
        <a class="cm-brand-logo" href="/" aria-label="PropertyTrue"><img src="/assets/PropertyTrue-Logo-Light.svg" alt="PropertyTrue" width="156" height="17" /></a>
        <a class="cm-brand-sub" href="/irvine">Irvine</a>
        <span class="cm-audience">For Homeowners</span>
      </div>
      <nav class="cm-nav" aria-label="Irvine">
        <div class="cm-hoods">
          <button type="button" class="cm-hoods-btn" aria-expanded="false" aria-controls="cmHoodsMenu">Submarkets</button>
          <div id="cmHoodsMenu" class="cm-hoods-menu" hidden>${hoodMenu()}</div>
        </div>
        ${link(tools.overview, "Overview", "overview")}
        ${link(tools.qa, "Q&amp;A", "qa")}
        ${link(tools.value, "Home value", "value")}
        ${link(tools.equity, "Equity report", "equity")}
        ${link(tools.off, "Off-market", "off")}
        <a class="cm-btn" href="${tools.alerts}">Listing alerts</a>
      </nav>
      <button id="cmMenuBtn" class="cm-menu-btn" aria-label="Open menu" aria-expanded="false"><span></span></button>
    </div>
  </header>
  <div class="cm-here" data-here aria-label="You are here">
    <div class="cm-wrap cm-here-row">
      <p class="cm-here-crumb"><a class="cm-audience" href="/markets">For Homeowners</a><span aria-hidden="true">/</span><strong>${esc(place)}</strong></p>
      <p class="cm-here-section" data-here-section data-here-place="${esc(place)}">${esc(section)}</p>
    </div>
  </div>
  <div id="cmDrawer" class="cm-drawer">
    <div class="cm-drawer-top">
      <div class="cm-brand">
        <a class="cm-brand-logo" href="/" aria-label="PropertyTrue"><img src="/assets/PropertyTrue-Logo-Light.svg" alt="PropertyTrue" width="156" height="17" /></a>
        <a class="cm-brand-sub" href="/irvine">Irvine</a>
        <span class="cm-audience">For Homeowners</span>
      </div>
      <button id="cmDrawerClose" class="cm-drawer-close" aria-label="Close menu">×</button>
    </div>
    <details class="cm-hoods-mobile"><summary>Submarkets</summary><div class="cm-hoods-menu">${hoodMenu()}</div></details>
    ${link(tools.overview, "Overview", "overview")}
    ${link(tools.qa, "Q&amp;A", "qa")}
    ${link(tools.value, "Home value", "value")}
    ${link(tools.equity, "Equity report", "equity")}
    ${link(tools.off, "Off-market", "off")}
    <a href="${tools.alerts}">Listing alerts</a>
  </div>
  <main id="main">
    ${main}
  </main>
  <footer class="site-footer">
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
</footer>
  <div class="cm-mobile-cta">
    <a class="cm-cta-primary" href="${base}/tools/home-value">Home value</a>
    <a class="cm-cta-secondary" href="${base}#alerts">Listing alerts</a>
  </div>
  <script src="/costamesa/address-autocomplete.js?v=addr-2" defer></script>
  <script src="/costamesa/costamesa.js?v=lead-3"></script>
</body>
</html>
`;
}

function faqHtml(faqs) {
  return `<div class="cm-faq">${faqs
    .map((item) => `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`)
    .join("")}</div>`;
}

function faqSchema(faqs, url) {
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

const hubFaqs = [
  { q: "What is the Irvine hub?", a: "It is the PropertyTrue overview of Irvine and seven village guides: Woodbridge, Northwood, Turtle Rock, University Park, Great Park, Portola Springs, and Quail Hill. Open village guides are linked from this hub." },
  { q: "Which Irvine villages are covered?", a: "Woodbridge, Northwood, Turtle Rock, University Park, Great Park, Portola Springs, and Quail Hill. These are City of Irvine planning areas and well-known villages." },
  { q: "What was Irvine’s median sale price?", a: `Redfin’s Irvine housing market page, checked Dec. 30, 2026, lists a median sale price of ${money(IRVINE_CITY.median)} for all home types over the three months ending November 2026, down ${IRVINE_CITY.yoy.replace("−", "")} from a year earlier. Median price per square foot was ${money(IRVINE_CITY.ppsf)}.` },
  { q: "Are these prices live MLS listings?", a: "No. They are Redfin median sale prices for a dated three-month window. They are not a live MLS feed and not a price for any one home." },
  { q: "Which covered village had the highest median?", a: `Among the seven villages on this hub, Turtle Rock had the highest Redfin median sale price, ${money(2248819)}, for the three months ending November 2026.` },
  { q: "Which covered village had the lowest median?", a: `Woodbridge had the lowest of the seven, ${money(1149396)}, for the three months ending November 2026. Woodbridge has a large share of condos and townhomes, so the all-home median is not a detached-home price.` },
  { q: "Why can village medians jump?", a: "Small villages can have few sales in three months. Quail Hill’s Redfin page shows 7 homes sold in November 2026. One unusual sale can move a median." },
  { q: "Is Justin Nassie presented as a licensed agent?", a: "No. This site does not present him as a licensed agent or Realtor and does not publish a DRE number." },
  { q: "How do I get a home-value estimate?", a: "Use the instant home value tool. It is an automated estimate, not an appraisal." },
  { q: "Where is Irvine?", a: "Irvine is an Orange County city. The City of Irvine describes it as a planned city organized into villages, also called planning areas." },
];

function marketTable() {
  const rows = IRVINE_VILLAGES.map((village) => {
    const href = villageHref(village.slug);
    const name = href ? `<a href="${href}">${esc(village.name)}</a>` : esc(village.name);
    return `<tr><td>${name}</td><td>${money(village.median)}</td><td>${money(village.ppsf)}</td><td>${esc(village.yoy)}</td><td>${esc(village.housing)}</td></tr>`;
  }).join("");
  return `<div class="cm-table-wrap"><table><thead><tr><th>Village</th><th>Median sale price, all home types, 3 months ending Nov. 2026</th><th>Median price per sq ft, same window</th><th>Change vs. a year earlier</th><th>Primary housing</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="cm-fine">Source: Redfin neighborhood housing-market pages, checked Dec. 30, 2026. Figures are median sale prices for all home types over the three months ending November 2026. Quail Hill’s price per square foot is Redfin’s rounded figure of about $1,060. Small villages can swing sharply. Not live MLS data.</p>`;
}

function villageCards() {
  return IRVINE_VILLAGES.map((village) => {
    const href = villageHref(village.slug);
    const inner = `<div class="cm-hood-body"><h3>${esc(village.name)}</h3><p>${esc(village.blurb)}</p><p class="cm-hood-meta">Median sale price, all home types, 3 months ending Nov. 2026: ${money(village.median)}</p>${href ? "" : "<p class=\"cm-fine\">Village guide coming soon.</p>"}</div>`;
    return href
      ? `<a class="cm-hood-card" href="${href}">${inner}</a>`
      : `<article class="cm-hood-card">${inner}</article>`;
  }).join("");
}

function alertForm() {
  return `<form class="cm-form" data-cm-form action="/api/lead" method="POST">
    <input type="hidden" name="_subject" value="PropertyTrue Irvine — listing alert" />
    <input type="hidden" name="_template" value="table" />
    <input type="hidden" name="_captcha" value="false" />
    <input type="hidden" name="form_type" value="listing_alert" />
    <input type="text" name="_honey" class="hidden" tabindex="-1" autocomplete="off" />
    <h3>Get new listings in Irvine</h3>
    <p class="cm-fine">Alert signup only. Live MLS search is not on this site. Justin Nassie is not presented here as a licensed agent.</p>
    <div class="cm-form-grid two">
      <div><label>Name *</label><input required name="name" autocomplete="name" /></div>
      <div><label>Email *</label><input required type="email" name="email" autocomplete="email" /></div>
      <div style="grid-column:1/-1"><label>Home address *</label><input required name="address" autocomplete="street-address" placeholder="Start typing the street address" /></div>
        <input type="hidden" name="neighborhood" value="" />
        <input type="hidden" name="city" value="" />
        <input type="hidden" name="zip" value="" />
        <input type="hidden" name="market" value="" />
        <input type="hidden" name="market_path" value="" />
        <input type="hidden" name="neighborhood_name" value="" />
        <div class="cm-address-fallback" data-address-fallback hidden>
          <div><label>City *</label><input name="city_manual" autocomplete="address-level2" /></div>
          <div><label>ZIP *</label><input name="zip_manual" inputmode="numeric" autocomplete="postal-code" /></div>
        </div>
        <p class="cm-address-match" data-address-match hidden></p>
      <div><label>Price range</label><select name="price_range"><option>Under $1,200,000</option><option>$1,200,000–$1,600,000</option><option>$1,600,000–$2,200,000</option><option>$2,200,000–$3,000,000</option><option>$3,000,000+</option></select></div>
      <div><label>Beds</label><select name="beds"><option>Any</option><option>2+</option><option>3+</option><option>4+</option></select></div>
    </div>
    <button class="cm-btn" type="submit" style="margin-top:1rem;">Send request</button>
    <p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>
    <p class="cm-form-msg ok hidden" data-cm-success>Received. We will follow up by email.</p>
    <p class="cm-form-msg err hidden" data-cm-error>Something went wrong. Email justin@brandastic.com.</p>
  </form>`;
}

function villageOptions(selected = "irvine") {
  const options = [
    ["irvine", "Irvine, village not sure"],
    ...IRVINE_VILLAGES.map((village) => [village.slug, village.name]),
  ];
  return options.map(([value, label]) => `<option value="${value}"${value === selected ? " selected" : ""}>${label}</option>`).join("");
}

function consent() {
  return `<p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>`;
}

function homeValueForm(selected = "irvine") {
  return `<form class="cm-form" data-tool="home-value" novalidate>
    <h3>See what your Irvine home is worth</h3>
    <p class="cm-fine">Enter the home first. Contact details unlock the automated range. Automated estimate, not an appraisal or broker price opinion. A local expert can give a full market analysis.</p>
    <div data-step="1">
      <div class="cm-form-grid two">
        <div style="grid-column:1/-1"><label>Home address *</label><input required name="address" autocomplete="street-address" /></div>
        <input type="hidden" name="neighborhood" value="${selected}" />
        <div class="cm-address-fallback" data-address-fallback hidden>
          <div><label>City *</label><input name="city_manual" autocomplete="address-level2" /></div>
          <div><label>ZIP *</label><input name="zip_manual" inputmode="numeric" autocomplete="postal-code" /></div>
        </div>
        <p class="cm-address-match" data-address-match hidden></p>
        <div><label>Condition *</label><select required name="condition"><option value="needs-work">Needs work</option><option value="average" selected>Average</option><option value="updated">Updated</option><option value="renovated">Renovated</option></select></div>
        <div><label>Beds *</label><input required name="beds" type="number" min="0" step="1" /></div>
        <div><label>Baths *</label><input required name="baths" type="number" min="0" step="0.5" /></div>
        <div><label>Square feet *</label><input required name="sqft" type="number" min="400" step="1" /></div>
        <div><label>Lot square feet</label><input name="lot" type="number" min="0" step="1" /></div>
      </div>
      <fieldset class="cm-checks"><legend>Renovations</legend><label><input type="checkbox" name="renovations" value="kitchen" /> Kitchen</label><label><input type="checkbox" name="renovations" value="baths" /> Baths</label><label><input type="checkbox" name="renovations" value="systems" /> Roof, HVAC, or other systems</label></fieldset>
      <button class="cm-btn" type="button" data-next>Continue</button>
    </div>
    <div data-step="2" hidden>
      <div class="cm-form-grid two">
        <div><label>Name *</label><input required name="name" autocomplete="name" /></div>
        <div><label>Email *</label><input required type="email" name="email" autocomplete="email" /></div>
        <div><label>Phone *</label><input required name="phone" type="tel" autocomplete="tel" /></div>
      </div>
      ${consent()}
      <button class="cm-btn" type="submit">Show estimate</button>
      <button class="cm-btn cm-btn-quiet" type="button" data-back>Back</button>
    </div>
    <div class="cm-estimate hidden" data-estimate></div>
    <p class="cm-form-msg err hidden" data-cm-error>The estimate could not be completed. Email justin@brandastic.com.</p>
  </form>`;
}

function equityForm(selected = "irvine") {
  return `<form class="cm-form" data-tool="equity-report" novalidate>
    <h3>Free monthly home equity report</h3>
    <p class="cm-fine">Save the home details and purchase price. The report compares a labeled automated estimate with the purchase price. It is not an appraisal.</p>
    <div class="cm-form-grid two">
      <div style="grid-column:1/-1"><label>Home address *</label><input required name="address" autocomplete="street-address" /></div>
      
      <div><label>Square feet *</label><input required name="sqft" type="number" min="400" /></div>
      <div><label>Beds</label><input name="beds" type="number" min="0" /></div>
      <div><label>Baths</label><input name="baths" type="number" min="0" step="0.5" /></div>
      <div><label>Purchase price *</label><input required name="purchasePrice" type="number" min="1" /></div>
      <div><label>Purchase year *</label><input required name="purchaseYear" type="number" min="1900" max="2026" /></div>
      <div><label>Name *</label><input required name="name" autocomplete="name" /></div>
      <div><label>Email *</label><input required type="email" name="email" autocomplete="email" /></div>
      <div><label>Phone</label><input name="phone" type="tel" autocomplete="tel" /></div>
    </div>
    ${consent()}
    <button class="cm-btn" type="submit">Save my report</button>
    <p class="cm-form-msg ok hidden" data-cm-success>Saved. The first report uses the labeled automated estimate.</p>
    <p class="cm-form-msg err hidden" data-cm-error>The report could not be saved. Email justin@brandastic.com.</p>
  </form>`;
}

function offMarketForm() {
  return `<form class="cm-form" data-tool="off-market" novalidate>
    <h3>Off-market buyer request</h3>
    <p class="cm-fine">Tell us what you want in Irvine. This is a request, not a listing and not a promise that a home is available.</p>
    <div class="cm-form-grid two">
      <div><label>Name *</label><input required name="name" autocomplete="name" /></div>
      <div><label>Email *</label><input required type="email" name="email" autocomplete="email" /></div>
      <div><label>Phone *</label><input required name="phone" type="tel" autocomplete="tel" /></div>
      <div><label>Budget *</label><input required name="budget" /></div>
      <div><label>Beds</label><input name="beds" type="number" min="0" /></div>
      <div><label>Timeline</label><select name="timeline"><option>0–3 months</option><option>3–6 months</option><option>6–12 months</option><option>Just looking</option></select></div>
    </div>
    <div style="grid-column:1/-1"><label>Home address *</label><input required name="address" autocomplete="street-address" placeholder="Start typing the street address" /></div>
        <input type="hidden" name="neighborhood" value="" />
        <input type="hidden" name="city" value="" />
        <input type="hidden" name="zip" value="" />
        <input type="hidden" name="market" value="" />
        <input type="hidden" name="market_path" value="" />
        <input type="hidden" name="neighborhood_name" value="" />
        <div class="cm-address-fallback" data-address-fallback hidden>
          <div><label>City *</label><input name="city_manual" autocomplete="address-level2" /></div>
          <div><label>ZIP *</label><input name="zip_manual" inputmode="numeric" autocomplete="postal-code" /></div>
        </div>
        <p class="cm-address-match" data-address-match hidden></p>
    <div><label>Notes</label><textarea name="notes" rows="4"></textarea></div>
    ${consent()}
    <button class="cm-btn" type="submit">Send request</button>
    <p class="cm-form-msg ok hidden" data-cm-success>Received. We will follow up by email.</p>
    <p class="cm-form-msg err hidden" data-cm-error>Something went wrong. Email justin@brandastic.com.</p>
  </form>`;
}

const hubMain = `
    <section class="cm-hero-scroll" data-day-night-hero>
      <div class="cm-hero-sticky">
        <picture>
          <source srcset="/costamesa/assets/heroes/irvine-hub-day.webp" type="image/webp" />
          <img class="cm-hero-layer cm-hero-day" src="/costamesa/assets/heroes/irvine-hub-day.jpg" alt="An Irvine village home in daylight" width="1600" height="900" />
        </picture>
        <picture>
          <source srcset="/costamesa/assets/heroes/irvine-hub-night.webp" type="image/webp" />
          <img class="cm-hero-layer cm-hero-night" src="/costamesa/assets/heroes/irvine-hub-night.jpg" alt="An Irvine village home after dark" width="1600" height="900" />
        </picture>
        <div class="cm-hero-shade"></div>
        <div class="cm-wrap cm-hero-copy">
          <div class="cm-kicker">Irvine, California</div>
          <h1>Irvine villages</h1>
          <p class="cm-lead">A city overview, labeled Redfin sale-price medians for seven villages, and the Irvine lead tools. Village guides open next.</p>
          <div class="cm-hero-actions">
            <a class="cm-btn cm-hero-primary" href="/irvine/tools/home-value">See what your home is worth</a>
            <a class="cm-btn cm-hero-secondary" href="#alerts">Get new listings</a>
          </div>
          <p class="cm-hero-scroll-hint">Scroll to move from day to night</p>
        </div>
      </div>
    </section>
    <section class="cm-section" id="alerts" data-section="Listing alerts"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Listing alerts</div><h2>New-listing alerts</h2><p class="cm-lead">Tell us the Irvine village you want to watch. Live MLS search is not on this site yet.</p>${alertForm()}</div></section>
    <section class="cm-section cm-section-soft" id="overview" data-section="Overview"><div class="cm-wrap cm-prose"><div class="cm-kicker">City overview</div><h2>Irvine at a glance</h2><p>Irvine is a planned Orange County city organized into villages, which the city also calls planning areas. This hub covers seven well-known villages: Woodbridge, Northwood, Turtle Rock, University Park, Great Park, Portola Springs, and Quail Hill.</p><p>Redfin’s Irvine page, checked Dec. 30, 2026, lists a median sale price of ${money(IRVINE_CITY.median)} for all home types over the three months ending November 2026, ${IRVINE_CITY.yoy} from a year earlier. Median price per square foot was ${money(IRVINE_CITY.ppsf)}. Homes sold in a median of ${IRVINE_CITY.dom} days. ${IRVINE_CITY.soldNovember} homes sold in November 2026. Sale-to-list was ${IRVINE_CITY.saleToList}.</p><p>Sources: <a href="https://www.redfin.com/city/9361/CA/Irvine/housing-market">Redfin Irvine housing market</a>. Village planning areas: <a href="https://gis.cityofirvine.org/pdf/Map%20Gallery/PlanningAreas_11x17_landscape_20190401.pdf">City of Irvine planning areas map</a>.</p></div></section>
    <section class="cm-section cm-section-soft" id="market" data-section="Market"><div class="cm-wrap"><div class="cm-kicker">Market snapshot</div><h2>Irvine villages, three months ending November 2026</h2>${marketTable()}</div></section>
    <section class="cm-section" id="submarkets" data-section="Submarkets"><div class="cm-wrap"><div class="cm-kicker">Villages</div><h2>Irvine submarkets</h2><div class="cm-hood-grid">${villageCards()}</div></div></section>
    <section class="cm-section cm-section-soft" id="siblings" data-section="Markets"><div class="cm-wrap"><div class="cm-kicker">Nearby markets</div><h2>Sibling markets</h2><div class="cm-related"><a href="/costamesa">Costa Mesa</a><a href="/newportbeach">Newport Beach</a></div></div></section>
    <section class="cm-section cm-section-soft" id="qa" data-section="Q&amp;A"><div class="cm-wrap"><h2>Irvine questions</h2>${faqHtml(hubFaqs)}</div></section>
    <section class="cm-section" id="tools" data-section="Tools"><div class="cm-wrap"><div class="cm-kicker">Tools</div><h2>Irvine lead tools</h2><div class="cm-related"><a href="/irvine/tools/home-value">Instant home value</a><a href="/irvine/tools/equity-report">Monthly equity report</a><a href="/irvine/tools/off-market">Off-market buyer request</a></div></div></section>
`;

write(
  "sites/irvine-path/index.html",
  chrome({
    title: "Irvine Villages and Submarkets | PropertyTrue",
    description: "Irvine overview, labeled Redfin village sale prices for the three months ending November 2026, and Irvine lead tools.",
    canonical: "https://propertytrue.com/irvine",
    active: "overview",
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebPage", name: "Irvine", url: "https://propertytrue.com/irvine" },
        { "@type": "Place", name: "Irvine", containedInPlace: { "@type": "AdministrativeArea", name: "Orange County, California" } },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Irvine", item: "https://propertytrue.com/irvine" }] },
        faqSchema(hubFaqs, "https://propertytrue.com/irvine"),
      ],
    },
    main: hubMain,
  }),
);

function toolPage(slug, title, form) {
  const url = `https://propertytrue.com/irvine/tools/${slug}`;
  write(
    `sites/irvine-path/tools/${slug}/index.html`,
    chrome({
      title: `${title} | Irvine`,
      description: `${title} for Irvine. Informational only.`,
      canonical: url,
      active: slug === "home-value" ? "value" : slug === "equity-report" ? "equity" : "off",
      schema: { "@context": "https://schema.org", "@type": "WebPage", name: title, url },
      main: `<section class="cm-section" data-section="${esc(title)}"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Irvine tools</div><h1>${esc(title)}</h1>${form}<p class="cm-fine">Automated figures, when shown, are not an appraisal. Justin Nassie is not presented here as a licensed agent.</p></div></section>`,
    }),
  );
}

toolPage("home-value", "Instant home value", homeValueForm());
toolPage("equity-report", "Monthly equity report", equityForm());
toolPage("off-market", "Off-market buyer request", offMarketForm());

write(
  "agent-md/irvine.md",
  `# Irvine\n\nPropertyTrue Irvine hub. Seven villages: Woodbridge, Northwood, Turtle Rock, University Park, Great Park, Portola Springs, and Quail Hill. Redfin median sale price for Irvine, all home types, three months ending November 2026: ${money(IRVINE_CITY.median)}. Village guides are not open yet.\n`,
);

function villageFaqs(village) {
  const price = money(village.median);
  const ppsf = money(village.ppsf);
  return [
    { q: `What is ${village.name}?`, a: `${village.blurb} ${village.facts[0]}` },
    { q: `What homes are typical in ${village.name}?`, a: `${village.housing}. ${village.facts[1]}` },
    { q: `What was the ${village.name} median sale price?`, a: `Redfin’s ${village.name} housing-market page, checked Dec. 30, 2026, lists a median sale price of ${price} for all home types over the three months ending November 2026, ${village.yoy} from a year earlier.` },
    { q: `What was the ${village.name} price per square foot?`, a: `Redfin lists ${ppsf} per square foot for ${village.name}, all home types, over the three months ending November 2026.` },
    { q: `How many ${village.name} homes sold?`, a: `Redfin’s ${village.name} page shows ${village.sold} homes sold in November 2026. A small monthly count can move the median.` },
    { q: `How long did ${village.name} homes take to sell?`, a: `Redfin lists a median of ${village.dom} days on market for ${village.name} over the three months ending November 2026.` },
    { q: `Is the ${village.name} figure a live listing price?`, a: "No. It is a dated Redfin median sale price for all home types. It is not a live MLS feed and not a price for one home." },
    { q: `How does ${village.name} compare with Irvine overall?`, a: `Irvine’s Redfin median sale price was ${money(IRVINE_CITY.median)} for the three months ending November 2026. ${village.name} was ${price} in the same window.` },
    { q: `Are the homes on this page for sale?`, a: "No. The homes shown are labeled samples. They are not MLS listings and not claims that a specific home is available." },
    { q: "Which school serves a home here?", a: "A village name does not assign a school. Confirm the attendance area with the school district for the specific address." },
    { q: "Is Justin Nassie presented as a licensed agent?", a: "No. This site does not present him as a licensed agent or Realtor and does not publish a DRE number." },
    { q: `How do I estimate a ${village.name} home value?`, a: "Use the instant home value tool. It is an automated estimate, not an appraisal." },
    { q: "What is the monthly equity report?", a: "It compares a labeled automated estimate with the purchase price you enter. It is not an appraisal." },
    { q: "What is the off-market request?", a: "It is a buyer request. It is not a listing and not a promise that a home is available." },
    { q: "How do listing alerts work?", a: "The form records the village you want to watch. Live MLS search is not on this site yet." },
    { q: `Where is ${village.name} in Irvine?`, a: village.facts[0] },
    { q: `What should I check before buying in ${village.name}?`, a: `${village.facts[2]} Also confirm HOA dues, special taxes, and insurance for the specific address.` },
    { q: "Do village medians include condos?", a: "Yes. Redfin’s figures on this page are for all home types, so attached and detached sales are combined." },
    { q: "Why can the year-over-year change look large?", a: "Village medians move when the mix of homes that sold changes, especially when the monthly sale count is small." },
    { q: "Is this an appraisal?", a: "No. Market figures and automated estimates on this site are not appraisals or broker price opinions." },
    { q: "Can I rely on these figures without checking?", a: "No. Figures are deemed reliable but not guaranteed. Verify independently before acting." },
    { q: `Does ${village.name} have an HOA?`, a: "Many Irvine villages have association dues. Confirm the current dues, rules, and any special tax for the specific home." },
    { q: "Are short-term rentals allowed?", a: "Do not assume a rental rule from the village name. Check the city rules and any HOA rules for the address." },
    { q: "What does Equal Housing Opportunity mean here?", a: "PropertyTrue presents these guides as informational pages and supports equal housing opportunity. The pages are not a brokerage listing service." },
    { q: `How do I reach PropertyTrue about ${village.name}?`, a: "Email justin@brandastic.com or call (949) 892-8944. This site does not present Justin Nassie as a licensed agent." },
    { q: `Where is the ${village.name} source for prices?`, a: `Redfin ${village.name} housing-market page, checked Dec. 30, 2026, for the three months ending November 2026.` },
  ];
}

function sampleHomes(village) {
  const samples = [
    ["Sample A", Math.round(village.median * 0.92), 3, 2, 1500],
    ["Sample B", village.median, 4, 3, 1900],
    ["Sample C", Math.round(village.median * 1.12), 4, 3, 2300],
  ];
  return samples.map(([label, price, beds, baths, sqft]) => `<article class="cm-listing"><p class="cm-kicker">Sample home, not a listing</p><h3>${label}</h3><p>Sample price, not a sale: ${money(price)}</p><p>${beds} beds · ${baths} baths · ${sqft.toLocaleString("en-US")} sq ft, sample figures</p><p>${esc(village.name)}, Irvine</p></article>`).join("");
}

function writeVillage(village) {
  const base = `/irvine/${village.slug}`;
  const url = `https://propertytrue.com${base}`;
  const faqs = villageFaqs(village);
  const hero = village.slug;
  const main = `
    <section class="cm-hero-scroll" data-day-night-hero>
      <div class="cm-hero-sticky">
        <picture><source srcset="/costamesa/assets/heroes/${hero}-day.webp" type="image/webp" /><img class="cm-hero-layer cm-hero-day" src="/costamesa/assets/heroes/${hero}-day.jpg" alt="${esc(village.name)} sample home in daylight" width="1600" height="900" /></picture>
        <picture><source srcset="/costamesa/assets/heroes/${hero}-night.webp" type="image/webp" /><img class="cm-hero-layer cm-hero-night" src="/costamesa/assets/heroes/${hero}-night.jpg" alt="${esc(village.name)} sample home after dark" width="1600" height="900" /></picture>
        <div class="cm-hero-shade"></div>
        <div class="cm-wrap cm-hero-copy">
          <div class="cm-kicker">${esc(village.name)}, Irvine</div>
          <h1>${esc(village.name)}</h1>
          <p class="cm-lead">${esc(village.blurb)} Median sale price, all home types, 3 months ending Nov. 2026: ${money(village.median)}.</p>
          <div class="cm-hero-actions">
            <a class="cm-btn cm-hero-primary" href="${base}/tools/home-value">See what your home is worth</a>
            <a class="cm-btn cm-hero-secondary" href="#alerts">Get new listings</a>
          </div>
          <p class="cm-hero-scroll-hint">Scroll to move from day to night</p>
        </div>
      </div>
    </section>
    <section class="cm-section" id="alerts" data-section="Listing alerts"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Listing alerts</div><h2>New-listing alerts</h2>${alertForm()}</div></section>
    <section class="cm-section cm-section-soft" id="overview" data-section="Overview"><div class="cm-wrap cm-prose"><div class="cm-kicker">Village guide</div><h2>${esc(village.name)} at a glance</h2>${village.facts.map((fact) => `<p>${esc(fact)}</p>`).join("")}<p>Price source: Redfin ${esc(village.name)} housing-market page, checked Dec. 30, 2026. Planning areas: City of Irvine planning-areas map.</p></div></section>
    <section class="cm-section" id="market" data-section="Market"><div class="cm-wrap"><div class="cm-kicker">Market snapshot</div><h2>${esc(village.name)} sales, three months ending November 2026</h2><div class="cm-table-wrap"><table><thead><tr><th>Figure</th><th>Value</th><th>Label</th></tr></thead><tbody><tr><td>Median sale price</td><td>${money(village.median)}</td><td>All home types, 3 months ending Nov. 2026</td></tr><tr><td>Median price per sq ft</td><td>${money(village.ppsf)}</td><td>Same window</td></tr><tr><td>Change vs. a year earlier</td><td>${esc(village.yoy)}</td><td>Median sale price</td></tr><tr><td>Homes sold in November 2026</td><td>${village.sold}</td><td>Redfin monthly count</td></tr><tr><td>Median days on market</td><td>${village.dom}</td><td>3 months ending Nov. 2026</td></tr></tbody></table></div><p class="cm-fine">Source: Redfin, checked Dec. 30, 2026. Not live MLS data.</p></div></section>
    <section class="cm-section cm-section-soft" id="homes" data-section="Sample homes"><div class="cm-wrap"><div class="cm-kicker">Samples only</div><h2>Sample homes</h2><p class="cm-lead">These are labeled samples for illustration. They are not listings and not recent sales.</p><div class="cm-homes">${sampleHomes(village)}</div></div></section>
    <section class="cm-section" id="tools" data-section="Tools"><div class="cm-wrap"><div class="cm-kicker">Tools</div><h2>${esc(village.name)} lead tools</h2><div class="cm-related"><a href="${base}/tools/home-value">Instant home value</a><a href="${base}/tools/equity-report">Monthly equity report</a><a href="${base}/tools/off-market">Off-market buyer request</a></div></div></section>
    <section class="cm-section cm-section-soft" id="qa" data-section="Q&amp;A"><div class="cm-wrap"><h2>${esc(village.name)} questions</h2>${faqHtml(faqs)}</div></section>
  `;
  write(`sites/irvine-path/${village.slug}/index.html`, chrome({
    title: `${village.name}, Irvine | PropertyTrue`,
    description: `${village.name} guide with labeled Redfin sale prices for the three months ending November 2026.`,
    canonical: url,
    active: "overview",
    base,
    place: village.name,
    schema: { "@context": "https://schema.org", "@graph": [
      { "@type": "WebPage", name: village.name, url },
      { "@type": "Place", name: `${village.name}, Irvine`, containedInPlace: { "@type": "City", name: "Irvine" } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Irvine", item: "https://propertytrue.com/irvine" },
        { "@type": "ListItem", position: 2, name: village.name, item: url },
      ] },
      faqSchema(faqs, url),
    ] },
    main,
  }));
  for (const [slug, title, form] of [
    ["home-value", "Instant home value", homeValueForm(village.slug)],
    ["equity-report", "Monthly equity report", equityForm(village.slug)],
    ["off-market", "Off-market buyer request", offMarketForm()],
  ]) {
    const toolUrl = `${url}/tools/${slug}`;
    write(`sites/irvine-path/${village.slug}/tools/${slug}/index.html`, chrome({
      title: `${title} | ${village.name}`,
      description: `${title} for ${village.name}. Informational only.`,
      canonical: toolUrl,
      active: slug === "home-value" ? "value" : slug === "equity-report" ? "equity" : "off",
      base,
      place: village.name,
      schema: { "@context": "https://schema.org", "@type": "WebPage", name: title, url: toolUrl },
      main: `<section class="cm-section" data-section="${esc(title)}"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">${esc(village.name)} tools</div><h1>${esc(title)}</h1>${form}<p class="cm-fine">Automated figures, when shown, are not an appraisal. Justin Nassie is not presented here as a licensed agent.</p></div></section>`,
    }));
  }
}

for (const village of IRVINE_VILLAGES) {
  if (LIVE_IRVINE.has(village.slug)) writeVillage(village);
}

console.log("Wrote Irvine hub and tools.");
