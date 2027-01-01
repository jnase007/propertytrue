#!/usr/bin/env node
/**
 * Generate the Costa Mesa hub and six neighborhood sites.
 * Run: node scripts/build-costamesa.mjs
 */
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NEIGHBORHOODS } from "../costamesa/data/neighborhoods.mjs";
import { MESA_VERDE_FAQS, MESA_VERDE_SECTIONS, MESA_VERDE_SEO } from "../costamesa/data/mesaverde-guide.mjs";
import { SUBMARKET_GUIDES } from "../costamesa/data/submarket-guides.mjs";
import { POCKETS } from "../costamesa/data/pockets.mjs";
import { GUIDES } from "../costamesa/data/guides.mjs";
import { entityJsonLdScript } from "../lib/entity-jsonld.mjs";
import { marketReportJsonLdScript, marketReportSectionHtml } from "../lib/market-report.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const updates = JSON.parse(readFileSync(join(ROOT, "costamesa/data/updates.json"), "utf8"));
const costaMesaMarketReport = JSON.parse(readFileSync(join(ROOT, "data/market-reports/costa-mesa.json"), "utf8"));

const SITES = {
  re: {
    id: "re",
    host: "re.propertytrue.com",
    origin: "https://re.propertytrue.com",
    name: "Costa Mesa",
    lockup: "Costa Mesa",
    hero: "hub",
  },
  eastside: {
    id: "eastside",
    host: "eastside.propertytrue.com",
    origin: "https://eastside.propertytrue.com",
    name: "Eastside Costa Mesa",
    lockup: "Eastside",
    hero: "eastside",
    neighborhoodSlug: "eastside",
  },
  mesaverde: {
    id: "mesaverde",
    host: "mesaverde.propertytrue.com",
    origin: "https://mesaverde.propertytrue.com",
    name: "Mesa Verde",
    lockup: "Mesa Verde",
    hero: "mesaverde",
    neighborhoodSlug: "mesa-verde",
  },
  westside: {
    id: "westside",
    host: "westside.propertytrue.com",
    origin: "https://westside.propertytrue.com",
    name: "Westside Costa Mesa",
    lockup: "Westside",
    hero: "westside",
    neighborhoodSlug: "westside",
  },
  southcoastmetro: {
    id: "southcoastmetro",
    host: "southcoastmetro.propertytrue.com",
    origin: "https://southcoastmetro.propertytrue.com",
    name: "South Coast Metro",
    lockup: "South Coast Metro",
    hero: "southcoast",
    neighborhoodSlug: "south-coast-metro",
  },
  sobeca: {
    id: "sobeca",
    host: "sobeca.propertytrue.com",
    origin: "https://sobeca.propertytrue.com",
    name: "Central Costa Mesa & SoBeCa",
    lockup: "SoBeCa",
    hero: "sobeca",
    neighborhoodSlug: "central-sobeca",
  },
  collegepark: {
    id: "collegepark",
    host: "collegepark.propertytrue.com",
    origin: "https://collegepark.propertytrue.com",
    name: "College Park & Mesa del Mar",
    lockup: "College Park",
    hero: "collegepark",
    neighborhoodSlug: "college-park-mesa-del-mar",
  },
};

const SITE_BY_NEIGHBORHOOD = Object.fromEntries(
  Object.values(SITES)
    .filter((site) => site.neighborhoodSlug)
    .map((site) => [site.neighborhoodSlug, site]),
);

const MARKET_ROWS = [
  ["Eastside", "https://eastside.propertytrue.com/", "~$2,350,000", "~$1,282", "Custom & renovated single-family"],
  ["Mesa Verde", "https://propertytrue.com/costamesa/mesa-verde", "~$1,999,900", "~$951", "Mid-century ranch single-family"],
  ["North Costa Mesa", "https://southcoastmetro.propertytrue.com/", "~$1,695,000", "~$705", "Condos, townhomes & tract homes"],
  ["Mesa del Mar", "https://collegepark.propertytrue.com/", "~$1,600,000", "~$881", "Single-family tract homes"],
  ["Westside", "https://westside.propertytrue.com/", "~$1,339,000", "~$762", "Mixed infill, townhomes & cottages"],
  ["Central / College Park", "https://collegepark.propertytrue.com/", "~$990,000–$999,900", "~$707–$736", "Single-family & townhomes"],
  ["SoBeCa", "https://sobeca.propertytrue.com/", "~$814,500", "~$691", "Condos & townhomes"],
];

const pagesBySite = {};

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function writeFile(rel, contents) {
  const full = join(ROOT, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, contents);
}

function record(site, path, html) {
  pagesBySite[site] ||= [];
  pagesBySite[site].push(path);
  const dir = path === "/" ? `sites/${site}` : `sites/${site}${path}`;
  writeFile(`${dir}/index.html`, html);
}

const LIVE_PATHS = {
  eastside: "/costamesa/eastside",
  mesaverde: "/costamesa/mesa-verde",
  westside: "/costamesa/westside",
  southcoastmetro: "/costamesa/south-coast-metro",
  sobeca: "/costamesa/sobeca",
  collegepark: "/costamesa/college-park",
};

const MAIN_ORIGIN = "https://propertytrue.com";
const LIVE_REPORT_PATHS = {
  eastside: new Set(["/"]),
  mesaverde: new Set(["/", "/bird-streets", "/inner-loop", "/outer-loop", "/state-streets"]),
  westside: new Set(["/"]),
  southcoastmetro: new Set(["/"]),
  sobeca: new Set(["/"]),
  collegepark: new Set(["/"]),
};

function isLiveReportPage(siteId, path) {
  return Boolean(LIVE_REPORT_PATHS[siteId]?.has(path));
}

function mainDomainUrl(siteId, path) {
  const prefix = LIVE_PATHS[siteId];
  if (!prefix) return null;
  return path === "/" ? `${MAIN_ORIGIN}${prefix}` : `${MAIN_ORIGIN}${prefix}${path}`;
}

function rewriteReportUrlsToMainDomain(html, site) {
  const origin = site.origin;
  let out = html.replaceAll(`${origin}/costamesa/`, `${MAIN_ORIGIN}/costamesa/`);
  const reportPaths = [...(LIVE_REPORT_PATHS[site.id] || [])]
    .filter((path) => path !== "/")
    .sort((a, b) => b.length - a.length);
  for (const path of reportPaths) {
    out = out.replaceAll(`${origin}${path}`, mainDomainUrl(site.id, path));
  }
  return out.replaceAll(`${origin}/`, mainDomainUrl(site.id, "/"));
}

const NEIGHBORHOOD_MENU = [
  { id: "eastside", label: "Eastside", href: LIVE_PATHS.eastside || null },
  { id: "mesaverde", label: "Mesa Verde", href: LIVE_PATHS.mesaverde },
  { id: "westside", label: "Westside", href: LIVE_PATHS.westside || null },
  { id: "southcoastmetro", label: "South Coast Metro", href: LIVE_PATHS.southcoastmetro || null },
  { id: "sobeca", label: "Central & SoBeCa", href: LIVE_PATHS.sobeca || null },
  { id: "collegepark", label: "College Park & Mesa del Mar", href: LIVE_PATHS.collegepark || null },
];

function livePathForSite(siteId) {
  return LIVE_PATHS[siteId] || null;
}

function neighborhoodItems(site) {
  return NEIGHBORHOOD_MENU.map((item) => {
    const current = item.id === site.id;
    if (!item.href) {
      return `<span class="cm-soon${current ? " is-active" : ""}"${current ? ' aria-current="page"' : ' aria-disabled="true"'}>${esc(item.label)} <small>Coming soon</small></span>`;
    }
    return `<a${current ? ' class="is-active" aria-current="page"' : ""} href="${item.href}">${esc(item.label)}</a>`;
  }).join("");
}

