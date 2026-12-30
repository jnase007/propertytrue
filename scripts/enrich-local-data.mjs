#!/usr/bin/env node
/**
 * Add sourced local-data blocks and retention UI to live market pages.
 * Run: node scripts/enrich-local-data.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CITIES, allPages, noteFor, cityMedian, FEMA, CALFIRE } from "../markets/local-data.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function card(title, takeaway, detail) {
  return `<article class="cm-local-card"><h3>${esc(title)}</h3><p>${takeaway}</p><details><summary>Show more</summary><p>${detail}</p></details></article>`;
}

function faqsFor(page, city, note) {
  const place = page.name;
  const rent = city.rent
    ? `${city.rent} a month. ${city.rentNote}`
    : city.rentNote;
  return [
    [`Is ${place} a good place to live in 2026?`, `${place} is described on this guide by housing, location, and labeled prices. Whether it fits depends on the house, the street, schools, commute, and budget. This page does not rank who should live there.`],
    [`What should I know before buying in ${place}?`, `Confirm the school assignment, flood and fire disclosures, association rules, and the labeled price source for ${place}. A neighborhood name is not a parcel report.`],
    [`Where can I check hazards for a ${place} address?`, `Use the FEMA Flood Map Service Center and the CAL FIRE hazard map, then read the disclosure for that address.`],
    [`What schools serve ${place}?`, note?.schools || city.schools],
    [`Does ${place} have an HOA or Mello-Roos?`, `${city.hoa} ${city.mello}`],
    [`Is ${place} in a flood zone or fire zone?`, `${city.flood} ${city.fire}`],
    [`Can I build an ADU in ${place}?`, city.adu],
    [`Can I split a lot in ${place}?`, city.sb9],
    [`Are short-term rentals allowed in ${place}?`, city.str],
    [`What is the typical rent near ${place}?`, rent],
    [`What is the price per square foot in ${place}?`, page.ppsf ? `${page.ppsf}. ${page.priceLabel || city.priceNote}` : city.priceNote],
    [`How long is the commute from ${place}?`, city.commute],
    [`What should a seller in ${place} prepare?`, note?.seller || "Gather permits, association documents if any, and the usual California disclosures. Price figures on this page are labeled benchmarks, not a broker price opinion."],
    [`What should an investor check in ${place}?`, `${note?.valueAdd || "Check rents, association rules, and the condition of the specific property."} A neighborhood rent-to-price ratio is not published here, because the rent figure is a city ACS median and the price figure is a separate labeled benchmark.`],
  ];
}

function sectionHtml(page, city, siblings) {
  const note = noteFor(page);
  const peers = siblings.filter((item) => item.slug && item.slug !== page.slug).slice(0, 3);
  const chartRows = siblings.filter((item) => item.medianNum);
  const max = Math.max(...chartRows.map((item) => item.medianNum), 1);
  const chart = chartRows.length
    ? `<div class="cm-chart" aria-label="Labeled median comparison">${chartRows.map((item) => `<div class="cm-bar"><span>${esc(item.name)}</span><i style="width:${Math.max(8, Math.round((item.medianNum / max) * 100))}%"></i><strong>${esc(item.median)}</strong></div>`).join("")}</div><p class="cm-fine">${esc(city.priceNote)}</p>`
    : `<p class="cm-take">${esc(page.median || "See the labeled prices on this page.")} ${esc(city.priceNote)}</p>`;
  const lat = note?.lat || city.lat;
  const lon = note?.lon || city.lon;
  const bbox = `${lon - 0.03}%2C${lat - 0.02}%2C${lon + 0.03}%2C${lat + 0.02}`;
  const school = city.schoolLinks[0][1];
  const quizCards = siblings.filter((item) => item.slug).map((item) => `<a class="cm-near-card" data-quiz-card data-name="${esc(item.name)}" data-housing="${esc(item.housing || "")}" href="${item.href}"><h3>${esc(item.name)}</h3><p>${esc(item.housing || item.blurb)}</p><p>${esc(item.median)} · ${esc(item.priceLabel || city.priceNote)}</p></a>`).join("");

  return `<section class="cm-section cm-local" id="local-data" data-section="Local data"><div class="cm-wrap">
    <div class="cm-kicker">Local data</div>
    <h2>${esc(page.name)} local data</h2>
    <p class="cm-take">The short answer: use the labeled price on this page, confirm schools and hazards for the address, and check the city rules before you rely on a rental or remodel plan.</p>
    <div class="cm-tabs" data-tabs>
      <button type="button" data-tab="facts" aria-selected="true">Facts</button>
      <button type="button" data-tab="rules" aria-selected="false">Rules</button>
      <button type="button" data-tab="money" aria-selected="false">Prices and rents</button>
      <button type="button" data-tab="life" aria-selected="false">Daily life</button>
    </div>
    <div data-tabs>
      <div data-panel="facts" class="cm-local-grid">
        ${card("Schools", note?.schools || city.schools, city.schoolLinks.map(([label, href]) => `<a href="${href}">${esc(label)}</a>`).join(" · "))}
        ${card("HOA and Mello-Roos", city.hoa, city.mello)}
        ${card("Flood, fire, and insurance", "Zone and insurance cost are parcel facts.", `${city.flood} ${city.fire} ${city.insurance} <a href="${FEMA}">FEMA flood maps</a>. <a href="${CALFIRE}">CAL FIRE hazard zones</a>.`)}
        ${card("Housing stock", note?.housing || page.housing || "Housing type is listed on this guide.", note?.housing || page.housing || city.priceNote)}
      </div>
      <div data-panel="rules" class="cm-local-grid" hidden>
        ${card("ADU rules", city.adu, city.rulesLinks.map(([label, href]) => `<a href="${href}">${esc(label)}</a>`).join(" · "))}
        ${card("Lot splits", city.sb9, "Confirm the parcel with the city before relying on a split.")}
        ${card("Short-term rentals", city.str, city.rulesLinks.map(([label, href]) => `<a href="${href}">${esc(label)}</a>`).join(" · "))}
        ${card("Development pipeline", city.pipeline, "A project list changes. Check the city planning docket for the address.")}
      </div>
      <div data-panel="money" hidden>
        ${chart}
        <div class="cm-local-grid" style="margin-top:0.8rem">
          ${card("City rent", city.rent ? `${city.rent} a month, city median gross rent.` : "City median rent not confirmed on this update.", city.rentNote)}
          ${card("Investor angle", "PropertyTrue is a capital brand. This block is informational, not an offer.", `${note?.valueAdd || "Value-add depends on the property."} Rent-to-price is not published as one ratio, because the ACS rent is a city median and the price is a separate labeled benchmark.`)}
          ${card("Seller notes", note?.seller || "Prep permits, disclosures, and association documents if any.", "This page does not publish a best month to list. Sale timing depends on the house, the price, and current demand.")}
        </div>
      </div>
      <div data-panel="life" class="cm-local-grid" hidden>
        ${card("Commute and freeways", note?.freeway || city.commute, city.commute)}
        ${card("Insider notes", note?.insider || note?.streets || page.blurb, `${note?.parks || ""} ${note?.streets || ""}`.trim() || page.blurb)}
        ${card("Map", "Approximate map center, not a legal boundary.", `<iframe class="cm-map" title="Approximate map of ${esc(page.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&amp;layer=mapnik&amp;marker=${lat}%2C${lon}"></iframe>`)}
      </div>
    </div>
    <p class="cm-fine" style="margin-top:1rem">Sources checked Dec. 30, 2026. Numbers are labeled. Estimates are marked. Confirm parcel facts before acting.</p>
  </div></section>
  <section class="cm-section cm-section-soft" id="compare" data-section="Compare"><div class="cm-wrap">
    <div class="cm-kicker">Compare</div>
    <h2>Compare nearby neighborhoods</h2>
    <p class="cm-take">Toggle two or three nearby guides. Prices stay labeled with the source already used on those pages.</p>
    <div data-compare>${peers.map((item) => `<label style="display:flex;gap:0.5rem;align-items:center;min-height:44px"><input type="checkbox" value="${esc(item.slug)}" checked /> ${esc(item.name)}</label><p data-compare-row="${esc(item.slug)}">${esc(item.name)}: ${esc(item.median)} median, ${esc(item.ppsf)} per sq ft. ${esc(item.housing || "")}</p>`).join("")}</div>
    <p class="cm-related">${peers.map((item) => `<a href="${item.href}">Next: explore ${esc(item.name)}</a>`).join("")}</p>
  </div></section>
  <section class="cm-section" id="lookup" data-section="Lookup"><div class="cm-wrap" style="max-width:760px">
    <div class="cm-kicker">Lookup</div>
    <h2>School and commute lookup</h2>
    <p class="cm-take">Enter an address. This tool opens the district locator and a directions link. It does not assign a school or invent a drive time.</p>
    <form class="cm-lookup" data-lookup data-school-url="${school}" data-commute="John Wayne Airport, Santa Ana, CA">
      <label for="lookup-address">Street address</label>
      <input id="lookup-address" name="address" autocomplete="street-address" />
      <button class="cm-btn" type="submit" style="margin-top:0.8rem">Look up</button>
      <p data-lookup-out class="cm-fine" style="margin-top:0.7rem"></p>
    </form>
  </div></section>
  ${page.hub ? `<section class="cm-section cm-section-soft" id="quiz" data-section="Quiz"><div class="cm-wrap">
    <div class="cm-kicker">Quiz</div>
    <h2>Which ${esc(city.name)} neighborhood fits the housing search?</h2>
    <p class="cm-take">Filter by the housing type already published on each guide. This is not a recommendation about who should live where.</p>
    <form class="cm-quiz" data-quiz>
      <label for="quiz-housing">Housing type</label>
      <select id="quiz-housing" name="housing"><option value="any">Any</option><option value="condo">Condo or attached</option><option value="ranch">Ranch or tract</option><option value="custom">Custom or rebuilt</option><option value="gated">Gated</option></select>
      <button class="cm-btn" type="submit" style="margin-top:0.8rem">Show matches</button>
      <p data-quiz-out class="cm-fine"></p>
    </form>
    <div class="cm-near-grid" style="margin-top:1rem">${quizCards}</div>
  </div></section>` : ""}
  <section class="cm-section" id="nearby" data-section="Nearby"><div class="cm-wrap">
    <div class="cm-kicker">Nearby</div>
    <h2>Nearby neighborhoods</h2>
    <div class="cm-near-grid">${peers.map((item) => `<a class="cm-near-card" href="${item.href}"><h3>${esc(item.name)}</h3><p>${esc(item.blurb)}</p><p>${esc(item.median)} · labeled median</p></a>`).join("")}<a class="cm-near-card" href="${city.base}"><h3>${esc(city.name)} overview</h3><p>Back to the city guide.</p></a></div>
  </div></section>
  <section class="cm-section cm-section-soft" id="report" data-section="Report"><div class="cm-wrap" style="max-width:760px">
    <div class="cm-kicker">Neighborhood report</div>
    <h2>Get the ${esc(page.name)} notes by email</h2>
    <p class="cm-take">No hard gate. The guide stays open. This signup asks for the same labeled notes already on the page.</p>
    <form class="cm-form" data-cm-form action="https://formsubmit.co/ajax/justin@brandastic.com" method="POST">
      <input type="hidden" name="_subject" value="PropertyTrue ${esc(page.name)} neighborhood report" />
      <input type="hidden" name="_template" value="table" />
      <input type="hidden" name="_captcha" value="false" />
      <input type="hidden" name="form_type" value="neighborhood_report" />
      <input type="text" name="_honey" class="hidden" tabindex="-1" autocomplete="off" />
      <div class="cm-form-grid two">
        <div><label>Name *</label><input required name="name" autocomplete="name" /></div>
        <div><label>Email *</label><input required type="email" name="email" autocomplete="email" /></div>
      </div>
      <input type="hidden" name="neighborhood" value="${esc(page.name)}" />
      <button class="cm-btn" type="submit" style="margin-top:1rem">Email me the notes</button>
      <p class="cm-consent">By submitting, you agree to be contacted by phone, text, or email about real estate. Consent is not required to buy. Message and data rates may apply. Reply STOP to opt out. See the <a href="https://propertytrue.com/privacy.html">privacy policy</a>.</p>
      <p class="cm-form-msg ok hidden" data-cm-success>Received. We will follow up by email.</p>
      <p class="cm-form-msg err hidden" data-cm-error>Something went wrong. Email justin@brandastic.com.</p>
    </form>
  </div></section>`;
}

function fiveHtml(page, city, note) {
  const median = page.median || (cityMedian(page.city) ? `$${cityMedian(page.city).median.toLocaleString("en-US")}` : "See market table");
  const ppsf = page.ppsf || (cityMedian(page.city)?.ppsf ? `$${cityMedian(page.city).ppsf.toLocaleString("en-US")}` : "See market table");
  const schools = note ? "Confirm by address" : "District locator";
  const vibe = page.housing || note?.housing || page.blurb;
  return `<p class="cm-five">${esc(page.blurb)}</p><div class="cm-five-stats"><div><span>Median price</span><strong>${esc(median)}</strong><em>Labeled on this page</em></div><div><span>Price per sq ft</span><strong>${esc(ppsf)}</strong><em>Labeled on this page</em></div><div><span>Schools</span><strong>${esc(schools)}</strong><em>Address assignment</em></div><div><span>Housing</span><strong>${esc(String(vibe).slice(0, 42))}</strong><em>Published housing note</em></div></div>`;
}

function jumpHtml() {
  return `<nav class="cm-jump" aria-label="On this page"><div class="cm-wrap cm-jump-row"><a href="#local-data">Local data</a><a href="#compare">Compare</a><a href="#lookup">Lookup</a><a href="#nearby">Nearby</a><a href="#report">Report</a><a href="#qa">Q&amp;A</a></div></nav>`;
}

function enrich(html, page, siblings) {
  if (html.includes('id="local-data"')) return html;
  const city = CITIES[page.city];
  const note = noteFor(page);
  let out = html;
  if (!out.includes("retention.css")) {
    out = out.replace("</head>", `  <link rel="stylesheet" href="/costamesa/retention.css?v=ld-1" />\n</head>`);
  }
  if (!out.includes("retention.js")) {
    out = out.replace("</body>", `  <script src="/costamesa/retention.js?v=ld-1"></script>\n</body>`);
  }
  out = out.replace(/(<p class="cm-lead">[\s\S]*?<\/p>)/, (_, lead) => `${lead}\n        ${fiveHtml(page, city, note)}`);
  out = out.replace(/(<section class="cm-hero-scroll"[\s\S]*?<\/section>)/, `$1\n    ${jumpHtml()}`);
  if (!out.includes('data-tool="home-value"')) {
    const toolRel = page.city === "costamesa" && page.hub
      ? "sites/mesaverde-path/tools/home-value/index.html"
      : page.file.replace(/index\.html$/, "tools/home-value/index.html");
    const toolFile = join(ROOT, toolRel);
    if (existsSync(toolFile)) {
      const toolHtml = readFileSync(toolFile, "utf8");
      const form = toolHtml.match(/<form class="cm-form" data-tool="home-value"[\s\S]*?<\/form>/);
      if (form) {
        const inline = `<section class="cm-section" id="home-value" data-section="Home value"><div class="cm-wrap" style="max-width:760px"><div class="cm-kicker">Home value</div><h2>What is my ${esc(page.name)} home worth?</h2><p class="cm-lead">Automated estimate, not an appraisal or broker price opinion.</p>${form[0]}</div></section>`;
        out = out.replace('id="local-data"', 'id="local-data"');
        page.inlineTool = inline;
      }
    }
  }
  const block = `${page.inlineTool || ""}${sectionHtml(page, city, siblings)}`;
  if (out.includes('id="qa"')) out = out.replace(/<section class="cm-section[^"]*" id="qa"/, () => `${block}\n    <section class="cm-section cm-section-soft" id="qa"`);
  else out = out.replace("</main>", `${block}\n  </main>`);

  const extra = faqsFor(page, city, note).filter(([q]) => !out.includes(`<summary>${esc(q)}</summary>`) && !out.includes(`"name":"${q}"`));
  const faqHtml = extra.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  out = out.replace(/(<div class="cm-faq">)/, (_, open) => `${open}${faqHtml}`);

  out = out.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, (full, json) => {
    try {
      const data = JSON.parse(json);
      const graph = data["@graph"] || [];
      const faq = graph.find((node) => node["@type"] === "FAQPage");
      if (faq) {
        const have = new Set((faq.mainEntity || []).map((item) => item.name));
        for (const [q, a] of extra) {
          if (!have.has(q)) faq.mainEntity.push({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } });
        }
      }
      return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
    } catch {
      return full;
    }
  });

  const cta = `<div class="cm-sticky-cta"><a class="cm-btn" href="${page.tool}">What’s my home worth?</a><a class="cm-btn cm-hero-secondary" href="#alerts">Listing alerts</a></div>
  <aside class="cm-exit" data-exit hidden><p>Want the ${esc(page.name)} notes by email? The guide stays open.</p><p><a href="#report">Get the neighborhood report</a> · <button type="button" data-exit-close>Close</button></p></aside>`;
  out = out.replace("</body>", `${cta}\n</body>`);
  out = out.replace("<body", '<body class="cm-has-sticky"');
  // The replace above can duplicate class if body already has class. Fix common case.
  out = out.replace('<body class="cm-has-sticky" class="', '<body class="cm-has-sticky ');
  out = out.replace('<body class="cm-has-sticky" data-site', '<body class="cm-has-sticky" data-site');
  return out;
}

const pages = allPages();
let wrote = 0;
for (const page of pages) {
  const full = join(ROOT, page.file);
  if (!existsSync(full)) {
    console.log("missing", page.file);
    continue;
  }
  const siblings = pages.filter((item) => item.city === page.city);
  const before = readFileSync(full, "utf8");
  const after = enrich(before, page, siblings);
  if (after !== before) {
    writeFileSync(full, after);
    wrote += 1;
  }
}
console.log(`enriched ${wrote} pages`);
