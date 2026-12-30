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

const LIVE_IRVINE = new Set();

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

function chrome({ title, description, canonical, active, main, schema }) {
  const tools = {
    overview: "/irvine",
    qa: "/irvine#qa",
    value: "/irvine/tools/home-value",
    equity: "/irvine/tools/equity-report",
    off: "/irvine/tools/off-market",
    alerts: "/irvine#alerts",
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
  <link rel="stylesheet" href="/costamesa/costamesa.css?v=cm-22" />
</head>
<body data-site="irvine">
  <a class="cm-skip" href="#main">Skip to content</a>
  <header class="cm-header">
    <div class="cm-wrap cm-header-row">
      <a class="cm-brand" href="/irvine" aria-label="PropertyTrue Irvine">
        <span class="cm-wordmark">PROPERTY<span class="true">TRUE</span></span>
        <span class="cm-brand-sub">Irvine</span>
      </a>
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
      <p class="cm-here-crumb"><strong>Irvine</strong></p>
      <p class="cm-here-section" data-here-section data-here-place="Irvine">Overview</p>
    </div>
  </div>
  <div id="cmDrawer" class="cm-drawer">
    <div class="cm-drawer-top">
      <a class="cm-brand" href="/irvine"><span class="cm-wordmark">PROPERTY<span class="true">TRUE</span></span><span class="cm-brand-sub">Irvine</span></a>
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
  <footer class="cm-footer">
    <div class="cm-wrap">
      <div class="cm-footer-grid">
        <div>
          <div class="cm-wordmark" style="color:#fff">PROPERTY<span class="true">TRUE</span></div>
          <p>Irvine village guides from PropertyTrue. Notes by Justin Nassie. Informational only. Not a brokerage listing service.</p>
        </div>
        <div>
          <h2>Villages</h2>
          <ul>
            ${IRVINE_VILLAGES.map((village) => {
              const href = villageHref(village.slug);
              return href ? `<li><a href="${href}">${esc(village.name)}</a></li>` : `<li>${esc(village.name)}, coming soon</li>`;
            }).join("\n            ")}
          </ul>
        </div>
        <div>
          <h2>Markets</h2>
          <ul>
            <li><a href="/costamesa">Costa Mesa</a></li>
            <li>Newport Beach, coming soon</li>
            <li><a href="https://propertytrue.com/">Investor site</a></li>
            <li><a href="https://propertytrue.com/privacy.html">Privacy</a></li>
          </ul>
        </div>
        ${contactCard("Irvine")}
      </div>
      <div class="cm-footer-bottom">
        <div class="cm-footer-legal">
          <p>Market figures come from public sources and are dated on each page. They are deemed reliable but not guaranteed. Verify independently.</p>
          <p>Not intended to solicit properties currently listed with another broker.</p>
          <p><a href="https://propertytrue.com/privacy.html">Privacy</a> · <a href="https://propertytrue.com/privacy.html#do-not-sell">Do Not Sell or Share My Personal Information</a> · <a href="https://propertytrue.com/accessibility.html">Accessibility</a></p>
          <p>© <span id="year"></span> PropertyTrue. Informational only.</p>
        </div>
        <div class="cm-eho">
          <img class="cm-eho-logo" src="/costamesa/assets/equal-housing-opportunity.svg" alt="Equal Housing Opportunity" width="36" height="36" />
          <span>Equal Housing Opportunity</span>
        </div>
      </div>
    </div>
  </footer>
  <div class="cm-mobile-cta">
    <a class="cm-cta-primary" href="/irvine/tools/home-value">Home value</a>
    <a class="cm-cta-secondary" href="/irvine#alerts">Listing alerts</a>
  </div>
  <script src="/costamesa/costamesa.js?v=cm-22"></script>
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
  { q: "What is the Irvine hub?", a: "It is the PropertyTrue overview of Irvine and seven village guides: Woodbridge, Northwood, Turtle Rock, University Park, Great Park, Portola Springs, and Quail Hill. Village guides open after this hub." },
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
  return `<form class="cm-form" data-cm-form action="https://formsubmit.co/ajax/justin@brandastic.com" method="POST">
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
      <div><label>Village</label><input name="neighborhood" value="Irvine" /></div>
      <div><label>Price range</label><select name="price_range"><option>Under $1,200,000</option><option>$1,200,000–$1,600,000</option><option>$1,600,000–$2,200,000</option><option>$2,200,000–$3,000,000</option><option>$3,000,000+</option></select></div>
      <div><label>Beds</label><select name="beds"><option>Any</option><option>2+</option><option>3+</option><option>4+</option></select></div>
    </div>
    <button class="cm-btn" type="submit" style="margin-top:1rem;">Send request</button>
    <p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>
    <p class="cm-form-msg ok hidden" data-cm-success>Received. We will follow up by email.</p>
    <p class="cm-form-msg err hidden" data-cm-error>Something went wrong. Email justin@brandastic.com.</p>
  </form>`;
}

function villageOptions() {
  const options = [
    ["irvine", "Irvine, village not sure"],
    ...IRVINE_VILLAGES.map((village) => [village.slug, village.name]),
  ];
  return options.map(([value, label]) => `<option value="${value}"${value === "irvine" ? " selected" : ""}>${label}</option>`).join("");
}

function consent() {
  return `<p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>`;
}

function homeValueForm() {
  return `<form class="cm-form" data-tool="home-value" novalidate>
    <h3>See what your Irvine home is worth</h3>
    <p class="cm-fine">Enter the home first. Contact details unlock the automated range. Automated estimate, not an appraisal or broker price opinion. A local expert can give a full market analysis.</p>
    <div data-step="1">
      <div class="cm-form-grid two">
        <div style="grid-column:1/-1"><label>Street address *</label><input required name="address" autocomplete="street-address" /></div>
        <div><label>Village *</label><select required name="neighborhood">${villageOptions()}</select></div>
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

function equityForm() {
  return `<form class="cm-form" data-tool="equity-report" novalidate>
    <h3>Free monthly home equity report</h3>
    <p class="cm-fine">Save the home details and purchase price. The report compares a labeled automated estimate with the purchase price. It is not an appraisal.</p>
    <div class="cm-form-grid two">
      <div style="grid-column:1/-1"><label>Street address *</label><input required name="address" autocomplete="street-address" /></div>
      <div><label>Village *</label><select required name="neighborhood">${villageOptions()}</select></div>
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
    <fieldset class="cm-checks"><legend>Villages</legend>${IRVINE_VILLAGES.map((village) => `<label><input type="checkbox" name="neighborhoods" value="${village.slug}" /> ${esc(village.name)}</label>`).join("")}</fieldset>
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
    <section class="cm-section cm-section-soft" id="siblings" data-section="Markets"><div class="cm-wrap"><div class="cm-kicker">Nearby markets</div><h2>Sibling markets</h2><div class="cm-related"><a href="/costamesa">Costa Mesa</a><span>Newport Beach, coming soon</span></div></div></section>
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

console.log("Wrote Irvine hub and tools.");