function contactCard() {
  return `<aside class="cm-contact-card">
          <picture>
            <source srcset="/assets/justin-nassie.webp" type="image/webp" />
            <img src="/assets/justin-nassie.jpg" alt="Justin Nassie" width="72" height="72" loading="lazy" />
          </picture>
          <div>
            <strong>Justin Nassie</strong>
            <span>PropertyTrue · Costa Mesa</span>
            <a href="mailto:justin@brandastic.com">justin@brandastic.com</a>
            <a href="tel:+19498928944">(949) 892-8944</a>
          </div>
        </aside>`;
}

function wayfinding(site) {
  const here = site.id === "re" ? "Costa Mesa" : site.lockup || site.name;
  const crumb = site.id === "re"
    ? `<strong>Costa Mesa</strong>`
    : `<a href="/costamesa">Costa Mesa</a><span aria-hidden="true">/</span><strong>${esc(here)}</strong>`;
  return `<div class="cm-here" data-here aria-label="You are here">
      <div class="cm-wrap cm-here-row">
        <p class="cm-here-crumb"><a class="cm-audience" href="/markets">For Homeowners</a>${crumb}</p>
        <p class="cm-here-section" data-here-section data-here-place="${esc(here)}">${esc(here)}</p>
      </div>
    </div>`;
}

function compactAlert(scope) {
  return `<form class="cm-form cm-form-compact" data-cm-form action="/api/lead" method="POST">
    <input type="hidden" name="_subject" value="PropertyTrue ${esc(scope)} — listing alert" />
    <input type="hidden" name="_template" value="table" />
    <input type="hidden" name="_captcha" value="false" />
    <input type="hidden" name="form_type" value="listing_alert" />
    <input type="text" name="_honey" class="hidden" tabindex="-1" autocomplete="off" />
    <h3>Get new listings</h3>
    <div class="cm-form-grid two">
      <div><label>Name *</label><input required name="name" autocomplete="name" /></div>
      <div><label>Email *</label><input required type="email" name="email" autocomplete="email" /></div>
    </div>
    <input type="hidden" name="neighborhood" value="${esc(scope)}" />
    <button class="cm-btn" type="submit">Send request</button>
    <p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>
    <p class="cm-form-msg ok hidden" data-cm-success>Received. We will follow up by email.</p>
    <p class="cm-form-msg err hidden" data-cm-error>Something went wrong. Email justin@brandastic.com.</p>
  </form>`;
}

function neighborhoodMenu(site) {
  return `<div class="cm-hoods">
          <button type="button" class="cm-hoods-btn" aria-expanded="false" aria-controls="cmHoodsMenu">Submarkets</button>
          <div id="cmHoodsMenu" class="cm-hoods-menu" hidden>${neighborhoodItems(site)}</div>
        </div>`;
}

function nav(site, active) {
  const items =
    site.id === "re"
      ? [
          ["/", "Costa Mesa"],
          ["/guides/market-report", "Market"],
          ["/news", "News"],
        ]
      : [
          ["/", "Guide"],
          ["/homes", "Homes"],
          ["/pockets", "Pockets"],
          ["/#qa", "Q&A"],
          ["/tools/home-value", "Home value"],
          ["/tools/equity-report", "Equity report"],
          ["/tools/off-market", "Off-market"],
          ["/news", "News"],
        ];
  return items
    .map(([href, label]) => `<a${active === href ? ' class="is-active"' : ""} href="${href}">${label}</a>`)
    .join("\n        ");
}

function siblingLinks(currentId) {
  return NEIGHBORHOOD_MENU.filter((item) => item.id !== currentId)
    .map((item) =>
      item.href
        ? `<a href="${item.href}">${esc(item.label)}</a>`
        : `<span class="cm-soon" aria-disabled="true">${esc(item.label)} coming soon</span>`,
    )
    .join("");
}

function chrome(site, { title, description, canonical, active, bodyClass, schema, main }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${site.origin}/costamesa/assets/heroes/${site.hero}-day.jpg" />
  <link rel="preload" as="image" href="/costamesa/assets/heroes/${site.hero}-day.webp" type="image/webp" />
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
<body class="${bodyClass || ""}" data-site="${site.id}">
  <a class="cm-skip" href="#main">Skip to content</a>
  <header class="cm-header">
    <div class="cm-wrap cm-header-row">
      <div class="cm-brand">
        <a class="cm-brand-logo" href="/" aria-label="PropertyTrue"><img src="/assets/PropertyTrue-Logo-Light.svg" alt="PropertyTrue" width="156" height="17" /></a>
        <a class="cm-brand-sub" href="/costamesa">Costa Mesa</a>
        <span class="cm-audience">For Homeowners</span>
      </div>
      <nav class="cm-nav" aria-label="${esc(site.name)}">
        ${neighborhoodMenu(site)}
        ${nav(site, active)}
        <a class="cm-btn" href="${site.id === "re" ? "/costamesa#alerts" : "/tools/listing-alerts"}">Listing alerts</a>
      </nav>
      <button id="cmMenuBtn" class="cm-menu-btn" aria-label="Open menu" aria-expanded="false"><span></span></button>
    </div>
  </header>
  ${wayfinding(site)}
  <div id="cmDrawer" class="cm-drawer">
    <div class="cm-drawer-top">
      <div class="cm-brand">
        <a class="cm-brand-logo" href="/" aria-label="PropertyTrue"><img src="/assets/PropertyTrue-Logo-Light.svg" alt="PropertyTrue" width="156" height="17" /></a>
        <a class="cm-brand-sub" href="/costamesa">Costa Mesa</a>
        <span class="cm-audience">For Homeowners</span>
      </div>
      <button id="cmDrawerClose" class="cm-drawer-close" aria-label="Close menu">×</button>
    </div>
    <details class="cm-hoods-mobile"><summary>Submarkets</summary><div class="cm-hoods-menu">${neighborhoodItems(site)}</div></details>
    ${nav(site, active)}
    <a href="${site.id === "re" ? "/costamesa#alerts" : "/tools/listing-alerts"}">Listing alerts</a>
  </div>
  <main id="main">${main}</main>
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
    <a class="cm-cta-primary" href="/tools/home-value">Home value</a>
    <a class="cm-cta-secondary" href="/tools/listing-alerts">Listing alerts</a>
  </div>
  <script src="/costamesa/address-autocomplete.js?v=addr-2" defer></script>
  <script src="/costamesa/costamesa.js?v=lead-3"></script>
</body>
</html>`;
}

function hero(site, kicker, title, lead) {
  const day = `/costamesa/assets/heroes/${site.hero}-day`;
  const night = `/costamesa/assets/heroes/${site.hero}-night`;
  const worthHref = site.id === "re" ? "/costamesa/mesa-verde/tools/home-value" : "#home-value";
  return `<section class="cm-hero-scroll" data-day-night-hero>
    <div class="cm-hero-sticky">
      <picture>
        <source srcset="${day}.webp" type="image/webp" />
        <img class="cm-hero-layer cm-hero-day" src="${day}.jpg" alt="${esc(site.name)} in daylight" width="1600" height="900" />
      </picture>
      <picture>
        <source srcset="${night}.webp" type="image/webp" />
        <img class="cm-hero-layer cm-hero-night" src="${night}.jpg" alt="${esc(site.name)} after dark" width="1600" height="900" />
      </picture>
      <div class="cm-hero-shade"></div>
      <div class="cm-wrap cm-hero-copy">
        <div class="cm-kicker">${esc(kicker)}</div>
        <h1>${esc(title)}</h1>
        <p class="cm-lead">${lead}</p>
        <div class="cm-hero-actions">
          <a class="cm-btn cm-hero-primary" href="${worthHref}">See what your home is worth</a>
          <a class="cm-btn cm-hero-secondary" href="#alerts">Get new listings</a>
        </div>
        <p class="cm-hero-scroll-hint">Scroll to move from day to night</p>
      </div>
    </div>
  </section>`;
}

function newsHtml(limit) {
  return updates.news.slice(0, limit).map((item) => `<article class="cm-news-item"><time datetime="${item.date}">${item.date}</time><h3>${esc(item.title)}</h3><p>${esc(item.summary)}</p><p class="cm-source">Source: <a href="${esc(item.url)}">${esc(item.source)}</a>, ${esc(item.date)}</p></article>`).join("");
}
function eventsHtml(limit) {
  return updates.events.slice(0, limit).map((item) => `<article class="cm-news-item"><span class="cm-event-when">${esc(item.start)}${item.end && item.end !== item.start ? " – " + esc(item.end) : ""}</span><h3>${esc(item.title)}</h3><p>${esc(item.summary)}</p><p>${esc(item.place)}</p><p class="cm-source">Source: <a href="${esc(item.url)}">${esc(item.source)}</a></p></article>`).join("");
}
function marketTable() {
  const rows = MARKET_ROWS.map(([name, href, price, ppsf, housing]) => {
    const pathByName = { Eastside: LIVE_PATHS.eastside, "Mesa Verde": LIVE_PATHS.mesaverde, Westside: LIVE_PATHS.westside, "North Costa Mesa": LIVE_PATHS.southcoastmetro, "Mesa del Mar": LIVE_PATHS.collegepark, "Central / College Park": LIVE_PATHS.collegepark, SoBeCa: LIVE_PATHS.sobeca };
    const label = pathByName[name] ? `<a href="${pathByName[name]}">${esc(name)}</a>` : esc(name);
    return `<tr><td>${label}</td><td>${esc(price)}</td><td>${esc(ppsf)}</td><td>${esc(housing)}</td></tr>`;
  }).join("");
  return `<div class="cm-table-wrap"><table><thead><tr><th>Submarket</th><th>Median list price, late 2026, approx.</th><th>Price/sq ft, late 2026, approx.</th><th>Primary housing</th></tr></thead><tbody>${rows}</tbody></table></div><p class="cm-fine">Source: Justin Nassie neighborhood research compiled Dec. 29, 2026. Approximate list-price benchmarks, not closed sales and not live MLS data.</p>`;
}
function faqHtml(faqs) {
  return `<div class="cm-faq">${faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${f.a}</p></details>`).join("")}</div>`;
}
function faqSchema(faqs, url) {
  return { "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: String(f.a).replace(/<[^>]+>/g, "") } })) };
}
function crumbs(items) {
  return { "@type": "BreadcrumbList", itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })) };
}

