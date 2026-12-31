#!/usr/bin/env node
/**
 * Generate Rancho Santa Margarita market pages.
 * Run: node scripts/build-markets.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { RANCHO_SANTA_MARGARITA_CITY, RANCHO_SANTA_MARGARITA_AREAS } from "../markets/rancho-santa-margarita.mjs";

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

function priceText(area) {
  return area.medianLabel || money(area.median);
}

function ppsfText(area) {
  return area.ppsfLabel || (area.ppsf ? money(area.ppsf) : "Not published");
}

const LIVE_RANCHO_SANTA_MARGARITA = new Set();

function areaHref(slug) {
  return LIVE_RANCHO_SANTA_MARGARITA.has(slug) ? `/ranchosantamargarita/${slug}` : null;
}

function hoodMenu() {
  if (!RANCHO_SANTA_MARGARITA_AREAS.length) return `<span class="cm-soon">City overview only<small>No area guide is open</small></span>`;
  return RANCHO_SANTA_MARGARITA_AREAS.map((area) => {
    const href = areaHref(area.slug);
    return href
      ? `<a href="${href}">${esc(area.name)}</a>`
      : `<span class="cm-soon">${esc(area.name)}<small>Coming soon</small></span>`;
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

function chrome({ title, description, canonical, active, main, schema, base = "/ranchosantamargarita", place = "Rancho Santa Margarita", section = "Overview" }) {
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
  <meta property="og:image" content="https://propertytrue.com/costamesa/assets/heroes/ranchosantamargarita-hub-day.jpg" />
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
<body data-site="ranchosantamargarita">
  <a class="cm-skip" href="#main">Skip to content</a>
  <header class="cm-header">
    <div class="cm-wrap cm-header-row">
      <div class="cm-brand">
        <a class="cm-brand-logo" href="/" aria-label="PropertyTrue"><img src="/assets/PropertyTrue-Logo-Light.svg" alt="PropertyTrue" width="156" height="17" /></a>
        <a class="cm-brand-sub" href="/ranchosantamargarita">Rancho Santa Margarita</a>
        <span class="cm-audience">For Homeowners</span>
      </div>
      <nav class="cm-nav" aria-label="Rancho Santa Margarita">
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
        <a class="cm-brand-sub" href="/ranchosantamargarita">Rancho Santa Margarita</a>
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
  { q: "What is the Rancho Santa Margarita hub?", a: "It is the PropertyTrue market section for Rancho Santa Margarita, with the city overview and the Rancho Santa Margarita lead tools." },
  { q: "Which Rancho Santa Margarita areas are covered?", a: "This hub covers the city. Redfin neighborhood pages checked Dec. 30, 2026, including Dove Canyon, Wagon Wheel, Trabuco Highlands, and Rancho Santa Margarita Central, did not publish a clean November 2026 sale-price check with a usable sale count, so no neighborhood guide is open." },
  { q: "What was Rancho Santa Margarita’s median sale price?", a: `Redfin’s Rancho Santa Margarita housing market page, checked Dec. 30, 2026, lists a median sale price of ${money(RANCHO_SANTA_MARGARITA_CITY.median)} for all home types over the three months ending November 2026, ${RANCHO_SANTA_MARGARITA_CITY.yoy} from a year earlier. Median price per square foot was $626.` },
  { q: "Are these prices live MLS listings?", a: "No. They are dated median sale prices. They are not a live MLS feed and not a price for any one home." },
  { q: "Why is no neighborhood listed?", a: "A neighborhood guide needs a clean November 2026 Redfin source check and a usable sale count. Dove Canyon showed 5 homes sold in November 2026, and recent sales on that page include Robinson Ranch addresses. Wagon Wheel showed 2 homes sold. Trabuco Highlands and Rancho Santa Margarita Central did not show a November 2026 window." },
  { q: "Are Mission Viejo and Lake Forest part of this guide?", a: "No. Mission Viejo and Lake Forest are separate cities. This hub covers Rancho Santa Margarita." },
  { q: "Is Justin Nassie presented as a licensed agent?", a: "No. This site does not present him as a licensed agent or Realtor and does not publish a DRE number." },
  { q: "How do I get a home-value estimate?", a: "Use the instant home value tool. It is an automated estimate, not an appraisal." },
  { q: "Where is Rancho Santa Margarita?", a: "Rancho Santa Margarita is an Orange County city. This guide does not publish one drive time." },
  { q: "Are the area guides open?", a: "No neighborhood guide is open from this hub. The city overview and the lead tools are open." },
];

function marketTable() {
  const rows = RANCHO_SANTA_MARGARITA_AREAS.map((area) => {
    const href = areaHref(area.slug);
    const name = href ? `<a href="${href}">${esc(area.name)}</a>` : esc(area.name);
    const median = priceText(area);
    return `<tr><td>${name}</td><td>${median}</td><td>${ppsfText(area)}</td><td>${esc(area.yoy)}</td><td>${esc(area.housing)}</td></tr>`;
  }).join("");
  return `<div class="cm-table-wrap"><table><thead><tr><th>Area</th><th>Median sale price</th><th>Median price per sq ft</th><th>Change vs. a year earlier</th><th>Primary housing</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="cm-fine">Sources checked Dec. 30, 2026. Each area figure is a Redfin median for all home types over the three months ending November 2026. Each row’s label is on the area guide. Not live MLS data.</p>`;
}

function areaCards() {
  return RANCHO_SANTA_MARGARITA_AREAS.map((area) => {
    const href = areaHref(area.slug);
    const inner = `<div class="cm-hood-body"><h3>${esc(area.name)}</h3><p>${esc(area.blurb)}</p><p class="cm-hood-meta">${esc(area.priceLabel)}: ${priceText(area)}</p>${href ? "" : "<p class=\"cm-fine\">Area guide coming soon.</p>"}</div>`;
    return href
      ? `<a class="cm-hood-card" href="${href}">${inner}</a>`
      : `<article class="cm-hood-card">${inner}</article>`;
  }).join("");
}

function alertForm() {
  return `<form class="cm-form" data-cm-form action="/api/lead" method="POST">
    <input type="hidden" name="_subject" value="PropertyTrue Rancho Santa Margarita — listing alert" />
    <input type="hidden" name="_template" value="table" />
    <input type="hidden" name="_captcha" value="false" />
    <input type="hidden" name="form_type" value="listing_alert" />
    <input type="text" name="_honey" class="hidden" tabindex="-1" autocomplete="off" />
    <h3>Get new listings in Rancho Santa Margarita</h3>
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
      <div><label>Price range</label><select name="price_range"><option>Under $800,000</option><option>$800,000–$1,100,000</option><option>$1,100,000–$1,500,000</option><option>$1,500,000–$2,000,000</option><option>$2,000,000+</option></select></div>
      <div><label>Beds</label><select name="beds"><option>Any</option><option>2+</option><option>3+</option><option>4+</option></select></div>
    </div>
    <button class="cm-btn" type="submit" style="margin-top:1rem;">Send request</button>
    <p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>
    <p class="cm-form-msg ok hidden" data-cm-success>Received. We will follow up by email.</p>
    <p class="cm-form-msg err hidden" data-cm-error>Something went wrong. Email justin@brandastic.com.</p>
  </form>`;
}

function areaOptions(selected = "ranchosantamargarita") {
  const options = [
    ["ranchosantamargarita", "Rancho Santa Margarita, area not sure"],
    ...RANCHO_SANTA_MARGARITA_AREAS.map((area) => [area.slug, area.name]),
  ];
  return options.map(([value, label]) => `<option value="${value}"${value === selected ? " selected" : ""}>${label}</option>`).join("");
}

function consent() {
  return `<p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>`;
}

function homeValueForm(selected = "ranchosantamargarita") {
  return `<form class="cm-form" data-tool="home-value" novalidate>
    <h3>See what your Rancho Santa Margarita home is worth</h3>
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

function equityForm(selected = "ranchosantamargarita") {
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
    <p class="cm-fine">Tell us what you want in Rancho Santa Margarita. This is a request, not a listing and not a promise that a home is available.</p>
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
          <source srcset="/costamesa/assets/heroes/ranchosantamargarita-hub-day.webp" type="image/webp" />
          <img class="cm-hero-layer cm-hero-day" src="/costamesa/assets/heroes/ranchosantamargarita-hub-day.jpg" alt="Rancho Santa Margarita hillside street and nearby lake in daylight" width="1600" height="900" />
        </picture>
        <picture>
          <source srcset="/costamesa/assets/heroes/ranchosantamargarita-hub-night.webp" type="image/webp" />
          <img class="cm-hero-layer cm-hero-night" src="/costamesa/assets/heroes/ranchosantamargarita-hub-night.jpg" alt="Rancho Santa Margarita hillside street after dark" width="1600" height="900" />
        </picture>
        <div class="cm-hero-shade"></div>
        <div class="cm-wrap cm-hero-copy">
          <div class="cm-kicker">Rancho Santa Margarita, California</div>
          <h1>Rancho Santa Margarita</h1>
          <p class="cm-lead">A city overview, a labeled city sale-price median, and the Rancho Santa Margarita lead tools.</p>
          <div class="cm-hero-actions">
            <a class="cm-btn cm-hero-primary" href="/ranchosantamargarita/tools/home-value">See what your home is worth</a>
            <a class="cm-btn cm-hero-secondary" href="#alerts">Get new listings</a>
          </div>
          <p class="cm-hero-scroll-hint">Scroll to move from day to night</p>
        </div>
      </div>
    </section>
    <section class="cm-section" id="alerts" data-section="Listing alerts"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Listing alerts</div><h2>New-listing alerts</h2><p class="cm-lead">Tell us the Rancho Santa Margarita area you want to watch. Live MLS search is not on this site yet.</p>${alertForm()}</div></section>
    <section class="cm-section cm-section-soft" id="overview" data-section="Overview"><div class="cm-wrap cm-prose"><div class="cm-kicker">City overview</div><h2>Rancho Santa Margarita at a glance</h2><p>Rancho Santa Margarita is an Orange County city. This hub covers the city. Redfin neighborhood pages checked Dec. 30, 2026, including Dove Canyon, Wagon Wheel, Trabuco Highlands, and Rancho Santa Margarita Central, did not publish a clean November 2026 sale-price check with a usable sale count, so no neighborhood guide is open. Mission Viejo and Lake Forest are separate cities.</p><p>Redfin’s Rancho Santa Margarita page, checked Dec. 30, 2026, lists a median sale price of ${money(RANCHO_SANTA_MARGARITA_CITY.median)} for all home types over the three months ending November 2026, ${RANCHO_SANTA_MARGARITA_CITY.yoy} from a year earlier. Median price per square foot was $626. Homes sold in a median of ${RANCHO_SANTA_MARGARITA_CITY.dom} days. ${RANCHO_SANTA_MARGARITA_CITY.soldNovember} homes sold in November 2026. Sale-to-list was ${RANCHO_SANTA_MARGARITA_CITY.saleToList}.</p><p>Source: <a href="https://www.redfin.com/city/15422/CA/Rancho-Santa-Margarita/housing-market">Redfin Rancho Santa Margarita housing market</a>.</p></div></section>
    <section class="cm-section cm-section-soft" id="market" data-section="Market"><div class="cm-wrap"><div class="cm-kicker">Market snapshot</div><h2>Rancho Santa Margarita city figures</h2><p>The labeled city median is in the overview. No neighborhood row is published, because no Redfin neighborhood page had a clean November 2026 source check.</p></div></section>
    <section class="cm-section" id="submarkets" data-section="Submarkets"><div class="cm-wrap"><div class="cm-kicker">Areas</div><h2>Rancho Santa Margarita submarkets</h2><p>No neighborhood guide is open. The city overview and the lead tools are on this hub.</p></div></section>
    <section class="cm-section cm-section-soft" id="siblings" data-section="Markets"><div class="cm-wrap"><div class="cm-kicker">Nearby markets</div><h2>Sibling markets</h2><div class="cm-related"><a href="/missionviejo">Mission Viejo</a><a href="/lakeforest">Lake Forest</a><a href="/alisoviejo">Aliso Viejo</a></div></div></section>
    <section class="cm-section cm-section-soft" id="qa" data-section="Q&amp;A"><div class="cm-wrap"><h2>Rancho Santa Margarita questions</h2>${faqHtml(hubFaqs)}</div></section>
    <section class="cm-section" id="tools" data-section="Tools"><div class="cm-wrap"><div class="cm-kicker">Tools</div><h2>Rancho Santa Margarita lead tools</h2><div class="cm-related"><a href="/ranchosantamargarita/tools/home-value">Instant home value</a><a href="/ranchosantamargarita/tools/equity-report">Monthly equity report</a><a href="/ranchosantamargarita/tools/off-market">Off-market buyer request</a></div></div></section>
`;

write(
  "sites/ranchosantamargarita-path/index.html",
  chrome({
    title: "Rancho Santa Margarita Market Guide | PropertyTrue",
    description: "Rancho Santa Margarita overview, labeled Redfin city sale price for the three months ending November 2026, and Rancho Santa Margarita lead tools.",
    canonical: "https://propertytrue.com/ranchosantamargarita",
    active: "overview",
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebPage", name: "Rancho Santa Margarita", url: "https://propertytrue.com/ranchosantamargarita" },
        { "@type": "Place", name: "Rancho Santa Margarita", containedInPlace: { "@type": "AdministrativeArea", name: "Orange County, California" } },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Rancho Santa Margarita", item: "https://propertytrue.com/ranchosantamargarita" }] },
        faqSchema(hubFaqs, "https://propertytrue.com/ranchosantamargarita"),
      ],
    },
    main: hubMain,
  }),
);

function toolPage(slug, title, form) {
  const url = `https://propertytrue.com/ranchosantamargarita/tools/${slug}`;
  write(
    `sites/ranchosantamargarita-path/tools/${slug}/index.html`,
    chrome({
      title: `${title} | Rancho Santa Margarita`,
      description: `${title} for Rancho Santa Margarita. Informational only.`,
      canonical: url,
      active: slug === "home-value" ? "value" : slug === "equity-report" ? "equity" : "off",
      schema: { "@context": "https://schema.org", "@type": "WebPage", name: title, url },
      main: `<section class="cm-section" data-section="${esc(title)}"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Rancho Santa Margarita tools</div><h1>${esc(title)}</h1>${form}<p class="cm-fine">Automated figures, when shown, are not an appraisal. Justin Nassie is not presented here as a licensed agent.</p></div></section>`,
    }),
  );
}

toolPage("home-value", "Instant home value", homeValueForm());
toolPage("equity-report", "Monthly equity report", equityForm());
toolPage("off-market", "Off-market buyer request", offMarketForm());

write(
  "agent-md/ranchosantamargarita.md",
  `# Rancho Santa Margarita\n\nPropertyTrue Rancho Santa Margarita market hub. City overview. No neighborhood guide is open. Redfin median sale price for Rancho Santa Margarita, all home types, three months ending November 2026: ${money(RANCHO_SANTA_MARGARITA_CITY.median)}.\n`,
);

function areaFaqs(area) {
  const price = priceText(area);
  const ppsf = ppsfText(area);
  return [
    { q: `What is ${area.name}?`, a: `${area.blurb} ${area.facts[0]}` },
    { q: `What homes are typical in ${area.name}?`, a: `${area.housing}. ${area.facts[1]}` },
    { q: `What was the ${area.name} median sale price?`, a: `${area.priceLabel}: ${price}. Year-over-year change: ${area.yoy}.` },
    { q: `What was the ${area.name} price per square foot?`, a: `${area.priceLabel}. Price per square foot: ${ppsf}.` },
    { q: `How many ${area.name} homes sold?`, a: `${area.soldNote} A small count can move the median.` },
    { q: `How long did ${area.name} homes take to sell?`, a: area.dom === "Not published" ? `The labeled source did not publish a median days-on-market figure for ${area.name}.` : `The labeled source lists a median of ${area.dom} days on market for ${area.name}.` },
    { q: `Is the ${area.name} figure a live listing price?`, a: "No. It is a dated median sale price. It is not a live MLS feed and not a price for one home." },
    { q: `How does ${area.name} compare with Rancho Santa Margarita overall?`, a: `Rancho Santa Margarita’s Redfin median sale price was ${money(RANCHO_SANTA_MARGARITA_CITY.median)} for the three months ending November 2026. ${area.name} is labeled separately: ${area.priceLabel}.` },
    { q: `Are the homes on this page for sale?`, a: "No. The homes shown are labeled samples. They are not MLS listings and not claims that a specific home is available." },
    { q: "Which school serves a home here?", a: "An area name does not assign a school. Confirm the attendance area with the school district for the specific address." },
    { q: "Is Justin Nassie presented as a licensed agent?", a: "No. This site does not present him as a licensed agent or Realtor and does not publish a DRE number." },
    { q: `How do I estimate a ${area.name} home value?`, a: "Use the instant home value tool. It is an automated estimate, not an appraisal." },
    { q: "What is the monthly equity report?", a: "It compares a labeled automated estimate with the purchase price you enter. It is not an appraisal." },
    { q: "What is the off-market request?", a: "It is a buyer request. It is not a listing and not a promise that a home is available." },
    { q: "How do listing alerts work?", a: "The form records the area you want to watch. Live MLS search is not on this site yet." },
    { q: `Where is ${area.name} in Rancho Santa Margarita?`, a: area.facts[0] },
    { q: `What should I check before buying in ${area.name}?`, a: `${area.facts[2]} Also confirm HOA dues, special taxes, and insurance for the specific address.` },
    { q: "Do area medians include condos?", a: "The labeled figures on this page cover the home types in that source. They are not a detached-home-only price." },
    { q: "Why can the year-over-year change look large?", a: "Area medians move when the mix of homes that sold changes, especially when the monthly sale count is small." },
    { q: "Is this an appraisal?", a: "No. Market figures and automated estimates on this site are not appraisals or broker price opinions." },
    { q: "Can I rely on these figures without checking?", a: "No. Figures are deemed reliable but not guaranteed. Verify independently before acting." },
    { q: `Does ${area.name} have an HOA?`, a: "Many Rancho Santa Margarita areas have association dues. Confirm the current dues, rules, and any special tax for the specific home." },
    { q: "Are short-term rentals allowed?", a: "Do not assume a rental rule from the area name. Check the city rules and any HOA rules for the address." },
    { q: "What does Equal Housing Opportunity mean here?", a: "PropertyTrue presents these guides as informational pages and supports equal housing opportunity. The pages are not a brokerage listing service." },
    { q: `How do I reach PropertyTrue about ${area.name}?`, a: "Email justin@brandastic.com or call (949) 892-8944. This site does not present Justin Nassie as a licensed agent." },
    { q: `Where is the ${area.name} source for prices?`, a: area.priceLabel },
  ];
}

function sampleHomes(area) {
  const samples = [
    ["Sample A", Math.round(area.median * 0.92), 3, 2, 1500],
    ["Sample B", area.median, 4, 3, 1900],
    ["Sample C", Math.round(area.median * 1.12), 4, 3, 2300],
  ];
  return samples.map(([label, price, beds, baths, sqft]) => `<article class="cm-listing"><p class="cm-kicker">Sample home, not a listing</p><h3>${label}</h3><p>Sample price, not a sale: ${money(price)}</p><p>${beds} beds · ${baths} baths · ${sqft.toLocaleString("en-US")} sq ft, sample figures</p><p>${esc(area.name)}, Rancho Santa Margarita</p></article>`).join("");
}

function writeArea(area) {
  const base = `/ranchosantamargarita/${area.slug}`;
  const url = `https://propertytrue.com${base}`;
  const faqs = areaFaqs(area);
  const hero = area.slug;
  const main = `
    <section class="cm-hero-scroll" data-day-night-hero>
      <div class="cm-hero-sticky">
        <picture><source srcset="/costamesa/assets/heroes/${hero}-day.webp" type="image/webp" /><img class="cm-hero-layer cm-hero-day" src="/costamesa/assets/heroes/${hero}-day.jpg" alt="${esc(area.name)} sample home in daylight" width="1600" height="900" /></picture>
        <picture><source srcset="/costamesa/assets/heroes/${hero}-night.webp" type="image/webp" /><img class="cm-hero-layer cm-hero-night" src="/costamesa/assets/heroes/${hero}-night.jpg" alt="${esc(area.name)} sample home after dark" width="1600" height="900" /></picture>
        <div class="cm-hero-shade"></div>
        <div class="cm-wrap cm-hero-copy">
          <div class="cm-kicker">${esc(area.name)}, Rancho Santa Margarita</div>
          <h1>${esc(area.name)}</h1>
          <p class="cm-lead">${esc(area.blurb)}</p>
          <div class="cm-hero-actions">
            <a class="cm-btn cm-hero-primary" href="${base}/tools/home-value">See what your home is worth</a>
            <a class="cm-btn cm-hero-secondary" href="#alerts">Get new listings</a>
          </div>
          <p class="cm-hero-scroll-hint">Scroll to move from day to night</p>
        </div>
      </div>
    </section>
    <section class="cm-section" id="alerts" data-section="Listing alerts"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Listing alerts</div><h2>New-listing alerts</h2>${alertForm()}</div></section>
    <section class="cm-section cm-section-soft" id="overview" data-section="Overview"><div class="cm-wrap cm-prose"><div class="cm-kicker">Area guide</div><h2>${esc(area.name)} at a glance</h2>${area.facts.map((fact) => `<p>${esc(fact)}</p>`).join("")}<p>Price source: ${esc(area.priceLabel)}. Checked Dec. 30, 2026.</p></div></section>
    <section class="cm-section" id="market" data-section="Market"><div class="cm-wrap"><div class="cm-kicker">Market snapshot</div><h2>${esc(area.name)} sales</h2><div class="cm-table-wrap"><table><thead><tr><th>Figure</th><th>Value</th><th>Label</th></tr></thead><tbody><tr><td>Median sale price</td><td>${priceText(area)}</td><td>${esc(area.priceLabel)}</td></tr><tr><td>Median price per sq ft</td><td>${ppsfText(area)}</td><td>${esc(area.priceLabel)}</td></tr><tr><td>Change vs. a year earlier</td><td>${esc(area.yoy)}</td><td>Median sale price</td></tr><tr><td>Homes sold</td><td>${area.sold}</td><td>${esc(area.soldNote)}</td></tr><tr><td>Median days on market</td><td>${area.dom}</td><td>Labeled source</td></tr></tbody></table></div><p class="cm-fine">Checked Dec. 30, 2026. Not live MLS data.</p></div></section>
    <section class="cm-section cm-section-soft" id="homes" data-section="Sample homes"><div class="cm-wrap"><div class="cm-kicker">Samples only</div><h2>Sample homes</h2><p class="cm-lead">These are labeled samples for illustration. They are not listings and not recent sales.</p><div class="cm-homes">${sampleHomes(area)}</div></div></section>
    <section class="cm-section" id="tools" data-section="Tools"><div class="cm-wrap"><div class="cm-kicker">Tools</div><h2>${esc(area.name)} lead tools</h2><div class="cm-related"><a href="${base}/tools/home-value">Instant home value</a><a href="${base}/tools/equity-report">Monthly equity report</a><a href="${base}/tools/off-market">Off-market buyer request</a></div></div></section>
    <section class="cm-section cm-section-soft" id="qa" data-section="Q&amp;A"><div class="cm-wrap"><h2>${esc(area.name)} questions</h2>${faqHtml(faqs)}</div></section>
  `;
  write(`sites/ranchosantamargarita-path/${area.slug}/index.html`, chrome({
    title: `${area.name}, Rancho Santa Margarita | PropertyTrue`,
    description: `${area.name} guide with a labeled sale-price median and ${area.name} lead tools.`,
    canonical: url,
    active: "overview",
    base,
    place: area.name,
    schema: { "@context": "https://schema.org", "@graph": [
      { "@type": "WebPage", name: area.name, url },
      { "@type": "Place", name: `${area.name}, Rancho Santa Margarita`, containedInPlace: { "@type": "City", name: "Rancho Santa Margarita" } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Rancho Santa Margarita", item: "https://propertytrue.com/ranchosantamargarita" },
        { "@type": "ListItem", position: 2, name: area.name, item: url },
      ] },
      faqSchema(faqs, url),
    ] },
    main,
  }));
  for (const [slug, title, form] of [
    ["home-value", "Instant home value", homeValueForm(area.slug)],
    ["equity-report", "Monthly equity report", equityForm(area.slug)],
    ["off-market", "Off-market buyer request", offMarketForm()],
  ]) {
    const toolUrl = `${url}/tools/${slug}`;
    write(`sites/ranchosantamargarita-path/${area.slug}/tools/${slug}/index.html`, chrome({
      title: `${title} | ${area.name}`,
      description: `${title} for ${area.name}. Informational only.`,
      canonical: toolUrl,
      active: slug === "home-value" ? "value" : slug === "equity-report" ? "equity" : "off",
      base,
      place: area.name,
      schema: { "@context": "https://schema.org", "@type": "WebPage", name: title, url: toolUrl },
      main: `<section class="cm-section" data-section="${esc(title)}"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">${esc(area.name)} tools</div><h1>${esc(title)}</h1>${form}<p class="cm-fine">Automated figures, when shown, are not an appraisal. Justin Nassie is not presented here as a licensed agent.</p></div></section>`,
    }));
  }
}

for (const area of RANCHO_SANTA_MARGARITA_AREAS) {
  if (LIVE_RANCHO_SANTA_MARGARITA.has(area.slug)) writeArea(area);
}

console.log("Wrote Rancho Santa Margarita hub and tools.");