function formShell(subject, type, heading, note, fields) {
  return `<form class="cm-form" data-cm-form action="/api/lead" method="POST">
    <input type="hidden" name="_subject" value="${esc(subject)}" />
    <input type="hidden" name="_template" value="table" />
    <input type="hidden" name="_captcha" value="false" />
    <input type="hidden" name="form_type" value="${esc(type)}" />
    <input type="text" name="_honey" class="hidden" tabindex="-1" autocomplete="off" />
    <h3>${esc(heading)}</h3>
    <p class="cm-fine">${note}</p>
    <div class="cm-form-grid two">${fields}</div>
    <button class="cm-btn" type="submit" style="margin-top:1rem;">Send request</button>
    <p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>
    <p class="cm-form-msg ok hidden" data-cm-success>Received. We will follow up by email.</p>
    <p class="cm-form-msg err hidden" data-cm-error>Something went wrong. Email justin@brandastic.com.</p>
  </form>`;
}

function neighborhoodOptions(selected) {
  const options = [
    ["eastside", "Eastside Costa Mesa"],
    ["mesa-verde", "Mesa Verde"],
    ["westside", "Westside Costa Mesa"],
    ["south-coast-metro", "South Coast Metro"],
    ["sobeca", "SoBeCa"],
    ["college-park", "College Park"],
    ["mesa-del-mar", "Mesa del Mar"],
    ["costa-mesa", "Costa Mesa, area not sure"],
  ];
  const aliases = {
    "Eastside Costa Mesa": "eastside",
    "Mesa Verde": "mesa-verde",
    "Westside Costa Mesa": "westside",
    "South Coast Metro": "south-coast-metro",
    "Central Costa Mesa & SoBeCa": "sobeca",
    "College Park & Mesa del Mar": "college-park",
    "Costa Mesa": "costa-mesa",
  };
  const selectedValue = aliases[selected] || selected;
  return options.map(([value, label]) => `<option value="${value}"${value === selectedValue ? " selected" : ""}>${label}</option>`).join("");
}

function consentLine() {
  return `<p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>`;
}

function homeValueTool(scope) {
  return `<form class="cm-form" data-tool="home-value" novalidate>
    <h3>See what your home is worth</h3>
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
      ${consentLine()}
      <button class="cm-btn" type="submit">Show estimate</button>
      <button class="cm-btn cm-btn-quiet" type="button" data-back>Back</button>
    </div>
    <div class="cm-estimate hidden" data-estimate></div>
    <p class="cm-form-msg err hidden" data-cm-error>The estimate could not be completed. Email justin@brandastic.com.</p>
  </form>`;
}

function equityTool(scope) {
  return `<form class="cm-form" data-tool="equity-report" novalidate>
    <h3>Free monthly home equity report</h3>
    <p class="cm-fine">Save the home details and purchase price. The report compares a labeled automated estimate with the purchase price. It is not an appraisal.</p>
    <div class="cm-form-grid two">
      <div style="grid-column:1/-1"><label>Home address *</label><input required name="address" autocomplete="street-address" /></div>
      <input type="hidden" name="neighborhood" value="costa-mesa" />
        <div class="cm-address-fallback" data-address-fallback hidden>
          <div><label>City *</label><input name="city_manual" autocomplete="address-level2" /></div>
          <div><label>ZIP *</label><input name="zip_manual" inputmode="numeric" autocomplete="postal-code" /></div>
        </div>
        <p class="cm-address-match" data-address-match hidden></p>
      <div><label>Square feet *</label><input required name="sqft" type="number" min="400" /></div>
      <div><label>Beds</label><input name="beds" type="number" min="0" /></div>
      <div><label>Baths</label><input name="baths" type="number" min="0" step="0.5" /></div>
      <div><label>Purchase price *</label><input required name="purchasePrice" type="number" min="1" /></div>
      <div><label>Purchase year *</label><input required name="purchaseYear" type="number" min="1900" max="2026" /></div>
      <div><label>Name *</label><input required name="name" autocomplete="name" /></div>
      <div><label>Email *</label><input required type="email" name="email" autocomplete="email" /></div>
      <div><label>Phone</label><input name="phone" type="tel" autocomplete="tel" /></div>
    </div>
    ${consentLine()}
    <button class="cm-btn" type="submit">Start monthly report</button>
    <p class="cm-form-msg ok hidden" data-cm-success></p>
    <p class="cm-form-msg err hidden" data-cm-error>The signup could not be saved. Email justin@brandastic.com.</p>
  </form>`;
}

function offMarketTool() {
  return `<form class="cm-form" data-tool="off-market" novalidate>
    <h3>Tell us what you want and we'll look for homes before they hit the market.</h3>
    <p class="cm-fine">This is a buyer request, not a promise that an off-market home is available. Justin Nassie is not presented here as a licensed agent.</p>
    <div class="cm-form-grid two">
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
      <div><label>Price range *</label><input required name="priceRange" placeholder="$1,200,000–$1,600,000" /></div>
      <div><label>Timeline *</label><select required name="timeline"><option>0–3 months</option><option>3–6 months</option><option>6–12 months</option><option>Just researching</option></select></div>
      <div><label>Beds *</label><input required name="beds" type="number" min="0" /></div>
      <div><label>Baths *</label><input required name="baths" type="number" min="0" step="0.5" /></div>
      <div style="grid-column:1/-1"><label>Must-haves</label><textarea name="mustHaves" rows="3"></textarea></div>
      <div><label>Name *</label><input required name="name" autocomplete="name" /></div>
      <div><label>Email *</label><input required type="email" name="email" autocomplete="email" /></div>
      <div><label>Phone *</label><input required name="phone" type="tel" autocomplete="tel" /></div>
    </div>
    ${consentLine()}
    <button class="cm-btn" type="submit">Send buyer request</button>
    <p class="cm-form-msg ok hidden" data-cm-success>Received. We will follow up by email.</p>
    <p class="cm-form-msg err hidden" data-cm-error>The request could not be sent. Email justin@brandastic.com.</p>
  </form>`;
}

function tools(scope) {
  const hood = scope || "Costa Mesa";
  return {
    alerts: formShell(`PropertyTrue ${hood} — listing alert`, "listing_alert", `Get new listings in ${hood}`, "Alert signup only. Live MLS search is not on this site. Justin Nassie is not presented here as a licensed agent.", `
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
      <div><label>Price range</label><select name="price_range"><option>Under $900,000</option><option>$900,000–$1,300,000</option><option>$1,300,000–$1,800,000</option><option>$1,800,000–$2,500,000</option><option>$2,500,000+</option></select></div>
      <div><label>Beds</label><select name="beds"><option>Any</option><option>2+</option><option>3+</option><option>4+</option></select></div>`),
    worth: homeValueTool(hood),
    equity: equityTool(hood),
    offmarket: offMarketTool(),
  };
}

function homesBlock(n) {
  const cards = n.samples.map((s) => `<article class="cm-listing"><img src="${s.photo}" alt="Illustrative sample home photo for ${esc(n.name)}. Not a real listing." width="800" height="600" loading="lazy" /><div class="cm-listing-body"><span class="cm-sample-label">Sample home - live MLS listings coming soon</span><h3>${esc(s.label)}</h3><p>Sample price range: ${esc(s.price)}</p><p>${esc(s.beds)} beds · ${esc(s.baths)} baths · ${esc(s.sqft)} sq ft</p><p class="cm-fine">Illustrative range from late-2026 benchmarks. Not a real listing, address, or MLS record.</p></div></article>`).join("");
  return `<section class="cm-section" id="alerts"><div class="cm-wrap"><div class="cm-kicker">Homes</div><h2>Homes in ${esc(n.name)}</h2><p class="cm-lead">Sample home - live MLS listings coming soon. These cards are examples only. They are not properties for sale, and they are not copied from any broker listing.</p><div class="cm-homes"><div><div class="cm-listing-grid">${cards}</div><div class="cm-idx-slot" data-idx-slot hidden></div></div>${tools(n.name).alerts}</div></div></section>`;
}

function writeSeo(site) {
  const paths = pagesBySite[site.id] || [];
  const urls = paths.map((path) => `  <url><loc>${site.origin}${path === "/" ? "/" : path}</loc><changefreq>weekly</changefreq><priority>${path === "/" ? "1.0" : "0.7"}</priority></url>`).join("\n");
  writeFile(`sites/${site.id}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  writeFile(`sites/${site.id}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n`);
  const links = paths.map((path) => `- [${path === "/" ? site.name : path}](${site.origin}${path === "/" ? "/" : path})`).join("\n");
  writeFile(`sites/${site.id}/llms.txt`, `# ${site.name} — PropertyTrue\n\n> Local Costa Mesa neighborhood guide on ${site.host}. Informational only. Not a brokerage listing service.\n\nJustin Nassie is a Costa Mesa resident. This site does not present him as a licensed agent and does not publish live MLS listings.\n\n## Pages\n\n${links}\n\n## Notes\n\n- Market figures are approximate late-2026 benchmarks.\n- Sample homes are labeled and are not real listings.\n- Sitemap: ${site.origin}/sitemap.xml\n`);
}

function htmlToText(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

rmSync(join(ROOT, "sites"), { recursive: true, force: true });
rmSync(join(ROOT, "re-md"), { recursive: true, force: true });

const hub = SITES.re;
const hubFaqs = [
  { q: "What is re.propertytrue.com?", a: "It is the PropertyTrue Costa Mesa hub, with city guides, tools, and links to the six neighborhood sites." },
  { q: "Are the home prices live MLS prices?", a: "No. They are approximate late-2026 list-price benchmarks from Justin Nassie’s research compiled Dec. 29, 2026." },
  { q: "Is Justin Nassie presented as a licensed agent?", a: "No. This site does not present him as a licensed agent or Realtor and does not publish a DRE number." },
];
record(hub.id, "/", chrome(hub, {
  title: "Costa Mesa Neighborhood Guide | PropertyTrue",
  description: "Costa Mesa hub for Eastside, Mesa Verde, Westside, South Coast Metro, SoBeCa, and College Park. Late-2026 approximate market benchmarks, guides, and tools.",
  canonical: `${hub.origin}/`,
  active: "/",
  schema: { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", name: "Costa Mesa hub", url: `${hub.origin}/` }, { "@type": "Place", name: "Costa Mesa, California" }, crumbs([{ name: "Costa Mesa", url: `${hub.origin}/` }]), faqSchema(hubFaqs, `${hub.origin}/`)] },
  main: `${hero(hub, "Costa Mesa, California", "A local guide to every Costa Mesa neighborhood.", "Six neighborhood sites, city guides, and local tools. Market figures are labeled approximate late-2026 benchmarks.")}
  <section class="cm-section cm-section-soft"><div class="cm-wrap"><div class="cm-kicker">Market snapshot</div><h2>Costa Mesa submarkets, late 2026</h2>${marketTable()}</div></section>
  <section class="cm-section"><div class="cm-wrap"><div class="cm-kicker">Neighborhoods</div><h2>Open a neighborhood site</h2><div class="cm-hood-grid">${NEIGHBORHOODS.map((n) => { const site = SITE_BY_NEIGHBORHOOD[n.slug]; return `<a class="cm-hood-card" href="${site.origin}/" style="--card-accent:${n.accent}"><div class="cm-hood-accent"></div><div class="cm-hood-body"><h3>${esc(n.name)}</h3><p class="cm-hood-meta">${esc(n.cardMeta)}</p><p>${esc(n.cardBlurb)}</p></div></a>`; }).join("")}</div></div></section>
  <section class="cm-section cm-section-soft"><div class="cm-wrap"><div class="cm-kicker">Guides</div><h2>City guides</h2><div class="cm-related">${GUIDES.map((g) => `<a href="/guides/${g.slug}">${esc(g.title)}</a>`).join("")}</div></div></section>
  <section class="cm-section"><div class="cm-wrap"><div class="cm-kicker">News</div><h2>Recent Costa Mesa news</h2><div class="cm-news-list">${newsHtml(5)}</div><p style="margin-top:1rem"><a href="/news">All news and events</a></p></div></section>
  <section class="cm-section cm-section-soft"><div class="cm-wrap cm-grid-2">${tools("Costa Mesa").worth}${tools("Costa Mesa").equity}</div></section>
  <section class="cm-section"><div class="cm-wrap"><h2>Costa Mesa questions</h2>${faqHtml(hubFaqs)}</div></section>`,
}));

for (const n of NEIGHBORHOODS) {
  const site = SITE_BY_NEIGHBORHOOD[n.slug];
  const pockets = POCKETS.filter((p) => p.parent === n.slug);
  const url = `${site.origin}/`;
  const mesa = n.slug === "mesa-verde";
  const guide = SUBMARKET_GUIDES[n.slug];
  const faqs = mesa ? MESA_VERDE_FAQS.map(([q, a]) => ({ q, a })) : guide ? guide.faqs.map(([q, a]) => ({ q, a })) : n.faqs;
  const sections = mesa ? MESA_VERDE_SECTIONS : guide ? guide.sections : n.sections;
  const title = mesa ? MESA_VERDE_SEO.title : guide ? guide.seo.title : `${n.name} | PropertyTrue`;
  const description = mesa ? MESA_VERDE_SEO.description : guide ? guide.seo.description : n.description;
  const h1 = mesa ? MESA_VERDE_SEO.h1 : guide ? guide.seo.h1 : n.h1;
  const kicker = mesa ? MESA_VERDE_SEO.kicker : guide ? guide.seo.kicker : n.kicker;
  const sectionId = (section, index) => section.id || String(section.h || "section-" + index).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const shortSection = (heading) => {
    const text = String(heading || "");
    if (/overview|living in|living on|boundar/i.test(text)) return "Overview";
    if (/^parks\b/i.test(text)) return "Parks";
    if (/micro-pocket|halecrest|paularino|bluff|wimbledon|island streets|back bay|tracts and|tract names/i.test(text)) return "Micro-pockets";
    if (/inner loop|street groups/i.test(text)) return "Street groups";
    if (/question/i.test(text)) return "Q&A";
    if (/price|market/i.test(text)) return "Prices";
    if (/school/i.test(text)) return "Schools";
    if (/\bparks\b|tewinkle park and|nearby open space/i.test(text)) return "Parks";
    if (/history|arts, retail|bean fields|air base/i.test(text)) return "History";
    if (/suit|fit/i.test(text)) return "Fit";
    if (/housing|condo|tract home|homes in|costa mesa homes/i.test(text)) return "Homes";
    if (/home/i.test(text)) return "Homes";
    if (/club/i.test(text)) return "Country clubs";
    if (/shop|beach|getting around|daily|errand|plaza, arts/i.test(text)) return "Daily life";
    if (/hoa|adu|tax|flood|fire|noise|rule/i.test(text)) return "Rules";
    return text.length > 28 ? text.split(",")[0].trim() : text;
  };
  const toc = `<nav class="cm-toc" aria-label="On this page"><h2>On this page</h2><ol>${sections.map((s, i) => `<li><a href="#${sectionId(s, i)}">${esc(s.h)}</a></li>`).join("")}<li><a href="#pockets-list">Micro-pockets</a></li><li><a href="#home-value">Home value</a></li><li><a href="#qa">${esc(n.name)} questions</a></li></ol></nav>`;
  const heroLead = mesa
    ? "Northwest Costa Mesa ranch homes around Mesa Verde Country Club and Costa Mesa Country Club."
    : guide?.seo.heroLead || n.cardBlurb || n.answer;
  record(site.id, "/", chrome(site, {
    title,
    description,
    canonical: url,
    active: "/",
    bodyClass: `hood-${n.slug}`,
    schema: { "@context": "https://schema.org", "@graph": [{ "@type": "Article", headline: h1, description, dateModified: "2026-12-29", author: { "@type": "Person", name: "Justin Nassie" }, mainEntityOfPage: url }, { "@type": "Place", name: n.name, containedInPlace: { "@type": "City", name: "Costa Mesa" } }, crumbs([{ name: "Costa Mesa", url: "https://propertytrue.com/costamesa" }, { name: n.name, url }]), faqSchema(faqs, url)] },
    main: `${hero(site, kicker, h1, heroLead)}
    <section class="cm-section cm-section-soft" id="snapshot" data-section="Market"><div class="cm-wrap cm-stat-row"><div class="cm-stat"><div class="cm-stat-label">Median list price</div><div class="cm-stat-value">${esc(n.median)}</div><div class="cm-stat-note">${esc(n.medianNote)}</div></div><div class="cm-stat"><div class="cm-stat-label">Price per sq ft</div><div class="cm-stat-value">${esc(n.ppsf)}</div><div class="cm-stat-note">Late 2026, approx. Not a live MLS figure.</div></div><div class="cm-stat"><div class="cm-stat-label">Primary housing type</div><div class="cm-stat-value" style="font-size:1.15rem">${esc(n.housing)}</div><div class="cm-stat-note">Typical stock in this neighborhood, not a listing.</div></div></div></section>
    ${homesBlock(n).replace('id="alerts"', 'id="alerts" data-section="Homes"')}
    <section class="cm-section cm-section-soft" id="guide" data-section="Guide"><div class="cm-wrap cm-guide-layout">${toc}<div class="cm-prose">${sections.map((s, i) => `<h2 id="${sectionId(s, i)}" data-section="${esc(shortSection(s.h))}">${esc(s.h)}</h2>${s.html}<p class="cm-top"><a href="#main">Back to top</a></p>`).join("")}<h2 id="pockets-list" data-section="Micro-pockets">Micro-pockets</h2><div class="cm-related">${pockets.map((p) => `<a href="/${p.slug}">${esc(p.name)}</a>`).join("")}</div><h2>Sources</h2><ul class="cm-list">${n.sources.map((s) => `<li>${s}</li>`).join("")}</ul></div></div></section>
    <section class="cm-section" id="news" data-section="News"><div class="cm-wrap"><h2>Local news</h2><div class="cm-news-list">${newsHtml(4)}</div></div></section>
    <section class="cm-section cm-section-soft" id="events" data-section="Events"><div class="cm-wrap"><h2>Events</h2><div class="cm-news-list">${eventsHtml(4)}</div></div></section>
    <section class="cm-section" id="home-value" data-section="Home value"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Home value</div><h2>What is my ${esc(n.name)} home worth?</h2><p class="cm-lead">Automated estimate, not an appraisal or broker price opinion. A local expert can give a full market analysis.</p>${tools(n.name).worth}<p class="cm-related" style="margin-top:1.2rem"><a href="/tools/equity-report">Monthly equity report</a><a href="/tools/off-market">Off-market buyer request</a></p></div></section>
    <section class="cm-section cm-section-soft" id="qa" data-section="Q&amp;A"><div class="cm-wrap"><h2>${esc(n.name)} questions</h2>${faqHtml(faqs)}</div></section>
    <section class="cm-section" id="alerts-bottom" data-section="Listing alerts"><div class="cm-wrap"><div class="cm-kicker">Listing alerts</div><h2>Get new listings</h2>${compactAlert(n.name)}</div></section>
    <section class="cm-section cm-section-soft" id="other" data-section="Nearby"><div class="cm-wrap"><h2>Explore other submarkets</h2><p class="cm-lead">Each Costa Mesa submarket guide is linked from this page.</p><div class="cm-related">${siblingLinks(site.id)}<a href="/costamesa">Costa Mesa overview</a></div><p class="cm-top"><a href="#main">Back to top</a></p></div></section>`,
  }));

  record(site.id, "/homes", chrome(site, {
    title: `Homes in ${n.name} | PropertyTrue`,
    description: `Sample homes in ${n.name}. Live MLS listings coming soon.`,
    canonical: `${site.origin}/homes`,
    active: "/homes",
    schema: { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", name: `Homes in ${n.name}`, url: `${site.origin}/homes` }] },
    main: homesBlock(n),
  }));

  record(site.id, "/pockets", chrome(site, {
    title: `${n.name} micro-pockets | PropertyTrue`,
    description: `Micro-pocket guides for ${n.name}.`,
    canonical: `${site.origin}/pockets`,
    active: "/pockets",
    schema: { "@context": "https://schema.org", "@type": "CollectionPage", name: `${n.name} micro-pockets`, url: `${site.origin}/pockets` },
    main: `<section class="cm-hero"><div class="cm-wrap"><h1>${esc(n.name)} micro-pockets</h1><p class="cm-lead">Named pockets inside this neighborhood. Boundaries are approximate.</p><div class="cm-related">${pockets.map((p) => `<a href="/${p.slug}">${esc(p.name)}</a>`).join("")}</div></div></section>`,
  }));

  for (const pocket of pockets) {
    const pocketFaqs = [
      { q: `What is ${pocket.name}?`, a: pocket.summary },
      { q: `Which neighborhood includes ${pocket.name}?`, a: `${pocket.name} is covered as part of ${pocket.neighborhood}.` },
      { q: `What housing is typical in ${pocket.name}?`, a: pocket.housing },
      { q: "Does this page publish a separate live median price?", a: "No. Use the parent neighborhood’s labeled late-2026 benchmark unless a pocket-specific figure is stated." },
    ];
    const body = `<p>${esc(pocket.summary)}</p>
      <h2>Where it sits</h2><p>${esc(pocket.streets)} These notes are orientation, not a survey. Confirm a parcel on a current map and with the city or county.</p>
      <h2>Housing</h2><p>${esc(pocket.housing)} Housing age and condition change from house to house. A remodeled home and an original home on the same street can differ in systems, permits, and price.</p>
      <h2>How to use the parent neighborhood guide</h2><p>The ${esc(pocket.neighborhood)} site covers schools, parks, dining, commute, ADU notes, and the late-2026 market snapshot for the broader neighborhood. Start there, then use this page for the pocket name and street pattern. School assignment is by address through Newport-Mesa Unified School District, not by pocket nickname.</p>
      <h2>Market context</h2><p>Parent neighborhood median list price, late 2026, approx.: ${esc(n.median)}. Price per square foot, late 2026, approx.: ${esc(n.ppsf)}. Source: Justin Nassie neighborhood research compiled Dec. 29, 2026. These figures describe the parent hub, not a separate pocket index, unless this page states otherwise.</p>
      <h2>Local rules that still apply</h2><p>Costa Mesa generally prohibits short-term rentals of less than 30 days. ADUs may not be rented for fewer than 31 days. ADU and SB 9 questions go to Costa Mesa Planning. HOA rules apply to many attached homes and some tracts.</p>
      <h2>Fair housing</h2><p>This page describes housing, streets, and public amenities. It does not describe who should live here.</p>
      <h2>Schools, parks, and daily errands</h2><p>Use the parent ${esc(pocket.neighborhood)} guide for campus names, park addresses, and dining districts. Newport-Mesa USD assigns schools by home address. Nearby city parks are listed in the City of Costa Mesa park directory. Dining clusters named on this site include East 17th Street, SoBeCa with The LAB and The CAMP, and South Coast Plaza. None of those districts is a substitute for walking the specific block.</p>
      <h2>Commute notes</h2><p>Costa Mesa commuting centers on SR-55, I-405, and SR-73. John Wayne Airport is the closest commercial airport. OCTA Routes 43 and 55 serve Harbor Boulevard and the Santa Ana-to-Newport Beach corridor through Costa Mesa. Drive time from ${esc(pocket.name)} depends on the exact address and the hour.</p>
      <h2>Before you rely on a pocket name</h2><p>${esc(pocket.name)} is a local name used for orientation. It is not a city council district and not a school attendance boundary. Two houses that share the pocket name can still differ in lot size, HOA status, flood or coastal-zone status, and school assignment. Walk the street, read the parcel record, and confirm school assignment with Newport-Mesa USD. The sample homes on the parent neighborhood site are labeled samples, not listings in ${esc(pocket.name)}.</p>
      <h2>More reading</h2><p><a href="/">Back to ${esc(n.name)}</a> · <a href="/guides/adu-sb9">ADU and SB 9 guide</a> · <a href="/guides/newport-mesa-schools">Schools guide</a> · <a href="/tools/home-value">Home value</a> · <a href="/tools/equity-report">Monthly equity report</a> · <a href="/tools/off-market">Off-market request</a></p>`;
    record(site.id, `/${pocket.slug}`, chrome(site, {
      title: `${pocket.name} | ${n.name}`,
      description: pocket.summary,
      canonical: `${site.origin}/${pocket.slug}`,
      active: "/pockets",
      schema: { "@context": "https://schema.org", "@graph": [{ "@type": "Article", headline: pocket.name, description: pocket.summary, dateModified: "2026-12-29", mainEntityOfPage: `${site.origin}/${pocket.slug}` }, crumbs([{ name: n.name, url: `${site.origin}/` }, { name: pocket.name, url: `${site.origin}/${pocket.slug}` }]), faqSchema(pocketFaqs, `${site.origin}/${pocket.slug}`)] },
      main: `<section class="cm-hero"><div class="cm-wrap"><nav class="cm-crumb"><a href="/">${esc(n.name)}</a><span>/</span><span>${esc(pocket.name)}</span></nav><div class="cm-kicker">Micro-pocket</div><h1>${esc(pocket.name)}</h1><p class="cm-lead">${esc(pocket.summary)}</p></div></section><section class="cm-section"><div class="cm-wrap cm-prose">${body}</div></section><section class="cm-section cm-section-soft"><div class="cm-wrap"><h2>${esc(pocket.name)} questions</h2>${faqHtml(pocketFaqs)}</div></section>`,
    }));
  }
}

function guidePage(site, guide, pathPrefix) {
  const path = `${pathPrefix}/${guide.slug}`;
  const url = `${site.origin}${path}`;
  const faqs = guide.faqs.map((pair) => ({ q: pair[0], a: pair[1] }));
  record(site.id, path, chrome(site, {
    title: `${guide.title} | ${site.name}`,
    description: guide.description,
    canonical: url,
    active: "/guides",
    schema: { "@context": "https://schema.org", "@graph": [{ "@type": "Article", headline: guide.title, description: guide.description, dateModified: "2026-12-29", mainEntityOfPage: url }, crumbs([{ name: site.name, url: `${site.origin}/` }, { name: guide.title, url }]), faqSchema(faqs, url)] },
    main: `<section class="cm-hero"><div class="cm-wrap"><nav class="cm-crumb"><a href="/">${esc(site.name)}</a><span>/</span><span>${esc(guide.title)}</span></nav><h1>${esc(guide.title)}</h1><p class="cm-lead">${esc(guide.answer)}</p></div></section><section class="cm-section"><div class="cm-wrap cm-prose">${guide.slug === "market-report" ? marketTable() : ""}${guide.sections.map(([h, p]) => `<h2>${esc(h)}</h2><p>${esc(p)}</p>`).join("")}<h2>How this guide fits the neighborhood sites</h2><p>The Costa Mesa page at propertytrue.com/costamesa links to all six live neighborhood guides. Use this guide for the citywide rule or comparison, then open the neighborhood page for streets, housing, and the labeled late-2026 benchmark.</p><h2>What this guide will not do</h2><p>It will not invent a statistic, publish a live listing, or describe neighborhoods by who lives there. If a number is not in a cited source, it is left out. Sample home cards elsewhere on these sites are labeled Sample home - live MLS listings coming soon.</p><h2>Where to go next</h2><p>Open the Costa Mesa hub for the late-2026 comparison table, then open the neighborhood site that matches the housing type you are researching. Use the home-value, monthly equity report, and off-market forms if you want a follow-up. Those forms go to the same PropertyTrue inbox as the investor site. They are requests, not appraisals, listing agreements, or brokerage services. Justin Nassie is a Costa Mesa resident and is not presented on these sites as a licensed agent.</p><p>Sources include City of Costa Mesa pages, Newport-Mesa USD, CalHFA, HCD, OC Parks, OCTA, and Justin Nassie’s Dec. 29, 2026 neighborhood research, as cited on the hub and neighborhood sites.</p></div></section><section class="cm-section cm-section-soft"><div class="cm-wrap"><h2>Questions</h2>${faqHtml(faqs)}</div></section>`,
  }));
}

for (const site of Object.values(SITES)) {
  record(site.id, "/guides", chrome(site, {
    title: `${site.name} guides | PropertyTrue`,
    description: `Local guides for ${site.name}.`,
    canonical: `${site.origin}/guides`,
    active: "/guides",
    schema: { "@context": "https://schema.org", "@type": "CollectionPage", name: `${site.name} guides`, url: `${site.origin}/guides` },
    main: `<section class="cm-hero"><div class="cm-wrap"><h1>${esc(site.name)} guides</h1><div class="cm-related">${GUIDES.map((g) => `<a href="/guides/${g.slug}">${esc(g.title)}</a>`).join("")}</div></div></section>`,
  }));
  for (const guide of GUIDES) guidePage(site, guide, "/guides");

  record(site.id, "/news", chrome(site, {
    title: `${site.name} news and events | PropertyTrue`,
    description: "Sourced Costa Mesa news and dated local events.",
    canonical: `${site.origin}/news`,
    active: "/news",
    schema: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Costa Mesa news and events", url: `${site.origin}/news` },
    main: `<section class="cm-hero"><div class="cm-wrap"><h1>News and events</h1><p class="cm-lead">Sourced items as of Dec. 29, 2026.</p></div></section><section class="cm-section"><div class="cm-wrap"><h2>News</h2><div class="cm-news-list">${newsHtml(20)}</div><h2>Events</h2><div class="cm-news-list">${eventsHtml(20)}</div></div></section>`,
  }));

  const t = tools(site.name);
  const toolPages = [
    ["listing-alerts", "Listing alerts", t.alerts],
    ["home-value", "Home value", homeValueTool(site.name)],
    ["equity-report", "Monthly equity report", equityTool(site.name)],
    ["off-market", "Off-market request", offMarketTool()],
  ];
  for (const [slug, label, form] of toolPages) {
    record(site.id, `/tools/${slug}`, chrome(site, {
      title: `${label} | ${site.name}`,
      description: `${label} for ${site.name}. Informational request form.`,
      canonical: `${site.origin}/tools/${slug}`,
      active: `/tools/${slug}`,
      schema: { "@context": "https://schema.org", "@type": "WebPage", name: label, url: `${site.origin}/tools/${slug}` },
      main: `<section class="cm-hero"><div class="cm-wrap"><h1>${esc(label)}</h1><p class="cm-lead">Scoped to ${esc(site.name)}. ${slug === "home-value" || slug === "equity-report" ? "Automated estimate, not an appraisal or broker price opinion." : "Informational request only."} Justin Nassie is not presented here as a licensed agent.</p></div></section><section class="cm-section"><div class="cm-wrap" style="max-width:760px">${form}</div></section>`,
    }));
  }
  writeSeo(site);
}

const markdownPages = {};
for (const site of Object.values(SITES)) {
  for (const path of pagesBySite[site.id]) {
    const file = path === "/" ? join(ROOT, `sites/${site.id}/index.html`) : join(ROOT, `sites/${site.id}${path}/index.html`);
    const html = readFileSync(file, "utf8");
    const canonical = isLiveReportPage(site.id, path)
      ? mainDomainUrl(site.id, path)
      : `${site.origin}${path === "/" ? "/" : path}`;
    const md = `# ${site.name}\n\n${htmlToText(html)}\n\nCanonical URL: ${canonical}\n`;
    markdownPages[`${site.id}:${path}`] = md;
    const mdFile = path === "/" ? `re-md/${site.id}/index.md` : `re-md/${site.id}${path}.md`;
    writeFile(mdFile, md);
  }
}

function prefixPathHtml(html, prefix) {
  return html.replace(/\b(href|src)="\/(?!\/|costamesa(?:\/|"|#)|assets\/|privacy\.html|accessibility\.html|admin|favicon\.ico)/g, `$1="${prefix}/`);
}

function writePathCopies() {
  for (const [siteId, prefix] of Object.entries(LIVE_PATHS)) {
    const paths = pagesBySite[siteId] || [];
    const folder = `${siteId}-path`;
    for (const path of paths) {
      const src = path === "/" ? join(ROOT, `sites/${siteId}/index.html`) : join(ROOT, `sites/${siteId}${path}/index.html`);
      const dest = path === "/" ? `sites/${folder}/index.html` : `sites/${folder}${path}/index.html`;
      let html = prefixPathHtml(readFileSync(src, "utf8"), prefix);
      if (isLiveReportPage(siteId, path)) {
        html = rewriteReportUrlsToMainDomain(html, SITES[siteId]);
      }
      writeFile(dest, html);
    }
  }
}

writePathCopies();

function hubCard(n) {
  const site = SITE_BY_NEIGHBORHOOD[n.slug];
  const live = Boolean(livePathForSite(site.id));
  const photo = `/costamesa/assets/heroes/${site.hero}-day.jpg`;
  const inner = `<img src="${photo}" alt="${esc(n.name)}" width="800" height="520" loading="lazy" /><div class="cm-hood-body"><h3>${esc(n.name)}</h3><p>${esc(n.cardBlurb)}</p><p class="cm-hood-meta">Median list price, late 2026, approx.: ${esc(n.median)}</p>${live ? "" : "<p class=\"cm-soon\">Coming soon</p>"}</div>`;
  return live
    ? `<a class="cm-hood-card" href="${livePathForSite(site.id)}">${inner}</a>`
    : `<article class="cm-hood-card is-soon">${inner}</article>`;
}

const hubFaqsLive = [
  { q: "What is the Costa Mesa hub?", a: "It is the PropertyTrue overview of Costa Mesa and its six submarkets. All six neighborhood guides are live on propertytrue.com/costamesa." },
  { q: "Which Costa Mesa neighborhood guides are open?", a: "Mesa Verde, Eastside, Westside, South Coast Metro, Central and SoBeCa, and College Park and Mesa del Mar are open from the Costa Mesa hub." },
  { q: "Are the prices on this page live MLS prices?", a: "No. They are approximate late-2026 list-price benchmarks from Justin Nassie’s research compiled Dec. 29, 2026. They are not closed sales and not a live MLS feed." },
  { q: "Is Justin Nassie presented as a licensed agent?", a: "No. This site does not present him as a licensed agent or Realtor and does not publish a DRE number." },
  { q: "How do I get new-listing alerts?", a: "Use the listing-alert form on this page. Live MLS search is not on this site yet." },
  { q: "Where is Costa Mesa?", a: "Costa Mesa is an Orange County city between Newport Beach, Santa Ana, Irvine, and Huntington Beach. It incorporated in 1953. Source: City of Costa Mesa history page." },
];

writeFile("sites/costamesa-path/index.html", `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Costa Mesa Neighborhoods and Submarkets | PropertyTrue</title>
  <meta name="description" content="Costa Mesa overview, labeled late-2026 submarket prices, and the six Costa Mesa neighborhoods. All six neighborhood guides are live." />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://propertytrue.com/costamesa" />
  <meta property="og:title" content="Costa Mesa Neighborhoods and Submarkets | PropertyTrue" />
  <meta property="og:url" content="https://propertytrue.com/costamesa" />
  <meta property="og:image" content="https://propertytrue.com/costamesa/assets/heroes/hub-day.jpg" />
  <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", name: "Costa Mesa", url: "https://propertytrue.com/costamesa" }, { "@type": "Place", name: "Costa Mesa", containedInPlace: { "@type": "AdministrativeArea", name: "Orange County, California" } }, { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Costa Mesa", item: "https://propertytrue.com/costamesa" }] }, faqSchema(hubFaqsLive, "https://propertytrue.com/costamesa")] })}</script>
  ${entityJsonLdScript()}
  ${marketReportJsonLdScript(costaMesaMarketReport)}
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
</head>
<body data-site="re">
  <a class="cm-skip" href="#main">Skip to content</a>
  <header class="cm-header">
    <div class="cm-wrap cm-header-row">
      <div class="cm-brand">
        <a class="cm-brand-logo" href="/" aria-label="PropertyTrue"><img src="/assets/PropertyTrue-Logo-Light.svg" alt="PropertyTrue" width="156" height="17" /></a>
        <a class="cm-brand-sub" href="/costamesa">Costa Mesa</a>
        <span class="cm-audience">For Homeowners</span>
      </div>
      <nav class="cm-nav" aria-label="Costa Mesa">
        ${neighborhoodMenu({ id: "re" })}
        <a class="is-active" href="/costamesa">Overview</a>
        <a href="/costamesa#qa">Q&amp;A</a>
        <a href="/costamesa/mesa-verde/tools/home-value">Home value</a>
        <a href="/costamesa/mesa-verde/tools/equity-report">Equity report</a>
        <a href="/costamesa/mesa-verde/tools/off-market">Off-market</a>
        <a class="cm-btn" href="/costamesa#alerts">Listing alerts</a>
      </nav>
      <button id="cmMenuBtn" class="cm-menu-btn" aria-label="Open menu" aria-expanded="false"><span></span></button>
    </div>
  </header>
  ${wayfinding({ id: "re", name: "Costa Mesa", lockup: "Costa Mesa" })}
  <div id="cmDrawer" class="cm-drawer">
    <div class="cm-drawer-top">
      <div class="cm-brand">
        <a class="cm-brand-logo" href="/" aria-label="PropertyTrue"><img src="/assets/PropertyTrue-Logo-Light.svg" alt="PropertyTrue" width="156" height="17" /></a>
        <a class="cm-brand-sub" href="/costamesa">Costa Mesa</a>
        <span class="cm-audience">For Homeowners</span>
      </div>
      <button id="cmDrawerClose" class="cm-drawer-close" aria-label="Close menu">×</button>
    </div>
    <details class="cm-hoods-mobile"><summary>Submarkets</summary><div class="cm-hoods-menu">${neighborhoodItems({ id: "re" })}</div></details>
    <a class="is-active" href="/costamesa">Overview</a>
    <a href="/costamesa#qa">Q&amp;A</a>
    <a href="/costamesa/mesa-verde/tools/home-value">Home value</a>
    <a href="/costamesa/mesa-verde/tools/equity-report">Equity report</a>
    <a href="/costamesa/mesa-verde/tools/off-market">Off-market</a>
    <a href="/costamesa#alerts">Listing alerts</a>
  </div>
  <main id="main">
    ${hero(SITES.re, "Costa Mesa, California", "Costa Mesa neighborhoods", "A short city overview, labeled late-2026 submarket prices, and the six Costa Mesa areas. All six neighborhood guides are open now.")}
    <section class="cm-section" id="alerts" data-section="Listing alerts"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Listing alerts</div><h2>New-listing alerts</h2><p class="cm-lead">Tell us the Costa Mesa area you want to watch. Live MLS search is not on this site yet.</p>${tools("Costa Mesa").alerts}</div></section>
    <section class="cm-section cm-section-soft" id="overview" data-section="Overview"><div class="cm-wrap cm-prose"><div class="cm-kicker">City overview</div><h2>Costa Mesa at a glance</h2><p>Costa Mesa is an Orange County city between Newport Beach, Santa Ana, Irvine, and Huntington Beach. The city history page says it incorporated in 1953. This hub groups the city into six submarkets used in Justin Nassie’s late-2026 research: Eastside, Mesa Verde, Westside, South Coast Metro, Central and SoBeCa, and College Park and Mesa del Mar.</p><p>All six neighborhood guides are live: Eastside, Mesa Verde, Westside, South Coast Metro, Central and SoBeCa, and College Park and Mesa del Mar. Market figures below are approximate list-price benchmarks, not live MLS data.</p><p>Source: <a href="https://www.costamesaca.gov/community/about/history">City of Costa Mesa history</a>. Price source: Justin Nassie neighborhood research, compiled Dec. 29, 2026.</p></div></section>
    <section class="cm-section cm-section-soft" id="market" data-section="Market"><div class="cm-wrap"><div class="cm-kicker">Market snapshot</div><h2>Costa Mesa submarkets, late 2026</h2>${marketTable()}</div></section>
    ${marketReportSectionHtml(costaMesaMarketReport)}
    <section class="cm-section" id="submarkets" data-section="Submarkets"><div class="cm-wrap"><div class="cm-kicker">Neighborhoods</div><h2>Costa Mesa submarkets</h2><div class="cm-hood-grid">${NEIGHBORHOODS.map(hubCard).join("")}</div></div></section>
    <section class="cm-section" id="siblings" data-section="Markets"><div class="cm-wrap"><div class="cm-kicker">Nearby markets</div><h2>Sibling markets</h2><div class="cm-related"><a href="/irvine">Irvine</a><a href="/newportbeach">Newport Beach</a></div></div></section>
    <section class="cm-section cm-section-soft" id="qa" data-section="Q&amp;A"><div class="cm-wrap"><h2>Costa Mesa questions</h2>${faqHtml(hubFaqsLive)}</div></section>
    <section class="cm-section cm-section-soft" id="tools" data-section="Tools"><div class="cm-wrap"><div class="cm-kicker">Tools</div><h2>Costa Mesa lead tools</h2><div class="cm-related"><a href="/costamesa/mesa-verde/tools/home-value">Instant home value</a><a href="/costamesa/mesa-verde/tools/equity-report">Monthly equity report</a><a href="/costamesa/mesa-verde/tools/off-market">Off-market buyer request</a></div></div></section>
    <section class="cm-section" id="alerts-bottom" data-section="Listing alerts"><div class="cm-wrap"><div class="cm-kicker">Listing alerts</div><h2>Get new listings</h2>${compactAlert("Costa Mesa")}</div></section>
  </main>
  <footer class="cm-footer">
    <div class="cm-wrap">
      <div class="cm-footer-grid">
        <div>
          <div class="cm-wordmark" style="color:#fff">PROPERTY<span class="true">TRUE</span></div>
          <p>Costa Mesa neighborhood guides from PropertyTrue. Notes by Justin Nassie, a Costa Mesa resident. Informational only. Not a brokerage listing service.</p>
        </div>
        <div>
          <h2>Neighborhoods</h2>
          <ul>
            ${NEIGHBORHOOD_MENU.map((item) => item.href ? `<li><a href="${item.href}">${esc(item.label)}</a></li>` : `<li>${esc(item.label)}, coming soon</li>`).join("\n            ")}
          </ul>
        </div>
        <div>
          <h2>PropertyTrue</h2>
          <ul>
            <li><a href="/irvine">Irvine</a></li>
            <li><a href="/newportbeach">Newport Beach</a></li>
            <li><a href="https://propertytrue.com/">Investor site</a></li>
            <li><a href="https://propertytrue.com/privacy.html">Privacy</a></li>
            <li><a href="mailto:justin@brandastic.com">justin@brandastic.com</a></li>
          </ul>
        </div>
        ${contactCard()}
      </div>
      <div class="cm-footer-bottom">
        <div class="cm-footer-legal">
          <p>Market figures come from public sources and are dated on each page. They are deemed reliable but not guaranteed. Verify independently.</p>
          <p>Not intended to solicit properties currently listed with another broker.</p>
          <p><a href="https://propertytrue.com/privacy.html">Privacy</a> · <a href="https://propertytrue.com/privacy.html#do-not-sell">Do Not Sell or Share My Personal Information</a> · <a href="https://propertytrue.com/accessibility.html">Accessibility</a></p>
          <p>© <span id="year"></span> PropertyTrue. Informational only.</p>
          <!-- TODO: once licensed, add "Justin Nassie, DRE #XXXXXXX, [Broker name] DRE #XXXXXXX" and MLS/IDX attribution. Do not publish a DRE number or broker name before then. -->
        </div>
        <div class="cm-eho">
          <img class="cm-eho-logo" src="/costamesa/assets/equal-housing-opportunity.svg" alt="Equal Housing Opportunity" width="36" height="36" />
          <span>Equal Housing Opportunity</span>
        </div>
      </div>
    </div>
    <div class="cm-wrap" style="padding-bottom:1.2rem"><a class="footer-see-all" href="/markets">See all 34 Orange County markets</a></div>
  </footer>
  <div class="cm-mobile-cta">
    <a class="cm-cta-primary" href="/costamesa/mesa-verde/tools/home-value">Home value</a>
    <a class="cm-cta-secondary" href="#alerts">Listing alerts</a>
  </div>
  <script src="/costamesa/address-autocomplete.js?v=addr-2" defer></script>
  <script src="/costamesa/costamesa.js?v=lead-3"></script>
</body>
</html>
`);

const entries = Object.entries(markdownPages).map(([key, md]) => `  ${JSON.stringify(key)}: ${JSON.stringify(md)},`).join("\n");
writeFile("lib/re-markdown.ts", `/* Generated by scripts/build-costamesa.mjs. Do not edit by hand. */\nexport const RE_MARKDOWN_PAGES: Record<string, string> = {\n${entries}\n};\nexport const RE_PUBLIC_MARKDOWN_PATHS = new Set(Object.keys(RE_MARKDOWN_PAGES));\nexport const RE_MARKDOWN_404 = ${JSON.stringify("# Page not found\n\nThe requested Costa Mesa page does not exist.\n\n- [Costa Mesa hub](https://re.propertytrue.com/)\n")};\n`);

console.log(`Wrote ${Object.values(pagesBySite).reduce((n, paths) => n + paths.length, 0)} community pages across ${Object.keys(SITES).length} hosts.`);
